import type { GameResult } from '../../platform/game.js';
import type { SdCardDef, SdCardLevel, SdGemColor, SdTokenColor } from './catalog.js';

export type {
  SdAbility,
  SdBonusColor,
  SdCardDef,
  SdCardLevel,
  SdCost,
  SdGemColor,
  SdTokenColor,
} from './catalog.js';

export {
  SPLENDOR_DUEL_ACHIEVEMENT_TITLE,
  SPLENDOR_DUEL_CLOUD_FOLDER,
  SPLENDOR_DUEL_ID,
  SPLENDOR_DUEL_MAX_PLAYERS,
  SPLENDOR_DUEL_MIN_PLAYERS,
  SPLENDOR_DUEL_TITLE,
  SPLENDOR_DUEL_TITLE_TH,
  SD_ABILITY_LABEL_TH,
  SD_BOARD_SIZE,
  SD_CARD_DEFS,
  SD_GEM_COLORS,
  SD_GEM_LABEL_TH,
  SD_JEWEL_DEFS,
  SD_MAX_RESERVED,
  SD_MAX_TOKENS_IN_HAND,
  SD_PRIVILEGE_COUNT,
  SD_ROYAL_DEFS,
  SD_SPIRAL_ORDER,
  SD_TOKEN_COLORS,
  SD_TOKEN_LABEL_TH,
  SD_TOKEN_SUPPLY,
  SD_TOTAL_CARDS,
  SD_TOTAL_JEWEL_CARDS,
  SD_TOTAL_ROYAL_CARDS,
  SD_TOTAL_TOKENS,
  SD_VICTORY_COLOR_PRESTIGE,
  SD_VICTORY_CROWNS,
  SD_VICTORY_PRESTIGE,
  assertSdCatalogIntegrity,
  sdCardDef,
  sdEmptyCost,
  sdEmptyTokens,
  sdTokenTotal,
} from './catalog.js';

export {
  SPLENDOR_DUEL_BOARD_BACK_VERSION,
  SPLENDOR_DUEL_BOARD_FRONT_VERSION,
  SPLENDOR_DUEL_BOARD_VERSION,
  SPLENDOR_DUEL_COVER_VERSION,
  SD_CARD_BACK_VERSIONS,
  SD_CARD_VERSIONS,
  SD_MISC_VERSIONS,
  SD_TOKEN_FILE_BY_COLOR,
  SD_TOKEN_FILE_VERSIONS,
  SD_TOKEN_VERSIONS,
  assertSdAssetVersions,
  sdBoardUrl,
  sdCardBackUrl,
  sdCardUrl,
  sdCloudinaryUrl,
  sdCoverUrl,
  sdMiscUrl,
  sdTokenUrl,
  sdVictoryTileUrl,
} from './assets.js';

// ============================================================
// Board / seats
// ============================================================

export type SdBoardCell = SdTokenColor | null;

export interface SdPurchasedCard {
  /** Instance id (unique even if same def somehow — always defId for duel). */
  cardId: string;
  /**
   * For associate cards: the permanently chosen gem color.
   * For normal cards: null (use def.bonus).
   */
  associateColor: SdGemColor | null;
  /**
   * Card id this associate overlays (visual/mechanical anchor).
   * Null for non-associate cards.
   */
  overlayOnCardId: string | null;
}

export interface SdSeat {
  id: string;
  name: string;
  tokens: Record<SdTokenColor, number>;
  privileges: number;
  purchased: SdPurchasedCard[];
  reserved: string[];
  royals: string[];
  /** Crowns earned from purchased jewel cards (royals add 0). */
  crowns: number;
}

export type SdPhase =
  | 'turn'
  | 'choose_associate'
  | 'choose_steal'
  | 'choose_take_gem'
  | 'choose_royal'
  | 'discard'
  | 'game_over';

/** Within `turn` — optional privilege/replenish, then mandatory action. */
export type SdTurnStep = 'optional' | 'mandatory';

export type SdVictoryKind = 'prestige' | 'crowns' | 'color_prestige';

export interface SdPendingAssociate {
  kind: 'associate';
  playerId: string;
  cardId: string;
}

export interface SdPendingSteal {
  kind: 'steal';
  playerId: string;
}

export interface SdPendingTakeGem {
  kind: 'take_gem';
  playerId: string;
  /** Matching color for take_matching_gem; null = privilege pick (any gem/pearl). */
  color: SdGemColor | null;
  /** When true, this is a privilege token pick (not from card ability). */
  fromPrivilege: boolean;
}

export interface SdPendingRoyal {
  kind: 'royal';
  playerId: string;
  /** How many royal cards still owed this trigger chain. */
  remaining: number;
}

export interface SdPendingDiscard {
  kind: 'discard';
  playerId: string;
}

export type SdPending =
  | SdPendingAssociate
  | SdPendingSteal
  | SdPendingTakeGem
  | SdPendingRoyal
  | SdPendingDiscard
  | null;

export interface SdMotionMove {
  kind:
    | 'take_tokens'
    | 'replenish'
    | 'privilege'
    | 'reserve'
    | 'purchase'
    | 'ability'
    | 'royal'
    | 'discard'
    | 'victory'
    | 'extra_turn';
  playerId?: string;
  cardId?: string;
  colors?: SdTokenColor[];
}

