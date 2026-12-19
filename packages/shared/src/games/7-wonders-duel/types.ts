import type { GameResult } from '../../platform/game.js';

export const SEVEN_WONDERS_DUEL_ID = '7-wonders-duel';

export type SwdResource = 'wood' | 'clay' | 'stone' | 'glass' | 'papyrus';
export type SwdCardColor = 'brown' | 'grey' | 'blue' | 'green' | 'yellow' | 'red' | 'purple';
export type SwdScienceSymbol = 'mortar' | 'wheel' | 'quill' | 'gear' | 'sundial' | 'globe' | 'law';
export type SwdChainSymbol =
  | 'horseshoe'
  | 'sword'
  | 'tower'
  | 'target'
  | 'helmet'
  | 'book'
  | 'school'
  | 'laboratory'
  | 'mortar-link'
  | 'mask'
  | 'moon'
  | 'drop'
  | 'statue'
  | 'rostrum'
  | 'sun'
  | 'amphora'
  | 'barrel';

export type SwdAge = 1 | 2 | 3;

/** Card-back art key for face-down structure cards (guilds use their own purple back). */
export type SwdCardBack = 'age-1' | 'age-2' | 'age-3' | 'guild';

export type SwdPhase =
  | 'wonder_draft'
  | 'playing'
  | 'choose_progress'
  | 'choose_progress_library'
  | 'choose_discard_build'
  | 'destroy_card'
  | 'choose_age_starter'
  | 'game_over';

export type SwdVictoryKind = 'military' | 'science' | 'civilian' | 'shared';

export type SwdResources = Partial<Record<SwdResource, number>>;

/** Instant / end-game effect tags used by cards, wonders, and tokens. */
export type SwdCardEffect =
  | { kind: 'coins'; amount: number }
  | { kind: 'coins_per_own'; color: SwdCardColor; amount: number }
  | { kind: 'coins_per_own_wonder'; amount: number }
  | { kind: 'coins_per_best_city'; color: SwdCardColor | 'brown_grey'; amount: number }
  | {
      kind: 'vp_per_best_city';
      color: SwdCardColor | 'brown_grey' | 'wonder' | 'coins3';
      amount: number;
    }
  | { kind: 'trade'; resources: SwdResource[] }
  | { kind: 'produce_one_of'; resources: SwdResource[] };

export type SwdWonderEffect =
  | { kind: 'coins'; amount: number }
  | { kind: 'opponent_loses_coins'; amount: number }
  | { kind: 'extra_turn' }
  | { kind: 'destroy_color'; color: 'brown' | 'grey' }
  | { kind: 'great_library' }
  | { kind: 'mausoleum' }
  | { kind: 'produce_one_of'; resources: SwdResource[] };

export type SwdProgressEffect =
  | { kind: 'coins'; amount: number }
  | { kind: 'vp'; amount: number }
  | { kind: 'science'; symbol: 'law' }
  | { kind: 'architecture' }
  | { kind: 'masonry' }
  | { kind: 'economy' }
  | { kind: 'strategy' }
  | { kind: 'theology' }
  | { kind: 'urbanism' }
  | { kind: 'mathematics' };

export interface SwdCardDef {
  id: string;
  name: string;
  artKey: string;
  age: SwdAge | 'guild';
  color: SwdCardColor;
  coinCost: number;
  resourceCost: SwdResources;
  /** Chain symbol this card provides for later free builds. */
  providesChain?: SwdChainSymbol;
  /** Build free if you own a card that provides this chain. */
  requiresChain?: SwdChainSymbol;
  produces?: SwdResources;
  produceOneOf?: SwdResource[];
  vp: number;
  shields: number;
  science?: Exclude<SwdScienceSymbol, 'law'>;
  effects: SwdCardEffect[];
}

export interface SwdWonderDef {
  id: string;
  name: string;
  artKey: string;
  resourceCost: SwdResources;
  vp: number;
  shields: number;
  effects: SwdWonderEffect[];
}

export interface SwdProgressDef {
  id: string;
  name: string;
  artKey: string;
  effects: SwdProgressEffect[];
}

export interface SwdStructureSlot {
  /** Stable index within the current age structure (0–19). */
  index: number;
  row: number;
  /** Column within the row (0-based). */
  col: number;
  /** Absolute column used for overlap geometry. */
  absCol: number;
  faceUp: boolean;
  /** Slot indices that cover this card (must be empty for accessibility). */
  coveredBy: number[];
}

export interface SwdStructureCard {
  slotIndex: number;
  cardId: string;
  faceUp: boolean;
  removed: boolean;
}

export interface SwdPlayerPublic {
  id: string;
  name: string;
  coins: number;
  /** Built card instance ids (defs looked up via cardId). */
  buildings: string[];
  wonders: Array<{ wonderId: string; built: boolean; usedCardId?: string }>;
  progress: string[];
  /** Science symbols held (including Law). */
  scienceSymbols: SwdScienceSymbol[];
}

