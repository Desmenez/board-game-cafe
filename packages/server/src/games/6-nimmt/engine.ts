import {
  GAME_THUMBNAIL_BY_ID,
  SIX_NIMMT_HAND_SIZE,
  SIX_NIMMT_ID,
  SIX_NIMMT_MAX_PLAYERS,
  SIX_NIMMT_MIN_PLAYERS,
  SIX_NIMMT_ROW_COUNT,
  SIX_NIMMT_ROW_MAX_BEFORE_TAKE,
  SIX_NIMMT_TITLE,
  bullheadsForCards,
  createSixNimmtDeck,
  findSixNimmtTargetRow,
  parseSixNimmtLobbyOptions,
  shuffleSixNimmtDeck,
  sixNimmtDeckMax,
  type GameDefinition,
  type GameResult,
  type Player,
  type SixNimmtAction,
  type SixNimmtMotionMove,
  type SixNimmtPendingPlay,
  type SixNimmtPlayerSeat,
  type SixNimmtPlayerView,
  type SixNimmtPublicPlayer,
  type SixNimmtResolutionStep,
  type SixNimmtState,
} from 'shared';
import { GameActionRejectedError } from '../../game-action-rejected.js';

function reject(message: string): never {
  throw new GameActionRejectedError(message);
}

function cloneState(state: SixNimmtState): SixNimmtState {
  return structuredClone(state);
}

function pushMotion(state: SixNimmtState, moves: SixNimmtMotionMove[]): void {
  state.eventSeq += 1;
  state.motion = { seq: state.eventSeq, moves };
}

function sortAsc(nums: number[]): number[] {
  return [...nums].sort((a, b) => a - b);
}

function dealRound(state: SixNimmtState, random: () => number = Math.random): void {
  const n = state.playerOrder.length;
  const deckMax = sixNimmtDeckMax(n, state.deckMode);
  state.deckMax = deckMax;
  const deck = shuffleSixNimmtDeck(createSixNimmtDeck(deckMax), random);

  for (const id of state.playerOrder) {
    const seat = state.players[id]!;
    const hand = sortAsc(deck.splice(0, SIX_NIMMT_HAND_SIZE));
    seat.hand = hand;
    seat.selectedCard = null;
    seat.roundPenalty = 0;
    seat.roundBullPile = [];
  }

  const starters = sortAsc(deck.splice(0, SIX_NIMMT_ROW_COUNT));
  state.rows = starters.map((c) => [c]);
  state.leftoverDeck = deck;

  state.turnNo = 1;
  state.phase = 'select_card';
  state.pendingQueue = [];
  state.revealedPlays = null;
  state.choosingPlayerId = null;
  state.choosingCard = null;
  state.lastTurnResolution = [];
  state.resolutionSeq = 0;
  state.roundAcks = [];
  state.lastEvent = `รอบ ${state.roundNo} · เลือกการ์ด`;
}

function finishGame(state: SixNimmtState): void {
  state.phase = 'game_over';
  state.choosingPlayerId = null;
  state.choosingCard = null;
  state.pendingQueue = [];
  const scores = state.playerOrder.map((id) => ({
    id,
    penalty: state.players[id]!.totalPenalty,
    name: state.players[id]!.name,
  }));
  const best = Math.min(...scores.map((s) => s.penalty));
  const winners = scores.filter((s) => s.penalty === best).map((s) => s.id);
  const names = winners.map((id) => state.players[id]!.name).join(', ');
  const reason =
    winners.length > 1 ? `เสมอกันที่ ${best} หัววัว — ${names}` : `${names} ชนะด้วย ${best} หัววัว`;
  state.result = { winners, reason };
  state.lastEvent = `เกมจบ — ${reason}`;
}

function shouldEndGame(state: SixNimmtState): boolean {
  if (state.targetScore === 'single_round') return true;
  const target = state.targetScore;
  return state.playerOrder.some((id) => state.players[id]!.totalPenalty >= target);
}

function endRound(state: SixNimmtState): void {
  if (shouldEndGame(state)) {
    finishGame(state);
    return;
  }
  state.phase = 'round_end';
  state.roundAcks = [];
  state.revealedPlays = null;
  state.pendingQueue = [];
  state.choosingPlayerId = null;
  state.choosingCard = null;
  state.lastEvent = `จบรอบ ${state.roundNo} — กดรับทราบเพื่อเริ่มรอบถัดไป`;
}

