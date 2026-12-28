import {
  BREAK_THE_CODE_MAX_PLAYERS,
  BREAK_THE_CODE_MIN_PLAYERS,
  BTC_QUESTIONS,
  btcAnswerQuestion,
  btcBuildFullTileSet,
  btcColumnsForPlayerCount,
  btcQuestionById,
  btcSortTiles,
  btcTilesPerPlayer,
  type BreakTheCodeAction,
  type BreakTheCodePlayerView,
  type BtcMotionEvent,
  type BtcSeat,
  type BtcState,
  type BtcTile,
  type BtcTileColor,
  type BtcTileValue,
  type GameResult,
  type Player,
} from 'shared';
import { GameActionRejectedError } from '../../game-action-rejected.js';

function reject(message: string): never {
  throw new GameActionRejectedError(message);
}

function shuffleInPlace<T>(arr: T[], random: () => number): void {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
}

function cloneState(state: BtcState): BtcState {
  return structuredClone(state);
}

function takingTurns(seat: BtcSeat, playerCount: number): boolean {
  if (playerCount === 2) return true;
  return seat.guessStatus == null;
}

function activeSeatIds(state: BtcState): string[] {
  return state.playerOrder.filter((id) => takingTurns(state.seats[id]!, state.playerCount));
}

function nextActiveAfter(state: BtcState, fromId: string): string | null {
  const order = state.playerOrder;
  const start = order.indexOf(fromId);
  if (start < 0) return null;
  for (let step = 1; step <= order.length; step += 1) {
    const id = order[(start + step) % order.length]!;
    if (takingTurns(state.seats[id]!, state.playerCount)) return id;
  }
  return null;
}

function motion(state: BtcState, moves: BtcMotionEvent['moves'], message: string): BtcMotionEvent {
  return { seq: state.motionSeq + 1, moves, message };
}

function winnersReason(state: BtcState, winners: string[], suffix = ''): string {
  if (winners.length === 0) return `ไม่มีผู้ชนะ${suffix}`;
  if (winners.length === 1) {
    return `${state.seats[winners[0]!]!.name} ถอดรหัสสำเร็จ!${suffix}`;
  }
  return `ผู้ชนะร่วม${suffix}: ${winners.map((id) => state.seats[id]!.name).join(', ')}`;
}

function endWithCurrentWinners(state: BtcState, suffix = ''): BtcState {
  const winners = state.playerOrder.filter((id) => state.seats[id]!.guessStatus === 'correct');
  return endGame(state, winners, winnersReason(state, winners, suffix));
}

function endGame(state: BtcState, winners: string[], reason: string): BtcState {
  const revealedTiles: Record<string, BtcTile[]> = {};
  for (const id of state.playerOrder) {
    revealedTiles[id] = state.seats[id]!.tiles.map((t) => ({ ...t }));
  }
  const result: GameResult = { winners, reason };
  return {
    ...state,
    phase: 'game_over',
    currentPlayerId: null,
    finalRound: false,
    finalRoundRemainingIds: [],
    finalChancePlayerId: null,
    result,
    revealedTiles,
    revealedCenter: state.playerCount >= 3 ? state.centerTiles.map((t) => ({ ...t })) : null,
    lastEvent: reason,
    motion: motion(state, [{ kind: 'reveal' }], reason),
    motionSeq: state.motionSeq + 1,
  };
}

function advanceAfterAction(state: BtcState): BtcState {
  if (state.phase === 'game_over') return state;

  // 3–4p equal-turns final round: drain the queue, then end with current winners.
  if (state.playerCount >= 3 && state.finalRound) {
    const remaining = state.finalRoundRemainingIds.filter((id) =>
      takingTurns(state.seats[id]!, state.playerCount),
    );
    if (remaining.length === 0) {
      return endWithCurrentWinners({ ...state, finalRound: false, finalRoundRemainingIds: [] });
    }
    return {
      ...state,
      finalRoundRemainingIds: remaining.slice(1),
      currentPlayerId: remaining[0]!,
    };
  }

  const next = state.currentPlayerId
    ? nextActiveAfter(state, state.currentPlayerId)
    : (activeSeatIds(state)[0] ?? null);

  if (!next) {
    return endWithCurrentWinners(state, ' — ผู้เล่นเดาผิดครบทุกคน');
  }

  return { ...state, currentPlayerId: next };
}

