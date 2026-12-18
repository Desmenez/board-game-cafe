import type { GameResult } from '../../platform/game.js';
import type { KingdominoColor, KingdominoTerrain } from './deck.js';

export const KINGDOMINO_LINE_SIZE = 4;

export type KingdominoTwoPlayerMode = 'normal' | 'mighty-duel';
export type KingdominoPhase = 'pick' | 'place' | 'game_over';
export type KingdominoOrientation = 0 | 90 | 180 | 270;

export interface KingdominoLobbyOptions {
  /** 2p only: classic 24-tile 5×5 vs Mighty Duel 48-tile 7×7. */
  twoPlayerMode: KingdominoTwoPlayerMode;
  middleKingdom: boolean;
  harmony: boolean;
}

export function defaultKingdominoLobbyOptions(): KingdominoLobbyOptions {
  return {
    twoPlayerMode: 'normal',
    middleKingdom: false,
    harmony: false,
  };
}

export function parseKingdominoLobbyOptions(raw: unknown): KingdominoLobbyOptions {
  const defaults = defaultKingdominoLobbyOptions();
  if (!raw || typeof raw !== 'object') return defaults;
  const o = raw as Record<string, unknown>;
  return {
    twoPlayerMode: o.twoPlayerMode === 'mighty-duel' ? 'mighty-duel' : 'normal',
    middleKingdom: o.middleKingdom === true,
    harmony: o.harmony === true,
  };
}

/** Sparse kingdom cell — castle is wild for adjacency. */
export type KingdominoCellKind = KingdominoTerrain | 'castle';

export interface KingdominoCell {
  kind: KingdominoCellKind;
  crowns: number;
  /** Domino number that painted this square (undefined for starting castle). */
  dominoNumber?: number;
  half?: 'left' | 'right';
  orientation?: KingdominoOrientation;
}

export type KingdominoCoordKey = `${number},${number}`;

export function coordKey(x: number, y: number): KingdominoCoordKey {
  return `${x},${y}`;
}

export function parseCoordKey(key: string): { x: number; y: number } {
  const [xs, ys] = key.split(',');
  return { x: Number(xs), y: Number(ys) };
}

export interface KingdominoKingdom {
  /** Castle always at 0,0. */
  cells: Record<KingdominoCoordKey, KingdominoCell>;
  /** Dominoes discarded because no legal placement existed. */
  discardedCount: number;
}

export interface KingdominoKing {
  id: string;
  playerId: string;
  color: KingdominoColor;
  /** 0 for first king; 1 for second king in 2p. */
  seatIndex: number;
}

export interface KingdominoLineSlot {
  dominoNumber: number;
  /** King currently reserved on this slot (null if free / discarded leftover). */
  kingId: string | null;
}

export interface KingdominoTerritoryScore {
  terrain: KingdominoTerrain;
  squares: number;
  crowns: number;
  points: number;
}

export interface KingdominoScoreBreakdown {
  playerId: string;
  name: string;
  color: KingdominoColor;
  territories: KingdominoTerritoryScore[];
  territoryPoints: number;
  middleKingdomBonus: number;
  harmonyBonus: number;
  total: number;
  largestTerritory: number;
  totalCrowns: number;
}

export type KingdominoMotionKind = 'pick' | 'place' | 'discard';

export interface KingdominoMotionMove {
  kind: KingdominoMotionKind;
  playerId: string;
  kingId?: string;
  dominoNumber: number;
  count: number;
}

export interface KingdominoMotion {
  seq: number;
  moves: KingdominoMotionMove[];
}

export interface KingdominoPlayerSeat {
  id: string;
  name: string;
  color: KingdominoColor;
  kingdom: KingdominoKingdom;
}

export interface KingdominoState {
  phase: KingdominoPhase;
  playerOrder: string[];
  players: Record<string, KingdominoPlayerSeat>;
  kings: KingdominoKing[];
  /** Face-down remaining pile (numbers). */
  drawPile: number[];
  gridSize: 5 | 7;
  roundsTotal: number;
  /** 1-based round index for the current place/pick cycle. */
  round: number;
  twoPlayerMode: KingdominoTwoPlayerMode;
  middleKingdom: boolean;
  harmony: boolean;
  /**
   * Line whose kings dictate place order (and hold claimed tiles).
   * Empty only before the very first pick completes into a place cycle.
   */
  currentLine: KingdominoLineSlot[];
  /** Next offer line being drafted onto (null on last round / before first draw settles). */
  nextLine: KingdominoLineSlot[] | null;
  /**
   * King ids in place/pick order for this cycle.
   * First round pick: random king order. Later: currentLine top→bottom.
   */
  turnKingOrder: string[];
  turnKingIndex: number;
  /** True while resolving first-round picks (no place step). */
  firstRoundPick: boolean;
  /**
   * Mighty Duel opening: A picks 1, B picks 2, remaining auto to A.
   * `null` when not in that special setup.
   */
  duelSetup: { pickerOrder: string[]; pickCount: number } | null;
  /** Domino discarded this round in 3p (unpicked leftover). */
  lastDiscardedDomino: number | null;
  lastEvent: string;
  result: GameResult | null;
  scores: KingdominoScoreBreakdown[] | null;
  motion?: KingdominoMotion;
  motionSeq: number;
}

export type KingdominoAction =
  | { type: 'pick-domino'; lineIndex: number }
  | {
      type: 'place-domino';
      /** Anchor cell for the left half (in printed orientation before rotation). */
      x: number;
      y: number;
      orientation: KingdominoOrientation;
    }
  | { type: 'discard-domino' };

export interface KingdominoPublicPlayer {
  id: string;
  name: string;
  color: KingdominoColor;
  kingdom: KingdominoKingdom;
  scoreLive: KingdominoScoreBreakdown;
  discardedCount: number;
}

export interface KingdominoLegalPlacement {
  x: number;
  y: number;
  orientation: KingdominoOrientation;
}

export interface KingdominoPlayerView {
  phase: KingdominoPhase;
  playerOrder: string[];
  players: KingdominoPublicPlayer[];
  kings: KingdominoKing[];
  gridSize: 5 | 7;
  roundsTotal: number;
  round: number;
  twoPlayerMode: KingdominoTwoPlayerMode;
  middleKingdom: boolean;
  harmony: boolean;
  currentLine: KingdominoLineSlot[];
  nextLine: KingdominoLineSlot[] | null;
  drawPileCount: number;
  turnKingOrder: string[];
  turnKingIndex: number;
  activeKingId: string | null;
  activePlayerId: string | null;
  firstRoundPick: boolean;
  duelSetup: KingdominoState['duelSetup'];
  lastDiscardedDomino: number | null;
  lastEvent: string;
  result: GameResult | null;
  scores: KingdominoScoreBreakdown[] | null;
  motion?: KingdominoMotion;
  /** True when this seat must place or pick right now. */
  canAct: boolean;
  isAwaitingMe: boolean;
  pendingDominoNumber: number | null;
  legalPlacements: KingdominoLegalPlacement[];
  mustDiscard: boolean;
}
