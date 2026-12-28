import type { GameResult } from '../../platform/game.js';
import type { SolstisLobbyOptions } from './lobby.js';
import type { SolstisLandTileId, SolstisPosition } from './panorama.js';
import type { SolstisScoreBreakdown } from './scoring.js';
import type { SolstisSpiritId } from './spirits.js';

export type SolstisPhase =
  | 'turn'
  | 'capture'
  | 'second_chance_capture'
  | 'place_rainbow'
  | 'spirit_encounter'
  | 'spirit_choose'
  | 'place_spirit'
  | 'spirit_effect'
  | 'end_evil_cover'
  | 'game_over';

/** Why the active player is placing rainbows. */
export type SolstisRainbowReason = 'second_chance' | 'trout' | 'relocate' | 'aside_release';

export interface SolstisDisplayStack {
  /** Face-down tile beneath the top, if any. Hidden from players. */
  faceDown: SolstisLandTileId | null;
  /** Face-up top tile available for capture. */
  faceUp: SolstisLandTileId;
}

export interface SolstisPanoramaCell {
  kind: 'land' | 'rainbow';
  /** Present when kind === 'land'. */
  tileId?: SolstisLandTileId;
}

export interface SolstisPlayerSeat {
  id: string;
  name: string;
  hand: SolstisLandTileId[];
  /** Keyed by `${row}-${column}`. */
  panorama: Record<string, SolstisPanoramaCell>;
  placedSpirits: { spiritId: SolstisSpiritId; squareKey: string }[];
  /**
   * Squares completed/consumed — hold a spirit or marked empty when skipped
   * because only one Spirit encounter is allowed per turn.
   */
  consumedSquares: Record<string, SolstisSpiritId | 'empty'>;
  /** Rainbows set aside until the player places their first Land tile. */
  asideRainbows: number;
  handCount: number;
}

export type SolstisResume =
  | { type: 'continue_turn' }
  | { type: 'after_placements_check_spirit' }
  | { type: 'finish_turn' }
  | { type: 'spirit_effect_done' }
  | { type: 'end_game_scoring' };

export type SolstisPending =
  | {
      kind: 'capture';
      playerId: string;
      playedTileId: SolstisLandTileId;
      /** 'hand' = played from hand; 'second_chance' = drawn as second chance. */
      source: 'hand' | 'second_chance';
      eligibleStackIndexes: number[];
    }
  | {
      kind: 'place_rainbow';
      playerId: string;
      remaining: number;
      reason: SolstisRainbowReason;
      /** After placing, resume this follow-up. */
      resume: SolstisResume;
    }
  | {
      kind: 'spirit_encounter';
      playerId: string;
      /** Squares completed this turn that are still open for a Spirit. */
      openSquareKeys: string[];
    }
  | {
      kind: 'spirit_choose';
      playerId: string;
      drawn: SolstisSpiritId[];
      openSquareKeys: string[];
    }
  | {
      kind: 'place_spirit';
      playerId: string;
      spiritId: SolstisSpiritId;
      openSquareKeys: string[];
      /** When drawing Evil + normal, the normal spirit is placed; evil stays beside. */
      alsoKeepEvil: boolean;
    }
  | {
      kind: 'spirit_effect';
      playerId: string;
      spiritId: SolstisSpiritId;
      /** Effect-specific payload. */
      effect:
        | { type: 'trout' }
        | { type: 'deer' }
        | { type: 'beetle'; eligibleStackIndexes: number[] }
        | { type: 'relocate_after_land'; tileId: SolstisLandTileId };
    }
  | {
      kind: 'end_evil_cover';
      /** Player who holds the Evil Spirit (victim). */
      holderId: string;
      /** Opponent who chooses which spirit to cover. */
      chooserId: string;
    };

export interface SolstisMotionEvent {
  seq: number;
  kind: string;
  message: string;
}