function respondentIds(state: BtcState, askerId: string): string[] {
  // Iello: respondents depend only on player count (section 12 / user decision).
  if (state.playerCount === 2 || state.playerCount === 3) {
    return state.playerOrder.filter((id) => id !== askerId);
  }
  // 4 players: everyone answers, including the asker.
  return [...state.playerOrder];
}

function tilesForRespondent(state: BtcState, playerId: string): BtcTile[] {
  return state.seats[playerId]!.tiles;
}

const VALID_COLOR_VALUE: ReadonlyArray<{ color: BtcTileColor; value: BtcTileValue }> = [
  ...([0, 1, 2, 3, 4, 6, 7, 8, 9] as const).flatMap((value) => [
    { color: 'black' as const, value },
    { color: 'white' as const, value },
  ]),
  { color: 'green', value: 5 },
  { color: 'green', value: 5 },
];

function validateGuessTiles(
  guess: Array<{ value: BtcTileValue; color: BtcTileColor }>,
  expectedCount: number,
): BtcTile[] | string {
  if (guess.length !== expectedCount) {
    return `ต้องเดาครบ ${expectedCount} ใบ`;
  }
  const used = new Map<string, number>();
  const physicalMax = new Map<string, number>();
  for (const t of VALID_COLOR_VALUE) {
    const key = `${t.color}-${t.value}`;
    physicalMax.set(key, (physicalMax.get(key) ?? 0) + 1);
  }

  const normalized: BtcTile[] = [];
  for (let i = 0; i < guess.length; i += 1) {
    const g = guess[i]!;
    if (g.value === 5 && g.color !== 'green') {
      return 'เลข 5 ต้องเป็นสีเขียวเท่านั้น';
    }
    if (g.value !== 5 && g.color === 'green') {
      return 'สีเขียวมีได้เฉพาะเลข 5';
    }
    if (![0, 1, 2, 3, 4, 5, 6, 7, 8, 9].includes(g.value)) {
      return 'เลขไม่ถูกต้อง';
    }
    if (g.color !== 'black' && g.color !== 'white' && g.color !== 'green') {
      return 'สีไม่ถูกต้อง';
    }
    const key = `${g.color}-${g.value}`;
    const max = physicalMax.get(key) ?? 0;
    const next = (used.get(key) ?? 0) + 1;
    if (next > max) {
      return `กระเบื้อง ${key} ซ้ำเกินจำนวนที่มีในเกม`;
    }
    used.set(key, next);
    normalized.push({
      id: `guess-${i}-${key}`,
      value: g.value,
      color: g.color,
    });
  }
  return normalized;
}

function tilesEqual(a: readonly BtcTile[], b: readonly BtcTile[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i]!.value !== b[i]!.value || a[i]!.color !== b[i]!.color) return false;
  }
  return true;
}

function startFinalRound(state: BtcState, guesserId: string): BtcState {
  // Round ends with the player to the right of first (last in leftward order).
  // Remaining = players after guesser through last-of-round who still take turns.
  const order = state.playerOrder;
  const firstIdx = order.indexOf(state.firstPlayerId);
  const guesserIdx = order.indexOf(guesserId);
  if (firstIdx < 0 || guesserIdx < 0) {
    return { ...state, finalRound: true, finalRoundRemainingIds: [] };
  }

  const lastOfRoundIdx = (firstIdx + order.length - 1) % order.length;
  if (guesserIdx === lastOfRoundIdx) {
    // Last player of the round guessed correctly → end immediately after advance.
    return { ...state, finalRound: true, finalRoundRemainingIds: [] };
  }

  const remaining: string[] = [];
  let i = (guesserIdx + 1) % order.length;
  for (;;) {
    const id = order[i]!;
    if (takingTurns(state.seats[id]!, state.playerCount)) {
      remaining.push(id);
    }
    if (i === lastOfRoundIdx) break;
    i = (i + 1) % order.length;
  }
  return { ...state, finalRound: true, finalRoundRemainingIds: remaining };
}