export interface SwdCostBreakdown {
  coinCost: number;
  tradeCost: number;
  total: number;
  chained: boolean;
  tradeByResource: Partial<
    Record<SwdResource, { units: number; unitPrice: number; subtotal: number }>
  >;
  economyToOpponent: number;
}

export interface SwdScoreBreakdown {
  playerId: string;
  playerName: string;
  blue: number;
  green: number;
  yellow: number;
  purple: number;
  wonders: number;
  progress: number;
  military: number;
  coins: number;
  /** Mathematics etc. already folded into progress; guild VP into purple. */
  total: number;
  blueCardPoints: number;
}

export interface SwdPendingDestroy {
  color: 'brown' | 'grey';
  actorId: string;
}

export interface SwdPendingLibrary {
  options: string[];
}

export type SwdAction =
  | { type: 'draft_wonder'; wonderId: string }
  | {
      type: 'play_card';
      slotIndex: number;
      disposition: 'build' | 'discard' | 'wonder';
      wonderId?: string;
    }
  | { type: 'choose_progress'; tokenId: string }
  | { type: 'choose_discard_build'; cardId: string }
  | { type: 'destroy_opponent_card'; cardId: string }
  | { type: 'choose_age_starter'; starterId: string };

export type SwdMotionKind = 'build' | 'discard' | 'wonder' | 'draft' | 'mausoleum';

export interface SwdMotionMove {
  kind: SwdMotionKind;
  playerId: string;
  slotIndex?: number;
  cardId?: string;
  wonderId?: string;
}

export interface SwdMotion {
  seq: number;
  moves: SwdMotionMove[];
}

export interface SwdState {
  phase: SwdPhase;
  age: SwdAge;
  players: [SwdPlayerPublic, SwdPlayerPublic];
  /** Seat index whose turn it is (or who must resolve a pending choice). */
  currentPlayerIndex: number;
  /** Conflict pawn: negative favors players[0], positive favors players[1]. Range -9..9. */
  conflictPawn: number;
  /** Loot tokens still on the board (absolute positions 3 and 6 each side). */
  militaryLoot: { pos: number; coins: number }[];
  structure: SwdStructureCard[];
  discard: string[];
  boardProgress: string[];
  boxProgress: string[];
  /** Wonders still available to draft this round. */
  draftOffer: string[];
  /** Draft pick order indices into players — length 8 across two rounds. */
  draftPickOrder: number[];
  draftPickIndex: number;
  wondersBuiltCount: number;
  pendingDestroy: SwdPendingDestroy | null;
  pendingLibrary: SwdPendingLibrary | null;
  /** After resolving a follow-up, grant an extra turn to this seat if set. */
  pendingExtraTurn: number | null;
  /** Player who took the last card of the previous age (tie-break for starter). */
  lastCardPlayerIndex: number;
  /** Seat that may choose the next age starter. */
  ageStarterChooserIndex: number | null;
  result: (GameResult & { kind: SwdVictoryKind; scores?: SwdScoreBreakdown[] }) | null;
  lastEvent?: string;
  motion: SwdMotion | null;
  motionSeq: number;
}

export interface SwdPlayerView {
  phase: SwdPhase;
  age: SwdAge;
  myPlayerId: string;
  currentPlayerId: string;
  canAct: boolean;
  players: SwdPlayerPublic[];
  conflictPawn: number;
  /** From my perspective: negative = toward me, positive = toward opponent. */
  conflictFromMySide: number;
  militaryLoot: { pos: number; coins: number }[];
  structure: Array<{
    slotIndex: number;
    row: number;
    col: number;
    absCol: number;
    accessible: boolean;
    faceUp: boolean;
    removed: boolean;
    /** null when face-down and not yet revealed to anyone. */
    card: SwdCardDef | null;
    /** Which back art to show when face-down (guild ≠ age-3). */
    cardBack: SwdCardBack;
  }>;
  discard: SwdCardDef[];
  boardProgress: SwdProgressDef[];
  draftOffer: SwdWonderDef[];
  draftPickIndex: number;
  wondersBuiltCount: number;
  pendingDestroy: SwdPendingDestroy | null;
  pendingLibrary: SwdPendingLibrary | null;
  libraryOptions: SwdProgressDef[];
  ageStarterChooserId: string | null;
  /** Cost preview for accessible cards when it is my turn. */
  buildCosts: Record<number, SwdCostBreakdown>;
  wonderCosts: Record<string, SwdCostBreakdown>;
  discardValue: number;
  myUnbuiltWonders: SwdWonderDef[];
  result: SwdState['result'];
  lastEvent?: string;
  motion: SwdMotion | null;
}
