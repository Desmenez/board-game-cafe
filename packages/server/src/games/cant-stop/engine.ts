import {
  CANT_STOP_COLORS,
  CANT_STOP_COLUMNS,
  CANT_STOP_ID,
  CANT_STOP_MAX_PLAYERS,
  CANT_STOP_MIN_PLAYERS,
  CANT_STOP_WIN_CLAIMS,
  GAME_THUMBNAIL_BY_ID,
  cantStopApplyColumn,
  cantStopClaimedList,
  cantStopLegalPairingOptions,
  cantStopTopSpace,
  cantStopTurnPhase,
  type CantStopAction,
  type CantStopColumn,
  type CantStopColor,
  type CantStopPlayer,
  type CantStopPlayerView,
  type CantStopPublicPlayer,
  type CantStopRunnerSnapshot,
  type CantStopState,
  type GameDefinition,
  type GameResult,
  type Player,
} from 'shared';
import { GameActionRejectedError } from '../../game-action-rejected.js';

const reject = (message: string): never => {
  throw new GameActionRejectedError(message);
};

function cloneState(state: CantStopState): CantStopState {
  return structuredClone(state);
}

function rollDie(): number {
  return Math.floor(Math.random() * 6) + 1;
}

function rollFourDice(): [number, number, number, number] {
  return [rollDie(), rollDie(), rollDie(), rollDie()];
}

function assertCurrent(state: CantStopState, playerId: string): void {
  if (state.phase === 'game_over') reject('เกมจบแล้ว');
  if (state.currentPlayerId !== playerId) reject('ยังไม่ถึงตาคุณ');
}

function currentPlayer(state: CantStopState): CantStopPlayer {
  const player = state.players[state.currentPlayerId];
  if (!player) return reject('ไม่พบผู้เล่น');
  return player;
}

function runnerSnapshot(state: CantStopState, player: CantStopPlayer): CantStopRunnerSnapshot {
  return {
    runners: state.runners,
    claimedColumns: state.claimedColumns,
    markers: player.markers,
  };
}

function clearTurnTemps(state: CantStopState): void {
  state.runners = {};
  state.dice = null;
  state.pairingOptions = [];
  state.hasRolledThisTurn = false;
  state.canStop = false;
  state.lastBust = false;
}

function advanceToNextPlayer(state: CantStopState): void {
  if (state.phase === 'game_over') return;
  const idx = state.playerOrder.indexOf(state.currentPlayerId);
  const next = state.playerOrder[(idx + 1) % state.playerOrder.length];
  if (!next) return;
  state.currentPlayerId = next;
  clearTurnTemps(state);
}

function endTurnAfterBust(
  state: CantStopState,
  player: CantStopPlayer,
  dice: [number, number, number, number],
): void {
  state.runners = {};
  state.dice = null;
  state.pairingOptions = [];
  state.canStop = false;
  state.lastEvent = `${player.name} ทอยได้ ${dice.join('-')} — บัส! ตัววิ่งหาย หมดตา`;
  // clearTurnTemps (via advance) resets lastBust — set the flag after so everyone sees it.
  advanceToNextPlayer(state);
  state.lastBust = true;
}

function applyMoves(state: CantStopState, player: CantStopPlayer, moves: CantStopColumn[]): void {
  let snap = runnerSnapshot(state, player);
  for (const col of moves) {
    snap = cantStopApplyColumn(snap, col);
  }
  state.runners = snap.runners;
}

function handleRoll(state: CantStopState, playerId: string): CantStopState {
  assertCurrent(state, playerId);
  if (state.dice != null) reject('เลือกคู่ลูกเต๋าก่อน');

  const next = cloneState(state);
  const player = currentPlayer(next);
  const dice = rollFourDice();
  next.dice = dice;
  next.hasRolledThisTurn = true;
  next.lastBust = false;

  const options = cantStopLegalPairingOptions(runnerSnapshot(next, player), dice);
  next.pairingOptions = options;

  if (options.length === 0) {
    endTurnAfterBust(next, player, dice);
    return next;
  }

  next.lastEvent = `ทอยได้ ${dice.join('-')} — เลือกคู่`;
  return next;
}

function handleChoosePairing(
  state: CantStopState,
  playerId: string,
  optionId: string,
): CantStopState {
  assertCurrent(state, playerId);
  if (state.dice == null) reject('ยังไม่ได้ทอย');

  const option = state.pairingOptions.find((o) => o.id === optionId);
  if (!option) return reject('ตัวเลือกไม่ถูกต้อง');

  const next = cloneState(state);
  const player = currentPlayer(next);
  applyMoves(next, player, option.moves);
  next.dice = null;
  next.pairingOptions = [];
  next.canStop = true;
  next.lastBust = false;

  const moveText = option.moves.join(' และ ');
  next.lastEvent = `เดินคอลัมน์ ${moveText}`;
  return next;
}

