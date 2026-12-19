import type { GameResult } from '../../platform/game.js';
import {
  SEA_SALT_AND_PAPER_ACHIEVEMENT_TITLE,
  SEA_SALT_AND_PAPER_ID,
  SEA_SALT_AND_PAPER_MAX_PLAYERS,
  SEA_SALT_AND_PAPER_MIN_PLAYERS,
  SEA_SALT_AND_PAPER_TITLE,
  type SsapCardCategory,
  type SsapCardType,
  type SsapColor,
  type SsapEdition,
  type SsapEventTrophy,
} from './catalog.js';

export {
  SEA_SALT_AND_PAPER_ACHIEVEMENT_TITLE,
  SEA_SALT_AND_PAPER_CARD_BACK_VERSION,
  SEA_SALT_AND_PAPER_CLOUD_FOLDER,
  SEA_SALT_AND_PAPER_COVER_VERSION,
  SEA_SALT_AND_PAPER_ID,
  SEA_SALT_AND_PAPER_MAX_PLAYERS,
  SEA_SALT_AND_PAPER_MIN_PLAYERS,
  SEA_SALT_AND_PAPER_TABLE_BG_VERSION,
  SEA_SALT_AND_PAPER_TITLE,
  SEA_SALT_AND_PAPER_VICTORY_TARGETS,
  SSAP_ALL_PLAYING_CARD_DEFS,
  SSAP_BASE_CARD_DEFS,
  SSAP_CARD_VERSIONS,
  SSAP_COLOR_DEFS,
  SSAP_COLOR_HEX,
  SSAP_COLOR_LABEL_TH,
  SSAP_COLORS,
  SSAP_EVENT_RULE_TH,
  SSAP_EXTRA_PEPPER_CARD_DEFS,
  SSAP_EXTRA_SALT_CARD_DEFS,
  SSAP_TYPE_LABEL_TH,
  assertSsapBaseCatalog,
  ssapDefByArtId,
  victoryTargetForPlayerCount,
  type SsapCardCategory,
  type SsapCardDef,
  type SsapCardType,
  type SsapColor,
  type SsapColorDef,
  type SsapEdition,
  type SsapEventTrophy,
} from './catalog.js';

// ============================================================
// Lobby options
// ============================================================

export interface SeaSaltAndPaperLobbyOptions {
  extraSalt: boolean;
  extraPepper: boolean;
  /** Optional: double victory targets (80/70/60). Default false. */
  doublePoints?: boolean;
}

export function defaultSeaSaltAndPaperLobbyOptions(): SeaSaltAndPaperLobbyOptions {
  return { extraSalt: false, extraPepper: false, doublePoints: false };
}

export function parseSeaSaltAndPaperLobbyOptions(raw: unknown): SeaSaltAndPaperLobbyOptions {
  const defaults = defaultSeaSaltAndPaperLobbyOptions();
  if (!raw || typeof raw !== 'object') return defaults;
  const o = raw as Record<string, unknown>;
  return {
    extraSalt: o.extraSalt === true,
    extraPepper: o.extraPepper === true,
    doublePoints: o.doublePoints === true,
  };
}

// ============================================================
// Cards / played groups
// ============================================================

export interface SsapCard {
  id: string;
  artId: string;
  edition: SsapEdition;
  category: SsapCardCategory;
  type: SsapCardType;
  color: SsapColor | null;
}

export type SsapDiscardPileId = 'left' | 'right';

export interface SsapPlayedDuo {
  id: string;
  /** Two (or trio with starfish) card ids that were played */
  cardIds: string[];
  cards: SsapCard[];
  /** Duo pair kind used for scoring / effect */
  duoKind:
    | 'crab'
    | 'boat'
    | 'fish'
    | 'shark_swimmer'
    | 'swimmer_jellyfish'
    | 'lobster_crab'
    | 'shark_shark'
    | 'swimmer_swimmer';
  /** Attached starfish (Extra Salt) — cancels duo effect */
  starfishCardId: string | null;
  starfishCard: SsapCard | null;
  /** Effect was cancelled by starfish */
  effectCancelled: boolean;
}

export interface SsapEventCard {
  id: string;
  artId: string;
  type: SsapCardType;
  trophy: SsapEventTrophy;
}

// ============================================================
// Phases / pending prompts
// ============================================================

export type SsapPhase = 'playing' | 'round_end' | 'game_over';

export type SsapTurnStep =
  | 'draw'
  | 'draw_choose' // drew 2 from deck; pick which to keep
  | 'play'
  | 'end_choice' // STOP / LAST CHANCE modal
  | 'resolve_effect'
  | 'angelfish'; // optional end-of-turn angelfish pick

