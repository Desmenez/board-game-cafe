import type { GameResult } from '../../platform/game.js';
import {
  SABOTEUR_BASE_MAX_PLAYERS,
  SABOTEUR_BASE_MIN_PLAYERS,
  SABOTEUR_S2_MAX_PLAYERS,
  SABOTEUR_S2_MIN_PLAYERS,
  type SaboteurDoor,
  type SaboteurRotation,
} from './catalog.js';

export {
  SABOTEUR_ACHIEVEMENT_TITLE,
  SABOTEUR_BASE_MAX_PLAYERS,
  SABOTEUR_BASE_MIN_PLAYERS,
  SABOTEUR_COVER_VERSION,
  SABOTEUR_CLOUD_FOLDER,
  SABOTEUR_DRAW_BACK_ID,
  SABOTEUR_DRAW_BACK_VERSION,
  SABOTEUR_GOAL_BACK_ID,
  SABOTEUR_GOAL_BACK_VERSION,
  SABOTEUR_GOLD_BACK_ID,
  SABOTEUR_GOLD_BACK_VERSION,
  SABOTEUR_GOLD_TOKEN_VERSIONS,
  SABOTEUR_ID,
  SABOTEUR_MAX_PLAYERS,
  SABOTEUR_MIN_PLAYERS,
  SABOTEUR_PATH_GEOMETRY,
  SABOTEUR_ROLE_BACK_ID,
  SABOTEUR_ROLE_BACK_VERSION,
  SABOTEUR_S2_MAX_PLAYERS,
  SABOTEUR_S2_MIN_PLAYERS,
  SABOTEUR_TITLE,
  SABOTEUR_TOTAL_ROUNDS,
  assertSaboteurBasePathCounts,
  rotateEdge,
  rotateGeometry,
  OPPOSITE_EDGE,
  type SaboteurDoor,
  type SaboteurEdge,
  type SaboteurPathGeometry,
  type SaboteurRotation,
} from './catalog.js';

// ============================================================
// Edition / lobby
// ============================================================

export type SaboteurEdition = 'base' | 'saboteur2';

export interface SaboteurLobbyOptions {
  edition: SaboteurEdition;
}

export function defaultSaboteurLobbyOptions(): SaboteurLobbyOptions {
  return { edition: 'base' };
}

export function parseSaboteurLobbyOptions(raw: unknown): SaboteurLobbyOptions {
  const defaults = defaultSaboteurLobbyOptions();
  if (!raw || typeof raw !== 'object') return defaults;
  const o = raw as Record<string, unknown>;
  if (o.edition === 'base' || o.edition === 'saboteur2') {
    return { edition: o.edition };
  }
  return defaults;
}

export function saboteurPlayerRange(edition: SaboteurEdition): { min: number; max: number } {
  if (edition === 'saboteur2') {
    return { min: SABOTEUR_S2_MIN_PLAYERS, max: SABOTEUR_S2_MAX_PLAYERS };
  }
  return { min: SABOTEUR_BASE_MIN_PLAYERS, max: SABOTEUR_BASE_MAX_PLAYERS };
}

export function validateSaboteurPlayerCount(
  edition: SaboteurEdition,
  n: number,
): { ok: true } | { ok: false; reason: string } {
  const { min, max } = saboteurPlayerRange(edition);
  if (n < min || n > max) {
    const label = edition === 'saboteur2' ? 'Saboteur 2' : 'ภาคหลัก';
    return { ok: false, reason: `${label} เล่นได้ ${min}–${max} คน (ตอนนี้ ${n} คน)` };
  }
  return { ok: true };
}

// ============================================================
// Roles / tools / cards
// ============================================================

export type SaboteurBaseRole = 'miner' | 'saboteur';
export type SaboteurS2Role =
  | 'blue_miner'
  | 'green_miner'
  | 'boss'
  | 'profiteer'
  | 'geologist'
  | 'saboteur';
export type SaboteurRole = SaboteurBaseRole | SaboteurS2Role;

export type SaboteurTool = 'pickaxe' | 'lantern' | 'minecart';

export type SaboteurCardKind = 'path' | 'action' | 'start' | 'goal' | 'role' | 'gold' | 'back';

export type SaboteurActionType =
  | 'broken_tool'
  | 'repair'
  | 'dual_repair'
  | 'rockfall'
  | 'map'
  | 'theft'
  | 'hands_off'
  | 'trapped'
  | 'freedom'
  | 'inspection'
  | 'change_hats'
  | 'swap_hands';

export type SaboteurGoalType = 'gold' | 'stone';

export interface SaboteurCardDef {
  /** Stable instance prefix / art id (e.g. card-034) */
  artId: string;
  kind: SaboteurCardKind;
  actionType?: SaboteurActionType;
  tools?: readonly SaboteurTool[];
  goalType?: SaboteurGoalType;
  goldValue?: 1 | 2 | 3;
  role?: SaboteurRole;
  edition: 'base' | 's2' | 'back';
}

