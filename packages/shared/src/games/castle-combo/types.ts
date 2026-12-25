import type { GameResult } from '../../platform/game.js';
import type {
  CastleComboAbility,
  CastleComboCardDef,
  CastleComboDiscount,
  CastleComboLocation,
  CastleComboScoringScroll,
  CastleComboShield,
} from './catalog.js';
import type { CastleComboCoord } from './placement.js';

export type {
  CastleComboAbility,
  CastleComboCardDef,
  CastleComboDiscount,
  CastleComboDiscountAppliesTo,
  CastleComboGainEffect,
  CastleComboLocation,
  CastleComboScoringScroll,
  CastleComboShield,
  CastleComboShieldCounts,
} from './catalog.js';

export type { CastleComboBounds, CastleComboCoord } from './placement.js';

export {
  CASTLE_COMBO_ACHIEVEMENT_TITLE,
  CASTLE_COMBO_CARD_DEFS,
  CASTLE_COMBO_CARD_VERSIONS,
  CASTLE_COMBO_CASTLE_DEFS,
  CASTLE_COMBO_CLOUD_FOLDER,
  CASTLE_COMBO_COVER_VERSION,
  CASTLE_COMBO_FACE_DOWN_GOLD,
  CASTLE_COMBO_FACE_DOWN_KEYS,
  CASTLE_COMBO_ID,
  CASTLE_COMBO_MAX_PLAYERS,
  CASTLE_COMBO_MIN_PLAYERS,
  CASTLE_COMBO_OFFICIAL_SHIELD_COUNTS,
  CASTLE_COMBO_SCOREPAD_VERSION,
  CASTLE_COMBO_SHIELD_LABEL_TH,
  CASTLE_COMBO_SHIELDS,
  CASTLE_COMBO_STARTING_GOLD,
  CASTLE_COMBO_STARTING_KEYS,
  CASTLE_COMBO_TITLE,
  CASTLE_COMBO_TITLE_TH,
  CASTLE_COMBO_TOKEN_VERSIONS,
  CASTLE_COMBO_TURNS_PER_PLAYER,
  CASTLE_COMBO_VILLAGE_DEFS,
  assertCastleComboCatalogIntegrity,
  castleComboCardUrl,
  castleComboCloudinaryUrl,
  castleComboCoverUrl,
  castleComboDefById,
  castleComboScorepadUrl,
  castleComboTokenUrl,
  countCastleComboShields,
} from './catalog.js';

export {
  castleComboBounds,
  isOrthogonallyAdjacent,
  isValidCastleComboPlacement,
  normalizeCastleComboCoord,
  normalizeCastleComboCoords,
  validCastleComboPlacements,
} from './placement.js';

// ============================================================
// Tableau cards / seats
// ============================================================

export interface CastleComboPlacedCard {
  /** Unique instance id for this placement (defId + sequence). */
  instanceId: string;
  defId: string;
  faceUp: boolean;
  x: number;
  y: number;
  /** Gold currently stored on this card's purse (0 if no purse / face-down). */
  purseGold: number;
}

export interface CastleComboPlayerSeat {
  id: string;
  name: string;
  gold: number;
  keys: number;
  tableau: CastleComboPlacedCard[];
  /** Turns completed (0..9). Game ends when all seats have 9. */
  turnsCompleted: number;
}

// ============================================================
// Phases / pending prompts
// ============================================================

export type CastleComboPhase =
  | 'turn'
  | 'ability'
  | 'end_gold_alloc'
  | 'game_over';

/** Sub-step within an active turn (before ability resolution). */
export type CastleComboTurnStep =
  | 'key_or_recruit'
  | 'place_card'
  | 'resolve_ability'
  | 'cleanup';

export type CastleComboPendingAbility =
  | {
      kind: 'choice';
      playerId: string;
      cardInstanceId: string;
      defId: string;
      options: CastleComboAbility[];
    }
  | {
      kind: 'neighbor';
      playerId: string;
      cardInstanceId: string;
      defId: string;
      /** Ability payload that needs a neighbor target. */
      ability: CastleComboAbility;
    }
  | {
      kind: 'discard_display';
      playerId: string;
      cardInstanceId: string;
      defId: string;
      location: CastleComboLocation;
      gainGoldEqualToPrintedCost?: boolean;
      gainKeysEqualToPrintedCost?: boolean;
    };