export function createBreakTheCodeState(
  players: Player[],
  random: () => number = Math.random,
): BtcState {
  const n = players.length;
  if (n < BREAK_THE_CODE_MIN_PLAYERS || n > BREAK_THE_CODE_MAX_PLAYERS) {
    reject(`Break the Code รองรับ ${BREAK_THE_CODE_MIN_PLAYERS}–${BREAK_THE_CODE_MAX_PLAYERS} คน`);
  }
  const playerCount = n as 2 | 3 | 4;
  const tilesPerPlayer = btcTilesPerPlayer(playerCount);

  const order = players.map((p) => p.id);
  shuffleInPlace(order, random);
  const firstPlayerId = order[0]!;

  const deck = btcBuildFullTileSet();
  shuffleInPlace(deck, random);

  const seats: Record<string, BtcSeat> = {};
  let cursor = 0;
  for (const id of order) {
    const hand = btcSortTiles(deck.slice(cursor, cursor + tilesPerPlayer));
    cursor += tilesPerPlayer;
    const p = players.find((x) => x.id === id)!;
    seats[id] = {
      id,
      name: p.name,
      tiles: hand,
      guessStatus: null,
    };
  }

  let centerTiles: BtcTile[] = [];
  let unusedTiles: BtcTile[] = [];
  if (playerCount === 2) {
    unusedTiles = btcSortTiles(deck.slice(cursor));
  } else {
    centerTiles = btcSortTiles(deck.slice(cursor));
  }

  // Questions: remove #2 and #17 in 4p (section 10).
  let questionIds = BTC_QUESTIONS.map((q) => q.id);
  if (playerCount === 4) {
    questionIds = questionIds.filter((id) => {
      const def = btcQuestionById(id)!;
      return !def.requiresFiveTiles;
    });
  }
  shuffleInPlace(questionIds, random);
  const faceUpQuestions = questionIds.slice(0, Math.min(6, questionIds.length));
  const questionDrawPile = questionIds.slice(faceUpQuestions.length);

  const dealId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `btc-${Date.now().toString(36)}-${Math.floor(random() * 1e9).toString(36)}`;

  return {
    phase: 'playing',
    playerCount,
    tilesPerPlayer,
    dealId,
    playerOrder: order,
    firstPlayerId,
    currentPlayerId: firstPlayerId,
    seats,
    centerTiles,
    unusedTiles,
    questionDrawPile,
    faceUpQuestions,
    history: [],
    guessHistory: [],
    nextHistoryId: 1,
    finalRound: false,
    finalRoundRemainingIds: [],
    finalChancePlayerId: null,
    lastEvent: `${seats[firstPlayerId]!.name} เริ่มก่อน — ถามคำถามหรือเดาได้`,
    motion: {
      seq: 1,
      moves: [{ kind: 'deal' }],
      message: 'แจกกระเบื้องแล้ว',
    },
    motionSeq: 1,
    result: null,
    revealedTiles: null,
    revealedCenter: null,
  };
}

