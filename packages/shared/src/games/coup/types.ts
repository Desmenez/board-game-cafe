import type { GameResult } from '../../platform/game.js';

/** Coup — character roles (Ambassador XOR Inquisitor in the deck). */
export type CoupRole = 'duke' | 'assassin' | 'captain' | 'ambassador' | 'contessa' | 'inquisitor';

export type CoupArtVariant = 1 | 2 | 3 | 4 | 5;

/** Server-side / owner-visible card. Never send `role`/`artVariant` for others' face-down cards. */
export interface CoupCard {
  /** Opaque physical-card id (stable for this game instance). */
  id: string;
  role: CoupRole;
  artVariant: CoupArtVariant;
}

/** Face-down card as seen by a non-owner: slot id only. */
export interface CoupHiddenCard {
  id: string;
  faceDown: true;
}

export type CoupViewCard = CoupCard | CoupHiddenCard;

export function isCoupHiddenCard(card: CoupViewCard): card is CoupHiddenCard {
  return 'faceDown' in card && card.faceDown === true;
}

export type CoupActionKind =
  | 'income'
  | 'foreign_aid'
  | 'coup'
  | 'tax'
  | 'assassinate'
  | 'steal'
  | 'exchange'
  | 'examine';

/** TurnSteps ids — ประกาศ → ท้าทาย → ขวาง → ท้าทายการขวาง → ผล */
export type CoupTurnStep =
  | 'declare'
  | 'challenge'
  | 'block'
  | 'challenge_block'
  | 'resolve'
  | 'game_over';

export type CoupPhase = 'setup' | 'playing' | 'game_over';

/**
 * Official 2-player variant setup (spec 2.5): each seat secretly keeps 1 of 5
 * private characters; the third set is dealt only after both confirm.
 * Never expose another seat's options or pick via views / lastEvent.
 */
export interface CoupSetupState {
  /** Private 5-card sets keyed by player id (server truth). */
  optionsByPlayerId: Record<string, CoupCard[]>;
  /** Tentative keep id per seat (null until they tap a card). */
  selectedCardIdByPlayerId: Record<string, string | null>;
  /** Locked keeps — may not change after true. */
  confirmedByPlayerId: Record<string, boolean>;
  /** Third character set — shuffled & dealt when setup finishes. */
  remainingSet: CoupCard[];
}

export interface CoupLobbyOptions {
  /** Replace Ambassador with Inquisitor (default false). */
  inquisitor: boolean;
  /** Official 2-player setup variant (only meaningful with 2 seats; default false). */
  twoPlayerVariant: boolean;
}

export function defaultCoupLobbyOptions(): CoupLobbyOptions {
  return { inquisitor: false, twoPlayerVariant: false };
}

export function parseCoupLobbyOptions(raw: unknown): CoupLobbyOptions {
  const defaults = defaultCoupLobbyOptions();
  if (!raw || typeof raw !== 'object') return defaults;
  const o = raw as Record<string, unknown>;
  return {
    inquisitor: o.inquisitor === true,
    twoPlayerVariant: o.twoPlayerVariant === true,
  };
}

export const COUP_REACTION_WINDOW_MS = 15_000;

export const COUP_ROLE_LABEL_TH: Record<CoupRole, string> = {
  duke: 'ดยุค',
  assassin: 'นักฆ่า',
  captain: 'กัปตัน',
  ambassador: 'ทูต',
  contessa: 'เคาน์เตส',
  inquisitor: 'ผู้ไต่สวน',
};

export const COUP_ACTION_LABEL_TH: Record<CoupActionKind, string> = {
  income: 'รายได้',
  foreign_aid: 'ความช่วยเหลือต่างประเทศ',
  coup: 'รัฐประหาร',
  tax: 'เก็บภาษี',
  assassinate: 'ลอบสังหาร',
  steal: 'ขโมย',
  exchange: 'แลกเปลี่ยน',
  examine: 'ตรวจสอบ',
};

