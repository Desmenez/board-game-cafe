import {
  CANT_STOP_COLORS,
  CANT_STOP_COLUMNS,
  CANT_STOP_ID,
  CANT_STOP_LOG_LIMIT,
  CANT_STOP_MAX_PLAYERS,
  CANT_STOP_MIN_PLAYERS,
  CANT_STOP_WIN_CLAIMS,
  GAME_THUMBNAIL_BY_ID,
  cantStopApplyColumn,
  cantStopClaimedList,
  cantStopFormatMoves,
  cantStopFormatPairSums,
  cantStopLegalPairingOptions,
  cantStopTopSpace,
  cantStopTurnPhase,
  type CantStopAction,
  type CantStopBustInfo,
  type CantStopColumn,
  type CantStopColor,
  type CantStopLogEntry,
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

function runnerCount(runners: Partial<Record<CantStopColumn, number>>): number {
  return Object.keys(runners).length;
}

function pushLog(
  state: CantStopState,
  entry: Omit<CantStopLogEntry, 'id' | 'seq'> & { seq?: number },
): void {
  const seq = entry.seq ?? (state.eventSeq += 1);
  const full: CantStopLogEntry = {
    id: `log-${seq}`,
    seq,
    kind: entry.kind,
    playerId: entry.playerId,
    playerName: entry.playerName,
    color: entry.color,
    text: entry.text,
    highlight: entry.highlight,
  };
  state.log = [full, ...state.log].slice(0, CANT_STOP_LOG_LIMIT);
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
  lostRunners: Partial<Record<CantStopColumn, number>>,
): void {
  state.eventSeq += 1;
  const bustSeq = state.eventSeq;
  const bustInfo: CantStopBustInfo = {
    seq: bustSeq,
    playerId: player.id,
    playerName: player.name,
    color: player.color,
    dice,
    lostRunners: { ...lostRunners },
  };
  state.lastDice = dice;
  state.lastBustInfo = bustInfo;
  state.lastEvent = `${player.name} ทอยได้ ${dice.join('-')} — บัส! ตัววิ่งหาย หมดตา`;

  pushLog(state, {
    kind: 'bust',
    playerId: player.id,
    playerName: player.name,
    color: player.color,
    text: `บัส! ทอยได้ ${dice.join('-')} — ตัววิ่งหาย หมดตา`,
    highlight: true,
    seq: bustSeq,
  });

  state.runners = {};
  state.dice = null;
  state.pairingOptions = [];
  state.canStop = false;
  // clearTurnTemps (via advance) resets lastBust — set the flag after so everyone sees it.
  advanceToNextPlayer(state);
  state.lastBust = true;
  state.lastBustInfo = bustInfo;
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
  const lostRunners = { ...next.runners };

  next.dice = dice;
  next.lastDice = dice;
  next.hasRolledThisTurn = true;
  next.lastBust = false;
  next.lastBustInfo = null;

  const options = cantStopLegalPairingOptions(runnerSnapshot(next, player), dice);
  next.pairingOptions = options;

  if (options.length === 0) {
    endTurnAfterBust(next, player, dice, lostRunners);
    return next;
  }

  pushLog(next, {
    kind: 'roll',
    playerId: player.id,
    playerName: player.name,
    color: player.color,
    text: `ทอยได้ ${dice.join('-')}`,
  });
  next.lastEvent = `${player.name} ทอยได้ ${dice.join('-')} — เลือกคู่`;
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

  const sumsText = cantStopFormatPairSums(option.sums);
  const movesText = cantStopFormatMoves(option.moves);
  pushLog(next, {
    kind: 'choose',
    playerId: player.id,
    playerName: player.name,
    color: player.color,
    text: `เลือก ${sumsText} → ${movesText}`,
  });
  next.lastEvent = `${player.name} เลือก ${sumsText} → ${movesText}`;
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
  const savedColumns: CantStopColumn[] = [];

  for (const col of CANT_STOP_COLUMNS) {
    const runnerPos = next.runners[col];
    if (runnerPos == null) continue;

    if (runnerPos >= cantStopTopSpace(col)) {
      next.claimedColumns[col] = player.id;
      delete player.markers[col];
      newlyClaimed.push(col);
      for (const otherId of next.playerOrder) {
        if (otherId === player.id) continue;
        const other = next.players[otherId];
        if (other?.markers[col] != null) delete other.markers[col];
      }
    } else {
      player.markers[col] = runnerPos;
      savedColumns.push(col);
    }
  }

  next.runners = {};
  next.dice = null;
  next.pairingOptions = [];
  next.canStop = false;
  next.lastBust = false;

  const savedLabel = [...savedColumns, ...newlyClaimed].sort((a, b) => a - b);
  if (savedLabel.length > 0) {
    pushLog(next, {
      kind: 'stop',
      playerId: player.id,
      playerName: player.name,
      color: player.color,
      text: `หยุด — บันทึกคอลัมน์ ${savedLabel.join(', ')}`,
    });
    next.lastEvent = `${player.name} หยุด — บันทึกคอลัมน์ ${savedLabel.join(', ')}`;
  } else {
    pushLog(next, {
      kind: 'stop',
      playerId: player.id,
      playerName: player.name,
      color: player.color,
      text: 'หยุด — ไม่มีคอลัมน์ให้บันทึก',
    });
    next.lastEvent = `${player.name} หยุด`;
  }

  for (const col of newlyClaimed) {
    pushLog(next, {
      kind: 'claim',
      playerId: player.id,
      playerName: player.name,
      color: player.color,
      text: `ยึดคอลัมน์ ${col}!`,
      highlight: true,
    });
  }

  const claims = cantStopClaimedList(next.claimedColumns, player.id);
  if (claims.length >= CANT_STOP_WIN_CLAIMS) {
    next.phase = 'game_over';
    next.result = {
      winners: [player.id],
      reason: `${player.name} เคลมครบ ${CANT_STOP_WIN_CLAIMS} คอลัมน์!`,
    };
    pushLog(next, {
      kind: 'win',
      playerId: player.id,
      playerName: player.name,
      color: player.color,
      text: `ชนะ! เคลมครบ ${CANT_STOP_WIN_CLAIMS} คอลัมน์`,
      highlight: true,
    });
    next.lastEvent = next.result.reason;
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
  const state: CantStopState = {
    phase: 'playing',
    playerOrder,
    currentPlayerId: first,
    players: seatPlayers,
    claimedColumns: {},
    runners: {},
    dice: null,
    lastDice: null,
    pairingOptions: [],
    hasRolledThisTurn: false,
    canStop: false,
    lastEvent: 'เริ่มเกม — ทอยลูกเต๋าได้เลย',
    lastBust: false,
    lastBustInfo: null,
    eventSeq: 0,
    log: [],
    result: null,
  };
  pushLog(state, {
    kind: 'system',
    playerId: null,
    playerName: null,
    color: null,
    text: 'เริ่มเกม — ทอยลูกเต๋าได้เลย',
  });
  return state;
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
    runnerCount: runnerCount(state.runners),
    dice: state.dice,
    lastDice: state.lastDice,
    pairingOptions: turnPhase === 'choose' ? state.pairingOptions : [],
    hasRolledThisTurn: state.hasRolledThisTurn,
    canStop: canAct && state.canStop && state.dice == null,
    canRoll,
    lastEvent: state.lastEvent,
    lastBust: state.lastBust,
    lastBustInfo: state.lastBustInfo,
    log: state.log,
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