function applyAsk(
  state: BtcState,
  playerId: string,
  action: Extract<BreakTheCodeAction, { type: 'ask_question' }>,
): BtcState {
  if (state.phase !== 'playing') reject('ตอนนี้ถามคำถามไม่ได้');
  if (state.currentPlayerId !== playerId) reject('ยังไม่ถึงตาของคุณ');
  if (!takingTurns(state.seats[playerId]!, state.playerCount)) reject('คุณเดาไปแล้ว');
  if (!state.faceUpQuestions.includes(action.questionId)) {
    reject('การ์ดคำถามนี้ไม่อยู่บนโต๊ะ');
  }
  const def = btcQuestionById(action.questionId);
  if (!def) reject('คำถามไม่ถูกต้อง');
  if (def.choices) {
    if (action.choice == null || !def.choices.includes(action.choice)) {
      reject(`ต้องเลือกเลข ${def.choices[0]} หรือ ${def.choices[1]}`);
    }
  } else if (action.choice != null) {
    reject('คำถามนี้ไม่ต้องเลือกเลข');
  }

  const asker = state.seats[playerId]!;
  const answers = respondentIds(state, playerId).map((rid) => {
    const seat = state.seats[rid]!;
    const answer = btcAnswerQuestion(
      tilesForRespondent(state, rid),
      action.questionId,
      action.choice,
    );
    return { playerId: rid, playerName: seat.name, answer };
  });

  const next = cloneState(state);
  next.history.push({
    id: next.nextHistoryId,
    askerId: playerId,
    askerName: asker.name,
    questionId: action.questionId,
    choice: action.choice,
    answers,
  });
  next.nextHistoryId += 1;

  // Discard permanently and refill from draw pile.
  const idx = next.faceUpQuestions.indexOf(action.questionId);
  next.faceUpQuestions.splice(idx, 1);
  if (next.questionDrawPile.length > 0) {
    next.faceUpQuestions.push(next.questionDrawPile.shift()!);
  }

  const answerSummary = answers.map((a) => `${a.playerName}: ${a.answer}`).join(' · ');
  next.lastEvent = `${asker.name} ถามคำถาม #${action.questionId}${
    action.choice != null ? ` (เลข ${action.choice})` : ''
  } — ${answerSummary}`;
  next.motion = motion(
    next,
    [{ kind: 'ask', playerId, questionId: action.questionId }],
    next.lastEvent,
  );
  next.motionSeq += 1;

  // No questions left → end (keep existing winners if any).
  if (next.faceUpQuestions.length === 0 && next.questionDrawPile.length === 0) {
    return endWithCurrentWinners(next, ' — การ์ดคำถามหมดแล้ว');
  }

  return advanceAfterAction(next);
}

