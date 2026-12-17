import type { GameResult } from '../../platform/game.js';

// ============================================================
// Identity / title
// ============================================================

export const LOST_CITIES_ID = 'lost-cities';

/** Display title (English) — single constant for header / lobby / catalog. */
export const LOST_CITIES_TITLE = 'Lost Cities';

/** Achievement / cosmetic track Thai name (not the in-game header title). */
export const LOST_CITIES_ACHIEVEMENT_TITLE = 'ขุดเจอเมืองที่หายไป!';

export const LOST_CITIES_MIN_PLAYERS = 2;
export const LOST_CITIES_MAX_PLAYERS = 2;
export const LOST_CITIES_HAND_SIZE = 8;
export const LOST_CITIES_WAGERS_PER_COLOUR = 3;
export const LOST_CITIES_NUMBER_MIN = 2;
export const LOST_CITIES_NUMBER_MAX = 10;
export const LOST_CITIES_EXPEDITION_COST = 20;
export const LOST_CITIES_LENGTH_BONUS = 20;
export const LOST_CITIES_LENGTH_BONUS_THRESHOLD = 8;

export const LOST_CITIES_ROUND_OPTIONS = [1, 3] as const;
export type LostCitiesRoundOption = (typeof LOST_CITIES_ROUND_OPTIONS)[number];

// ============================================================
// Colours (data-driven — add/enable colours here without engine changes)
// ============================================================

export interface LostCitiesColourDef {
  id: string;
  /** CSS hex for UI stubs / accents. */
  hex: string;
  /** Short Thai colour name. */
  thaiName: string;
  /** When false, colour is omitted from the active deck / UI. */
  enabled: boolean;
}

/**
 * Uploaded art set: yellow, blue, purple, green, orange (60 cards).
 * Keep `enabled` flags so a future 6th colour can be toggled without engine edits.
 */
export const LOST_CITIES_COLOUR_DEFS: readonly LostCitiesColourDef[] = [
  { id: 'yellow', hex: '#e0b12a', thaiName: 'เหลือง', enabled: true },
  { id: 'blue', hex: '#3d7fd9', thaiName: 'ฟ้า', enabled: true },
  { id: 'purple', hex: '#7c5cbf', thaiName: 'ม่วง', enabled: true },
  { id: 'green', hex: '#2f9e6b', thaiName: 'เขียว', enabled: true },
  { id: 'orange', hex: '#e07a2f', thaiName: 'ส้ม', enabled: true },
] as const;

/** Active expedition colour ids (base game = 5). */
export const LOST_CITIES_COLOURS: readonly string[] = LOST_CITIES_COLOUR_DEFS.filter(
  (c) => c.enabled,
).map((c) => c.id);

export type LostCitiesColour = (typeof LOST_CITIES_COLOURS)[number];

export const LOST_CITIES_COLOUR_HEX: Record<string, string> = Object.fromEntries(
  LOST_CITIES_COLOUR_DEFS.map((c) => [c.id, c.hex]),
);

export const LOST_CITIES_COLOUR_LABEL: Record<string, string> = Object.fromEntries(
  LOST_CITIES_COLOUR_DEFS.map((c) => [c.id, c.thaiName]),
);

export const LOST_CITIES_COLOUR_SHORT: Record<string, string> = LOST_CITIES_COLOUR_LABEL;

export function lostCitiesColourDef(id: string): LostCitiesColourDef | undefined {
  return LOST_CITIES_COLOUR_DEFS.find((c) => c.id === id);
}

export function isLostCitiesColour(id: string): id is LostCitiesColour {
  return LOST_CITIES_COLOURS.includes(id);
}

/** Cards per colour: 3 wagers + numbers 2…10. */
export function lostCitiesCardsPerColour(): number {
  return LOST_CITIES_WAGERS_PER_COLOUR + (LOST_CITIES_NUMBER_MAX - LOST_CITIES_NUMBER_MIN + 1);
}

export function lostCitiesDeckSize(colours: readonly string[] = LOST_CITIES_COLOURS): number {
  return colours.length * lostCitiesCardsPerColour();
}

// ============================================================
// Cards
// ============================================================

export type LostCitiesCardKind = 'wager' | 'number';

export interface LostCitiesCard {
  id: string;
  colour: LostCitiesColour;
  kind: LostCitiesCardKind;
  /** 2…10 for number cards; omitted / unused for wagers. */
  value?: number;
}

export function lostCitiesCardSortKey(card: LostCitiesCard): number {
  const colourIndex = LOST_CITIES_COLOURS.indexOf(card.colour);
  const colourRank = colourIndex >= 0 ? colourIndex : 99;
  if (card.kind === 'wager') return colourRank * 100;
  return colourRank * 100 + (card.value ?? 0);
}

