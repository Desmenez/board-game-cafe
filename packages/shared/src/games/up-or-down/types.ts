import type { GameResult } from '../../platform/game.js';

// ============================================================
// Identity
// ============================================================

export const UP_OR_DOWN_ID = 'up-or-down';
export const UP_OR_DOWN_TITLE = 'Up or Down?';
export const UP_OR_DOWN_ACHIEVEMENT_TITLE = 'เซียนลิฟต์ขึ้นลง';

export const UP_OR_DOWN_MIN_PLAYERS = 2;
export const UP_OR_DOWN_MAX_PLAYERS = 6;
export const UP_OR_DOWN_HAND_SIZE = 3;
export const UP_OR_DOWN_DISPLAY_SIZE = 6;
export const UP_OR_DOWN_MAX_COLUMNS = 3;
export const UP_OR_DOWN_MAX_CARD = 126;

// ============================================================
// Colors — index = (n - 1) % 6
// ============================================================

export const UP_OR_DOWN_COLORS = ['gold', 'ruby', 'blue', 'pink', 'purple', 'teal'] as const;

export type UpOrDownColor = (typeof UP_OR_DOWN_COLORS)[number];

export const UP_OR_DOWN_COLOR_HEX: Record<UpOrDownColor, string> = {
  gold: '#e4ac23',
  ruby: '#b01e38',
  blue: '#166cb6',
  pink: '#f5bda9',
  purple: '#503952',
  teal: '#4bbc90',
};

export const UP_OR_DOWN_COLOR_LABEL_TH: Record<UpOrDownColor, string> = {
  gold: 'ทอง',
  ruby: 'แดงทับทิม',
  blue: 'น้ำเงิน',
  pink: 'ชมพู',
  purple: 'ม่วง',
  teal: 'เขียวมิ้นต์',
};

export function upOrDownColorOf(n: number): UpOrDownColor {
  return UP_OR_DOWN_COLORS[(n - 1) % 6]!;
}

// ============================================================
// Deck range by player count & length
// ============================================================

export type UpOrDownGameLength = 'full' | 'short';

/** Max card number included in the deck (inclusive). Always a multiple of 6. */
export function upOrDownDeckMax(playerCount: number, length: UpOrDownGameLength): number {
  if (length === 'short') {
    if (playerCount <= 2) return 42;
    if (playerCount === 3) return 60;
    if (playerCount === 4) return 78;
    return 96; // 5–6
  }
  if (playerCount <= 2) return 54;
  if (playerCount === 3) return 78;
  if (playerCount === 4) return 102;
  return 126; // 5–6
}

export function createUpOrDownDeck(maxCard: number): number[] {
  const deck: number[] = [];
  for (let n = 1; n <= maxCard; n += 1) deck.push(n);
  return deck;
}

