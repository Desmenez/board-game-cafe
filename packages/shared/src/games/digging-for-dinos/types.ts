import type { GameResult } from '../../platform/game.js';
import type { DfdEra, DfdPaleoColor, DfdPaleoFace, DfdSpecies } from './catalog.js';

export type {
  DfdEra,
  DfdPaleoColor,
  DfdPaleoFace,
  DfdPieceDef,
  DfdSpecies,
  DfdSpeciesDef,
} from './catalog.js';

export {
  DFD_ACHIEVEMENT_ASSETS,
  DFD_BADGE_VERSIONS,
  DFD_BACK_VERSIONS,
  DFD_DIAGONAL_DIRS,
  DFD_DIGIT_VERSIONS,
  DFD_ICON_VERSIONS,
  DFD_ORTHOGONAL_DIRS,
  DFD_PALEO_COLORS,
  DFD_SPECIES_DEFS,
  DFD_SPECIES_LABEL_EN,
  DFD_SPECIES_LABEL_TH,
  DFD_SPECIES_ORDER,
  DFD_TILE_VERSIONS,
  DFD_TOKEN_VERSIONS,
  DIGGING_FOR_DINOS_ACHIEVEMENT_TITLE,
  DIGGING_FOR_DINOS_CLOUD_FOLDER,
  DIGGING_FOR_DINOS_COVER_VERSION,
  DIGGING_FOR_DINOS_DINO_TRIGGER,
  DIGGING_FOR_DINOS_ERAS,
  DIGGING_FOR_DINOS_ID,
  DIGGING_FOR_DINOS_MAX_PLAYERS,
  DIGGING_FOR_DINOS_MIN_PLAYERS,
  DIGGING_FOR_DINOS_TILES_PER_ERA,
  DIGGING_FOR_DINOS_TITLE,
  DIGGING_FOR_DINOS_TITLE_TH,
  DIGGING_FOR_DINOS_TOTAL_TILES,
  assertDfdCatalogIntegrity,
  dfdBackPath,
  dfdBadgePath,
  dfdBoardSizeForPlayers,
  dfdCloudinaryPath,
  dfdCoverPath,
  dfdDigitPath,
  dfdEraTilePrototypes,
  dfdIconPath,
  dfdInitialDealCount,
  dfdPieceDef,
  dfdPieceKey,
  dfdSpeciesDef,
  dfdTilePath,
  dfdTokenPath,
} from './catalog.js';

// ============================================================
// Core entities
// ============================================================

export interface DfdCoord {
  row: number;
  col: number;
}

export interface DfdFossilTile {
  id: string;
  era: DfdEra;
  species: DfdSpecies;
  pieceRow: number;
  pieceCol: number;
  incompleteValue: number;
  artKey: string;
}

export interface DfdSkeleton {
  id: string;
  species: DfdSpecies;
  pieces: DfdFossilTile[];
  completed: boolean;
}

export interface DfdPaleontologist {
  id: string;
  playerId: string;
  index: 0 | 1;
  color: DfdPaleoColor;
  face: DfdPaleoFace;
  /** null during setup before placement. */
  row: number | null;
  col: number | null;
}

export interface DfdSeat {
  id: string;
  name: string;
  color: DfdPaleoColor;
  museum: DfdSkeleton[];
}

export type DfdPhase = 'setup_place' | 'turn_move' | 'optional_flip' | 'game_over';

export type DfdFinalTrigger = 'era3_empty' | 'fourth_dino' | null;

export interface DfdMotionMove {
  kind: 'place' | 'move' | 'flip' | 'collect' | 'refill' | 'complete' | 'score';
  playerId?: string;
  paleontologistId?: string;
  from?: DfdCoord;
  to?: DfdCoord;
  tileId?: string;
  species?: DfdSpecies;
}

export interface DfdMotionEvent {
  seq: number;
  moves: DfdMotionMove[];
  message: string;
}

export interface DfdPlayerScore {
  playerId: string;
  name: string;
  total: number;
  completedVpList: number[];
  completedCount: number;
  incompletePoints: number;
  completedPoints: number;
  skeletons: Array<{
    id: string;
    species: DfdSpecies;
    completed: boolean;
    points: number;
  }>;
}