function takeRowIntoPile(
  state: SixNimmtState,
  playerId: string,
  rowIndex: number,
): { takenCards: number[]; bullheadsGained: number } {
  const seat = state.players[playerId]!;
  const takenCards = [...(state.rows[rowIndex] ?? [])];
  const bullheadsGained = bullheadsForCards(takenCards);
  seat.roundBullPile.push(...takenCards);
  seat.roundPenalty += bullheadsGained;
  seat.totalPenalty += bullheadsGained;
  return { takenCards, bullheadsGained };
}

function recordStep(
  state: SixNimmtState,
  step: Omit<SixNimmtResolutionStep, 'seq'>,
): SixNimmtResolutionStep {
  state.resolutionSeq += 1;
  const full: SixNimmtResolutionStep = { seq: state.resolutionSeq, ...step };
  state.lastTurnResolution = [...state.lastTurnResolution, full];
  return full;
}

/** Place one card; may pause into choose_row. Returns true if paused. */
function resolveOneCard(state: SixNimmtState, play: SixNimmtPendingPlay): boolean {
  const { playerId, card } = play;
  const targetRow = findSixNimmtTargetRow(state.rows, card);

  if (targetRow === null) {
    state.phase = 'choose_row';
    state.choosingPlayerId = playerId;
    state.choosingCard = card;
    state.lastEvent = `${state.players[playerId]!.name} ต้องเลือกแถวสำหรับ ${card}`;
    return true;
  }

  const row = state.rows[targetRow]!;
  if (row.length >= SIX_NIMMT_ROW_MAX_BEFORE_TAKE) {
    const { takenCards, bullheadsGained } = takeRowIntoPile(state, playerId, targetRow);
    state.rows[targetRow] = [card];
    recordStep(state, {
      playerId,
      card,
      targetRow,
      tookRow: true,
      takenCards,
      bullheadsGained,
      wasLowCardChoice: false,
    });
    pushMotion(state, [
      { kind: 'take_row', playerId, rowIndex: targetRow, count: takenCards.length, card },
      { kind: 'place', playerId, card, rowIndex: targetRow },
    ]);
    state.lastEvent = `${state.players[playerId]!.name} วาง ${card} · เก็บแถว (+${bullheadsGained})`;
  } else {
    row.push(card);
    recordStep(state, {
      playerId,
      card,
      targetRow,
      tookRow: false,
      takenCards: [],
      bullheadsGained: 0,
      wasLowCardChoice: false,
    });
    pushMotion(state, [{ kind: 'place', playerId, card, rowIndex: targetRow }]);
    state.lastEvent = `${state.players[playerId]!.name} วาง ${card} ที่แถว ${targetRow + 1}`;
  }
  return false;
}

function afterTurnResolved(state: SixNimmtState): void {
  state.choosingPlayerId = null;
  state.choosingCard = null;
  state.pendingQueue = [];

  if (state.turnNo >= SIX_NIMMT_HAND_SIZE) {
    endRound(state);
    return;
  }

  state.turnNo += 1;
  state.phase = 'select_card';
  state.revealedPlays = null;
  for (const id of state.playerOrder) {
    state.players[id]!.selectedCard = null;
  }
  state.lastEvent = `ตา ${state.turnNo}/10 · เลือกการ์ด`;
}

/** Drain pendingQueue until empty or a choose_row pause. */
function continueResolution(state: SixNimmtState): void {
  while (state.pendingQueue.length > 0) {
    const play = state.pendingQueue.shift()!;
    const paused = resolveOneCard(state, play);
    if (paused) return;
  }
  afterTurnResolved(state);
}

function beginResolution(state: SixNimmtState): void {
  const plays: SixNimmtPendingPlay[] = [];
  for (const id of state.playerOrder) {
    const seat = state.players[id]!;
    const card = seat.selectedCard;
    if (card == null) reject('ยังเลือกการ์ดไม่ครบ');
    seat.hand = seat.hand.filter((c) => c !== card);
    seat.selectedCard = null;
    plays.push({ playerId: id, card });
  }

  plays.sort((a, b) => a.card - b.card);
  state.revealedPlays = plays;
  state.pendingQueue = [...plays];
  state.lastTurnResolution = [];
  state.resolutionSeq = 0;
  state.phase = 'select_card'; // briefly; continueResolution may switch to choose_row or next select
  pushMotion(
    state,
    plays.map((p) => ({ kind: 'reveal' as const, playerId: p.playerId, card: p.card })),
  );
  state.lastEvent = 'เปิดการ์ด — เรียงจากน้อยไปมาก';
  continueResolution(state);
}

