import type { GameResult } from '../../platform/game.js';
import {
  THIRTEEN_CLUES_ALL_CARDS,
  THIRTEEN_CLUES_CATEGORY_LABEL_TH,
  THIRTEEN_CLUES_COLOR_LABEL_TH,
  type ThirteenCluesCardDef,
  type ThirteenCluesCategory,
  type ThirteenCluesColor,
  type ThirteenCluesQuestionKind,
  type ThirteenCluesType,
  getThirteenCluesCard,
  isThirteenCluesCategory,
  isThirteenCluesColor,
} from './cards.js';

// ============================================================
// Identity
// ============================================================

export const THIRTEEN_CLUES_ID = '13-clues';
export const THIRTEEN_CLUES_TITLE = '13 Clues';
export const THIRTEEN_CLUES_ACHIEVEMENT_TITLE = 'ยอดนักสืบแห่งลอนดอน';

export const THIRTEEN_CLUES_MIN_PLAYERS = 2;
export const THIRTEEN_CLUES_MAX_PLAYERS = 6;
export const THIRTEEN_CLUES_MAGNIFYING_GLASS_TOTAL = 8;
export const THIRTEEN_CLUES_INFORMANT_LETTERS = [
  'A',
  'B',
  'C',
  'D',
  'E',
  'F',
  'G',
  'H',
] as const;

export type ThirteenCluesInformantLetter = (typeof THIRTEEN_CLUES_INFORMANT_LETTERS)[number];

export type ThirteenCluesHiddenSlot = 'left' | 'right';

// ============================================================
// Setup by player count
// ============================================================

/** Suits (all 3 types) removed from the game by player count. */
export const THIRTEEN_CLUES_REMOVED_SUITS_BY_PLAYERS: Readonly<
  Record<number, readonly ThirteenCluesColor[]>
> = {
  2: ['grey', 'brown', 'white', 'orange'],
  3: ['grey', 'brown', 'white'],
  4: ['grey', 'brown'],
  5: ['grey'],
  6: [],
};

export function thirteenCluesRemovedSuits(playerCount: number): readonly ThirteenCluesColor[] {
  const suits = THIRTEEN_CLUES_REMOVED_SUITS_BY_PLAYERS[playerCount];
  if (!suits) throw new Error(`13 Clues supports 2–6 players (got ${playerCount})`);
  return suits;
}

export function thirteenCluesInformantCount(playerCount: number): number {
  switch (playerCount) {
    case 2:
      return 8;
    case 3:
      return 6;
    case 4:
      return 4;
    case 5:
      return 2;
    case 6:
      return 0;
    default:
      throw new Error(`Invalid player count ${playerCount}`);
  }
}

export function thirteenCluesInformantLetters(
  playerCount: number,
): readonly ThirteenCluesInformantLetter[] {
  const n = thirteenCluesInformantCount(playerCount);
  return THIRTEEN_CLUES_INFORMANT_LETTERS.slice(0, n);
}

/** Active card defs after removing suits for player count. */
export function thirteenCluesActiveCards(playerCount: number): ThirteenCluesCardDef[] {
  const removed = new Set(thirteenCluesRemovedSuits(playerCount));
  return THIRTEEN_CLUES_ALL_CARDS.filter((c) => !removed.has(c.color));
}

/**
 * Unknown clues left for each player after setup:
 * active cards − removed suits already excluded − 3 outward mystery − 2 screen − informants
 * = always 13 unknown from that player's perspective after seeing own 2 + others' outward 3*(n-1).
 * Verified: activeCount - 2 - 3*(n-1) - informants = 13.
 */
export function thirteenCluesUnknownClueCount(playerCount: number): number {
  const active = thirteenCluesActiveCards(playerCount).length;
  const informants = thirteenCluesInformantCount(playerCount);
  return active - 2 - 3 * (playerCount - 1) - informants;
}

// ============================================================
// Lobby options
// ============================================================

export interface ThirteenCluesLobbyOptions {
  /** Optional Top Secret tokens (3–6p only). Default false. */
  topSecretVariant: boolean;
}

export function defaultThirteenCluesLobbyOptions(): ThirteenCluesLobbyOptions {
  return { topSecretVariant: false };
}

export function parseThirteenCluesLobbyOptions(raw: unknown): ThirteenCluesLobbyOptions {
  const defaults = defaultThirteenCluesLobbyOptions();
  if (!raw || typeof raw !== 'object') return defaults;
  const o = raw as Record<string, unknown>;
  return {
    topSecretVariant: o.topSecretVariant === true,
  };
}