// ============================================================
// State
// ============================================================

export interface DiggingForDinosState {
  phase: DfdPhase;
  playerOrder: string[];
  /** Index of first player (P0) within playerOrder. Always 0 after shuffle order. */
  firstPlayerId: string;
  seats: Record<string, DfdSeat>;
  boardSize: 4 | 5;
  /** Row-major grid; null = empty / impassable. */
  board: (DfdFossilTile | null)[][];
  paleontologists: DfdPaleontologist[];
  /** Face-down stacks — never expose order via getPlayerView. */
  eraStacks: {
    1: DfdFossilTile[];
    2: DfdFossilTile[];
    3: DfdFossilTile[];
  };
  /** Setup: 1 = orthogonal CCW from last, 2 = diagonal CW from first. */
  setupPass: 1 | 2;
  /** Who places next during setup. */
  setupPlayerId: string | null;
  currentPlayerId: string | null;
  finalRound: boolean;
  finalTrigger: DfdFinalTrigger;
  /**
   * After final round triggers, players who still owe a turn this round
   * (those after the triggering player up through Pn-1). Empty when the
   * triggering player was already Pn-1.
   */
  finalRoundRemainingIds: string[];
  lastEvent: string;
  motion: DfdMotionEvent | null;
  /** Monotonic per-game motion sequence (never leaked via getPlayerView). */
  motionSeq: number;
  /** Monotonic per-game skeleton id counter (never leaked via getPlayerView). */
  nextSkeletonSeq: number;
  result: GameResult | null;
  scores: DfdPlayerScore[] | null;
  /** Set during optional_flip — the player who may flip. */
  optionalFlipPlayerId: string | null;
  /** Just-moved paleontologist (for UI). */
  lastMovedPaleontologistId: string | null;
}

// ============================================================
// Actions
// ============================================================

export type DiggingForDinosAction =
  | { type: 'place_paleontologist'; row: number; col: number }
  | { type: 'move'; paleontologistId: string; row: number; col: number }
  | { type: 'optional_flip'; paleontologistId: string }
  | { type: 'optional_flip_skip' };

// ============================================================
// Player view (public board + museums; stack counts only)
// ============================================================

export interface DfdPublicPaleontologist {
  id: string;
  playerId: string;
  index: 0 | 1;
  color: DfdPaleoColor;
  face: DfdPaleoFace;
  row: number | null;
  col: number | null;
}

export interface DfdPublicSeat {
  id: string;
  name: string;
  color: DfdPaleoColor;
  museum: DfdSkeleton[];
  completedCount: number;
  liveScore: number;
}

export interface DiggingForDinosPlayerView {
  phase: DfdPhase;
  playerOrder: string[];
  firstPlayerId: string;
  boardSize: 4 | 5;
  board: (DfdFossilTile | null)[][];
  paleontologists: DfdPublicPaleontologist[];
  seats: DfdPublicSeat[];
  /** Remaining face-down counts only — never stack order. */
  eraCounts: { 1: number; 2: number; 3: number };
  setupPass: 1 | 2;
  setupPlayerId: string | null;
  /** Face required for current setup placement. */
  setupFace: DfdPaleoFace | null;
  currentPlayerId: string | null;
  finalRound: boolean;
  finalTrigger: DfdFinalTrigger;
  lastEvent: string;
  motion: DfdMotionEvent | null;
  result: GameResult | null;
  scores: DfdPlayerScore[] | null;
  optionalFlipPlayerId: string | null;
  lastMovedPaleontologistId: string | null;
  myPlayerId: string;
  awaitingPlayerIds: string[];
  /** Legal destinations keyed by paleontologist id (only when it's your turn). */
  legalMoves: Record<string, DfdCoord[]>;
  /** True when stuck-fallback (any open tile) is active for you. */
  stuckFallback: boolean;
  /** Open cells legal for setup placement (when it's your setup turn). */
  legalPlaceCells: DfdCoord[];
  canAct: boolean;
}