export interface SolstisState {
  phase: SolstisPhase;
  options: SolstisLobbyOptions;
  playerOrder: string[];
  seats: Record<string, SolstisPlayerSeat>;
  currentPlayerIndex: number;
  /** Extra full turn granted by Marmot after finishing the current turn. */
  marmotExtraTurn: boolean;
  /** Deer: draw 2 instead of 1 at end of this turn. */
  deerDrawBonus: boolean;
  landDrawPile: SolstisLandTileId[];
  display: SolstisDisplayStack[];
  rainbowSupply: number;
  spiritDrawPile: SolstisSpiritId[];
  spiritFaceUp: SolstisSpiritId[];
  /** Player id holding the Evil Spirit beside their panorama, or null. */
  evilHolderId: string | null;
  /** Spirit covered by Evil at end game (set during end_evil_cover). */
  evilCoveredSpiritId: SolstisSpiritId | null;
  pending: SolstisPending | null;
  /**
   * Squares newly completed during the current turn (before encounter resolution).
   * Cleared when the turn's Spirit encounter finishes or is skipped.
   */
  turnCompletedSquares: string[];
  /** True once a Spirit encounter has been resolved this turn. */
  spiritEncounterUsedThisTurn: boolean;
  scores: SolstisScoreBreakdown[] | null;
  winners: string[];
  result: GameResult | null;
  lastEvent: string;
  eventSeq: number;
  motion: SolstisMotionEvent | null;
  history: string[];
  /** Consecutive skips when land pile empty and no captures — end when both skipped. */
  consecutiveSkips: number;
}

export type SolstisAction =
  | { type: 'play_tile'; tileId: SolstisLandTileId }
  | { type: 'skip_turn' }
  | { type: 'choose_capture'; displayIndex: number }
  | { type: 'place_rainbow'; row: number; column: number }
  | { type: 'spirit_draw_two' }
  | { type: 'spirit_take_face_up'; spiritId: SolstisSpiritId }
  | { type: 'spirit_keep'; spiritId: SolstisSpiritId }
  | { type: 'place_spirit'; squareKey: string }
  | { type: 'deer_play'; tileId: SolstisLandTileId }
  | { type: 'beetle_take'; displayIndex: number }
  | { type: 'evil_cover'; spiritId: SolstisSpiritId };

export interface SolstisPublicSeat {
  id: string;
  name: string;
  handCount: number;
  panorama: Record<string, SolstisPanoramaCell>;
  placedSpirits: { spiritId: SolstisSpiritId; squareKey: string }[];
  consumedSquares: Record<string, SolstisSpiritId | 'empty'>;
  asideRainbows: number;
  isCurrent: boolean;
}

export interface SolstisPublicDisplayStack {
  faceUp: SolstisLandTileId;
  hasFaceDown: boolean;
}

export interface SolstisPlayerView {
  gameId: 'solstis';
  phase: SolstisPhase;
  myId: string;
  options: SolstisLobbyOptions;
  playerOrder: string[];
  currentPlayerId: string;
  seats: SolstisPublicSeat[];
  you: {
    id: string;
    hand: SolstisLandTileId[];
    panorama: Record<string, SolstisPanoramaCell>;
    placedSpirits: { spiritId: SolstisSpiritId; squareKey: string }[];
    asideRainbows: number;
  } | null;
  display: SolstisPublicDisplayStack[];
  landDrawCount: number;
  rainbowSupply: number;
  spiritDrawCount: number;
  spiritFaceUp: SolstisSpiritId[];
  evilHolderId: string | null;
  evilCoveredSpiritId: SolstisSpiritId | null;
  /** Pending prompt visible to the acting player (secrets filtered). */
  pending: SolstisPending | null;
  canAct: boolean;
  validRainbowPositions: SolstisPosition[];
  validSpiritSquares: string[];
  scores: SolstisScoreBreakdown[] | null;
  winners: string[];
  result: GameResult | null;
  lastEvent: string;
  eventSeq: number;
  motion: SolstisMotionEvent | null;
  history: string[];
  marmotExtraTurn: boolean;
  deerDrawBonus: boolean;
}
