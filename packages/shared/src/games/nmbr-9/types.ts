import type { GameResult } from '../../platform/game.js';
import type { Nmbr9PlacedTile } from './placement.js';
import type { Nmbr9Number, Nmbr9Rotation } from './tiles.js';

export {
  NMBR9_CARD_ASPECT,
  NMBR9_CELL_PX,
  NMBR9_ID,
  NMBR9_MAX_PLAYERS,
  NMBR9_MIN_PLAYERS,
  NMBR9_TIMER_SEC,
  NMBR9_TITLE,
  NMBR9_TOTAL_ROUNDS,
  NMBR9_TILE_MASKS,
  NMBR9_TILE_SQUARES,
  buildNmbr9Deck,
  cellsForPlacement,
  isNmbr9Number,
  isNmbr9Rotation,
  maskBounds,
  maskForRotation,
  rotateMaskClockwise,
  shuffleNmbr9Deck,
  type Nmbr9Number,
  type Nmbr9Rotation,
} from './tiles.js';

export {
  findAutoLevel0Placement,
  levelOccupancy,
  scoreByLevel,
  scoreNmbr9Tiles,
  validateNmbr9Placement,
  type Nmbr9PlacedTile,
  type Nmbr9PlacementFail,
  type Nmbr9PlacementFailReason,
  type Nmbr9PlacementOk,
  type Nmbr9PlacementResult,
} from './placement.js';

// ============================================================
// Lobby options
// ============================================================

export interface Nmbr9LobbyOptions {
  /** When true, 60s countdown starts once every other player has placed. */
  timerEnabled: boolean;
}

export function defaultNmbr9LobbyOptions(): Nmbr9LobbyOptions {
  return { timerEnabled: false };
}

export function parseNmbr9LobbyOptions(raw: unknown): Nmbr9LobbyOptions {
  const defaults = defaultNmbr9LobbyOptions();
  if (!raw || typeof raw !== 'object') return defaults;
  const o = raw as Record<string, unknown>;
  return {
    timerEnabled: o.timerEnabled === true,
  };
}

// ============================================================
// Phases / actions
// ============================================================

export type Nmbr9Phase = 'placing' | 'game_over';

export type Nmbr9Action = {
  type: 'place_tile';
  rotation: Nmbr9Rotation;
  x: number;
  y: number;
  level: number;
};

// ============================================================
// Public view
// ============================================================

export interface Nmbr9PublicPlayer {
  id: string;
  name: string;
  /** Confirmed tiles on this player's board (public). */
  tiles: Nmbr9PlacedTile[];
  score: number;
  hasPlaced: boolean;
  scoreByLevel: Record<number, number>;
}

export interface Nmbr9PlayerView {
  phase: Nmbr9Phase;
  round: number;
  maxRounds: number;
  /** Current face-up number card (null only if somehow empty). */
  currentNumber: Nmbr9Number | null;
  /** Cards left in the draw pile after the current one is out. */
  deckRemaining: number;
  /** Face-up history this game (oldest → newest, includes current). */
  revealedNumbers: Nmbr9Number[];
  players: Nmbr9PublicPlayer[];
  myId: string;
  canAct: boolean;
  timerEnabled: boolean;
  /** Deadline when the last unplaced player must act (timer option). */
  placeEndsAtMs: number | null;
  result: GameResult | null;
  /** Solo excellence hint (≥100). */
  soloExcellent: boolean;
}