export function shuffleUpOrDownDeck(
  deck: readonly number[],
  random: () => number = Math.random,
): number[] {
  const a = [...deck];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

// ============================================================
// Lobby options
// ============================================================

export interface UpOrDownLobbyOptions {
  gameLength: UpOrDownGameLength;
}

export function defaultUpOrDownLobbyOptions(): UpOrDownLobbyOptions {
  return { gameLength: 'full' };
}

export function parseUpOrDownLobbyOptions(raw: unknown): UpOrDownLobbyOptions {
  const defaults = defaultUpOrDownLobbyOptions();
  if (!raw || typeof raw !== 'object') return defaults;
  const o = raw as Record<string, unknown>;
  if (o.gameLength === 'full' || o.gameLength === 'short') {
    return { gameLength: o.gameLength };
  }
  return defaults;
}

// ============================================================
// Columns & scoring
// ============================================================

export type UpOrDownColumnDirection = 'ascending' | 'descending';

export interface UpOrDownColumn {
  cards: number[];
  /** Locked once the 2nd card is placed; null while 0–1 cards. */
  direction: UpOrDownColumnDirection | null;
}

export function emptyUpOrDownColumns(): UpOrDownColumn[] {
  return [];
}

export function mostFrequentColorCount(cards: readonly number[]): number {
  if (cards.length === 0) return 0;
  const counts: Record<string, number> = {};
  let best = 0;
  for (const n of cards) {
    const c = upOrDownColorOf(n);
    counts[c] = (counts[c] ?? 0) + 1;
    if (counts[c]! > best) best = counts[c]!;
  }
  return best;
}

/** Column score = cardCount × mostFrequentColorCount. */
export function scoreUpOrDownColumn(column: UpOrDownColumn): number {
  const n = column.cards.length;
  if (n === 0) return 0;
  return n * mostFrequentColorCount(column.cards);
}

export function scoreUpOrDownSeat(
  columns: readonly UpOrDownColumn[],
  discardCount: number,
): { columnScores: number[]; discardScore: number; total: number } {
  const columnScores = columns.map(scoreUpOrDownColumn);
  const discardScore = discardCount;
  const total = columnScores.reduce((s, x) => s + x, 0) + discardScore;
  return { columnScores, discardScore, total };
}

/**
 * Whether `card` can be appended to `column`.
 * - Empty / would-be new column: always ok (caller decides start-new separately).
 * - 1 card: 2nd must differ to lock direction (strict > or <).
 * - 2+ cards: must follow locked direction strictly.
 */
export function canAppendToColumn(
  column: UpOrDownColumn,
  card: number,
): { ok: true; nextDirection: UpOrDownColumnDirection } | { ok: false; reason: string } {
  if (column.cards.length === 0) {
    return { ok: true, nextDirection: 'ascending' }; // unused until 2nd
  }
  const last = column.cards[column.cards.length - 1]!;
  if (column.cards.length === 1) {
    if (card === last) return { ok: false, reason: 'ตัวเลขซ้ำไม่ได้' };
    if (card > last) return { ok: true, nextDirection: 'ascending' };
    return { ok: true, nextDirection: 'descending' };
  }
  const dir = column.direction;
  if (!dir) return { ok: false, reason: 'คอลัมน์ยังไม่ล็อกทิศทาง' };
  if (dir === 'ascending') {
    if (card > last) return { ok: true, nextDirection: 'ascending' };
    return { ok: false, reason: 'ต้องสูงกว่าใบล่าสุด (ขึ้น ↑)' };
  }
  if (card < last) return { ok: true, nextDirection: 'descending' };
  return { ok: false, reason: 'ต้องต่ำกว่าใบล่าสุด (ลง ↓)' };
}

/** Preview direction lock if appending as 2nd card (null if not a 1-card column). */
export function previewColumnLock(
  column: UpOrDownColumn,
  card: number,
): UpOrDownColumnDirection | null {
  if (column.cards.length !== 1) return column.direction;
  const first = column.cards[0]!;
  if (card === first) return null;
  return card > first ? 'ascending' : 'descending';
}

export function canStartNewColumn(columns: readonly UpOrDownColumn[]): boolean {
  return columns.length < UP_OR_DOWN_MAX_COLUMNS;
}

/** True if the taken card can be placed somewhere without discarding a column. */
export function hasLegalPlacementWithoutDiscard(
  columns: readonly UpOrDownColumn[],
  card: number,
): boolean {
  if (canStartNewColumn(columns)) return true;
  return columns.some((col) => canAppendToColumn(col, card).ok);
}

// ============================================================
// Display circle helpers
// ============================================================

/** Insert card into ascending display; returns new display + index of inserted card. */
export function insertIntoDisplay(
  display: readonly number[],
  card: number,
): { display: number[]; index: number } {
  const next = [...display];
  let index = next.findIndex((n) => n > card);
  if (index < 0) index = next.length;
  next.splice(index, 0, card);
  return { display: next, index };
}

/** Circular neighbor indices of `index` in an array of length `len`. */
export function displayNeighborIndices(index: number, len: number): [number, number] {
  if (len < 2) return [index, index];
  const cw = (index + 1) % len;
  const ccw = (index - 1 + len) % len;
  return [ccw, cw];
}

// ============================================================
// State / actions / view
// ============================================================

export type UpOrDownPhase = 'playing' | 'game_over';
export type UpOrDownTurnStep = 'play' | 'take' | 'place' | 'draw';

export type UpOrDownAction =
  | { type: 'play-card'; card: number }
  | { type: 'take-neighbor'; displayIndex: number }
  | { type: 'place-column'; columnIndex: number }
  | { type: 'start-column' }
  | { type: 'discard-column'; columnIndex: number }
  | { type: 'draw-face-down' }
  | { type: 'draw-face-up' };

export interface UpOrDownPlayerSeat {
  id: string;
  name: string;
  hand: number[];
  columns: UpOrDownColumn[];
  /** Face-down personal discard (scoring +1 each). */
  discard: number[];
}

export interface UpOrDownColumnBreakdown {
  cards: number[];
  direction: UpOrDownColumnDirection | null;
  cardCount: number;
  topColorCount: number;
  score: number;
}

export interface UpOrDownPlayerScore {
  playerId: string;
  name: string;
  columns: UpOrDownColumnBreakdown[];
  discardCount: number;
  discardScore: number;
  total: number;
}

export type UpOrDownMotionKind = 'play' | 'take' | 'place' | 'discard' | 'draw';

export interface UpOrDownMotionMove {
  kind: UpOrDownMotionKind;
  playerId: string;
  /** Card number when known (play / take / place / face-up draw). */
  card?: number;
  /** Face-down draw has no revealed card. */
  faceDown?: boolean;
  /** Cards moved to personal discard on column discard. */
  count?: number;
}

export interface UpOrDownMotion {
  seq: number;
  moves: UpOrDownMotionMove[];
}

export interface UpOrDownState {
  phase: UpOrDownPhase;
  gameLength: UpOrDownGameLength;
  deckMax: number;
  playerOrder: string[];
  players: Record<string, UpOrDownPlayerSeat>;
  currentPlayerId: string;
  turnStep: UpOrDownTurnStep;
  /** Ascending clockwise circle (6, or 7 during take). */
  display: number[];
  /** Index of the card just played into display (take step). */
  justPlayedIndex: number | null;
  /** Card taken from display, waiting to place. */
  pendingCard: number | null;
  faceDownPile: number[];
  /** Top card is the last element (visible). */
  faceUpPile: number[];
  lastEvent: string;
  result: GameResult | null;
  eventSeq: number;
  motion?: UpOrDownMotion;
  /** Final scoring snapshot at game_over. */
  finalScores: UpOrDownPlayerScore[] | null;
}

export interface UpOrDownPublicPlayer {
  id: string;
  name: string;
  handCount: number;
  columns: UpOrDownColumn[];
  discardCount: number;
  /** Live projected total (columns + discard). */
  projectedScore: number;
}

export interface UpOrDownPlayerView {
  phase: UpOrDownPhase;
  gameLength: UpOrDownGameLength;
  deckMax: number;
  playerOrder: string[];
  players: UpOrDownPublicPlayer[];
  currentPlayerId: string;
  turnStep: UpOrDownTurnStep;
  myId: string;
  canAct: boolean;
  myHand: number[];
  display: number[];
  justPlayedIndex: number | null;
  /** Valid neighbor display indices during take step (for current player). */
  legalNeighborIndices: number[];
  pendingCard: number | null;
  faceDownCount: number;
  faceUpCount: number;
  faceUpTopCard: number | null;
  /** During place: which columns accept the pending card. */
  legalColumnIndices: number[];
  canStartNewColumn: boolean;
  /** Must discard a column before placing (3 columns, none accept). */
  mustDiscardColumn: boolean;
  lastEvent: string;
  result: GameResult | null;
  motion?: UpOrDownMotion;
  finalScores: UpOrDownPlayerScore[] | null;
}

export function buildUpOrDownPlayerScore(seat: UpOrDownPlayerSeat): UpOrDownPlayerScore {
  const scored = scoreUpOrDownSeat(seat.columns, seat.discard.length);
  return {
    playerId: seat.id,
    name: seat.name,
    columns: seat.columns.map((col, i) => ({
      cards: [...col.cards],
      direction: col.direction,
      cardCount: col.cards.length,
      topColorCount: mostFrequentColorCount(col.cards),
      score: scored.columnScores[i] ?? 0,
    })),
    discardCount: seat.discard.length,
    discardScore: scored.discardScore,
    total: scored.total,
  };
}