// ============================================================
// Phases / turn steps
// ============================================================

export type ThirteenCluesPhase = 'mystery_selection' | 'playing' | 'game_over';

/**
 * During `playing`:
 * - `steal_glass` — current player has 0 glasses and supply empty; must steal before acting
 * - `act` — spend glasses / take 2p action
 */
export type ThirteenCluesTurnStep = 'steal_glass' | 'act';

// ============================================================
// Log entries
// ============================================================

export type ThirteenCluesLogEntry =
  | {
      id: number;
      kind: 'question';
      askerId: string;
      targetId: string;
      /** Present for public Q&A and for asker/target private views. */
      question?: ThirteenCluesQuestionKind;
      answer?: number;
      topSecret: boolean;
      /** True when this viewer is not asker/target of a Top Secret Q&A. */
      redacted: boolean;
      /** 2p: which hidden slot was asked. */
      hiddenSlot?: ThirteenCluesHiddenSlot;
    }
  | {
      id: number;
      kind: 'informant';
      playerId: string;
      letter: ThirteenCluesInformantLetter;
    }
  | {
      id: number;
      kind: 'accusation_wrong';
      playerId: string;
    }
  | {
      id: number;
      kind: 'accusation_correct';
      playerId: string;
      personId: string;
      locationId: string;
      weaponId: string;
    }
  | {
      id: number;
      kind: 'steal_glass';
      playerId: string;
      fromPlayerId: string;
    }
  | {
      id: number;
      kind: 'take_glass_supply';
      playerId: string;
    };

// ============================================================
// Actions
// ============================================================

export type ThirteenCluesAction =
  | {
      type: 'select-mystery';
      /** Exactly 1 person + 1 location + 1 weapon from the player's 5 dealt cards. */
      cardIds: [string, string, string];
    }
  | {
      type: 'steal-glass';
      fromPlayerId: string;
    }
  | {
      type: 'question-witness';
      targetId: string;
      question: ThirteenCluesQuestionKind;
      /** Required in 2p. */
      hiddenSlot?: ThirteenCluesHiddenSlot;
      /** Spend Top Secret token (3–6p variant only). */
      useTopSecret?: boolean;
    }
  | {
      type: 'consult-informant';
      letter: ThirteenCluesInformantLetter;
    }
  | {
      type: 'accuse';
      personId: string;
      locationId: string;
      weaponId: string;
    };

// ============================================================
// Motion
// ============================================================

export type ThirteenCluesMotionKind =
  | 'pass-glass'
  | 'steal-glass'
  | 'take-glass'
  | 'consult'
  | 'accuse'
  | 'question'
  | 'mystery-assign';

export interface ThirteenCluesMotionMove {
  kind: ThirteenCluesMotionKind;
  playerId: string;
  targetId?: string;
  letter?: ThirteenCluesInformantLetter;
  count?: number;
}

export interface ThirteenCluesMotion {
  seq: number;
  moves: ThirteenCluesMotionMove[];
}

// ============================================================
// Server state
// ============================================================

export interface ThirteenCluesPlayerSeat {
  id: string;
  name: string;
  /** 5 cards during mystery_selection; cleared after. */
  dealtCards: string[];
  /** Chosen mystery (1P+1L+1W) awaiting assignment; null until submitted. */
  mysterySelection: [string, string, string] | null;
  /**
   * Outward-facing mystery (assigned from the player on the RIGHT).
   * Visible to everyone EXCEPT this seat.
   */
  outwardMystery: [string, string, string] | null;
  /**
   * Behind-screen cards visible ONLY to this seat.
   * Always length 2 after selection; order is [left, right].
   */
  hiddenCards: [string, string] | null;
  magnifyingGlasses: number;
  /** Remaining Top Secret tokens (0 or 1). Ignored when variant off / 2p. */
  topSecretTokens: number;
  /** Informant letters this player has personally consulted. */
  consultedInformants: ThirteenCluesInformantLetter[];
}

export interface ThirteenCluesSecretInformant {
  letter: ThirteenCluesInformantLetter;
  cardId: string;
  /** Player ids who have peeked this informant. */
  consultedBy: string[];
}

export interface ThirteenCluesRevealSeat {
  playerId: string;
  name: string;
  outwardMystery: [string, string, string];
  hiddenCards: [string, string];
  isWinner: boolean;
}