function applyGuess(
  state: BtcState,
  playerId: string,
  action: Extract<BreakTheCodeAction, { type: 'submit_guess' }>,
): BtcState {
  const seat = state.seats[playerId];
  if (!seat) reject('ไม่พบผู้เล่น');

  if (state.phase === 'final_chance') {
    if (state.finalChancePlayerId !== playerId) reject('ไม่ใช่ตาเดาครั้งสุดท้ายของคุณ');
  } else if (state.phase === 'playing') {
    if (state.currentPlayerId !== playerId) reject('ยังไม่ถึงตาของคุณ');
    if (state.playerCount >= 3 && seat.guessStatus != null) reject('เดาได้เพียงครั้งเดียว');
  } else {
    reject('ตอนนี้เดาไม่ได้');
  }

  const validated = validateGuessTiles(action.tiles, state.tilesPerPlayer);
  if (typeof validated === 'string') reject(validated);

  const target = state.playerCount === 2 ? state.playerOrder.find((id) => id !== playerId)! : null;
  const targetTiles = state.playerCount === 2 ? state.seats[target!]!.tiles : state.centerTiles;

  const correct = tilesEqual(validated, targetTiles);
  const next = cloneState(state);

  if (state.playerCount === 2) {
    next.guessHistory.push({
      id: next.nextHistoryId,
      playerId,
      playerName: seat.name,
      correct,
      tiles: validated.map((t) => ({ ...t })),
    });
    next.nextHistoryId += 1;

    if (state.phase === 'final_chance') {
      if (correct) {
        return endGame(next, [state.playerOrder[0]!, state.playerOrder[1]!], 'เสมอกัน!');
      }
      const first = state.firstPlayerId;
      // First player already guessed correctly — they win.
      return endGame(next, [first], `${next.seats[first]!.name} ชนะ! (คู่แข่งเดาครั้งสุดท้ายพลาด)`);
    }

    if (!correct) {
      next.lastEvent = `${seat.name} เดาผิด`;
      next.motion = motion(next, [{ kind: 'guess_wrong', playerId }], next.lastEvent);
      next.motionSeq += 1;
      return advanceAfterAction(next);
    }

    // Correct guess
    const isFirstPlayer = playerId === state.firstPlayerId;
    if (!isFirstPlayer) {
      return endGame(next, [playerId], `${seat.name} ถอดรหัสสำเร็จ!`);
    }
    // First player correct → offer second player a final chance.
    const secondId = state.playerOrder.find((id) => id !== playerId)!;
    next.phase = 'final_chance';
    next.finalChancePlayerId = secondId;
    next.currentPlayerId = secondId;
    next.lastEvent = `${seat.name} เดาถูก! ${next.seats[secondId]!.name} มีโอกาสเดาครั้งสุดท้าย (หรือยอมแพ้)`;
    next.motion = motion(next, [{ kind: 'guess_correct', playerId }], next.lastEvent);
    next.motionSeq += 1;
    return next;
  }

  // 3–4 players
  next.guessHistory.push({
    id: next.nextHistoryId,
    playerId,
    playerName: seat.name,
    correct,
    // Do not broadcast guessed tiles (guesser has seen center privately).
  });
  next.nextHistoryId += 1;
  next.seats[playerId]!.guessStatus = correct ? 'correct' : 'incorrect';

  if (correct) {
    next.lastEvent = `${seat.name} ถอดรหัสศูนย์กลางสำเร็จ!`;
    next.motion = motion(next, [{ kind: 'guess_correct', playerId }], next.lastEvent);
    next.motionSeq += 1;

    if (!next.finalRound) {
      // First correct guess starts (or immediately ends) the equal-turns round.
      return advanceAfterAction(startFinalRound(next, playerId));
    }
    return advanceAfterAction(next);
  }

  next.lastEvent = `${seat.name} เดาผิด — ออกจากการเดาแล้ว แต่ยังตอบคำถามได้`;
  next.motion = motion(next, [{ kind: 'guess_wrong', playerId }], next.lastEvent);
  next.motionSeq += 1;

  // If everyone has guessed incorrectly, end.
  const stillCanGuess = next.playerOrder.some((id) => next.seats[id]!.guessStatus == null);
  if (!stillCanGuess) {
    const winners = next.playerOrder.filter((id) => next.seats[id]!.guessStatus === 'correct');
    return endGame(
      next,
      winners,
      winners.length > 0
        ? `ผู้ชนะร่วม: ${winners.map((id) => next.seats[id]!.name).join(', ')}`
        : 'ไม่มีผู้ชนะ — ทุกคนเดาผิด',
    );
  }

  return advanceAfterAction(next);
}

function applyDeclineFinalChance(state: BtcState, playerId: string): BtcState {
  if (state.phase !== 'final_chance') reject('ไม่ได้อยู่ในจังหวะเดาครั้งสุดท้าย');
  if (state.finalChancePlayerId !== playerId) reject('ไม่ใช่ตาของคุณ');
  const first = state.firstPlayerId;
  const next = cloneState(state);
  next.lastEvent = `${next.seats[playerId]!.name} ยอมแพ้โอกาสสุดท้าย`;
  next.motion = motion(next, [{ kind: 'decline', playerId }], next.lastEvent);
  next.motionSeq += 1;
  return endGame(next, [first], `${next.seats[first]!.name} ชนะ!`);
}

export function applyBreakTheCodeAction(
  state: BtcState,
  playerId: string,
  action: BreakTheCodeAction,
): BtcState {
  switch (action.type) {
    case 'ask_question':
      return applyAsk(state, playerId, action);
    case 'submit_guess':
      return applyGuess(state, playerId, action);
    case 'decline_final_chance':
      return applyDeclineFinalChance(state, playerId);
    default: {
      const _e: never = action;
      return _e;
    }
  }
}