export function sortLostCitiesHand(cards: readonly LostCitiesCard[]): LostCitiesCard[] {
  return [...cards].sort((a, b) => {
    const d = lostCitiesCardSortKey(a) - lostCitiesCardSortKey(b);
    if (d !== 0) return d;
    return a.id.localeCompare(b.id);
  });
}

export function createLostCitiesDeck(
  colours: readonly string[] = LOST_CITIES_COLOURS,
): LostCitiesCard[] {
  const deck: LostCitiesCard[] = [];
  for (const colour of colours) {
    for (let w = 0; w < LOST_CITIES_WAGERS_PER_COLOUR; w += 1) {
      deck.push({
        id: `${colour}-wager-${w}`,
        colour,
        kind: 'wager',
      });
    }
    for (let v = LOST_CITIES_NUMBER_MIN; v <= LOST_CITIES_NUMBER_MAX; v += 1) {
      deck.push({
        id: `${colour}-${v}`,
        colour,
        kind: 'number',
        value: v,
      });
    }
  }
  return deck;
}

export function shuffleLostCitiesDeck(
  deck: readonly LostCitiesCard[],
  random: () => number = Math.random,
): LostCitiesCard[] {
  const a = [...deck];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

// ============================================================
// Scoring
// ============================================================

/**
 * Score one expedition column.
 * Empty → 0.
 * Otherwise (sum(numbers) − 20) × (1 + wagers), then +20 if ≥ 8 cards.
 * Wagers-only still pay the −20 cost (e.g. 3 wagers → −80).
 */
export function scoreLostCitiesExpedition(cards: readonly LostCitiesCard[]): number {
  if (cards.length === 0) return 0;
  let numberSum = 0;
  let wagers = 0;
  for (const card of cards) {
    if (card.kind === 'wager') wagers += 1;
    else numberSum += card.value ?? 0;
  }
  const multiplied = (numberSum - LOST_CITIES_EXPEDITION_COST) * (1 + wagers);
  const bonus = cards.length >= LOST_CITIES_LENGTH_BONUS_THRESHOLD ? LOST_CITIES_LENGTH_BONUS : 0;
  return multiplied + bonus;
}

export function scoreLostCitiesExpeditions(
  expeditions: Record<string, readonly LostCitiesCard[]>,
  colours: readonly string[] = LOST_CITIES_COLOURS,
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const colour of colours) {
    out[colour] = scoreLostCitiesExpedition(expeditions[colour] ?? []);
  }
  return out;
}

export function sumExpeditionScores(byColour: Record<string, number>): number {
  return Object.values(byColour).reduce((s, n) => s + n, 0);
}

// ============================================================
// Placement rules
// ============================================================

export function canPlayOnExpedition(
  expedition: readonly LostCitiesCard[],
  card: LostCitiesCard,
): { ok: true } | { ok: false; reason: string } {
  if (card.kind === 'wager') {
    const hasNumber = expedition.some((c) => c.kind === 'number');
    if (hasNumber) {
      return { ok: false, reason: 'วางการ์ดลงทุนได้ก่อนตัวเลขเท่านั้น' };
    }
    const wagerCount = expedition.filter((c) => c.kind === 'wager').length;
    if (wagerCount >= LOST_CITIES_WAGERS_PER_COLOUR) {
      return { ok: false, reason: 'การ์ดลงทุนครบ 3 ใบแล้ว' };
    }
    return { ok: true };
  }

  const value = card.value;
  if (value == null) return { ok: false, reason: 'การ์ดไม่ถูกต้อง' };

  let lastNumber = 0;
  for (const c of expedition) {
    if (c.kind === 'number' && (c.value ?? 0) > lastNumber) {
      lastNumber = c.value ?? 0;
    }
  }
  if (lastNumber > 0 && value <= lastNumber) {
    return {
      ok: false,
      reason: `ต้องสูงกว่า ${lastNumber}`,
    };
  }
  return { ok: true };
}

export function emptyExpeditions(
  colours: readonly string[] = LOST_CITIES_COLOURS,
): Record<string, LostCitiesCard[]> {
  return Object.fromEntries(colours.map((c) => [c, []]));
}

export function emptyDiscardPiles(
  colours: readonly string[] = LOST_CITIES_COLOURS,
): Record<string, LostCitiesCard[]> {
  return Object.fromEntries(colours.map((c) => [c, []]));
}

export function topOfDiscard(
  discards: Record<string, readonly LostCitiesCard[]>,
  colour: string,
): LostCitiesCard | null {
  const pile = discards[colour];
  if (!pile || pile.length === 0) return null;
  return pile[pile.length - 1] ?? null;
}