export interface SaboteurCardInstance {
  id: string;
  artId: string;
  kind: SaboteurCardKind;
  actionType?: SaboteurActionType;
  tools?: SaboteurTool[];
  goalType?: SaboteurGoalType;
  goldValue?: 1 | 2 | 3;
  role?: SaboteurRole;
  edition: 'base' | 's2' | 'back';
}

export interface SaboteurBoardTile {
  cardId: string;
  artId: string;
  x: number;
  y: number;
  rotation: SaboteurRotation;
  /** Start / revealed goal / path */
  tileKind: 'start' | 'goal' | 'path';
  goalType?: SaboteurGoalType;
  faceUp: boolean;
  door?: SaboteurDoor | null;
  hasLadder?: boolean;
  hasCrystal?: boolean;
}

export interface SaboteurCoord {
  x: number;
  y: number;
}

export const SABOTEUR_START: SaboteurCoord = { x: 0, y: 0 };
export const SABOTEUR_GOAL_COORDS: readonly SaboteurCoord[] = [
  { x: 8, y: -2 },
  { x: 8, y: 0 },
  { x: 8, y: 2 },
];

export type SaboteurPhase = 'playing' | 'gold_draft' | 'theft_resolve' | 'round_end' | 'game_over';

export type SaboteurTurnStep = 'play' | 'done';

export interface SaboteurPlayerStatus {
  brokenTools: SaboteurTool[];
  trapped: boolean;
  /** Saboteur 2: Theft card in front of player */
  hasTheft: boolean;
  /** Order index when Theft was played (higher = more recent) */
  theftOrder: number | null;
}

export interface SaboteurPlayerSeat {
  id: string;
  name: string;
  hand: SaboteurCardInstance[];
  role: SaboteurRole | null;
  /** Base: face-down gold cards; S2: nugget total */
  goldCards: SaboteurCardInstance[];
  goldNuggets: number;
  status: SaboteurPlayerStatus;
  /** Roles this player has privately inspected */
  inspectedRoles: Record<string, SaboteurRole>;
  /** Private map peeks: goal key "x,y" → goalType */
  mapPeeks: Record<string, SaboteurGoalType>;
}

export interface SaboteurRoundSummary {
  roundNumber: number;
  goldReached: boolean;
  connectorId: string | null;
  roles: Record<string, SaboteurRole>;
  goldGained: Record<string, number>;
  crystalCount?: number;
  winnersLabel: string;
}

export interface SaboteurMotionMove {
  kind: string;
  [key: string]: unknown;
}

export interface SaboteurState {
  phase: SaboteurPhase;
  edition: SaboteurEdition;
  roundNumber: number;
  totalRounds: number;
  playerOrder: string[];
  players: Record<string, SaboteurPlayerSeat>;
  currentPlayerId: string;
  /** Last player who played a card (for next-round starter) */
  lastActorId: string | null;
  board: Record<string, SaboteurBoardTile>;
  drawPile: SaboteurCardInstance[];
  discardPile: SaboteurCardInstance[];
  /** Face-down removed (S2): reshuffled next round */
  removedPile: SaboteurCardInstance[];
  unusedRoles: SaboteurRole[];
  /** Base gold nugget deck for miner draft */
  goldDeck: SaboteurCardInstance[];
  /** Gold draft: face-down pile being passed */
  goldDraftPile: SaboteurCardInstance[];
  goldDraftCurrentId: string | null;
  goldDraftMinerOrder: string[];
  /** Theft resolution queue (player ids) */
  theftQueue: string[];
  theftCurrentId: string | null;
  roundSummaries: SaboteurRoundSummary[];
  roundAcks: string[];
  pendingReveal: { x: number; y: number; goalType: SaboteurGoalType } | null;
  privatePeek: {
    playerId: string;
    kind: 'map' | 'inspection';
    goalKey?: string;
    goalType?: SaboteurGoalType;
    targetId?: string;
    role?: SaboteurRole;
  } | null;
  lastEvent: string;
  result: GameResult | null;
  eventSeq: number;
  motion: { seq: number; moves: SaboteurMotionMove[] } | null;
  /** Next theft order counter */
  nextTheftOrder: number;
}

// ============================================================
// Actions
// ============================================================