export function coupClaimRoleForAction(kind: CoupActionKind, inquisitor: boolean): CoupRole | null {
  switch (kind) {
    case 'tax':
      return 'duke';
    case 'assassinate':
      return 'assassin';
    case 'steal':
      return 'captain';
    case 'exchange':
      return inquisitor ? 'inquisitor' : 'ambassador';
    case 'examine':
      return 'inquisitor';
    default:
      return null;
  }
}

export function coupActionIsCharacter(kind: CoupActionKind): boolean {
  return coupClaimRoleForAction(kind, true) != null || kind === 'exchange';
}

export function coupActionCanBeBlocked(kind: CoupActionKind): boolean {
  return kind === 'foreign_aid' || kind === 'assassinate' || kind === 'steal';
}

export interface CoupPlayerState {
  id: string;
  name: string;
  coins: number;
  /** Face-down influence (owner-only faces). */
  influence: CoupCard[];
  /** Revealed (lost) influence — public. */
  revealed: CoupCard[];
  alive: boolean;
}

export type CoupResolveMode =
  | 'lose_influence'
  | 'reveal_for_challenge'
  | 'exchange'
  | 'inquisitor_exchange'
  | 'examine_pick_target'
  | 'examine_offer'
  | 'examine_decision';

/**
 * In-flight turn resolution. Cleared between turns.
 * Challenge/block windows use `pendingResponderIds` + `passedIds` + `endsAtMs`.
 */
export interface CoupTurn {
  step: CoupTurnStep;
  actorId: string;
  actionKind: CoupActionKind | null;
  claimedRole: CoupRole | null;
  targetId: string | null;
  /** Coins paid up-front (Coup 7 / Assassinate 3) — refunded only if the action is challenged successfully. */
  paidCoins: number;

  /** Who may still challenge / block / pass in the current window. */
  pendingResponderIds: string[];
  passedIds: string[];
  endsAtMs: number | null;

  blockerId: string | null;
  blockClaimedRole: CoupRole | null;

  /** Active challenge (action or block). */
  challengeKind: 'action' | 'block' | null;
  challengerId: string | null;
  /** Player who must reveal or concede. */
  challengedId: string | null;

  resolveMode: CoupResolveMode | null;
  /** Player choosing a card to lose / reveal / offer. */
  resolvePlayerId: string | null;

  /**
   * Queue of players who must lose an influence (double-danger, etc.).
   * Processed one at a time via `resolveMode === 'lose_influence'`.
   */
  loseQueue: string[];

  /**
   * After a challenge-related influence loss resolves, continue the turn:
   * - block_or_resolve: action claim proven → proceed to block window or resolve action
   * - resolve_action: block claim failed → resolve the original action (do not reopen block)
   * - resolve_blocked: block stands → action fails
   * - abort_action: action claim failed → end turn (refund already applied)
   */
  afterChallengeContinue:
    | 'block_or_resolve'
    | 'resolve_action'
    | 'resolve_blocked'
    | 'abort_action'
    | null;

  /** Ambassador exchange pool (drawn + face-down). Actor-only in views. */
  exchangePool: CoupCard[] | null;
  /** Inquisitor exchange: the single drawn court card. Actor-only. */
  inquisitorDrawn: CoupCard | null;
  /** Examine: card the target offered. Visible to inquisitor + owner. */
  examineCard: CoupCard | null;
  examineTargetId: string | null;
}

export interface CoupState {
  phase: CoupPhase;
  options: CoupLobbyOptions;
  playerOrder: string[];
  players: CoupPlayerState[];
  courtDeck: CoupCard[];
  /** Cards removed by the 2-player variant (never re-enter the court). */
  removedFromGame: CoupCard[];
  /** Present only during `phase === 'setup'` (2p variant). */
  setup: CoupSetupState | null;
  currentPlayerId: string;
  turn: CoupTurn | null;
  lastEvent: string;
  result: GameResult | null;
  /** Monotonic counter for minting new physical card ids (e.g. after redraw). */
  nextCardSeq: number;
}