export interface CastleComboScoreLine {
  defId: string;
  nameTh: string;
  points: number;
  detail: string;
}

export interface CastleComboPlayerScore {
  playerId: string;
  name: string;
  scrollPoints: number;
  keyPoints: number;
  total: number;
  leftoverGold: number;
  lines: CastleComboScoreLine[];
}

// ============================================================
// State / view / actions
// ============================================================

export interface CastleComboMotionEvent {
  seq: number;
  kind: string;
  message: string;
}

export interface CastleComboState {
  phase: CastleComboPhase;
  turnStep: CastleComboTurnStep;
  players: CastleComboPlayerSeat[];
  currentPlayerIndex: number;
  /** Whether the active player already spent their optional Key this turn. */
  keySpentThisTurn: boolean;
  messengerAt: CastleComboLocation;
  /** When a location is emptied permanently, Messenger is locked here. */
  messengerLocked: boolean;
  castleDeck: string[];
  villageDeck: string[];
  castleDisplay: string[];
  villageDisplay: string[];
  castleDiscard: string[];
  villageDiscard: string[];
  /** Locations removed from the game (Empty Location edge case). */
  removedLocations: CastleComboLocation[];
  pendingAbility: CastleComboPendingAbility | null;
  /** Card just recruited, awaiting placement. */
  pendingRecruit: {
    defId: string;
    faceUp: boolean;
    paidGold: number;
  } | null;
  scores: CastleComboPlayerScore[] | null;
  winners: string[];
  result: GameResult | null;
  lastEvent: string;
  eventSeq: number;
  motion: CastleComboMotionEvent | null;
  history: string[];
}

export interface CastleComboPublicPlacedCard {
  instanceId: string;
  faceUp: boolean;
  x: number;
  y: number;
  purseGold: number;
  /** Present only when faceUp (or when viewer owns a face-down? — never leak faces). */
  defId: string | null;
  def: CastleComboCardDef | null;
}

export interface CastleComboPublicSeat {
  id: string;
  name: string;
  gold: number;
  keys: number;
  turnsCompleted: number;
  tableau: CastleComboPublicPlacedCard[];
  /** Valid placement slots for this seat (only meaningful for active placer). */
  validPlacements?: CastleComboCoord[];
}

export interface CastleComboPlayerView {
  gameId: 'castle-combo';
  phase: CastleComboPhase;
  turnStep: CastleComboTurnStep;
  myId: string;
  currentPlayerId: string;
  keySpentThisTurn: boolean;
  messengerAt: CastleComboLocation;
  messengerLocked: boolean;
  castleDisplay: CastleComboCardDef[];
  villageDisplay: CastleComboCardDef[];
  castleDiscard: CastleComboCardDef[];
  villageDiscard: CastleComboCardDef[];
  castleDeckCount: number;
  villageDeckCount: number;
  removedLocations: CastleComboLocation[];
  players: CastleComboPublicSeat[];
  pendingAbility: CastleComboPendingAbility | null;
  pendingRecruit: CastleComboState['pendingRecruit'];
  scores: CastleComboPlayerScore[] | null;
  winners: string[];
  result: GameResult | null;
  lastEvent: string;
  eventSeq: number;
  motion: CastleComboMotionEvent | null;
  history: string[];
  you: CastleComboPublicSeat | null;
}

export type CastleComboAction =
  | { type: 'spend_key'; mode: 'move_messenger' | 'refresh_display' }
  | { type: 'skip_key' }
  | {
      type: 'recruit';
      displayIndex: 0 | 1 | 2;
      faceUp: boolean;
      x: number;
      y: number;
    }
  | { type: 'choose_ability_option'; optionIndex: number }
  | { type: 'choose_neighbor'; neighborId: string }
  | { type: 'choose_display_discard'; displayIndex: 0 | 1 | 2 }
  | { type: 'confirm_end_gold_alloc' };