function setup(
  players: Player[],
  options?: unknown,
  random: () => number = Math.random,
): SixNimmtState {
  if (players.length < SIX_NIMMT_MIN_PLAYERS || players.length > SIX_NIMMT_MAX_PLAYERS) {
    reject(`ต้องมีผู้เล่น ${SIX_NIMMT_MIN_PLAYERS}–${SIX_NIMMT_MAX_PLAYERS} คน`);
  }
  const lobby = parseSixNimmtLobbyOptions(options);
  const playerOrder = players.map((p) => p.id);
  const seats: Record<string, SixNimmtPlayerSeat> = {};
  for (const p of players) {
    seats[p.id] = {
      id: p.id,
      name: p.name,
      hand: [],
      selectedCard: null,
      roundPenalty: 0,
      totalPenalty: 0,
      roundBullPile: [],
    };
  }

  const state: SixNimmtState = {
    phase: 'select_card',
    playerOrder,
    players: seats,
    rows: [[], [], [], []],
    turnNo: 1,
    roundNo: 1,
    deckMode: lobby.deckMode,
    targetScore: lobby.targetScore,
    deckMax: sixNimmtDeckMax(players.length, lobby.deckMode),
    leftoverDeck: [],
    pendingQueue: [],
    revealedPlays: null,
    choosingPlayerId: null,
    choosingCard: null,
    lastTurnResolution: [],
    resolutionSeq: 0,
    roundAcks: [],
    result: null,
    lastEvent: '',
    eventSeq: 0,
    motion: null,
  };
  dealRound(state, random);
  return state;
}

function onAction(state: SixNimmtState, playerId: string, action: SixNimmtAction): SixNimmtState {
  const next = cloneState(state);
  const seat = next.players[playerId];
  if (!seat) reject('ไม่พบผู้เล่น');

  if (next.phase === 'game_over') reject('เกมจบแล้ว');

  if (next.phase === 'round_end') {
    if (action.type !== 'ack_round') reject('รอสรุปรอบ');
    if (next.roundAcks.includes(playerId)) reject('รับทราบแล้ว');
    next.roundAcks = [...next.roundAcks, playerId];
    next.lastEvent = `${seat.name} รับทราบแล้ว (${next.roundAcks.length}/${next.playerOrder.length})`;
    if (next.roundAcks.length >= next.playerOrder.length) {
      next.roundNo += 1;
      dealRound(next);
    }
    return next;
  }

  if (next.phase === 'choose_row') {
    if (action.type !== 'choose_row') reject('ต้องเลือกแถว');
    if (playerId !== next.choosingPlayerId) reject('ยังไม่ถึงตาคุณเลือกแถว');
    if (next.choosingCard == null) reject('ไม่พบการ์ดที่ต้องวาง');
    const card = next.choosingCard;
    const rowIndex = action.rowIndex;
    if (rowIndex < 0 || rowIndex > 3) reject('แถวไม่ถูกต้อง');

    const { takenCards, bullheadsGained } = takeRowIntoPile(next, playerId, rowIndex);
    next.rows[rowIndex] = [card];
    recordStep(next, {
      playerId,
      card,
      targetRow: rowIndex,
      tookRow: true,
      takenCards,
      bullheadsGained,
      wasLowCardChoice: true,
    });
    pushMotion(next, [
      { kind: 'take_row', playerId, rowIndex, count: takenCards.length, card },
      { kind: 'place', playerId, card, rowIndex },
    ]);
    next.choosingPlayerId = null;
    next.choosingCard = null;
    next.phase = 'select_card'; // will be overwritten by continueResolution / afterTurn
    next.lastEvent = `${seat.name} เลือกแถว ${rowIndex + 1} สำหรับ ${card} (+${bullheadsGained})`;
    continueResolution(next);
    return next;
  }

  // select_card
  if (next.phase !== 'select_card') reject('ยังเลือกการ์ดไม่ได้');
  if (next.pendingQueue.length > 0 || next.choosingPlayerId) {
    reject('กำลังวางการ์ดอยู่');
  }

  if (action.type !== 'select_card') reject('ต้องเลือกการ์ด');
  const card = action.card;
  if (!Number.isInteger(card) || !seat.hand.includes(card)) reject('การ์ดไม่อยู่ในมือ');

  // Allow changing selection until everyone has locked
  seat.selectedCard = card;
  next.lastEvent = `${seat.name} เลือกการ์ดแล้ว`;

  const allSelected = next.playerOrder.every((id) => next.players[id]!.selectedCard != null);
  if (allSelected) {
    beginResolution(next);
  }
  return next;
}

function toPublicPlayer(seat: SixNimmtPlayerSeat): SixNimmtPublicPlayer {
  return {
    id: seat.id,
    name: seat.name,
    handCount: seat.hand.length,
    hasSelected: seat.selectedCard != null,
    roundPenalty: seat.roundPenalty,
    totalPenalty: seat.totalPenalty,
    roundBullPileCount: seat.roundBullPile.length,
  };
}