export type SsapPendingEffect =
  | {
      kind: 'crab_inspect';
      pileId: SsapDiscardPileId | null;
      /** Hermit crab: need cards from both piles */
      hermitMode: boolean;
      takenFrom: SsapDiscardPileId[];
      cardsTaken: number;
      maxTake: number;
    }
  | {
      kind: 'lobster_reveal';
      revealed: SsapCard[];
    }
  | {
      kind: 'steal_target';
      /** shark_swimmer steal, jellyfish lock, shark_shark steal duo, swimmer_swimmer swap */
      mode: 'steal_hand' | 'jellyfish_lock' | 'steal_duo' | 'swap_hand';
      selectedTargetId: string | null;
    }
  | {
      kind: 'swap_pick';
      targetId: string;
      /** Opponent hand is visible only to the acting player during this resolve */
      opponentHand: SsapCard[];
      myCardId: string | null;
      theirCardId: string | null;
    }
  | {
      kind: 'steal_duo_pick';
      targetId: string;
    }
  | {
      kind: 'coral_shield_place';
    }
  | {
      kind: 'keep_event';
      playerId: string;
      /** Player must choose which personal event to keep */
      options: SsapEventCard[];
    }
  | {
      kind: 'angelfish_pick';
    };

export type SsapRoundEndReason =
  | 'stop'
  | 'last_chance_won'
  | 'last_chance_lost'
  | 'empty_deck'
  | 'mermaids';

// ============================================================
// Scoring breakdown (shared with client live calculator)
// ============================================================

export interface SsapScoreBreakdown {
  duoPoints: number;
  collectorPoints: number;
  multiplierPoints: number;
  mermaidPoints: number;
  starfishPoints: number;
  cardPoints: number;
  colorBonus: number;
  colorCounts: Partial<Record<SsapColor, number>>;
  /** Which collector the seahorse was assigned to (if any) */
  seahorseAs: 'shell' | 'octopus' | 'penguin' | 'sailor' | null;
  details: {
    crabs: number;
    boats: number;
    fish: number;
    sharkSwimmer: number;
    swimmerJellyfish: number;
    lobsterCrab: number;
    sharkShark: number;
    swimmerSwimmer: number;
    shells: number;
    octopuses: number;
    penguins: number;
    sailors: number;
    mermaids: number;
    starfishPlayed: number;
  };
}

export interface SsapPlayerRoundScore {
  playerId: string;
  name: string;
  breakdown: SsapScoreBreakdown;
  /** Points actually awarded this round (after LAST CHANCE / empty deck rules) */
  roundPoints: number;
  cumulativeTotal: number;
  hand: SsapCard[];
  playedDuos: SsapPlayedDuo[];
  coralShield: SsapCard | null;
  personalEvent: SsapEventCard | null;
}

export interface SsapRoundSummary {
  roundNumber: number;
  reason: SsapRoundEndReason;
  callerId: string | null;
  lastChanceWon: boolean | null;
  players: SsapPlayerRoundScore[];
  activeEvent: SsapEventCard | null;
}

// ============================================================
// Player / state
// ============================================================

export interface SsapPlayerSeat {
  id: string;
  name: string;
  hand: SsapCard[];
  playedDuos: SsapPlayedDuo[];
  /** Face-down shell as Coral Shield (Extra Pepper) */
  coralShield: SsapCard | null;
  totalScore: number;
  /** Personal Extra Pepper event held in front of player */
  personalEvent: SsapEventCard | null;
  /** Hand revealed (LAST CHANCE caller / finished final turn) — immune to attacks */
  handRevealed: boolean;
  /** Locked by jellyfish: next turn draw-only */
  jellyfishLocked: boolean;
}

export interface SeaSaltAndPaperState {
  phase: SsapPhase;
  extraSalt: boolean;
  extraPepper: boolean;
  doublePoints: boolean;
  victoryTarget: number;
  roundNumber: number;
  playerOrder: string[];
  players: Record<string, SsapPlayerSeat>;
  currentPlayerId: string;
  /** Player who ended previous round (for next-round starter) */
  lastRoundEnderId: string | null;
  turnStep: SsapTurnStep;
  /** Extra turn queue from boat+boat (player ids, FIFO) */
  extraTurnQueue: string[];
  /** True while resolving a boat extra turn nested in current player's turn */
  inBoatExtraTurn: boolean;
  deck: SsapCard[];
  discardPiles: [SsapCard[], SsapCard[]];
  /** Transient: the two cards drawn from deck awaiting keep/discard choice */
  drawChoice: SsapCard[] | null;
  /** LAST CHANCE in progress */
  lastChance: {
    callerId: string;
    /** Opponents still needing a final turn (clockwise order) */
    remainingIds: string[];
  } | null;
  eventDeck: SsapEventCard[];
  eventDiscard: SsapEventCard[];
  /** Shared event for the current round */
  activeEvent: SsapEventCard | null;
  pending: SsapPendingEffect | null;
  /** Round summaries history */
  roundSummaries: SsapRoundSummary[];
  /** Current round summary (phase === round_end) */
  currentRoundSummary: SsapRoundSummary | null;
  roundAcks: string[];
  lastEvent: string;
  eventSeq: number;
  result: GameResult | null;
  motion: SsapMotionEvent | null;
}

