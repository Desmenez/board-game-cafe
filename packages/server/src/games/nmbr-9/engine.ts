import {
  GAME_THUMBNAIL_BY_ID,
  NMBR9_ID,
  NMBR9_MAX_PLAYERS,
  NMBR9_MIN_PLAYERS,
  NMBR9_TIMER_SEC,
  NMBR9_TITLE,
  NMBR9_TOTAL_ROUNDS,
  buildNmbr9Deck,
  findAutoLevel0Placement,
  isNmbr9Number,
  isNmbr9Rotation,
  parseNmbr9LobbyOptions,
  scoreByLevel,
  scoreNmbr9Tiles,
  shuffleNmbr9Deck,
  validateNmbr9Placement,
  type GameDefinition,
  type GameResult,
  type Nmbr9Action,
  type Nmbr9LobbyOptions,
  type Nmbr9Number,
  type Nmbr9Phase,
  type Nmbr9PlacedTile,
  type Nmbr9PlayerView,
  type Nmbr9Rotation,
  type Player,
} from 'shared';
import { GameActionRejectedError } from '../../game-action-rejected.js';

interface Nmbr9PlayerState {
  tiles: Nmbr9PlacedTile[];
  hasPlaced: boolean;
}

export interface Nmbr9State {
  phase: Nmbr9Phase;
  round: number;
  playerOrder: string[];
  playerNames: Record<string, string>;
  players: Record<string, Nmbr9PlayerState>;
  /** Remaining face-down cards — never sent to clients. */
  deck: Nmbr9Number[];
  currentNumber: Nmbr9Number;
  revealedNumbers: Nmbr9Number[];
  options: Nmbr9LobbyOptions;
  placeEndsAtMs: number | null;
  nextTileSeq: number;
  result: GameResult | null;
}

function cloneState(state: Nmbr9State): Nmbr9State {
  return {
    ...state,
    playerOrder: [...state.playerOrder],
    playerNames: { ...state.playerNames },
    players: Object.fromEntries(
      Object.entries(state.players).map(([pid, ps]) => [
        pid,
        {
          tiles: ps.tiles.map((t) => ({ ...t })),
          hasPlaced: ps.hasPlaced,
        },
      ]),
    ),
    deck: [...state.deck],
    revealedNumbers: [...state.revealedNumbers],
    options: { ...state.options },
    result: state.result ? { ...state.result, winners: [...state.result.winners] } : null,
  };
}

function allPlaced(state: Nmbr9State): boolean {
  return state.playerOrder.every((pid) => state.players[pid]?.hasPlaced);
}

function unplacedIds(state: Nmbr9State): string[] {
  return state.playerOrder.filter((pid) => !state.players[pid]?.hasPlaced);
}

function refreshTimer(state: Nmbr9State): void {
  if (!state.options.timerEnabled || state.phase !== 'placing') {
    state.placeEndsAtMs = null;
    return;
  }
  const waiting = unplacedIds(state);
  // Solo: no "everyone else finished" signal — skip the countdown.
  if (waiting.length === 1 && state.playerOrder.length > 1) {
    if (state.placeEndsAtMs == null) {
      state.placeEndsAtMs = Date.now() + NMBR9_TIMER_SEC * 1000;
    }
  } else {
    state.placeEndsAtMs = null;
  }
}

function computeResult(state: Nmbr9State): GameResult {
  const scores = state.playerOrder.map((pid) => ({
    pid,
    score: scoreNmbr9Tiles(state.players[pid]?.tiles ?? []),
  }));
  const max = Math.max(...scores.map((s) => s.score), 0);
  const winners = scores.filter((s) => s.score === max).map((s) => s.pid);
  const solo = state.playerOrder.length === 1;
  let reason: string;
  if (solo) {
    const score = scores[0]?.score ?? 0;
    reason =
      score >= 100
        ? `คะแนน ${score} — ยอดเยี่ยม!`
        : `คะแนน ${score} · เป้า 100 ขึ้นไปถือว่ายอดเยี่ยม`;
  } else if (winners.length === 1) {
    reason = `${state.playerNames[winners[0]!]} ชนะด้วย ${max} แต้ม`;
  } else {
    reason = `เสมอที่ ${max} แต้ม`;
  }
  return { winners, reason };
}

function advanceRoundOrEnd(state: Nmbr9State): void {
  if (state.deck.length === 0) {
    state.phase = 'game_over';
    state.placeEndsAtMs = null;
    state.result = computeResult(state);
    return;
  }
  const next = state.deck.shift()!;
  state.currentNumber = next;
  state.revealedNumbers.push(next);
  state.round += 1;
  for (const pid of state.playerOrder) {
    const ps = state.players[pid];
    if (ps) ps.hasPlaced = false;
  }
  state.placeEndsAtMs = null;
  refreshTimer(state);
}

