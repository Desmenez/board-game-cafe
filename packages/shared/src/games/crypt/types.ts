import type { GameResult } from '../../platform/game.js';
import {
  CRYPT_REMAINS_A_RECOVER_COUNT,
  CRYPT_TREASURE_TYPES,
  type CryptSetupMark,
  type CryptTreasureType,
} from './deck.js';

export {
  CRYPT_BACK_PUBLIC_IDS,
  CRYPT_COLLECTOR_VERSIONS,
  CRYPT_COVER,
  CRYPT_REMAINS_A_RECOVER_COUNT,
  CRYPT_TOKEN_VERSIONS,
  CRYPT_TREASURE_DEFS,
  CRYPT_TREASURE_TYPES,
  CRYPT_TURN_CARD_VERSIONS,
  CRYPT_TYPE_LABEL_TH,
  cryptBackPublicId,
  cryptCollectorPublicId,
  type CryptSetupMark,
  type CryptTreasureDef,
  type CryptTreasureType,
} from './deck.js';

export const CRYPT_ID = 'crypt';
export const CRYPT_TITLE = 'Crypt';
export const CRYPT_MIN_PLAYERS = 2;
export const CRYPT_MAX_PLAYERS = 4;
export const CRYPT_DICE_PER_PLAYER = 3;
export const CRYPT_POTTERY_B_MS = 20_000;

export const CRYPT_PLAYER_COLORS = ['black', 'blue', 'white', 'red'] as const;
export type CryptPlayerColor = (typeof CRYPT_PLAYER_COLORS)[number];

export const CRYPT_COLOR_LABEL_TH: Record<CryptPlayerColor, string> = {
  black: 'ดำ',
  blue: 'น้ำเงิน',
  white: 'ขาว',
  red: 'แดง',
};

export type CryptCollectorSide = 'A' | 'B';

export type CryptCollectorSides = Record<CryptTreasureType, CryptCollectorSide>;

export interface CryptLobbyOptions {
  collectorSides: CryptCollectorSides;
}

export function defaultCryptLobbyOptions(): CryptLobbyOptions {
  return {
    collectorSides: {
      idol: 'A',
      jewelry: 'A',
      pottery: 'A',
      manuscript: 'A',
      remains: 'A',
      tapestry: 'A',
    },
  };
}

export function parseCryptLobbyOptions(raw: unknown): CryptLobbyOptions {
  const base = defaultCryptLobbyOptions();
  if (!raw || typeof raw !== 'object') return base;
  const sides = (raw as { collectorSides?: unknown }).collectorSides;
  if (!sides || typeof sides !== 'object') return base;
  const next = { ...base.collectorSides };
  for (const type of CRYPT_TREASURE_TYPES) {
    const v = (sides as Record<string, unknown>)[type];
    if (v === 'A' || v === 'B') next[type] = v;
  }
  return { collectorSides: next };
}

/** Interactive phases shown in TurnSteps / TurnBanner. Auto steps run inside transitions. */
export type CryptPhase = 'pottery_b' | 'dispatch' | 'roll' | 'tiebreak' | 'game_over';

/** Round-step ids for TurnSteps (includes automatic steps). */
export type CryptRoundStep =
  | 'reveal'
  | 'pottery_b'
  | 'dispatch'
  | 'roll'
  | 'collect'
  | 'recover'
  | 'pass_torch';

export type CryptDieLocation = 'available' | 'crypt' | 'exhausted';

export interface CryptDie {
  id: string;
  ownerId: string;
  location: CryptDieLocation;
  /** Crypt slot index while on a treasure. */
  cryptIndex: number | null;
  /** Chosen effort face while placed (1–6). */
  effort: number | null;
  /** Latest roll while resolving; kept for UI after collect. */
  rollResult: number | null;
}

export interface CryptTreasureCard {
  /** Opaque runtime id (never encodes value). */
  id: string;
  publicId: string;
  type: CryptTreasureType;
  value: 1 | 2 | 3 | 4;
  copy: 1 | 2;
}

export interface CryptOwnedTreasure extends CryptTreasureCard {
  faceUp: boolean;
  /** Round index when this card was gained (0-based). */
  gainedRound: number;
}

export interface CryptPlacedDie {
  dieId: string;
  ownerId: string;
  effort: number;
  rollResult: number | null;
  exhausted: boolean;
}