export type CoupAction =
  | { type: 'declare'; action: CoupActionKind; targetId?: string }
  | { type: 'challenge' }
  | { type: 'block'; withRole: CoupRole }
  | { type: 'pass' }
  | { type: 'reveal_for_challenge'; cardId: string }
  | { type: 'concede_challenge' }
  | { type: 'choose_lose_influence'; cardId: string }
  | { type: 'exchange_keep'; keepCardIds: string[] }
  | { type: 'inquisitor_exchange'; swapCardId: string | null }
  | { type: 'examine_pick_target'; targetId: string }
  | { type: 'examine_offer_card'; cardId: string }
  | { type: 'examine_decision'; forceSwap: boolean }
  /** 2p variant: tentatively select which of your 5 private cards to keep. */
  | { type: 'setup_select'; cardId: string }
  /** 2p variant: lock your keep (simultaneous; waits for the other seat). */
  | { type: 'setup_confirm' }
  /** Server timer — clients must not send this. */
  | { type: 'timer_expire' };

export interface CoupPublicPlayer {
  id: string;
  name: string;
  coins: number;
  alive: boolean;
  /** Face-down influence as opaque slot cards (or real cards for self). */
  influence: CoupViewCard[];
  revealed: CoupCard[];
  isCurrent: boolean;
  /**
   * 2p setup only: whether this seat has locked a keep.
   * Never reveals which card / which 5 options they saw.
   */
  setupConfirmed?: boolean;
}

export interface CoupPlayerView {
  phase: CoupPhase;
  turnStep: CoupTurnStep | null;
  options: CoupLobbyOptions;
  courtCount: number;
  currentPlayerId: string;
  myId: string;
  /**
   * Own private 5-card set during 2p setup (null for spectators / after setup).
   * Opponent options are never included.
   */
  setupOptions: CoupCard[] | null;
  /** Own tentative keep during setup. */
  setupSelectedCardId: string | null;
  /** Whether this seat has locked their keep. */
  setupConfirmed: boolean;
  /** True when this seat must act now (declare, challenge/block, resolve choice, or setup pick). */
  canAct: boolean;
  /** Legal declare actions for the current player (empty otherwise). */
  legalActions: CoupActionKind[];
  /** Legal steal/coup/assassinate/examine targets. */
  legalTargetIds: string[];
  /** Roles this seat may claim to block with right now. */
  legalBlockRoles: CoupRole[];
  /** Whether this seat may challenge right now. */
  canChallenge: boolean;
  /** Whether this seat may pass the current reaction window. */
  canPass: boolean;
  /** Challenged seat may reveal this claimed role if they hold it (only on their view). */
  canRevealClaimedRole: boolean;
  claimedRole: CoupRole | null;
  blockClaimedRole: CoupRole | null;
  actorId: string | null;
  targetId: string | null;
  actionKind: CoupActionKind | null;
  blockerId: string | null;
  challengerId: string | null;
  challengedId: string | null;
  resolveMode: CoupResolveMode | null;
  resolvePlayerId: string | null;
  pendingResponderIds: string[];
  passedIds: string[];
  endsAtMs: number | null;
  /** Own face-down hand (empty for spectators). */
  myHand: CoupCard[];
  /** Card ids that may be tapped in the hand right now. */
  selectableCardIds: string[];
  /** Ambassador exchange pool — only for the exchanging player. */
  exchangePool: CoupCard[] | null;
  /** Inquisitor drawn card — only for the exchanging player. */
  inquisitorDrawn: CoupCard | null;
  /** Examined card — inquisitor + owner only. */
  examineCard: CoupCard | null;
  examineTargetId: string | null;
  players: CoupPublicPlayer[];
  lastEvent: string;
  result: GameResult | null;
}

export function coupHiddenCardId(playerId: string, slot: number): string {
  return `hidden-${playerId}-${slot}`;
}