export type SaboteurAction =
  | {
      type: 'play-path';
      cardId: string;
      x: number;
      y: number;
      rotation: SaboteurRotation;
    }
  | {
      type: 'play-broken-tool';
      cardId: string;
      targetId: string;
      tool: SaboteurTool;
    }
  | {
      type: 'play-repair';
      cardId: string;
      targetId: string;
      tool: SaboteurTool;
    }
  | { type: 'play-rockfall'; cardId: string; x: number; y: number }
  | { type: 'play-map'; cardId: string; x: number; y: number }
  | { type: 'play-theft'; cardId: string }
  | { type: 'play-hands-off'; cardId: string; targetId: string }
  | { type: 'play-trapped'; cardId: string; targetId: string }
  | { type: 'play-freedom'; cardId: string; targetId: string }
  | { type: 'play-inspection'; cardId: string; targetId: string }
  | { type: 'play-change-hats'; cardId: string; targetId: string }
  | { type: 'play-swap-hands'; cardId: string; targetId: string }
  | {
      type: 'discard-fix-status';
      cardIds: [string, string];
      status: 'pickaxe' | 'lantern' | 'minecart' | 'trapped' | 'theft';
    }
  | { type: 'pass'; cardIds: string[] }
  | { type: 'ack-peek' }
  | { type: 'pick-gold'; cardId: string }
  | { type: 'theft-steal'; targetId: string }
  | { type: 'ack-round' };

// ============================================================
// Player view (sanitized)
// ============================================================

export interface SaboteurPublicPlayer {
  id: string;
  name: string;
  handCount: number;
  status: SaboteurPlayerStatus;
  /** Revealed after round / game over, or inspected by viewer */
  role: SaboteurRole | null;
  /** Base: hidden until game end; S2: hasGold for Theft targeting */
  goldNuggets: number | null;
  hasGold: boolean;
  goldCardCount: number;
}

export interface SaboteurPlayerView {
  phase: SaboteurPhase;
  edition: SaboteurEdition;
  roundNumber: number;
  totalRounds: number;
  playerOrder: string[];
  players: SaboteurPublicPlayer[];
  currentPlayerId: string;
  myId: string;
  myHand: SaboteurCardInstance[];
  myRole: SaboteurRole | null;
  myGoldCards: SaboteurCardInstance[];
  myGoldNuggets: number;
  myMapPeeks: Record<string, SaboteurGoalType>;
  myInspectedRoles: Record<string, SaboteurRole>;
  board: SaboteurBoardTile[];
  drawCount: number;
  discardCount: number;
  removedCount: number;
  canAct: boolean;
  isMyTurn: boolean;
  goldDraftPileCount: number;
  /** Only for the current gold-draft picker — face-down card ids */
  goldDraftCards: SaboteurCardInstance[];
  goldDraftCurrentId: string | null;
  theftCurrentId: string | null;
  theftQueue: string[];
  roundSummaries: SaboteurRoundSummary[];
  roundAcks: string[];
  pendingReveal: SaboteurState['pendingReveal'];
  privatePeek: SaboteurState['privatePeek'] | null;
  lastEvent: string;
  result: GameResult | null;
  eventSeq: number;
  motion: SaboteurState['motion'];
  awaitingPlayerIds: string[];
}

export const SABOTEUR_TOOL_LABEL_TH: Record<SaboteurTool, string> = {
  pickaxe: 'ขวาน',
  lantern: 'ตะเกียง',
  minecart: 'รถเข็น',
};

export const SABOTEUR_ROLE_LABEL_TH: Record<SaboteurRole, string> = {
  miner: 'คนขุดทอง',
  saboteur: 'ซาโบเตอร์',
  blue_miner: 'คนขุดทองน้ำเงิน',
  green_miner: 'คนขุดทองเขียว',
  boss: 'หัวหน้า',
  profiteer: 'นายหน้า',
  geologist: 'นักธรณีวิทยา',
};

export function cellKey(x: number, y: number): string {
  return `${x},${y}`;
}

export function parseCellKey(key: string): SaboteurCoord {
  const [xs, ys] = key.split(',');
  return { x: Number(xs), y: Number(ys) };
}

export function baseHandSize(playerCount: number): number {
  if (playerCount <= 5) return 6;
  if (playerCount <= 7) return 5;
  return 4;
}

export function baseRoleCounts(playerCount: number): { saboteurs: number; miners: number } {
  const table: Record<number, { saboteurs: number; miners: number }> = {
    3: { saboteurs: 1, miners: 3 },
    4: { saboteurs: 1, miners: 4 },
    5: { saboteurs: 2, miners: 4 },
    6: { saboteurs: 2, miners: 5 },
    7: { saboteurs: 3, miners: 5 },
    8: { saboteurs: 3, miners: 6 },
    9: { saboteurs: 3, miners: 7 },
    10: { saboteurs: 4, miners: 7 },
  };
  return table[playerCount] ?? { saboteurs: 1, miners: 3 };
}

export function saboteurPayout(saboteurCount: number): number {
  if (saboteurCount <= 0) return 0;
  if (saboteurCount === 1) return 4;
  if (saboteurCount <= 3) return 3;
  return 2;
}

export function s2BasePayout(w: number): number {
  if (w <= 0) return 0;
  if (w === 1) return 5;
  if (w === 2) return 4;
  if (w === 3) return 3;
  if (w === 4) return 2;
  return 1;
}

export function emptyStatus(): SaboteurPlayerStatus {
  return {
    brokenTools: [],
    trapped: false,
    hasTheft: false,
    theftOrder: null,
  };
}