export interface ThirteenCluesState {
  phase: ThirteenCluesPhase;
  topSecretVariant: boolean;
  playerCount: number;
  removedSuits: ThirteenCluesColor[];
  activeCardIds: string[];
  playerOrder: string[];
  players: Record<string, ThirteenCluesPlayerSeat>;
  informants: ThirteenCluesSecretInformant[];
  magnifyingGlassSupply: number;
  currentPlayerId: string | null;
  turnStep: ThirteenCluesTurnStep | null;
  /** Internal log with full detail (sanitized per viewer in getPlayerView). */
  log: ThirteenCluesLogEntry[];
  lastEvent: string;
  result: GameResult | null;
  eventSeq: number;
  motion?: ThirteenCluesMotion;
  /** Full reveal at game over. */
  reveal: {
    seats: ThirteenCluesRevealSeat[];
    informants: Array<{ letter: ThirteenCluesInformantLetter; cardId: string }>;
  } | null;
  nextLogId: number;
}

// ============================================================
// Player view (sanitized)
// ============================================================

export interface ThirteenCluesPublicPlayer {
  id: string;
  name: string;
  magnifyingGlasses: number;
  topSecretTokens: number;
  /**
   * Outward mystery cards — face-up for others, null (hidden) for self until game over.
   * During mystery_selection: always null (cards not yet assigned).
   */
  outwardMystery: [ThirteenCluesCardDef, ThirteenCluesCardDef, ThirteenCluesCardDef] | null;
  /** True once this seat submitted mystery selection (selection phase). */
  mysterySubmitted: boolean;
  /** Face-down slot count behind screen (always 2 after selection). */
  hiddenCount: number;
  consultedInformantLetters: ThirteenCluesInformantLetter[];
}

export interface ThirteenCluesInformantView {
  letter: ThirteenCluesInformantLetter;
  /** Card identity only if this viewer consulted it; else null (face-down). */
  card: ThirteenCluesCardDef | null;
  consultedBy: string[];
}

export interface ThirteenCluesYouView {
  /** During mystery_selection: the 5 dealt cards (private). */
  dealtCards: ThirteenCluesCardDef[] | null;
  /** Behind-screen cards with explicit left/right (private). */
  hiddenCards: { left: ThirteenCluesCardDef; right: ThirteenCluesCardDef } | null;
  /** Letters this player has consulted (card ids resolved in informants view). */
  consultedInformantLetters: ThirteenCluesInformantLetter[];
  magnifyingGlasses: number;
  topSecretTokens: number;
  canAct: boolean;
  /** Cards visible to this player (own hidden + others' outward + peeked informants). */
  visibleCardIds: string[];
}

export interface ThirteenCluesPlayerView {
  phase: ThirteenCluesPhase;
  topSecretVariant: boolean;
  playerCount: number;
  removedSuits: ThirteenCluesColor[];
  activeCardIds: string[];
  playerOrder: string[];
  players: ThirteenCluesPublicPlayer[];
  informants: ThirteenCluesInformantView[];
  magnifyingGlassSupply: number;
  currentPlayerId: string | null;
  turnStep: ThirteenCluesTurnStep | null;
  myId: string;
  canAct: boolean;
  you: ThirteenCluesYouView;
  log: ThirteenCluesLogEntry[];
  lastEvent: string;
  result: GameResult | null;
  motion?: ThirteenCluesMotion;
  reveal: ThirteenCluesState['reveal'];
  /** Convenience: is 2-player mode. */
  isTwoPlayer: boolean;
}

// ============================================================
// Helpers used by server + client
// ============================================================

export function shuffleThirteenClues<T>(
  items: readonly T[],
  random: () => number = Math.random,
): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export function parseThirteenCluesQuestion(raw: unknown): ThirteenCluesQuestionKind | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (o.kind === 'color' && isThirteenCluesColor(o.color)) {
    return { kind: 'color', color: o.color };
  }
  if (o.kind === 'category' && isThirteenCluesCategory(o.category)) {
    return { kind: 'category', category: o.category };
  }
  return null;
}

export function isValidMysterySelection(
  dealtCardIds: readonly string[],
  selected: readonly string[],
): boolean {
  if (selected.length !== 3) return false;
  const set = new Set(dealtCardIds);
  if (selected.some((id) => !set.has(id))) return false;
  if (new Set(selected).size !== 3) return false;
  const types = selected.map((id) => getThirteenCluesCard(id).type);
  return (
    types.includes('person') && types.includes('location') && types.includes('weapon')
  );
}