export interface CryptSlot {
  card: CryptTreasureCard;
  faceUp: boolean;
  dice: CryptPlacedDie[];
}

/** How a finished round ended. Kept so the last roll can be shown after the table is cleared. */
export interface CryptLastRound {
  roundIndex: number;
  slots: Array<CryptSlot & { ownerId: string | null }>;
}

export interface CryptPlayer {
  id: string;
  name: string;
  color: CryptPlayerColor;
  seatIndex: number;
  treasures: CryptOwnedTreasure[];
  /** Idol B end-game bonus tier once claimed (4 = first wave, 2 = later). */
  idolBBonus: 4 | 2 | null;
  /** True after this player scored treasure this round (blocks Recover). */
  gainedTreasureThisRound: boolean;
}

export interface CryptScoreBreakdown {
  playerId: string;
  treasurePoints: number;
  collectorBonus: number;
  dieBonus: number;
  total: number;
  details: string[];
}

export interface CryptTiebreakState {
  round: number;
  diceByPlayer: Record<string, number[]>;
  totals: Record<string, number>;
  contenders: string[];
}

export interface CryptState {
  phase: CryptPhase;
  roundStep: CryptRoundStep;
  roundIndex: number;
  totalRounds: number;
  playerOrder: string[];
  players: Record<string, CryptPlayer>;
  dice: Record<string, CryptDie>;
  collectorSides: CryptCollectorSides;
  deck: CryptTreasureCard[];
  discarded: CryptTreasureCard[];
  crypt: CryptSlot[];
  firstPlayerId: string;
  lastPlayerId: string;
  /** Dispatch turn sequence for this round (2p: [fp, fp]). */
  dispatchOrder: string[];
  dispatchTurnIndex: number;
  /** True when the current dispatch turn is the Last Player restriction. */
  dispatchIsLastPlayerTurn: boolean;
  /** Pending placements for the active dispatch player before confirm. */
  pendingPlacements: Array<{ dieId: string; cryptIndex: number; effort: number }>;
  /** Roll queue of placed die ids (First Player order, then left). */
  rollQueue: string[];
  rollQueueIndex: number;
  /** Die currently waiting for Idol A decision after a roll. */
  pendingIdolADieId: string | null;
  /** Face-down crypt peek for Manuscript B (playerId → card ids visible this activation). */
  manuscriptPeekByPlayer: Record<string, string[]>;
  /** Pottery B: players still to answer, in order. */
  potteryBQueue: string[];
  potteryBEndsAtMs: number | null;
  /** Round when the first Idol B wave claimed (null = nobody yet). */
  idolBFirstClaimRound: number | null;
  faceUpCount: number;
  faceDownCount: number;
  lastEvent: string;
  eventSeq: number;
  scores: CryptScoreBreakdown[] | null;
  tiebreak: CryptTiebreakState | null;
  lastRound: CryptLastRound | null;
  result: GameResult | null;
}

export type CryptAction =
  | { type: 'pottery-b-use'; faceDownCryptIndex: number; potteryIds: [string, string] }
  | { type: 'pottery-b-skip' }
  | { type: 'pottery-b-timeout' }
  | {
      type: 'dispatch-set';
      placements: Array<{ dieId: string; cryptIndex: number; effort: number }>;
    }
  | { type: 'dispatch-confirm' }
  | { type: 'dispatch-pass' }
  | { type: 'roll-die' }
  | { type: 'idol-a-reroll'; idolId: string; dieId: string }
  | { type: 'idol-a-skip' }
  | { type: 'remains-a'; remainsIds: [string, string] }
  | { type: 'manuscript-b'; manuscriptId: string }
  | { type: 'tiebreak-roll' };

/** Public view of a crypt slot card. */
export interface CryptViewCard {
  /** Opaque id — for face-down non-owners this is `hidden-<seatSlot>` style. */
  id: string;
  type: CryptTreasureType;
  faceUp: boolean;
  /** Front public id only when face-up or owner-visible. */
  publicId: string | null;
  value: number | null;
  imageKey: string;
}

export interface CryptViewPlacedDie {
  dieId: string;
  ownerId: string;
  color: CryptPlayerColor;
  effort: number;
  rollResult: number | null;
  exhausted: boolean;
}

