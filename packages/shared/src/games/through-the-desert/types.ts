import type { GameResult } from '../../platform/game.js';

export const THROUGH_THE_DESERT_ID = 'through-the-desert';

/**
 * Camel (caravan) colours — unrelated to rider colours.
 * Thai: เหลือง, เขียว, แดง, เขียวอมฟ้า, ม่วง.
 */
export const TTD_CAMEL_COLOURS = ['yellow', 'green', 'red', 'teal', 'purple'] as const;
export type TtdCamelColour = (typeof TTD_CAMEL_COLOURS)[number];

/**
 * Rider / seat colours (player markers). `green` also exists as a camel colour —
 * keep `TtdCamelColour` and `TtdRiderColour` separate in all APIs.
 */
export const TTD_RIDER_COLOURS = ['blue', 'green', 'pink', 'cream', 'orange'] as const;
export type TtdRiderColour = (typeof TTD_RIDER_COLOURS)[number];

/**
 * Camel pile size excluding leaders (team rules expert).
 * FFG English rulebook lists 34 pastel camels per colour in the box — noted in report.
 */
export const TTD_CAMELS_PER_COLOUR = 35;

/** Camels removed from each colour pile at setup (team spec). FFG: 10 / 5. */
export const TTD_SUPPLY_REMOVE: Record<2 | 3 | 4 | 5, number> = {
  2: 8,
  3: 4,
  4: 0,
  5: 0,
};

export const TTD_OASIS_POINTS = 5;
export const TTD_LARGEST_CARAVAN_SOLE = 10;
export const TTD_LARGEST_CARAVAN_TIE = 5;
export const TTD_AREA_POINTS_PER_EMPTY_HEX = 1;

export const TTD_WATER_TOKEN_VALUES = [1, 2, 3] as const;
export type TtdWaterValue = (typeof TTD_WATER_TOKEN_VALUES)[number];

/**
 * Bag composition for shuffling onto printed waterhole cells.
 * Mountain side has 43 holes; night side 35 — deal from this bag (and extras if needed).
 */
export const TTD_WATER_TOKENS_PER_VALUE = 15;

export type TtdPhase = 'place_leaders' | 'place_camels' | 'game_over';

export type TtdAction =
  | { type: 'place-leader'; colour: TtdCamelColour; hexId: number }
  | { type: 'place-camel'; colour: TtdCamelColour; hexId: number }
  /** 5p only: each seat drops one camel colour before leader placement. */
  | { type: 'ban-colour'; colour: TtdCamelColour };

export type TtdTerrain = 'desert' | 'mountain' | 'oasis_pool' | 'water_hole';

/** Printed board side — `day` = mountain side (default), `night` = reverse. */
export type TtdBoardSide = 'day' | 'night';

export interface TtdHexStatic {
  id: number;
  /** Offset column (flat-top printed grid). */
  col: number;
  /** Offset row (flat-top printed grid). */
  row: number;
  /** Axial q (derived from offset; useful for debugging). */
  q: number;
  /** Axial r (derived from offset; useful for debugging). */
  r: number;
  terrain: TtdTerrain;
}

export interface TtdLobbyOptions {
  /** Mountain side (`day`) is the default / base map. */
  boardSide: TtdBoardSide;
}

export function defaultTtdLobbyOptions(): TtdLobbyOptions {
  return { boardSide: 'day' };
}

export function parseTtdLobbyOptions(raw: unknown): TtdLobbyOptions {
  const defaults = defaultTtdLobbyOptions();
  if (!raw || typeof raw !== 'object') return defaults;
  const o = raw as Record<string, unknown>;
  return { boardSide: o.boardSide === 'night' ? 'night' : 'day' };
}

export interface TtdPiece {
  playerId: string;
  colour: TtdCamelColour;
  /** True for the initial rider camel. */
  isLeader: boolean;
}

export interface TtdHexState {
  id: number;
  /** Face-up water token while still on the board; null once taken or never placed. */
  waterToken: TtdWaterValue | null;
  /** Palm tree present (oasis). Oasis pools without a tree are ordinary desert after setup. */
  hasOasis: boolean;
  /** Closed-off enclosure — nobody may place here. */
  enclosed: boolean;
  piece: TtdPiece | null;
}

export interface TtdEnclosure {
  id: string;
  ownerId: string;
  colour: TtdCamelColour;
  hexIds: number[];
  /** Empty hexes that score at end (oasis palm hexes excluded). */
  scoringHexCount: number;
}

export interface TtdScoreBreakdown {
  playerId: string;
  name: string;
  water: number;
  oasis: number;
  area: number;
  largestCaravan: number;
  total: number;
  /** Per-colour caravan sizes (leaders included). */
  caravanSizes: Record<TtdCamelColour, number>;
  /** Bonus awarded per colour (0, 5, or 10). */
  caravanBonuses: Record<TtdCamelColour, number>;
}

