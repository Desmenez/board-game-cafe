import type { GameResult } from '../../platform/game.js';
import type { CarcassonneArtKey } from './tileArt.js';
import type { CarcassonneRotation, CarcassonneTileLetter } from './tiles.js';

export const CARCASSONNE_COLORS = ['yellow', 'red', 'green', 'blue', 'black'] as const;
export type CarcassonneColor = (typeof CARCASSONNE_COLORS)[number];

export type CarcassonnePhase = 'placing_tile' | 'placing_meeple' | 'game_over';

export type CarcassonneFeatureKind = 'city' | 'road' | 'cloister' | 'field';

/** Stable id of a feature segment on a placed tile. */
export type CarcassonneSegmentId = `${string}:${CarcassonneFeatureKind}:${number}`;

export interface CarcassonnePlacedTile {
  id: string;
  letter: CarcassonneTileLetter;
  /** Unique Cloudinary art face for this physical tile. */
  artKey: CarcassonneArtKey;
  x: number;
  y: number;
  rotation: CarcassonneRotation;
}

export interface CarcassonneMeeple {
  id: string;
  playerId: string;
  /** Tile id where the meeple sits. */
  tileId: string;
  kind: CarcassonneFeatureKind;
  /** Index into the tile type's cities/roads/fields array; 0 for cloister. */
  featureIndex: number;
  /** Farmers lie down. */
  farmer: boolean;
}

export interface CarcassonneScoreEvent {
  id: string;
  kind: CarcassonneFeatureKind;
  points: number;
  playerIds: string[];
  /** Tile ids that formed the scored feature (cities/roads/cloisters). */
  tileIds: string[];
  endGame: boolean;
}

export interface CarcassonneMotionMove {
  kind: 'place_tile' | 'place_meeple' | 'score' | 'draw' | 'discard';
  playerId: string;
  count?: number;
  tileId?: string;
  letter?: CarcassonneTileLetter;
}

export interface CarcassonneMotion {
  seq: number;
  moves: CarcassonneMotionMove[];
}

export interface CarcassonnePlayerSeat {
  id: string;
  name: string;
  color: CarcassonneColor;
  score: number;
  meeplesInSupply: number;
}

export interface CarcassonneState {
  phase: CarcassonnePhase;
  playerOrder: string[];
  players: Record<string, CarcassonnePlayerSeat>;
  currentPlayerIndex: number;
  /** Sparse board keyed by "x,y". */
  board: Record<string, CarcassonnePlacedTile>;
  meeples: CarcassonneMeeple[];
  /** Face-down remaining art keys. */
  drawPile: CarcassonneArtKey[];
  discardedCount: number;
  /** Current player's drawn tile (hidden from pile; shown to all once drawn). */
  drawnTile: { id: string; letter: CarcassonneTileLetter; artKey: CarcassonneArtKey } | null;
  /** Tile id just placed this turn (meeple must go here). */
  lastPlacedTileId: string | null;
  /** Meeple ids returned this turn — cannot re-place. */
  returnedMeepleIdsThisTurn: string[];
  tileSeq: number;
  meepleSeq: number;
  scoreSeq: number;
  lastScoreEvents: CarcassonneScoreEvent[];
  lastEvent: string;
  result: GameResult | null;
  motion?: CarcassonneMotion;
  motionSeq: number;
}

export type CarcassonneAction =
  | { type: 'place_tile'; x: number; y: number; rotation: CarcassonneRotation }
  | {
      type: 'place_meeple';
      kind: CarcassonneFeatureKind;
      featureIndex: number;
    }
  | { type: 'skip_meeple' };

export interface CarcassonneLegalTilePlacement {
  x: number;
  y: number;
  rotation: CarcassonneRotation;
}

export interface CarcassonneLegalMeepleSlot {
  kind: CarcassonneFeatureKind;
  featureIndex: number;
  farmer: boolean;
}

export interface CarcassonnePublicPlayer {
  id: string;
  name: string;
  color: CarcassonneColor;
  score: number;
  meeplesInSupply: number;
  meeplesOnBoard: number;
}

export interface CarcassonneBoardTileView extends CarcassonnePlacedTile {
  meeples: Array<{
    id: string;
    playerId: string;
    color: CarcassonneColor;
    kind: CarcassonneFeatureKind;
    featureIndex: number;
    farmer: boolean;
  }>;
}

export interface CarcassonnePlayerView {
  phase: CarcassonnePhase;
  playerOrder: string[];
  players: CarcassonnePublicPlayer[];
  currentPlayerId: string;
  isAwaitingMe: boolean;
  board: CarcassonneBoardTileView[];
  /** Only the count — never the letters. */
  drawPileCount: number;
  discardedCount: number;
  /** Drawn tile is public once drawn. */
  drawnTile: { id: string; letter: CarcassonneTileLetter; artKey: CarcassonneArtKey } | null;
  lastPlacedTileId: string | null;
  legalTilePlacements: CarcassonneLegalTilePlacement[];
  legalMeepleSlots: CarcassonneLegalMeepleSlot[];
  lastScoreEvents: CarcassonneScoreEvent[];
  lastEvent: string;
  result: GameResult | null;
  motion?: CarcassonneMotion;
}
