import {
  GAME_THUMBNAIL_BY_ID,
  UP_OR_DOWN_DISPLAY_SIZE,
  UP_OR_DOWN_HAND_SIZE,
  UP_OR_DOWN_ID,
  UP_OR_DOWN_MAX_COLUMNS,
  UP_OR_DOWN_MAX_PLAYERS,
  UP_OR_DOWN_MIN_PLAYERS,
  UP_OR_DOWN_TITLE,
  buildUpOrDownPlayerScore,
  canAppendToColumn,
  canStartNewColumn,
  createUpOrDownDeck,
  displayNeighborIndices,
  hasLegalPlacementWithoutDiscard,
  insertIntoDisplay,
  parseUpOrDownLobbyOptions,
  scoreUpOrDownSeat,
  shuffleUpOrDownDeck,
  upOrDownDeckMax,
  type GameDefinition,
  type GameResult,
  type Player,
  type UpOrDownAction,
  type UpOrDownMotionMove,
  type UpOrDownPlayerSeat,
  type UpOrDownPlayerView,
  type UpOrDownPublicPlayer,
  type UpOrDownState,
} from 'shared';
import { GameActionRejectedError } from '../../game-action-rejected.js';

const reject = (message: string): never => {
  throw new GameActionRejectedError(message);
};

function cloneState(state: UpOrDownState): UpOrDownState {
  return structuredClone(state);
}

function pushMotion(state: UpOrDownState, moves: UpOrDownMotionMove[]): void {
  state.eventSeq += 1;
  state.motion = { seq: state.eventSeq, moves };
}