export interface CryptViewSlot {
  index: number;
  card: CryptViewCard;
  dice: CryptViewPlacedDie[];
  effortByOwner: Array<{ ownerId: string; color: CryptPlayerColor; total: number }>;
}

export interface CryptViewLastRound {
  roundIndex: number;
  /** Face-down cards carry their front only for the player who took them. */
  slots: Array<CryptViewSlot & { ownerId: string | null }>;
}

export interface CryptPileView {
  type: CryptTreasureType;
  /** Face-down count (values hidden). */
  faceDownCount: number;
  /** Face-up cards with values (public). */
  faceUp: Array<{ id: string; value: number; publicId: string }>;
  /** Owner-only: face-down cards with values. */
  faceDownMine?: Array<{ id: string; value: number; publicId: string }>;
}

export interface CryptPublicPlayer {
  id: string;
  name: string;
  color: CryptPlayerColor;
  seatIndex: number;
  availableDice: number;
  exhaustedDice: number;
  piles: CryptPileView[];
  treasureCount: number;
  isFirstPlayer: boolean;
  isLastPlayer: boolean;
  idolBBonus: 4 | 2 | null;
  canRemainsA: boolean;
  canManuscriptB: boolean;
  canPotteryB: boolean;
  canIdolA: boolean;
}

export interface CryptPlayerView {
  gameId: typeof CRYPT_ID;
  phase: CryptPhase;
  roundStep: CryptRoundStep;
  roundIndex: number;
  totalRounds: number;
  myId: string;
  currentPlayerId: string | null;
  canAct: boolean;
  players: CryptPublicPlayer[];
  playerOrder: string[];
  crypt: CryptViewSlot[];
  collectors: Array<{
    type: CryptTreasureType;
    side: CryptCollectorSide;
    publicId: string;
  }>;
  deckCount: number;
  dice: Array<{
    id: string;
    ownerId: string;
    color: CryptPlayerColor;
    location: CryptDieLocation;
    cryptIndex: number | null;
    effort: number | null;
    rollResult: number | null;
  }>;
  myDice: Array<{
    id: string;
    location: CryptDieLocation;
    cryptIndex: number | null;
    effort: number | null;
    rollResult: number | null;
  }>;
  pendingPlacements: Array<{ dieId: string; cryptIndex: number; effort: number }>;
  dispatchIsLastPlayerTurn: boolean;
  rollQueue: string[];
  rollQueueIndex: number;
  rollingDieId: string | null;
  pendingIdolADieId: string | null;
  potteryBEndsAtMs: number | null;
  potteryBCurrentId: string | null;
  /** Manuscript B peek of face-down crypt cards (values) for the viewer only. */
  manuscriptPeek: Array<{
    cryptIndex: number;
    type: CryptTreasureType;
    value: number;
    publicId: string;
  }> | null;
  firstPlayerId: string;
  lastPlayerId: string;
  lastEvent: string;
  scores: CryptScoreBreakdown[] | null;
  tiebreak: CryptTiebreakState | null;
  lastRound: CryptViewLastRound | null;
  result: GameResult | null;
  remainsARecoverCount: typeof CRYPT_REMAINS_A_RECOVER_COUNT;
}

export const CRYPT_ROUND_STEPS: Array<{ id: CryptRoundStep; label: string }> = [
  { id: 'reveal', label: 'เปิดสุสาน' },
  { id: 'pottery_b', label: 'เครื่องปั้น' },
  { id: 'dispatch', label: 'วางคนรับใช้' },
  { id: 'roll', label: 'ทอยเต๋า' },
  { id: 'collect', label: 'เก็บสมบัติ' },
  { id: 'recover', label: 'พักฟื้น' },
  { id: 'pass_torch', label: 'ส่งไฟฉาย' },
];

export function cryptSetupForPlayerCount(n: number): {
  remove: CryptSetupMark[];
  faceUp: number;
  faceDown: number;
  totalRounds: number;
} {
  if (n <= 2) {
    return { remove: ['III', 'IV'], faceUp: 2, faceDown: 1, totalRounds: 8 };
  }
  if (n === 3) {
    return { remove: ['IV'], faceUp: 3, faceDown: 1, totalRounds: 9 };
  }
  return { remove: [], faceUp: 4, faceDown: 2, totalRounds: 8 };
}