// ============================================================
// Lobby options
// ============================================================

export interface LostCitiesLobbyOptions {
  totalRounds: LostCitiesRoundOption;
}

export function defaultLostCitiesLobbyOptions(): LostCitiesLobbyOptions {
  return { totalRounds: 3 };
}

export function parseLostCitiesLobbyOptions(raw: unknown): LostCitiesLobbyOptions {
  const defaults = defaultLostCitiesLobbyOptions();
  if (!raw || typeof raw !== 'object') return defaults;
  const o = raw as Record<string, unknown>;
  const n = o.totalRounds;
  if (n === 1 || n === 3) return { totalRounds: n };
  return defaults;
}

// ============================================================
// State / actions / view
// ============================================================

export type LostCitiesPhase = 'playing' | 'round_end' | 'game_over';
export type LostCitiesTurnStep = 'play' | 'draw';

export type LostCitiesAction =
  | { type: 'play'; cardId: string }
  | { type: 'discard'; cardId: string }
  | { type: 'draw-deck' }
  | { type: 'draw-discard'; colour: string }
  | { type: 'ack-round' };

export interface LostCitiesPlayerSeat {
  id: string;
  name: string;
  hand: LostCitiesCard[];
  expeditions: Record<string, LostCitiesCard[]>;
  totalScore: number;
}

export interface LostCitiesColourBreakdown {
  colour: string;
  score: number;
  cardCount: number;
}

export interface LostCitiesPlayerRoundScore {
  playerId: string;
  name: string;
  byColour: LostCitiesColourBreakdown[];
  roundTotal: number;
  cumulativeTotal: number;
}

export interface LostCitiesRoundScore {
  roundNumber: number;
  players: LostCitiesPlayerRoundScore[];
}

export interface LostCitiesState {
  phase: LostCitiesPhase;
  colours: string[];
  totalRounds: LostCitiesRoundOption;
  roundNumber: number;
  playerOrder: string[];
  players: Record<string, LostCitiesPlayerSeat>;
  currentPlayerId: string;
  /** Who started the current round (for tie-break alternation). */
  roundStarterId: string;
  turnStep: LostCitiesTurnStep;
  deck: LostCitiesCard[];
  discards: Record<string, LostCitiesCard[]>;
  /** Colour discarded this turn — cannot draw that pile's top until next turn. */
  justDiscardedColour: string | null;
  roundScores: LostCitiesRoundScore[];
  roundAcks: string[];
  lastEvent: string;
  result: GameResult | null;
  eventSeq: number;
}

export interface LostCitiesPublicPlayer {
  id: string;
  name: string;
  handCount: number;
  expeditions: Record<string, LostCitiesCard[]>;
  totalScore: number;
  /** Live projected round score from expeditions (hand scores 0). */
  projectedRoundScore: number;
  projectedByColour: Record<string, number>;
}

export interface LostCitiesPlayerView {
  phase: LostCitiesPhase;
  colours: string[];
  totalRounds: LostCitiesRoundOption;
  roundNumber: number;
  playerOrder: string[];
  players: LostCitiesPublicPlayer[];
  currentPlayerId: string;
  roundStarterId: string;
  turnStep: LostCitiesTurnStep;
  myId: string;
  canAct: boolean;
  myHand: LostCitiesCard[];
  deckCount: number;
  /** Top card of each discard pile (or null if empty). */
  discardTops: Record<string, LostCitiesCard | null>;
  discardCounts: Record<string, number>;
  justDiscardedColour: string | null;
  /** Colours you may draw from this turn (empty if not draw step). */
  legalDiscardDraws: string[];
  roundScores: LostCitiesRoundScore[];
  roundAcks: string[];
  lastEvent: string;
  result: GameResult | null;
  /**
   * Latest finished round breakdown (set during round_end / game_over).
   * Same as `roundScores[roundScores.length - 1]` when present.
   */
  latestRoundScore: LostCitiesRoundScore | null;
}

/** Next-round starter: higher cumulative total; on tie, alternate from previous starter. */
export function nextLostCitiesRoundStarter(
  playerOrder: readonly string[],
  players: Record<string, Pick<LostCitiesPlayerSeat, 'totalScore'>>,
  previousStarterId: string,
): string {
  const a = playerOrder[0]!;
  const b = playerOrder[1]!;
  const scoreA = players[a]?.totalScore ?? 0;
  const scoreB = players[b]?.totalScore ?? 0;
  if (scoreA > scoreB) return a;
  if (scoreB > scoreA) return b;
  return previousStarterId === a ? b : a;
}