/** Cards visible to `viewerId` for accusation illegality / casebook badges. */
export function thirteenCluesVisibleCardIds(
  state: Pick<ThirteenCluesState, 'playerOrder' | 'players' | 'informants' | 'phase'>,
  viewerId: string,
): string[] {
  const ids: string[] = [];
  const me = state.players[viewerId];
  if (!me) return ids;

  if (me.hiddenCards) {
    ids.push(...me.hiddenCards);
  }

  for (const pid of state.playerOrder) {
    if (pid === viewerId) continue;
    const seat = state.players[pid];
    if (seat?.outwardMystery) ids.push(...seat.outwardMystery);
  }

  for (const inf of state.informants) {
    if (inf.consultedBy.includes(viewerId)) ids.push(inf.cardId);
  }

  return [...new Set(ids)];
}

/**
 * Cards the target can "see" when answering a 3–6p Question a Witness:
 * all other players' outward mysteries + target's own 2 hidden cards.
 */
export function thirteenCluesWitnessVisibleCards(
  state: Pick<ThirteenCluesState, 'playerOrder' | 'players'>,
  targetId: string,
): string[] {
  const ids: string[] = [];
  const target = state.players[targetId];
  if (target?.hiddenCards) ids.push(...target.hiddenCards);
  for (const pid of state.playerOrder) {
    if (pid === targetId) continue;
    const seat = state.players[pid];
    if (seat?.outwardMystery) ids.push(...seat.outwardMystery);
  }
  return ids;
}

/**
 * 2p Question a Witness: asker's 3 outward mystery + opponent's chosen 1 hidden card.
 */
export function thirteenCluesTwoPlayerWitnessCards(
  state: Pick<ThirteenCluesState, 'players'>,
  askerId: string,
  targetId: string,
  hiddenSlot: ThirteenCluesHiddenSlot,
): string[] {
  const asker = state.players[askerId];
  const target = state.players[targetId];
  const ids: string[] = [];
  if (asker?.outwardMystery) ids.push(...asker.outwardMystery);
  if (target?.hiddenCards) {
    ids.push(hiddenSlot === 'left' ? target.hiddenCards[0]! : target.hiddenCards[1]!);
  }
  return ids;
}

export function countMatchingCards(
  cardIds: readonly string[],
  question: ThirteenCluesQuestionKind,
): number {
  let n = 0;
  for (const id of cardIds) {
    const c = getThirteenCluesCard(id);
    if (question.kind === 'color') {
      if (c.color === question.color) n += 1;
    } else if (c.subtype === question.category) {
      n += 1;
    }
  }
  return n;
}

/** Closest clockwise other player with 0 magnifying glasses, or null. */
export function closestClockwiseZeroGlasses(
  state: Pick<ThirteenCluesState, 'playerOrder' | 'players'>,
  fromPlayerId: string,
): string | null {
  const order = state.playerOrder;
  const start = order.indexOf(fromPlayerId);
  if (start < 0) return null;
  for (let step = 1; step < order.length; step += 1) {
    const id = order[(start + step) % order.length]!;
    if ((state.players[id]?.magnifyingGlasses ?? 0) === 0) return id;
  }
  return null;
}

export function leftNeighborId(
  playerOrder: readonly string[],
  playerId: string,
): string {
  const i = playerOrder.indexOf(playerId);
  if (i < 0) throw new Error(`Unknown player ${playerId}`);
  return playerOrder[(i + 1) % playerOrder.length]!;
}

export function orderMysteryCards(
  cardIds: readonly [string, string, string],
): [string, string, string] {
  const byType = {
    person: '',
    location: '',
    weapon: '',
  } as Record<ThirteenCluesType, string>;
  for (const id of cardIds) {
    byType[getThirteenCluesCard(id).type] = id;
  }
  return [byType.person, byType.location, byType.weapon];
}

export function cardDefsFromIds(
  ids: readonly string[],
): ThirteenCluesCardDef[] {
  return ids.map(getThirteenCluesCard);
}

export function thirteenCluesQuestionLabelTh(q: ThirteenCluesQuestionKind): string {
  if (q.kind === 'color') return `สี${THIRTEEN_CLUES_COLOR_LABEL_TH[q.color]}`;
  return THIRTEEN_CLUES_CATEGORY_LABEL_TH[q.category];
}
