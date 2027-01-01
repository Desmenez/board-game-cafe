import type { GameResult } from '../../platform/game.js';
import { DIXIT_AVAILABLE_SET_IDS, type DixitCardSetId, dixitSetLabel } from './cards.js';

export {
  DIXIT_ALL_SET_IDS,
  DIXIT_AVAILABLE_SET_IDS,
  DIXIT_BASE_BACK_URL,
  DIXIT_CARDS_PER_SET,
  DIXIT_CARD_ASSETS,
  DIXIT_CARD_SETS,
  DIXIT_CLOUD_FOLDER,
  DIXIT_COVER_URL,
  DIXIT_EXPANSION_BACK_URL,
  DIXIT_ID,
  DIXIT_SET_CARD_IDS,
  DIXIT_TITLE,
  DIXIT_UPLOADED_SET_IDS,
  buildDixitDeck,
  buildDixitSetCardIds,
  dixitCardBackImageUrl,
  dixitCardImageUrl,
  dixitCoverImageUrl,
  dixitSetLabel,
  parseDixitCardId,
  type DixitCardImageSize,
  type DixitCardSetDef,
  type DixitCardSetId,
} from './cards.js';

// ============================================================
// Lobby options / modes
// ============================================================

export type DixitMode = 'classic' | 'odyssey' | 'party' | 'teams';

export interface DixitLobbyOptions {
  mode: DixitMode;
  /** Selected expansion / base sets. Default: all currently available sets. */
  cardSets: DixitCardSetId[];
  /**
   * Custom target score. Official rules use 30; other values are an app option.
   * Labelled as custom in the lobby UI.
   */
  targetScore: number;
}

export const DIXIT_DEFAULT_TARGET_SCORE = 30;
export const DIXIT_MIN_PLAYERS = 3;
export const DIXIT_MAX_PLAYERS = 12;
export const DIXIT_CLUE_MAX_LENGTH = 80;

export interface DixitModeRange {
  mode: DixitMode;
  min: number;
  max: number;
  /** Extra allowed counts when not a contiguous range (Teams). */
  allowed?: readonly number[];
  labelTh: string;
}

export const DIXIT_MODE_RANGES: readonly DixitModeRange[] = [
  { mode: 'classic', min: 3, max: 8, labelTh: 'คลาสสิก' },
  { mode: 'odyssey', min: 3, max: 12, labelTh: 'Odyssey (โหวต 2)' },
  { mode: 'party', min: 6, max: 12, labelTh: 'Dixit Party' },
  { mode: 'teams', min: 8, max: 12, allowed: [8, 10, 12], labelTh: 'Dixit for Teams' },
];

export function defaultDixitModeForPlayerCount(n: number): DixitMode {
  if (n >= 9) return 'odyssey';
  return 'classic';
}

export function isDixitModeValidForCount(mode: DixitMode, playerCount: number): boolean {
  const range = DIXIT_MODE_RANGES.find((r) => r.mode === mode);
  if (!range) return false;
  if (range.allowed) return range.allowed.includes(playerCount);
  return playerCount >= range.min && playerCount <= range.max;
}

export function handSizeForMode(mode: DixitMode, playerCount: number): number {
  if (mode === 'party' || mode === 'teams') return 4;
  return playerCount === 3 ? 7 : 6;
}

export function submitCountFor(
  mode: DixitMode,
  playerCount: number,
  isStoryteller: boolean,
): number {
  if (mode === 'party') return 1;
  if (mode === 'teams') return isStoryteller ? 1 : 1;
  if (isStoryteller) return 1;
  return playerCount === 3 ? 2 : 1;
}

export function votesPerPlayer(mode: DixitMode): number {
  if (mode === 'odyssey') return 2;
  return 1;
}

export function defaultDixitLobbyOptions(playerCount?: number): DixitLobbyOptions {
  const n = playerCount ?? 4;
  return {
    mode: defaultDixitModeForPlayerCount(n),
    cardSets: [...DIXIT_AVAILABLE_SET_IDS],
    targetScore: DIXIT_DEFAULT_TARGET_SCORE,
  };
}

export function parseDixitLobbyOptions(raw: unknown, playerCount?: number): DixitLobbyOptions {
  const defaults = defaultDixitLobbyOptions(playerCount);
  if (!raw || typeof raw !== 'object') return defaults;
  const o = raw as Record<string, unknown>;

  let mode: DixitMode = defaults.mode;
  if (o.mode === 'classic' || o.mode === 'odyssey' || o.mode === 'party' || o.mode === 'teams') {
    mode = o.mode;
  }

  let cardSets: DixitCardSetId[] = defaults.cardSets;
  if (Array.isArray(o.cardSets)) {
    const filtered = o.cardSets.filter(
      (id): id is DixitCardSetId =>
        typeof id === 'string' && (DIXIT_AVAILABLE_SET_IDS as readonly string[]).includes(id),
    );
    if (filtered.length > 0) cardSets = [...new Set(filtered)];
  }

  let targetScore = defaults.targetScore;
  if (typeof o.targetScore === 'number' && Number.isFinite(o.targetScore)) {
    targetScore = Math.max(5, Math.min(100, Math.round(o.targetScore)));
  } else if (typeof o.targetScore === 'string' && o.targetScore.trim() !== '') {
    const n = Number(o.targetScore);
    if (Number.isFinite(n)) targetScore = Math.max(5, Math.min(100, Math.round(n)));
  }

  return { mode, cardSets, targetScore };
}

export function dixitModeLabel(mode: DixitMode): string {
  return DIXIT_MODE_RANGES.find((r) => r.mode === mode)?.labelTh ?? mode;
}

