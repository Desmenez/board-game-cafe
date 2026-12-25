import type { GameResult } from '../../platform/game.js';
import type { GoodCrittersCritterId } from './assets.js';
import type {
  GoodCrittersActionKind,
  GoodCrittersLootCard,
  GoodCrittersPayoffCard,
  GoodCrittersPileCard,
  GoodCrittersStashCard,
} from './deck.js';
import type { GoodCrittersLobbyOptions } from './lobby.js';

export * from './assets.js';
export * from './deck.js';
export * from './lobby.js';

export type GoodCrittersPhase =
  | 'show_loot'
  | 'distribute'
  | 'choose_actions'
  | 'resolve'
  | 'game_over';

export type GoodCrittersPayoffSide = 'yes' | 'no';

export interface GoodCrittersPayoffOffer {
  tokenIndex: 0 | 1;
  targetId: string;
  side: GoodCrittersPayoffSide;
  /** Loot card ids from briber's stash and/or payoff card ids. */
  offeredCardIds: string[];
}

/** Public bribe summary — no loot identities for third parties. */
export interface GoodCrittersPublicPayoffOffer {
  briberId: string;
  targetId: string;
  side: GoodCrittersPayoffSide;
  tokenIndex: 0 | 1;
  payoffCount: number;
  lootCount: number;
}

/** Full bribe details for briber and target only. */
export interface GoodCrittersPayoffOfferDetail extends GoodCrittersPublicPayoffOffer {
  offeredLoot: GoodCrittersLootCard[];
  offeredPayoffs: GoodCrittersPayoffCard[];
}

export interface GoodCrittersSeat {
  id: string;
  name: string;
  critterId: GoodCrittersCritterId;
  stash: GoodCrittersStashCard[];
  /** Payoff cards kept outside stash (immune to Rob/Guard). */
  payoffCards: GoodCrittersPayoffCard[];
  /** Remaining unused payoff tokens this round (0–2). Reset each round. */
  payoffTokensAvailable: number;
  /** Public live threat target (other player id), or null. */
  threatTargetId: string | null;
  /** Secret action selection during choose_actions. */
  selectedAction: GoodCrittersActionKind | null;
  lockedIn: boolean;
  /** Revealed during resolve (and out-of-turn Guard). */
  revealedAction: GoodCrittersActionKind | null;
  /** Assigned face-up loot from Step 2 (not yet in stash). */
  assignedLoot: GoodCrittersLootCard[];
}

export interface GoodCrittersStealEvent {
  robberId: string;
  targetId: string;
  /** null when empty stash / blocked with empty robber stash. */
  card: GoodCrittersLootCard | null;
  via: 'rob' | 'guard';
  blocked: boolean;
}

export interface GoodCrittersSkimEvent {
  playerId: string;
  /** Loot taken (after optional Fuzz redraw). null if pile empty. */
  card: GoodCrittersLootCard | null;
  hitFuzz: boolean;
  /** True when this skim was not the first and did nothing. */
  noop: boolean;
}

export interface GoodCrittersPayoffResolveEvent {
  briberId: string;
  targetId: string;
  side: GoodCrittersPayoffSide;
  matched: boolean;
  /** Cards transferred when matched (loot + payoff). */
  transferredLoot: GoodCrittersLootCard[];
  transferredPayoffs: GoodCrittersPayoffCard[];
}

export interface GoodCrittersResolveLog {
  order: string[];
  skim: GoodCrittersSkimEvent | null;
  steals: GoodCrittersStealEvent[];
  payoffs: GoodCrittersPayoffResolveEvent[];
  yesVotes: number;
  noVotes: number;
  voteResult: 'pass' | 'tie' | 'fail' | null;
}