function getPlayerView(state: SixNimmtState, playerId: string): SixNimmtPlayerView {
  const me = state.players[playerId];
  if (!me) {
    // Shouldn't happen; return empty-ish view
    return {
      phase: state.phase,
      myId: playerId,
      canAct: false,
      playerOrder: state.playerOrder,
      players: state.playerOrder.map((id) => toPublicPlayer(state.players[id]!)),
      rows: state.rows,
      turnNo: state.turnNo,
      roundNo: state.roundNo,
      deckMode: state.deckMode,
      targetScore: state.targetScore,
      deckMax: state.deckMax,
      hand: [],
      mySelectedCard: null,
      revealedPlays: state.revealedPlays,
      pendingQueue: state.pendingQueue,
      choosingPlayerId: state.choosingPlayerId,
      choosingCard: state.choosingCard,
      lastTurnResolution: state.lastTurnResolution,
      roundAcks: state.roundAcks,
      result: state.result,
      lastEvent: state.lastEvent,
      eventSeq: state.eventSeq,
      motion: state.motion,
      myRoundBullPile: [],
    };
  }

  const canAct =
    (state.phase === 'select_card' &&
      state.pendingQueue.length === 0 &&
      state.choosingPlayerId == null) ||
    (state.phase === 'choose_row' && state.choosingPlayerId === playerId) ||
    (state.phase === 'round_end' && !state.roundAcks.includes(playerId));

  return {
    phase: state.phase,
    myId: playerId,
    canAct,
    playerOrder: state.playerOrder,
    players: state.playerOrder.map((id) => toPublicPlayer(state.players[id]!)),
    rows: state.rows.map((r) => [...r]),
    turnNo: state.turnNo,
    roundNo: state.roundNo,
    deckMode: state.deckMode,
    targetScore: state.targetScore,
    deckMax: state.deckMax,
    hand: [...me.hand],
    mySelectedCard: state.phase === 'select_card' ? me.selectedCard : null,
    revealedPlays: state.revealedPlays ? state.revealedPlays.map((p) => ({ ...p })) : null,
    pendingQueue: state.pendingQueue.map((p) => ({ ...p })),
    choosingPlayerId: state.choosingPlayerId,
    choosingCard: state.choosingCard,
    lastTurnResolution: state.lastTurnResolution.map((s) => ({
      ...s,
      takenCards: [...s.takenCards],
    })),
    roundAcks: [...state.roundAcks],
    result: state.result,
    lastEvent: state.lastEvent,
    eventSeq: state.eventSeq,
    motion: state.motion,
    myRoundBullPile: [...me.roundBullPile],
  };
}

function getAwaitingPlayerIds(state: SixNimmtState): string[] {
  if (state.phase === 'game_over') return [];
  if (state.phase === 'round_end') {
    return state.playerOrder.filter((id) => !state.roundAcks.includes(id));
  }
  if (state.phase === 'choose_row' && state.choosingPlayerId) {
    return [state.choosingPlayerId];
  }
  if (state.phase === 'select_card') {
    if (state.pendingQueue.length > 0 || state.choosingPlayerId) return [];
    return state.playerOrder.filter((id) => state.players[id]!.selectedCard == null);
  }
  return [];
}

function isGameOver(state: SixNimmtState): GameResult | null {
  return state.phase === 'game_over' ? state.result : null;
}

export const sixNimmtGame: GameDefinition<SixNimmtState, SixNimmtAction> = {
  id: SIX_NIMMT_ID,
  name: SIX_NIMMT_TITLE,
  description:
    'เลือกการ์ดพร้อมกัน วางเรียงจากน้อยไปมาก — อย่าให้เป็นใบที่ 6 ในแถว! ผู้ที่ได้หัววัวน้อยที่สุดชนะ',
  minPlayers: SIX_NIMMT_MIN_PLAYERS,
  maxPlayers: SIX_NIMMT_MAX_PLAYERS,
  thumbnail:
    GAME_THUMBNAIL_BY_ID[SIX_NIMMT_ID] ??
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1797734609/board-game-cafe/6-nimmt/cover',
  setup,
  onAction,
  getPlayerView,
  getAwaitingPlayerIds,
  isGameOver,
};

/** Test helper: deal with a fixed RNG. */
export function setupSixNimmtForTest(
  players: Player[],
  options?: unknown,
  random: () => number = Math.random,
): SixNimmtState {
  return setup(players, options, random);
}
