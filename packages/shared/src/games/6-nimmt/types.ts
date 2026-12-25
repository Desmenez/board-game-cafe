import type { GameResult } from '../../platform/game.js';
export {
  SIX_NIMMT_ACHIEVEMENT_TITLE,
  SIX_NIMMT_BULLHEAD_VERSION,
  SIX_NIMMT_CARD_BACK_VERSION,
  SIX_NIMMT_CARD_VERSIONS,
  SIX_NIMMT_CLOUD_FOLDER,
  SIX_NIMMT_COVER_VERSION,
  SIX_NIMMT_FULL_DECK_MAX,
  SIX_NIMMT_HAND_SIZE,
  SIX_NIMMT_ID,
  SIX_NIMMT_MAX_PLAYERS,
  SIX_NIMMT_MIN_PLAYERS,
  SIX_NIMMT_ROW_COUNT,
  SIX_NIMMT_ROW_MAX_BEFORE_TAKE,
  SIX_NIMMT_TABLE_BG_VERSION,
  SIX_NIMMT_TITLE,
  SIX_NIMMT_TOTAL_BULLHEADS,
  bullheadsForCard,
  bullheadsForCards,
  createSixNimmtDeck,
  findSixNimmtTargetRow,
  isSixNimmtLowCard,
  shuffleSixNimmtDeck,
  sixNimmtCardPublicId,
  sixNimmtCardTier,
  sixNimmtDeckMax,
} from './cards.js';

// ============================================================
// Lobby options
// ============================================================

export type SixNimmtDeckMode = 'standard' | 'tactics';
export type SixNimmtTargetScore = 66 | 33 | 'single_round';

export interface SixNimmtLobbyOptions {
  deckMode: SixNimmtDeckMode;
  targetScore: SixNimmtTargetScore;
}

export function defaultSixNimmtLobbyOptions(): SixNimmtLobbyOptions {
  return { deckMode: 'standard', targetScore: 66 };
}

export function parseSixNimmtLobbyOptions(raw: unknown): SixNimmtLobbyOptions {
  const defaults = defaultSixNimmtLobbyOptions();
  if (!raw || typeof raw !== 'object') return defaults;
  const o = raw as Record<string, unknown>;
  const deckMode: SixNimmtDeckMode = o.deckMode === 'tactics' ? 'tactics' : 'standard';
  let targetScore: SixNimmtTargetScore = 66;
  if (o.targetScore === 33 || o.targetScore === '33') targetScore = 33;
  else if (o.targetScore === 'single_round') targetScore = 'single_round';
  else if (o.targetScore === 66 || o.targetScore === '66') targetScore = 66;
  return { deckMode, targetScore };
}

// ============================================================
// Phases / actions
// ============================================================

export type SixNimmtPhase = 'select_card' | 'choose_row' | 'round_end' | 'game_over';

export type SixNimmtAction =
  | { type: 'select_card'; card: number }
  | { type: 'choose_row'; rowIndex: 0 | 1 | 2 | 3 }
  | { type: 'ack_round' };

// ============================================================
// State
// ============================================================

export interface SixNimmtPlayerSeat {
  id: string;
  name: string;
  /** Private hand, sorted ascending. */
  hand: number[];
  /** Secret until all players have selected this turn. */
  selectedCard: number | null;
  roundPenalty: number;
  totalPenalty: number;
  /** Cards taken this round (bullheads), never returned to hand. */
  roundBullPile: number[];
}

export interface SixNimmtPendingPlay {
  playerId: string;
  card: number;
}

export interface SixNimmtResolutionStep {
  seq: number;
  playerId: string;
  card: number;
  targetRow: number;
  tookRow: boolean;
  takenCards: number[];
  bullheadsGained: number;
  wasLowCardChoice: boolean;
}

export interface SixNimmtMotionMove {
  kind: 'place' | 'take_row' | 'reveal';
  playerId: string;
  card?: number;
  rowIndex?: number;
  count?: number;
}

export interface SixNimmtMotion {
  seq: number;
  moves: SixNimmtMotionMove[];
}

export interface SixNimmtState {
  phase: SixNimmtPhase;
  playerOrder: string[];
  players: Record<string, SixNimmtPlayerSeat>;
  /** 4 table rows; each row is ascending by placement order (last = end of row). */
  rows: number[][];
  turnNo: number;
  roundNo: number;
  deckMode: SixNimmtDeckMode;
  targetScore: SixNimmtTargetScore;
  deckMax: number;
  /** Remaining cards after deal (standard may have leftovers; tactics should be empty). */
  leftoverDeck: number[];
  /** Ascending queue of cards still to place this turn. */
  pendingQueue: SixNimmtPendingPlay[];
  /** All selected cards after everyone locked in (visible). */
  revealedPlays: SixNimmtPendingPlay[] | null;
  choosingPlayerId: string | null;
  choosingCard: number | null;
  lastTurnResolution: SixNimmtResolutionStep[];
  resolutionSeq: number;
  roundAcks: string[];
  result: GameResult | null;
  lastEvent: string;
  eventSeq: number;
  motion: SixNimmtMotion | null;
}

// ============================================================
// Player view
// ============================================================

export interface SixNimmtPublicPlayer {
  id: string;
  name: string;
  handCount: number;
  hasSelected: boolean;
  roundPenalty: number;
  totalPenalty: number;
  roundBullPileCount: number;
}

export interface SixNimmtPlayerView {
  phase: SixNimmtPhase;
  myId: string;
  canAct: boolean;
  playerOrder: string[];
  players: SixNimmtPublicPlayer[];
  rows: number[][];
  turnNo: number;
  roundNo: number;
  deckMode: SixNimmtDeckMode;
  targetScore: SixNimmtTargetScore;
  deckMax: number;
  /** Viewer's hand only. */
  hand: number[];
  /** Viewer's current selection during select_card (hidden from others). */
  mySelectedCard: number | null;
  revealedPlays: SixNimmtPendingPlay[] | null;
  pendingQueue: SixNimmtPendingPlay[];
  choosingPlayerId: string | null;
  choosingCard: number | null;
  lastTurnResolution: SixNimmtResolutionStep[];
  roundAcks: string[];
  result: GameResult | null;
  lastEvent: string;
  eventSeq: number;
  motion: SixNimmtMotion | null;
  /** Convenience: bullheads in viewer's round pile. */
  myRoundBullPile: number[];
}