export interface SdMotionEvent {
  seq: number;
  moves: SdMotionMove[];
  message: string;
}

export interface SdPlayerScore {
  playerId: string;
  name: string;
  prestige: number;
  crowns: number;
  colorPrestige: Partial<Record<SdGemColor, number>>;
  victoryKind: SdVictoryKind | null;
}

// ============================================================
// State
// ============================================================

export interface SplendorDuelState {
  phase: SdPhase;
  turnStep: SdTurnStep;
  playerOrder: [string, string];
  seats: Record<string, SdSeat>;
  currentPlayerId: string;
  /**
   * After optional replenish this turn, privileges may not be used.
   * Reset at start of each turn.
   */
  privilegesBlockedThisTurn: boolean;
  /** Player already used replenish this turn (at most once). */
  replenishedThisTurn: boolean;
  /** Board 5×5 — null = empty. */
  board: SdBoardCell[][];
  /** Bag contents (multiset as flat list of colors — order is secret). */
  bag: SdTokenColor[];
  /** Face-up pyramid rows: level 3 (3), level 2 (4), level 1 (5). null = empty slot. */
  pyramid: {
    3: (string | null)[];
    2: (string | null)[];
    1: (string | null)[];
  };
  decks: {
    3: string[];
    2: string[];
    1: string[];
  };
  /** Face-up available royal cards. */
  royalsAvailable: string[];
  /** Privileges remaining in the common supply (0–3). */
  privilegeSupply: number;
  pending: SdPending;
  /** Ability / royal resolution queue after a purchase (FIFO). */
  pendingQueue: Exclude<SdPending, null>[];
  /** Crowns at start of current purchase resolution — for threshold detection. */
  crownsBeforePurchase: number;
  /** Extra full turn owed after current turn completes (if no victory). */
  extraTurnPending: boolean;
  /** Set when a player wins. */
  victoryKind: SdVictoryKind | null;
  result: GameResult | null;
  scores: SdPlayerScore[] | null;
  lastEvent: string;
  history: string[];
  motion: SdMotionEvent | null;
  /** Monotonic per-game counters — never module-level. */
  eventSeq: number;
  motionSeq: number;
}

// ============================================================
// Actions
// ============================================================

export type SplendorDuelAction =
  | { type: 'use_privilege'; row: number; col: number }
  | { type: 'replenish' }
  | { type: 'take_tokens'; cells: Array<{ row: number; col: number }> }
  | {
      type: 'reserve';
      /** Pyramid: level + index; deck: level only (top). */
      source: 'pyramid' | 'deck';
      level: SdCardLevel;
      index?: number;
      /** Board gold cell to take. */
      goldRow: number;
      goldCol: number;
    }
  | {
      type: 'purchase';
      source: 'pyramid' | 'reserved';
      level?: SdCardLevel;
      index?: number;
      cardId?: string;
      /** Optional explicit payment; server validates / defaults to minimize gold. */
      payment?: Partial<Record<SdTokenColor, number>>;
    }
  | {
      type: 'choose_associate';
      /** Card the Associate overlays; color is taken from that card's bonus. */
      overlayOnCardId: string;
    }
  | { type: 'choose_steal'; color: Exclude<SdTokenColor, 'gold'> }
  | { type: 'choose_board_token'; row: number; col: number }
  | { type: 'choose_royal'; royalId: string }
  | { type: 'discard_tokens'; tokens: Partial<Record<SdTokenColor, number>> };

// ============================================================
// Player view
// ============================================================

export interface SdPublicSeat {
  id: string;
  name: string;
  tokens: Record<SdTokenColor, number>;
  privileges: number;
  purchased: SdPurchasedCard[];
  royals: string[];
  crowns: number;
  prestige: number;
  colorPrestige: Record<SdGemColor, number>;
  /** Reserved count always public. */
  reservedCount: number;
  /** Full reserved card defs only for the viewing player. */
  reserved: SdCardDef[] | null;
  bonuses: Record<SdGemColor, number>;
}

export interface SplendorDuelPlayerView {
  gameId: 'splendor-duel';
  phase: SdPhase;
  turnStep: SdTurnStep;
  myId: string;
  currentPlayerId: string;
  canAct: boolean;
  privilegesBlockedThisTurn: boolean;
  replenishedThisTurn: boolean;
  board: SdBoardCell[][];
  bagCount: number;
  pyramid: {
    3: (SdCardDef | null)[];
    2: (SdCardDef | null)[];
    1: (SdCardDef | null)[];
  };
  deckCounts: { 3: number; 2: number; 1: number };
  royalsAvailable: SdCardDef[];
  privilegeSupply: number;
  players: SdPublicSeat[];
  you: SdPublicSeat | null;
  pending: SdPending;
  /** Legal board cells for current pending take / privilege (when applicable). */
  legalBoardCells: Array<{ row: number; col: number }>;
  /** Whether any mandatory action is currently possible (else must replenish). */
  canMandatory: {
    takeTokens: boolean;
    reserve: boolean;
    purchase: boolean;
  };
  result: GameResult | null;
  scores: SdPlayerScore[] | null;
  victoryKind: SdVictoryKind | null;
  lastEvent: string;
  history: string[];
  motion: SdMotionEvent | null;
  eventSeq: number;
}