function placeForPlayer(
  state: Nmbr9State,
  playerId: string,
  rotation: Nmbr9Rotation,
  x: number,
  y: number,
  level: number,
): void {
  if (state.phase !== 'placing') {
    throw new GameActionRejectedError('เกมจบแล้ว');
  }
  const ps = state.players[playerId];
  if (!ps) throw new GameActionRejectedError('ไม่พบผู้เล่น');
  if (ps.hasPlaced) throw new GameActionRejectedError('วางแผ่นในรอบนี้แล้ว');

  if (!isNmbr9Rotation(rotation)) {
    throw new GameActionRejectedError('มุมหมุนไม่ถูกต้อง');
  }
  if (!Number.isInteger(x) || !Number.isInteger(y) || !Number.isInteger(level)) {
    throw new GameActionRejectedError('พิกัดไม่ถูกต้อง');
  }

  const check = validateNmbr9Placement(ps.tiles, state.currentNumber, rotation, x, y, level);
  if (!check.ok) {
    throw new GameActionRejectedError(check.messageTh);
  }

  const tile: Nmbr9PlacedTile = {
    id: `t-${state.nextTileSeq++}`,
    number: state.currentNumber,
    rotation,
    x,
    y,
    level,
  };
  ps.tiles.push(tile);
  ps.hasPlaced = true;
  refreshTimer(state);

  if (allPlaced(state)) {
    advanceRoundOrEnd(state);
  }
}

export function applyNmbr9TimerExpiry(state: Nmbr9State): Nmbr9State {
  if (state.phase !== 'placing' || !state.options.timerEnabled) return state;
  if (state.placeEndsAtMs == null || Date.now() < state.placeEndsAtMs) return state;

  const waiting = unplacedIds(state);
  if (waiting.length !== 1) return state;

  const playerId = waiting[0]!;
  const next = cloneState(state);
  const ps = next.players[playerId];
  if (!ps || ps.hasPlaced) return state;

  const auto = findAutoLevel0Placement(ps.tiles, next.currentNumber);
  if (!auto) {
    // Extremely unlikely on unbounded grid — skip timer rather than soft-lock.
    next.placeEndsAtMs = null;
    return next;
  }
  placeForPlayer(next, playerId, auto.rotation, auto.x, auto.y, auto.level);
  return next;
}

function buildPlayerView(state: Nmbr9State, playerId: string): Nmbr9PlayerView {
  const me = state.players[playerId];
  const players = state.playerOrder.map((pid) => {
    const ps = state.players[pid]!;
    const tiles = ps.tiles.map((t) => ({ ...t }));
    return {
      id: pid,
      name: state.playerNames[pid] ?? pid,
      tiles,
      score: scoreNmbr9Tiles(tiles),
      hasPlaced: ps.hasPlaced,
      scoreByLevel: scoreByLevel(tiles),
    };
  });

  return {
    phase: state.phase,
    round: state.round,
    maxRounds: NMBR9_TOTAL_ROUNDS,
    currentNumber: state.currentNumber,
    deckRemaining: state.deck.length,
    revealedNumbers: [...state.revealedNumbers],
    players,
    myId: playerId,
    canAct: state.phase === 'placing' && !(me?.hasPlaced ?? true),
    timerEnabled: state.options.timerEnabled,
    placeEndsAtMs: state.placeEndsAtMs,
    result: state.result,
    soloExcellent:
      state.phase === 'game_over' &&
      state.playerOrder.length === 1 &&
      scoreNmbr9Tiles(me?.tiles ?? []) >= 100,
  };
}

export const nmbr9Game: GameDefinition<Nmbr9State, Nmbr9Action> = {
  id: NMBR9_ID,
  name: NMBR9_TITLE,
  description: 'วางแผ่นตัวเลขซ้อนเป็นหอคอยพร้อมกัน — คะแนน = ตัวเลข × ชั้น (ชั้น 0 = 0)',
  minPlayers: NMBR9_MIN_PLAYERS,
  maxPlayers: NMBR9_MAX_PLAYERS,
  thumbnail:
    GAME_THUMBNAIL_BY_ID[NMBR9_ID] ??
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798800374/nmbr-9-cover.webp',

  setup(players: Player[], options?: unknown): Nmbr9State {
    if (players.length < NMBR9_MIN_PLAYERS || players.length > NMBR9_MAX_PLAYERS) {
      throw new Error(`NMBR 9 ต้องมีผู้เล่น ${NMBR9_MIN_PLAYERS}–${NMBR9_MAX_PLAYERS} คน`);
    }
    const lobby = parseNmbr9LobbyOptions(options);
    const deck = shuffleNmbr9Deck(buildNmbr9Deck());
    const first = deck.shift();
    if (first == null || !isNmbr9Number(first)) {
      throw new Error('NMBR 9 deck corrupt');
    }

    const playerOrder = players.map((p) => p.id);
    const playerNames = Object.fromEntries(players.map((p) => [p.id, p.name]));
    const playerStates: Record<string, Nmbr9PlayerState> = {};
    for (const p of players) {
      playerStates[p.id] = { tiles: [], hasPlaced: false };
    }

    return {
      phase: 'placing',
      round: 1,
      playerOrder,
      playerNames,
      players: playerStates,
      deck,
      currentNumber: first,
      revealedNumbers: [first],
      options: lobby,
      placeEndsAtMs: null,
      nextTileSeq: 1,
      result: null,
    };
  },

  onAction(state: Nmbr9State, playerId: string, action: Nmbr9Action): Nmbr9State {
    const next = cloneState(state);
    if (action.type !== 'place_tile') {
      throw new GameActionRejectedError('การกระทำไม่รู้จัก');
    }
    placeForPlayer(next, playerId, action.rotation, action.x, action.y, action.level);
    return next;
  },

  getPlayerView(state: Nmbr9State, playerId: string): Nmbr9PlayerView {
    return buildPlayerView(state, playerId);
  },

  isGameOver(state: Nmbr9State): GameResult | null {
    return state.phase === 'game_over' ? state.result : null;
  },
};