// ============================================================
// Phases / actions
// ============================================================

/**
 * Turn parts shown in TurnSteps. Party's trap sits inside `vote` (after
 * everyone has voted, before the score reveal).
 */
export type DixitTurnStep = 'clue' | 'submit' | 'vote' | 'score';

export type DixitPhase =
  | 'clue'
  | 'submit'
  | 'vote'
  | 'trap' // Party only: storyteller secretly traps a card
  | 'score'
  | 'game_over';

export type DixitAction =
  | { type: 'give_clue'; clue: string; cardId?: string }
  | { type: 'submit'; cardIds: string[] }
  | { type: 'vote'; slotNumbers: number[] }
  | { type: 'trap'; slotNumber: number }
  | { type: 'ack_score' };

// ============================================================
// Internal state
// ============================================================

export interface DixitTeam {
  id: string;
  name: string;
  /** Two seat ids. */
  memberIds: [string, string];
  score: number;
}

export interface DixitPlayerSeat {
  id: string;
  name: string;
  hand: string[];
  score: number;
  /** Teams mode only. */
  teamId: string | null;
  /**
   * Cards this player submitted this turn (secret until score).
   * Empty when they have not submitted yet.
   */
  submittedCardIds: string[];
  /**
   * Slot numbers this player voted for (secret until all have voted).
   * Odyssey may list the same slot twice.
   */
  voteSlotNumbers: number[];
  /** Score phase: whether this seat has acknowledged. */
  scoreAcked: boolean;
}

export interface DixitTableCard {
  /** 1-based slot number shown on the table. */
  slotNumber: number;
  cardId: string;
  ownerId: string;
  /** True when this is the storyteller's card (Classic / Odyssey / Teams). */
  isStorytellerCard: boolean;
}

export interface DixitScoreGain {
  playerId: string;
  /** Teams mode: team id that received the points. */
  teamId: string | null;
  points: number;
  detail: string;
}

export interface DixitState {
  phase: DixitPhase;
  mode: DixitMode;
  targetScore: number;
  cardSets: DixitCardSetId[];
  playerOrder: string[];
  players: Record<string, DixitPlayerSeat>;
  teams: DixitTeam[] | null;
  storytellerIndex: number;
  turnNo: number;
  drawPile: string[];
  discardPile: string[];
  /** Storyteller's secret card (Classic / Odyssey / Teams). Null in Party. */
  storytellerCardId: string | null;
  clue: string | null;
  /**
   * Party: hands stay face-down until the clue is given. After the clue,
   * each owner may look; after the turn, hands are passed left face-down.
   */
  partyHandsHidden: boolean;
  /** Shuffled table after submit; null before vote. */
  tableCards: DixitTableCard[] | null;
  /** Party: trapped slot number (set during trap phase). */
  trappedSlotNumber: number | null;
  /** Points awarded this turn (populated in score phase). */
  scoreGains: DixitScoreGain[];
  lastEvent: string;
  eventSeq: number;
  result: GameResult | null;
}

// ============================================================
// Player view (public + viewer-private)
// ============================================================

export interface DixitPublicPlayer {
  id: string;
  name: string;
  score: number;
  handCount: number;
  teamId: string | null;
  hasSubmitted: boolean;
  hasVoted: boolean;
  /** Teams: this seat intends / has locked as the submitting member. */
  isTeamSubmitter: boolean | null;
  scoreAcked: boolean;
}

export interface DixitViewTableCard {
  slotNumber: number;
  /**
   * Opaque slot id for voting (`slot-1` …). Never equals a real card id.
   * Votes always target slot numbers / these ids.
   */
  slotId: string;
  /**
   * Art key used to look up the face image. Present once the card is face-up
   * (vote / trap / score). Absent while the card is still hidden.
   */
  artKey: string | null;
  /** True when this card belongs to the viewer (to block self-votes). */
  isMine: boolean;
  /** Score phase only. */
  ownerId: string | null;
  ownerName: string | null;
  isStorytellerCard: boolean | null;
  /** Aggregated vote counts after reveal. */
  voteCount: number | null;
  /** Party: whether this card was trapped. */
  isTrapped: boolean | null;
}

export interface DixitPlayerView {
  phase: DixitPhase;
  turnStep: DixitTurnStep;
  mode: DixitMode;
  targetScore: number;
  cardSets: DixitCardSetId[];
  myId: string;
  canAct: boolean;
  playerOrder: string[];
  players: DixitPublicPlayer[];
  teams: DixitTeam[] | null;
  storytellerId: string;
  turnNo: number;
  clue: string | null;
  /** Viewer hand. Empty / withheld when Party hands are still face-down. */
  hand: string[];
  handCount: number;
  /** Party: true until the clue is given (and after hand-pass until next clue). */
  handHidden: boolean;
  /** Cards the viewer has already submitted this turn (private). */
  mySubmittedCardIds: string[];
  /** Viewer's current vote picks (private until reveal). */
  myVoteSlotNumbers: number[];
  tableCards: DixitViewTableCard[] | null;
  trappedSlotNumber: number | null;
  scoreGains: DixitScoreGain[];
  drawCount: number;
  discardCount: number;
  votesNeeded: number;
  submitsNeeded: number;
  lastEvent: string;
  eventSeq: number;
  result: GameResult | null;
}

export function dixitTurnStepFromPhase(phase: DixitPhase): DixitTurnStep {
  if (phase === 'trap') return 'vote';
  if (phase === 'game_over') return 'score';
  return phase;
}

export function dixitCardSetsSummary(sets: readonly DixitCardSetId[]): string {
  return sets.map(dixitSetLabel).join(', ');
}