export type SsapMotionMove =
  | { kind: 'draw'; from: 'deck' | SsapDiscardPileId }
  | { kind: 'discard'; pile: SsapDiscardPileId }
  | { kind: 'play-duo'; duoKind: string }
  | { kind: 'steal' }
  | { kind: 'round-end' }
  | { kind: 'game-over' };

export interface SsapMotionEvent {
  seq: number;
  moves: SsapMotionMove[];
}

// ============================================================
// Actions
// ============================================================

export type SeaSaltAndPaperAction =
  | { type: 'draw_from_deck' }
  | { type: 'take_discard'; pileId: SsapDiscardPileId }
  | { type: 'choose_draw_keep'; keepCardId: string; discardPileId: SsapDiscardPileId }
  | {
      type: 'play_duo';
      cardIdA: string;
      cardIdB: string;
      starfishCardId?: string | null;
    }
  | { type: 'place_coral_shield'; shellCardId: string }
  | { type: 'skip_play' }
  | { type: 'call_stop' }
  | { type: 'call_last_chance' }
  | { type: 'cancel_end_choice' }
  | { type: 'open_end_choice' }
  | { type: 'crab_select_pile'; pileId: SsapDiscardPileId }
  | { type: 'crab_take_card'; cardId: string }
  | { type: 'crab_done' }
  | { type: 'lobster_pick'; cardId: string }
  | { type: 'pick_steal_target'; targetId: string }
  | { type: 'confirm_steal_duo'; duoId: string }
  | { type: 'swap_select_my_card'; cardId: string }
  | { type: 'swap_select_their_card'; cardId: string }
  | { type: 'swap_confirm' }
  | { type: 'swap_skip' }
  | { type: 'angelfish_pick'; pileId: SsapDiscardPileId }
  | { type: 'angelfish_skip' }
  | { type: 'keep_personal_event'; eventId: string }
  | { type: 'ack_round' };

// ============================================================
// Player view (hidden-info safe)
// ============================================================

export interface SsapPublicPlayer {
  id: string;
  name: string;
  handCount: number;
  /** Only set when handRevealed (LAST CHANCE) */
  revealedHand: SsapCard[] | null;
  playedDuos: SsapPlayedDuo[];
  hasCoralShield: boolean;
  coralShield: SsapCard | null;
  totalScore: number;
  personalEvent: SsapEventCard | null;
  handRevealed: boolean;
  jellyfishLocked: boolean;
  /** Live card points (hand+played) when revealed OR for self via myScore */
  liveCardPoints: number | null;
}

export interface SeaSaltAndPaperPlayerView {
  phase: SsapPhase;
  extraSalt: boolean;
  extraPepper: boolean;
  doublePoints: boolean;
  victoryTarget: number;
  roundNumber: number;
  playerOrder: string[];
  players: SsapPublicPlayer[];
  currentPlayerId: string;
  turnStep: SsapTurnStep;
  canAct: boolean;
  myHand: SsapCard[];
  myScore: SsapScoreBreakdown;
  deckCount: number;
  /** Top card of each discard pile (or null if empty) + counts */
  discardTops: [{ top: SsapCard | null; count: number }, { top: SsapCard | null; count: number }];
  /** Only during crab inspect for the acting player */
  discardInspect: { pileId: SsapDiscardPileId; cards: SsapCard[] } | null;
  /** Only during lobster reveal for the acting player */
  lobsterReveal: SsapCard[] | null;
  drawChoice: SsapCard[] | null;
  lastChance: SeaSaltAndPaperState['lastChance'];
  activeEvent: SsapEventCard | null;
  pending: SsapPendingEffect | null;
  currentRoundSummary: SsapRoundSummary | null;
  roundSummaries: SsapRoundSummary[];
  roundAcks: string[];
  lastEvent: string;
  eventSeq: number;
  result: GameResult | null;
  motion: SsapMotionEvent | null;
  /** End-round threshold (7 or 10 with treasure chest for this player) */
  endThreshold: number;
  canCallStop: boolean;
  canCallLastChance: boolean;
  /** Valid discard piles for placing after draw-2 (empty-pile rule) */
  validDiscardTargets: SsapDiscardPileId[];
}

export type SeaSaltAndPaperId = typeof SEA_SALT_AND_PAPER_ID;
void SEA_SALT_AND_PAPER_TITLE;
void SEA_SALT_AND_PAPER_ACHIEVEMENT_TITLE;
void SEA_SALT_AND_PAPER_MIN_PLAYERS;
void SEA_SALT_AND_PAPER_MAX_PLAYERS;