export interface TtdPlayerSeat {
  id: string;
  name: string;
  riderColour: TtdRiderColour;
  /** Camel colours this seat may control (4 in a 5p game after bans). */
  colours: TtdCamelColour[];
  /** Hidden water-token values (face-down). */
  waterTokens: TtdWaterValue[];
  /** Visible oasis points (+5 chips). */
  oasisPoints: number;
  /** Oasis hex ids already scored by each of this seat's caravans. */
  oasisScored: Partial<Record<TtdCamelColour, number[]>>;
  enclosureIds: string[];
}

export interface TtdState {
  phase: TtdPhase;
  playerCount: number;
  /**
   * Reserved for a 2–3p divider. Printed Allplay grid has no divider data —
   * always `false` (full board) until a small-area map is provided.
   */
  smallMap: boolean;
  /** Printed board side in play. */
  boardSide: TtdBoardSide;
  playerOrder: string[];
  activePlayerId: string;
  players: Record<string, TtdPlayerSeat>;
  hexes: TtdHexState[];
  /** Shared camel piles (excluding leaders already on the board). */
  supply: Record<TtdCamelColour, number>;
  enclosures: TtdEnclosure[];
  /** How many camels the active player still places this turn. */
  camelsLeftThisTurn: number;
  /** 0-based count of camel-phase turns started (drives opening 1-camel seats). */
  camelTurnIndex: number;
  /** True after a colour pile hit 0 during the current turn (finish the turn, then end). */
  endAfterTurn: boolean;
  /**
   * 5p: seats that still must ban a colour. Empty once ready for leaders.
   * Order follows playerOrder.
   */
  pendingColourBans: string[];
  /** Colours already banned in 5p (no two seats ban the same). */
  bannedColours: TtdCamelColour[];
  /** First-leader colour uniqueness tracking (one entry per seat that has placed ≥1 leader). */
  firstLeaderColours: Partial<Record<string, TtdCamelColour>>;
  lastEvent: string;
  result: GameResult | null;
  scoreBreakdown: TtdScoreBreakdown[] | null;
}

/** Public hex view — board water markers are face-up; claimed seat tokens stay private. */
export interface TtdPublicHex {
  id: number;
  waterPresent: boolean;
  /** Face-up value while the token remains on the board. */
  waterToken: TtdWaterValue | null;
  hasOasis: boolean;
  enclosed: boolean;
  piece: TtdPiece | null;
}

export interface TtdPublicPlayer {
  id: string;
  name: string;
  riderColour: TtdRiderColour;
  colours: TtdCamelColour[];
  /** Count only — values stay private until game_over. */
  waterTokenCount: number;
  /** Revealed only at game_over (or for self via privateWaterTokens). */
  waterPoints: number | null;
  oasisPoints: number;
  /** Preview of end-game area points from claimed enclosures. */
  areaPointsPreview: number;
  enclosureCount: number;
  /** Visible running total excluding hidden water (and excluding largest-caravan until end). */
  visibleScore: number;
  caravanSizes: Record<TtdCamelColour, number>;
}

export interface TtdPlayerView {
  phase: TtdPhase;
  playerCount: number;
  smallMap: boolean;
  boardSide: TtdBoardSide;
  playerOrder: string[];
  activePlayerId: string;
  myId: string;
  canAct: boolean;
  players: TtdPublicPlayer[];
  hexes: TtdPublicHex[];
  supply: Record<TtdCamelColour, number>;
  enclosures: TtdEnclosure[];
  camelsLeftThisTurn: number;
  endAfterTurn: boolean;
  pendingColourBans: string[];
  bannedColours: TtdCamelColour[];
  /** Colours still legal for my next leader (empty when not my leader turn). */
  legalLeaderColours: TtdCamelColour[];
  legalLeaderHexIds: number[];
  /** Hex ids legal for the selected colour when placing camels — filled for active colour keys. */
  legalCamelHexIdsByColour: Partial<Record<TtdCamelColour, number[]>>;
  /** My face-down water values (private). */
  privateWaterTokens: TtdWaterValue[];
  lastEvent: string;
  result: GameResult | null;
  scoreBreakdown: TtdScoreBreakdown[] | null;
}

export function ttdSupplyForPlayerCount(n: number): number {
  const remove = TTD_SUPPLY_REMOVE[(n as 2 | 3 | 4 | 5) ?? 4] ?? 0;
  return TTD_CAMELS_PER_COLOUR - remove;
}

/** Camels to place for a camel-phase turn index (0 = first turn of the phase). */
export function ttdCamelsForTurnIndex(playerCount: number, camelTurnIndex: number): number {
  if (playerCount === 2) return camelTurnIndex === 0 ? 1 : 2;
  // 3–5: first two turns place 1 each
  return camelTurnIndex <= 1 ? 1 : 2;
}

/** @deprecated Use ttdCamelsForTurnIndex */
export function ttdCamelsOnFirstTurn(playerCount: number, seatIndex: number): number {
  return ttdCamelsForTurnIndex(playerCount, seatIndex);
}