function handleStop(state: CantStopState, playerId: string): CantStopState {
  assertCurrent(state, playerId);
  if (!state.hasRolledThisTurn) reject('ต้องทอยอย่างน้อยหนึ่งครั้งก่อนหยุด');
  if (!state.canStop) reject('ยังหยุดไม่ได้ — เลือกคู่หลังทอยก่อน');
  if (state.dice != null) reject('เลือกคู่ลูกเต๋าก่อนหยุด');

  const next = cloneState(state);
  const player = currentPlayer(next);
  const newlyClaimed: CantStopColumn[] = [];

  for (const col of CANT_STOP_COLUMNS) {
    const runnerPos = next.runners[col];
    if (runnerPos == null) continue;

    if (runnerPos >= cantStopTopSpace(col)) {
      // Claim on Stop only.
      next.claimedColumns[col] = player.id;
      delete player.markers[col];
      newlyClaimed.push(col);
      // Remove opponents' permanent markers in this column.
      for (const otherId of next.playerOrder) {
        if (otherId === player.id) continue;
        const other = next.players[otherId];
        if (other?.markers[col] != null) delete other.markers[col];
      }
    } else {
      player.markers[col] = runnerPos;
    }
  }

  next.runners = {};
  next.dice = null;
  next.pairingOptions = [];
  next.canStop = false;
  next.lastBust = false;

  const claims = cantStopClaimedList(next.claimedColumns, player.id);
  if (newlyClaimed.length > 0) {
    next.lastEvent = `${player.name} เคลมคอลัมน์ ${newlyClaimed.join(', ')} (${claims.length}/${CANT_STOP_WIN_CLAIMS})`;
  } else {
    next.lastEvent = `${player.name} หยุด — เซฟตัววิ่ง`;
  }

  if (claims.length >= CANT_STOP_WIN_CLAIMS) {
    next.phase = 'game_over';
    next.result = {
      winners: [player.id],
      reason: `${player.name} เคลมครบ ${CANT_STOP_WIN_CLAIMS} คอลัมน์!`,
    };
    return next;
  }

  advanceToNextPlayer(next);
  return next;
}

function setup(players: Player[]): CantStopState {
  if (players.length < CANT_STOP_MIN_PLAYERS || players.length > CANT_STOP_MAX_PLAYERS) {
    throw new Error(
      `Can't Stop ต้องมีผู้เล่น ${CANT_STOP_MIN_PLAYERS}–${CANT_STOP_MAX_PLAYERS} คน`,
    );
  }

  const shuffled = [...players];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = shuffled[i]!;
    shuffled[i] = shuffled[j]!;
    shuffled[j] = tmp;
  }

  const playerOrder = shuffled.map((p) => p.id);
  const seatPlayers: Record<string, CantStopPlayer> = {};
  shuffled.forEach((p, index) => {
    seatPlayers[p.id] = {
      id: p.id,
      name: p.name,
      color: CANT_STOP_COLORS[index % CANT_STOP_COLORS.length] as CantStopColor,
      markers: {},
    };
  });

  const first = playerOrder[0]!;
  return {
    phase: 'playing',
    playerOrder,
    currentPlayerId: first,
    players: seatPlayers,
    claimedColumns: {},
    runners: {},
    dice: null,
    pairingOptions: [],
    hasRolledThisTurn: false,
    canStop: false,
    lastEvent: 'เริ่มเกม — ทอยลูกเต๋าได้เลย',
    lastBust: false,
    result: null,
  };
}

function onAction(state: CantStopState, playerId: string, action: CantStopAction): CantStopState {
  switch (action.type) {
    case 'roll':
      return handleRoll(state, playerId);
    case 'choose-pairing':
      return handleChoosePairing(state, playerId, action.optionId);
    case 'stop':
      return handleStop(state, playerId);
    default:
      return reject('แอคชันไม่รู้จัก');
  }
}

function toPublicPlayer(state: CantStopState, player: CantStopPlayer): CantStopPublicPlayer {
  const claimed = cantStopClaimedList(state.claimedColumns, player.id);
  return {
    id: player.id,
    name: player.name,
    color: player.color,
    markers: player.markers,
    claimed,
    claimCount: claimed.length,
  };
}

function getPlayerView(state: CantStopState, playerId: string): CantStopPlayerView {
  const turnPhase = cantStopTurnPhase(state);
  const isCurrent = state.currentPlayerId === playerId;
  const canAct = state.phase === 'playing' && isCurrent;
  const canRoll = canAct && state.dice == null && (turnPhase === 'roll' || turnPhase === 'decide');

  return {
    phase: state.phase,
    turnPhase,
    playerOrder: state.playerOrder,
    currentPlayerId: state.currentPlayerId,
    canAct,
    players: state.playerOrder.map((id) => toPublicPlayer(state, state.players[id]!)),
    claimedColumns: state.claimedColumns,
    runners: state.runners,
    dice: state.dice,
    pairingOptions: canAct && turnPhase === 'choose' ? state.pairingOptions : [],
    hasRolledThisTurn: state.hasRolledThisTurn,
    canStop: canAct && state.canStop && state.dice == null,
    canRoll,
    lastEvent: state.lastEvent,
    lastBust: state.lastBust,
    result: state.result,
  };
}

export const cantStop: GameDefinition<CantStopState, CantStopAction> = {
  id: CANT_STOP_ID,
  name: "Can't Stop",
  description: 'ทอย 4 ลูกเต๋า คู่ผลรวม ปีนเขา 3 ยอด — แต่ระวังบัส!',
  minPlayers: CANT_STOP_MIN_PLAYERS,
  maxPlayers: CANT_STOP_MAX_PLAYERS,
  thumbnail: GAME_THUMBNAIL_BY_ID[CANT_STOP_ID] ?? '',
  setup,
  onAction,
  getPlayerView,
  isGameOver: (state): GameResult | null => state.result,
};