export function awaitingBreakTheCodePlayerIds(state: BtcState): string[] {
  if (state.phase === 'game_over') return [];
  if (state.phase === 'final_chance' && state.finalChancePlayerId) {
    return [state.finalChancePlayerId];
  }
  if (state.currentPlayerId) return [state.currentPlayerId];
  return [];
}

export function toBreakTheCodePlayerView(
  state: BtcState,
  playerId: string,
): BreakTheCodePlayerView {
  const mySeat = state.seats[playerId];
  const isSeated = Boolean(mySeat);
  const awaiting = awaitingBreakTheCodePlayerIds(state);
  const canAct = isSeated && awaiting.includes(playerId);

  const hasGuessed = mySeat?.guessStatus != null;
  const showCenter =
    state.phase === 'game_over' || (state.playerCount >= 3 && isSeated && hasGuessed);

  const seats = state.playerOrder.map((id) => {
    const s = state.seats[id]!;
    return {
      id: s.id,
      name: s.name,
      tileCount: s.tiles.length,
      guessStatus: s.guessStatus,
      takingTurns: takingTurns(s, state.playerCount),
    };
  });

  // Strip guess tiles from 3–4p history for everyone (already omitted on push),
  // and never leak other players' tiles.
  const guessHistory = state.guessHistory.map((g) => {
    if (state.playerCount === 2) return g;
    return { id: g.id, playerId: g.playerId, playerName: g.playerName, correct: g.correct };
  });

  return {
    phase: state.phase,
    playerCount: state.playerCount,
    tilesPerPlayer: state.tilesPerPlayer,
    dealId: state.dealId,
    columns: btcColumnsForPlayerCount(state.playerCount),
    playerOrder: state.playerOrder,
    firstPlayerId: state.firstPlayerId,
    currentPlayerId: state.currentPlayerId,
    seats,
    faceUpQuestions: [...state.faceUpQuestions],
    drawPileCount: state.questionDrawPile.length,
    history: state.history,
    guessHistory,
    finalRound: state.finalRound,
    finalChancePlayerId: state.finalChancePlayerId,
    lastEvent: state.lastEvent,
    motion: state.motion,
    result: state.result,
    myPlayerId: playerId,
    myTiles: mySeat ? mySeat.tiles.map((t) => ({ ...t })) : [],
    centerTiles: showCenter ? state.centerTiles.map((t) => ({ ...t })) : null,
    revealedTiles: state.revealedTiles,
    revealedCenter: state.revealedCenter,
    unusedTiles:
      state.phase === 'game_over' && state.playerCount === 2
        ? state.unusedTiles.map((t) => ({ ...t }))
        : null,
    awaitingPlayerIds: awaiting,
    canAct,
    canAsk: canAct && state.phase === 'playing' && state.faceUpQuestions.length > 0,
    canGuess:
      canAct &&
      (state.phase === 'playing' || state.phase === 'final_chance') &&
      (state.playerCount === 2 || mySeat?.guessStatus == null),
    canDeclineFinalChance: canAct && state.phase === 'final_chance',
  };
}

/** Test helper: inject deterministic hands / center. */
export function createBreakTheCodeStateForTest(
  players: Player[],
  overrides: Partial<BtcState> & {
    hands?: Record<string, BtcTile[]>;
    center?: BtcTile[];
    faceUp?: number[];
    drawPile?: number[];
  } = {},
  random: () => number = () => 0.5,
): BtcState {
  const state = createBreakTheCodeState(players, random);
  const { hands, center, faceUp, drawPile, ...rest } = overrides;
  if (hands) {
    for (const [id, tiles] of Object.entries(hands)) {
      if (state.seats[id]) state.seats[id]!.tiles = btcSortTiles(tiles);
    }
  }
  if (center) state.centerTiles = btcSortTiles(center);
  if (faceUp) state.faceUpQuestions = [...faceUp];
  if (drawPile) state.questionDrawPile = [...drawPile];
  return { ...state, ...rest };
}