export interface GoodCrittersState {
  phase: GoodCrittersPhase;
  playerOrder: string[];
  seats: Record<string, GoodCrittersSeat>;
  options: GoodCrittersLobbyOptions;
  bossId: string;
  consecutiveBossRounds: number;
  /** Remaining face-down loot pile (may include The Fuzz!). */
  lootPile: GoodCrittersPileCard[];
  /** Face-up center pool (Step 1 / rejected loot +2). */
  centerLoot: GoodCrittersLootCard[];
  /** After failed No vote, next round skips show_loot. */
  skipShowLootNextRound: boolean;
  fuzzTriggered: boolean;
  /** During resolve: whose action is currently being resolved. */
  resolveIndex: number;
  resolveLog: GoodCrittersResolveLog | null;
  /** Snapshot kept after resolve ack advances (optional UI summary). */
  lastResolveLog: GoodCrittersResolveLog | null;
  /** Players who still need to ack the resolve summary before the next round. */
  resolveAckPending: string[];
  /** Pending payoff offers drafted in Step 3 (keyed by briber). */
  payoffOffers: Record<string, GoodCrittersPayoffOffer[]>;
  /**
   * Stolen card identities visible only to giver & receiver until game over.
   * Key: `${viewerId}` → list of steal events they may see fully.
   */
  privateStealSight: Record<string, GoodCrittersStealEvent[]>;
  lastEvent: string;
  round: number;
  result: GameResult | null;
  /** Final stash reveal at game over. */
  finalScores: Record<
    string,
    { stash: GoodCrittersStashCard[]; payoffCount: number; total: number }
  > | null;
}

export type GoodCrittersAction =
  | { type: 'assign_loot'; assignments: Record<string, string[]> }
  | { type: 'confirm_distribution' }
  | { type: 'set_threat'; targetId: string | null }
  | { type: 'select_action'; action: GoodCrittersActionKind }
  | { type: 'set_payoff_offers'; offers: GoodCrittersPayoffOffer[] }
  | { type: 'lock_in' }
  | { type: 'unlock' }
  | { type: 'ack_resolve' };

export interface GoodCrittersPublicSeat {
  id: string;
  name: string;
  critterId: GoodCrittersCritterId;
  stashCount: number;
  payoffCount: number;
  threatTargetId: string | null;
  lockedIn: boolean;
  revealedAction: GoodCrittersActionKind | null;
  assignedLoot: GoodCrittersLootCard[];
  isBoss: boolean;
  /** Only at game_over. */
  stash?: GoodCrittersStashCard[];
  total?: number;
}

export interface GoodCrittersPlayerView {
  phase: GoodCrittersPhase;
  playerOrder: string[];
  seats: GoodCrittersPublicSeat[];
  options: GoodCrittersLobbyOptions;
  bossId: string;
  consecutiveBossRounds: number;
  lootPileCount: number;
  centerLoot: GoodCrittersLootCard[];
  skipShowLootNextRound: boolean;
  fuzzTriggered: boolean;
  fuzzRevealed: boolean;
  resolveIndex: number;
  resolveLog: GoodCrittersResolveLog | null;
  lastResolveLog: GoodCrittersResolveLog | null;
  resolveAckPending: string[];
  /** Public bribe tokens (side + counts only). */
  publicPayoffOffers: GoodCrittersPublicPayoffOffer[];
  lastEvent: string;
  round: number;
  result: GameResult | null;
  you: {
    id: string;
    critterId: GoodCrittersCritterId;
    stash: GoodCrittersStashCard[];
    stashTotal: number;
    payoffCards: GoodCrittersPayoffCard[];
    selectedAction: GoodCrittersActionKind | null;
    lockedIn: boolean;
    threatTargetId: string | null;
    /** Your outgoing bribes with full card details. */
    payoffOffers: GoodCrittersPayoffOfferDetail[];
    /** Incoming bribes targeting you (full card details). */
    incomingPayoffOffers: GoodCrittersPayoffOfferDetail[];
    payoffTokensAvailable: number;
    canAct: boolean;
    /** Steal events involving you (full card identity). */
    privateSteals: GoodCrittersStealEvent[];
    hasAckedResolve: boolean;
  };
  awaitingPlayerIds: string[];
}

export function goodCrittersPhaseLabelTh(phase: GoodCrittersPhase): string {
  switch (phase) {
    case 'show_loot':
      return 'เปิดของกลาง';
    case 'distribute':
      return 'แจกของ';
    case 'choose_actions':
      return 'เลือกแอ็กชัน';
    case 'resolve':
      return 'เปิดแอ็กชัน';
    case 'game_over':
      return 'จบเกม';
  }
}

export function goodCrittersActionLabelTh(action: GoodCrittersActionKind): string {
  switch (action) {
    case 'vote_yes':
      return 'โหวต Yes';
    case 'vote_no':
      return 'โหวต No';
    case 'skim':
      return 'Skim';
    case 'rob':
      return 'Rob';
    case 'guard':
      return 'Guard';
  }
}