function shufflePlayerOrder(ids: readonly string[]): string[] {
  const a = [...ids];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

function allHandsEmpty(state: UpOrDownState): boolean {
  return state.playerOrder.every((id) => (state.players[id]?.hand.length ?? 0) === 0);
}

function pilesEmpty(state: UpOrDownState): boolean {
  return state.faceDownPile.length === 0 && state.faceUpPile.length === 0;
}

function finishGame(state: UpOrDownState): void {
  state.phase = 'game_over';
  state.turnStep = 'play';
  state.justPlayedIndex = null;
  state.pendingCard = null;
  const scores = state.playerOrder.map((id) => buildUpOrDownPlayerScore(state.players[id]!));
  state.finalScores = scores;
  const best = Math.max(...scores.map((s) => s.total));
  const winners = scores.filter((s) => s.total === best).map((s) => s.playerId);
  const names = winners.map((id) => state.players[id]!.name).join(', ');
  const reason =
    winners.length > 1 ? `เสมอกันที่ ${best} แต้ม — ${names}` : `${names} ชนะด้วย ${best} แต้ม`;
  state.result = { winners, reason };
  state.lastEvent = `เกมจบ — ${reason}`;
  // Do not bump eventSeq here — the action that ended the game already pushed motion.
}

/** Advance to next player who still has cards (or anyone if finishing). Skip draw if piles empty. */
function advanceTurn(state: UpOrDownState): void {
  if (allHandsEmpty(state)) {
    finishGame(state);
    return;
  }

  const order = state.playerOrder;
  const start = order.indexOf(state.currentPlayerId);
  for (let step = 1; step <= order.length; step += 1) {
    const nextId = order[(start + step) % order.length]!;
    if ((state.players[nextId]?.hand.length ?? 0) > 0) {
      state.currentPlayerId = nextId;
      state.turnStep = 'play';
      state.justPlayedIndex = null;
      state.pendingCard = null;
      return;
    }
  }
  // No one has cards left
  finishGame(state);
}

function afterPlace(state: UpOrDownState): void {
  state.pendingCard = null;
  if (pilesEmpty(state)) {
    // Skip draw — check end / next turn
    if (allHandsEmpty(state)) {
      finishGame(state);
      return;
    }
    advanceTurn(state);
    return;
  }
  state.turnStep = 'draw';
  state.justPlayedIndex = null;
}

function setup(players: Player[], options?: unknown): UpOrDownState {
  const n = players.length;
  if (n < UP_OR_DOWN_MIN_PLAYERS || n > UP_OR_DOWN_MAX_PLAYERS) {
    throw new Error(`Up or Down? เล่นได้ ${UP_OR_DOWN_MIN_PLAYERS}–${UP_OR_DOWN_MAX_PLAYERS} คน`);
  }

  const lobby = parseUpOrDownLobbyOptions(options);
  const deckMax = upOrDownDeckMax(n, lobby.gameLength);
  const deck = shuffleUpOrDownDeck(createUpOrDownDeck(deckMax));

  const playerOrder = shufflePlayerOrder(players.map((p) => p.id));
  const seats: Record<string, UpOrDownPlayerSeat> = {};
  for (const p of players) {
    seats[p.id] = {
      id: p.id,
      name: p.name,
      hand: [],
      columns: [],
      discard: [],
    };
  }

  // Deal 3 to each hand
  for (const id of playerOrder) {
    seats[id]!.hand = deck.splice(0, UP_OR_DOWN_HAND_SIZE);
  }

  // 6 face-up display, sorted ascending
  const displayRaw = deck.splice(0, UP_OR_DOWN_DISPLAY_SIZE);
  const display = [...displayRaw].sort((a, b) => a - b);

  // Split remaining into 2 roughly equal piles
  const remaining = deck.length;
  const faceDownCount = Math.ceil(remaining / 2);
  const faceDownPile = deck.splice(0, faceDownCount);
  const faceUpPile = deck; // remainder; top = last

  const starterId = playerOrder[0]!;
  return {
    phase: 'playing',
    gameLength: lobby.gameLength,
    deckMax,
    playerOrder,
    players: seats,
    currentPlayerId: starterId,
    turnStep: 'play',
    display,
    justPlayedIndex: null,
    pendingCard: null,
    faceDownPile,
    faceUpPile,
    lastEvent: `${seats[starterId]!.name} เริ่มก่อน`,
    result: null,
    eventSeq: 0,
    finalScores: null,
  };
}

function handlePlayCard(state: UpOrDownState, playerId: string, card: number): UpOrDownState {
  if (state.phase !== 'playing') reject('เกมจบแล้ว');
  if (state.currentPlayerId !== playerId) reject('ยังไม่ถึงตาคุณ');
  if (state.turnStep !== 'play') reject('ยังไม่ถึงขั้นเล่นการ์ด');

  const next = cloneState(state);
  const seat = next.players[playerId]!;
  const handIdx = seat.hand.indexOf(card);
  if (handIdx < 0) reject('ไม่พบการ์ดในมือ');
  if (next.display.includes(card)) reject('การ์ดนี้อยู่ในวงแสดงแล้ว');

  seat.hand.splice(handIdx, 1);
  const inserted = insertIntoDisplay(next.display, card);
  next.display = inserted.display;
  next.justPlayedIndex = inserted.index;
  next.turnStep = 'take';
  next.lastEvent = `${seat.name} เล่น ${card} ลงวงแสดง`;
  pushMotion(next, [{ kind: 'play', playerId, card }]);
  return next;
}

function handleTakeNeighbor(
  state: UpOrDownState,
  playerId: string,
  displayIndex: number,
): UpOrDownState {
  if (state.phase !== 'playing') reject('เกมจบแล้ว');
  if (state.currentPlayerId !== playerId) reject('ยังไม่ถึงตาคุณ');
  if (state.turnStep !== 'take') reject('ยังไม่ถึงขั้นเลือกการ์ดข้างเคียง');
  if (state.justPlayedIndex == null) reject('ไม่มีใบที่เพิ่งเล่น');
  const playedIndex = state.justPlayedIndex as number;

  const len = state.display.length;
  if (displayIndex < 0 || displayIndex >= len) reject('ตำแหน่งไม่ถูกต้อง');
  const [a, b] = displayNeighborIndices(playedIndex, len);
  if (displayIndex !== a && displayIndex !== b) reject('เลือกได้เฉพาะใบข้างเคียง');

  const next = cloneState(state);
  const seat = next.players[playerId]!;
  const taken = next.display.splice(displayIndex, 1)[0]!;
  // Adjust justPlayedIndex if needed (display shrinks)
  next.justPlayedIndex = null;
  next.pendingCard = taken;
  next.turnStep = 'place';
  next.lastEvent = `${seat.name} เก็บ ${taken} จากวงแสดง`;
  pushMotion(next, [{ kind: 'take', playerId, card: taken }]);
  return next;
}

function handleStartColumn(state: UpOrDownState, playerId: string): UpOrDownState {
  if (state.phase !== 'playing') reject('เกมจบแล้ว');
  if (state.currentPlayerId !== playerId) reject('ยังไม่ถึงตาคุณ');
  if (state.turnStep !== 'place') reject('ยังไม่ถึงขั้นวางการ์ด');
  if (state.pendingCard == null) reject('ไม่มีใบที่จะวาง');

  const next = cloneState(state);
  const seat = next.players[playerId]!;
  if (!canStartNewColumn(seat.columns)) reject('มีครบ 3 คอลัมน์แล้ว — ทิ้งคอลัมน์ก่อนหรือต่อท้าย');

  const card = next.pendingCard!;
  seat.columns.push({ cards: [card], direction: null });
  next.lastEvent = `${seat.name} เปิดคอลัมน์ใหม่ด้วย ${card}`;
  pushMotion(next, [{ kind: 'place', playerId, card }]);
  afterPlace(next);
  return next;
}

function handlePlaceColumn(
  state: UpOrDownState,
  playerId: string,
  columnIndex: number,
): UpOrDownState {
  if (state.phase !== 'playing') reject('เกมจบแล้ว');
  if (state.currentPlayerId !== playerId) reject('ยังไม่ถึงตาคุณ');
  if (state.turnStep !== 'place') reject('ยังไม่ถึงขั้นวางการ์ด');
  if (state.pendingCard == null) reject('ไม่มีใบที่จะวาง');

  const next = cloneState(state);
  const seat = next.players[playerId]!;
  const col = seat.columns[columnIndex];
  if (!col) reject('ไม่พบคอลัมน์');

  const card = next.pendingCard!;
  const check = canAppendToColumn(col, card);
  if (!check.ok) {
    reject(check.reason);
  }
  const lockedDirection = check.ok ? check.nextDirection : null;

  col.cards.push(card);
  if (col.cards.length === 2 && lockedDirection) {
    col.direction = lockedDirection;
  }
  const dirLabel =
    col.direction === 'ascending' ? 'ขึ้น ↑' : col.direction === 'descending' ? 'ลง ↓' : '';
  next.lastEvent = `${seat.name} วาง ${card}${dirLabel ? ` (${dirLabel})` : ''}`;
  pushMotion(next, [{ kind: 'place', playerId, card }]);
  afterPlace(next);
  return next;
}

function handleDiscardColumn(
  state: UpOrDownState,
  playerId: string,
  columnIndex: number,
): UpOrDownState {
  if (state.phase !== 'playing') reject('เกมจบแล้ว');
  if (state.currentPlayerId !== playerId) reject('ยังไม่ถึงตาคุณ');
  if (state.turnStep !== 'place') reject('ยังไม่ถึงขั้นวางการ์ด');
  if (state.pendingCard == null) reject('ไม่มีใบที่จะวาง');

  const next = cloneState(state);
  const seat = next.players[playerId]!;
  if (columnIndex < 0 || columnIndex >= seat.columns.length) reject('ไม่พบคอลัมน์');

  const [removed] = seat.columns.splice(columnIndex, 1);
  const discarded = removed!.cards;
  seat.discard.push(...discarded);

  const card = next.pendingCard!;
  seat.columns.push({ cards: [card], direction: null });
  next.lastEvent = `${seat.name} ทิ้งคอลัมน์ ${discarded.length} ใบ แล้วเปิดคอลัมน์ใหม่ด้วย ${card}`;
  pushMotion(next, [
    { kind: 'discard', playerId, count: discarded.length, card },
    { kind: 'place', playerId, card },
  ]);
  afterPlace(next);
  return next;
}

function handleDrawFaceDown(state: UpOrDownState, playerId: string): UpOrDownState {
  if (state.phase !== 'playing') reject('เกมจบแล้ว');
  if (state.currentPlayerId !== playerId) reject('ยังไม่ถึงตาคุณ');
  if (state.turnStep !== 'draw') reject('ยังไม่ถึงขั้นจั่ว');
  if (state.faceDownPile.length === 0) reject('กองคว่ำหมดแล้ว');

  const next = cloneState(state);
  const seat = next.players[playerId]!;
  const card = next.faceDownPile.pop()!;
  seat.hand.push(card);
  next.lastEvent = `${seat.name} จั่วจากกองคว่ำ`;
  pushMotion(next, [{ kind: 'draw', playerId, faceDown: true }]);
  advanceTurn(next);
  return next;
}

function handleDrawFaceUp(state: UpOrDownState, playerId: string): UpOrDownState {
  if (state.phase !== 'playing') reject('เกมจบแล้ว');
  if (state.currentPlayerId !== playerId) reject('ยังไม่ถึงตาคุณ');
  if (state.turnStep !== 'draw') reject('ยังไม่ถึงขั้นจั่ว');
  if (state.faceUpPile.length === 0) reject('กองหงายหมดแล้ว');

  const next = cloneState(state);
  const seat = next.players[playerId]!;
  const card = next.faceUpPile.pop()!;
  seat.hand.push(card);
  next.lastEvent = `${seat.name} จั่ว ${card} จากกองหงาย`;
  pushMotion(next, [{ kind: 'draw', playerId, card, faceDown: false }]);
  advanceTurn(next);
  return next;
}

function onAction(state: UpOrDownState, playerId: string, action: UpOrDownAction): UpOrDownState {
  if (state.phase === 'game_over') reject('เกมจบแล้ว');

  switch (action.type) {
    case 'play-card':
      return handlePlayCard(state, playerId, action.card);
    case 'take-neighbor':
      return handleTakeNeighbor(state, playerId, action.displayIndex);
    case 'place-column':
      return handlePlaceColumn(state, playerId, action.columnIndex);
    case 'start-column':
      return handleStartColumn(state, playerId);
    case 'discard-column':
      return handleDiscardColumn(state, playerId, action.columnIndex);
    case 'draw-face-down':
      return handleDrawFaceDown(state, playerId);
    case 'draw-face-up':
      return handleDrawFaceUp(state, playerId);
    default: {
      const _exhaustive: never = action;
      void _exhaustive;
      return reject('action ไม่รู้จัก');
    }
  }
}

function toPublicPlayer(seat: UpOrDownPlayerSeat): UpOrDownPublicPlayer {
  const scored = scoreUpOrDownSeat(seat.columns, seat.discard.length);
  return {
    id: seat.id,
    name: seat.name,
    handCount: seat.hand.length,
    columns: seat.columns,
    discardCount: seat.discard.length,
    projectedScore: scored.total,
  };
}

function getPlayerView(state: UpOrDownState, playerId: string): UpOrDownPlayerView {
  const mySeat = state.players[playerId];
  const isCurrent = state.currentPlayerId === playerId && state.phase === 'playing';

  let legalNeighborIndices: number[] = [];
  if (isCurrent && state.turnStep === 'take' && state.justPlayedIndex != null) {
    const [a, b] = displayNeighborIndices(state.justPlayedIndex, state.display.length);
    legalNeighborIndices = a === b ? [a] : [a, b];
  }

  let legalColumnIndices: number[] = [];
  let canStart = false;
  let mustDiscard = false;
  if (isCurrent && state.turnStep === 'place' && state.pendingCard != null && mySeat) {
    const card = state.pendingCard;
    canStart = canStartNewColumn(mySeat.columns);
    legalColumnIndices = mySeat.columns
      .map((col, i) => (canAppendToColumn(col, card).ok ? i : -1))
      .filter((i) => i >= 0);
    mustDiscard =
      !canStart &&
      legalColumnIndices.length === 0 &&
      mySeat.columns.length >= UP_OR_DOWN_MAX_COLUMNS;
    // Soft-check consistency with helper
    void hasLegalPlacementWithoutDiscard;
  }

  return {
    phase: state.phase,
    gameLength: state.gameLength,
    deckMax: state.deckMax,
    playerOrder: state.playerOrder,
    players: state.playerOrder.map((id) => toPublicPlayer(state.players[id]!)),
    currentPlayerId: state.currentPlayerId,
    turnStep: state.turnStep,
    myId: playerId,
    canAct: isCurrent,
    myHand: mySeat ? [...mySeat.hand].sort((a, b) => a - b) : [],
    display: [...state.display],
    justPlayedIndex: state.justPlayedIndex,
    legalNeighborIndices,
    pendingCard: state.pendingCard,
    faceDownCount: state.faceDownPile.length,
    faceUpCount: state.faceUpPile.length,
    faceUpTopCard:
      state.faceUpPile.length > 0 ? state.faceUpPile[state.faceUpPile.length - 1]! : null,
    legalColumnIndices,
    canStartNewColumn: canStart,
    mustDiscardColumn: mustDiscard,
    lastEvent: state.lastEvent,
    result: state.result,
    motion: state.motion,
    finalScores: state.finalScores,
  };
}

function getAwaitingPlayerIds(state: UpOrDownState): string[] {
  if (state.phase === 'game_over') return [];
  return [state.currentPlayerId];
}

function isGameOver(state: UpOrDownState): GameResult | null {
  return state.phase === 'game_over' ? state.result : null;
}

export const upOrDownGame: GameDefinition<UpOrDownState, UpOrDownAction> = {
  id: UP_OR_DOWN_ID,
  name: UP_OR_DOWN_TITLE,
  description: 'เรียงการ์ดขึ้นหรือลงในคอลัมน์ สีซ้ำได้แต้ม — เลือกใบข้างเคียงจากวงแสดงแล้วจั่วต่อ',
  minPlayers: UP_OR_DOWN_MIN_PLAYERS,
  maxPlayers: UP_OR_DOWN_MAX_PLAYERS,
  thumbnail:
    GAME_THUMBNAIL_BY_ID[UP_OR_DOWN_ID] ??
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1797595474/board-game-cafe/up-or-down/cover',
  setup,
  onAction,
  getPlayerView,
  getAwaitingPlayerIds,
  isGameOver,
};
