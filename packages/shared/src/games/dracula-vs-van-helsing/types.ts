import type { GameResult } from '../../platform/game.js';

// ============================================================
// Identity
// ============================================================

export const DRACULA_VS_VAN_HELSING_ID = 'dracula-vs-van-helsing';
export const DRACULA_VS_VAN_HELSING_TITLE = 'Dracula vs Van Helsing';
export const DRACULA_VS_VAN_HELSING_TITLE_TH = 'แดรกคูลา vs แวน เฮลซิง';
export const DRACULA_VS_VAN_HELSING_MIN_PLAYERS = 2;
export const DRACULA_VS_VAN_HELSING_MAX_PLAYERS = 2;
export const DRACULA_VS_VAN_HELSING_HAND_SIZE = 5;
export const DRACULA_VS_VAN_HELSING_MAX_ROUNDS = 5;
export const DRACULA_VS_VAN_HELSING_START_HP = 12;
export const DRACULA_VS_VAN_HELSING_DISTRICT_HUMANS = 4;
export const DRACULA_VS_VAN_HELSING_CALL_MIN_DISCARD = 6;
export const DRACULA_VS_VAN_HELSING_CLOUD_FOLDER = 'board-game-cafe/dracula-vs-van-helsing';

/**
 * Section 9 of the Board Gang spec — implementation choices where the
 * official rulebook is silent. Never present these as official rules.
 */
export const DVH_RULE_ASSUMPTIONS = {
  emptyDeckEndsRound:
    'After a turn (including its effect) finishes and the deck is empty, the round ends. If effect 5 would grant an extra turn with an empty deck, end the round instead (calling end would be redundant).',
  effect2EmptyDeck: 'Effect 2 does nothing when the deck is empty.',
  effect5AfterCall:
    'Only the opponent of the caller can benefit from effect 5; extra turns continue until a non-5 effect resolves, then the round ends.',
  opponentLastTurnEight:
    'Discarding an 8 on the final turn after a call ends the round immediately.',
  callAndEightCountBefore:
    'Calling end and discarding an 8 both check the discard pile size before the discarded card is added.',
  whoStartsLaterRounds:
    'Dracula starts every round (rulebook only states this for setup; BGA agrees).',
  effect6RevealedAllowed:
    "Effect 6 is allowed when the opponent's same-district card is revealed; both cards keep their revealed/hidden status.",
  roundTrackerDisplay:
    'The ship/boat is only a round tracker with no rules effect; UI shows text like «รอบ 1/5» (no boat asset).',
} as const;

// ============================================================
// Cards / colours
// ============================================================

export const DVH_COLORS = ['red', 'yellow', 'purple', 'green'] as const;
export type DvhColor = (typeof DVH_COLORS)[number];

export const DVH_COLOR_LABEL_TH: Record<DvhColor, string> = {
  red: 'แดง',
  yellow: 'เหลือง',
  purple: 'ม่วง',
  green: 'เขียว',
};

export const DVH_COLOR_HEX: Record<DvhColor, string> = {
  red: '#b33a3a',
  yellow: '#d4a017',
  purple: '#6b4fa0',
  green: '#2f8f5b',
};

export const DVH_VALUES = [1, 2, 3, 4, 5, 6, 7, 8] as const;
export type DvhValue = (typeof DVH_VALUES)[number];

export type DvhRole = 'dracula' | 'van_helsing';

export const DVH_ROLE_LABEL_TH: Record<DvhRole, string> = {
  dracula: 'แดรกคูลา',
  van_helsing: 'แวน เฮลซิง',
};

/** Physical card. `revealed` travels with the card through swaps/moves. */
export interface DvhCard {
  id: string;
  color: DvhColor;
  value: DvhValue;
  revealed: boolean;
}

/** Color ranking board: index 0 = Trump, then Highest → Middle → Lowest. */
export type DvhColorRanking = [DvhColor, DvhColor, DvhColor, DvhColor];

export type DvhDistrictIndex = 0 | 1 | 2 | 3 | 4;

export type DvhPhase = 'turn' | 'drawn' | 'effect' | 'resolving' | 'game_over';

export type DvhPendingEffect =
  | { kind: 'reveal_own' }
  | { kind: 'reveal_opponent' }
  | { kind: 'swap_own'; firstSlot: DvhDistrictIndex | null }
  | { kind: 'swap_district' }
  | { kind: 'swap_trump' }
  | null;

export interface DvhSeat {
  id: string;
  name: string;
  role: DvhRole;
  /** Fixed cardholder slots facing districts 1–5. */
  slots: [DvhCard, DvhCard, DvhCard, DvhCard, DvhCard];
}

export interface DvhDistrictState {
  /** Vampire count 0–4 (humans = 4 − vampires). */
  vampires: number;
}

export interface DvhResolutionEntry {
  district: DvhDistrictIndex;
  winner: DvhRole;
  draculaCard: DvhCard;
  vanHelsingCard: DvhCard;
  reason: string;
  /** True when this district ended the game. */
  endedGame: boolean;
}

export interface DvhLogEntry {
  id: number;
  message: string;
}

export interface DvhMotionMove {
  kind:
    | 'draw'
    | 'discard'
    | 'reveal'
    | 'swap'
    | 'trump'
    | 'district'
    | 'damage'
    | 'vampire'
    | 'deal';
  playerId?: string;
  district?: DvhDistrictIndex;
  cardId?: string;
}

export interface DvhMotionEvent {
  seq: number;
  moves: DvhMotionMove[];
  message: string;
}

export interface DvhState {
  phase: DvhPhase;
  round: number;
  draculaHp: number;
  districts: [
    DvhDistrictState,
    DvhDistrictState,
    DvhDistrictState,
    DvhDistrictState,
    DvhDistrictState,
  ];
  colorRanking: DvhColorRanking;
  deck: DvhCard[];
  discard: DvhCard[];
  /** Effect 2: top of deck is face-up for everyone until drawn. */
  revealedDeckTop: boolean;
  seats: Record<string, DvhSeat>;
  playerOrder: [string, string];
  draculaId: string;
  vanHelsingId: string;
  currentPlayerId: string;
  /** True after a player called the end of the round; opponent gets a final turn. */
  endCalled: boolean;
  endCallerId: string | null;
  /**
   * After a call, the non-caller may chain effect-5 extra turns until a non-5
   * effect; then the round ends (section 9).
   */
  postCallExtraTurns: boolean;
  drawnCard: DvhCard | null;
  pendingEffect: DvhPendingEffect;
  pendingEffectPlayerId: string | null;
  resolution: DvhResolutionEntry[];
  resolutionAcks: string[];
  log: DvhLogEntry[];
  nextLogId: number;
  lastEvent: string;
  motion: DvhMotionEvent | null;
  motionSeq: number;
  result: GameResult | null;
}

// ============================================================
// Lobby
// ============================================================

export interface DvhLobbyOptions {
  /** Who plays Dracula. */
  draculaMode: 'random' | 'manual';
  draculaPlayerId?: string;
}

export function defaultDvhLobbyOptions(): DvhLobbyOptions {
  return { draculaMode: 'random' };
}

export function parseDvhLobbyOptions(raw: unknown): DvhLobbyOptions {
  const defaults = defaultDvhLobbyOptions();
  if (!raw || typeof raw !== 'object') return defaults;
  const o = raw as Record<string, unknown>;
  const draculaMode = o.draculaMode === 'manual' ? 'manual' : 'random';
  const draculaPlayerId =
    draculaMode === 'manual' &&
    typeof o.draculaPlayerId === 'string' &&
    o.draculaPlayerId.trim() !== ''
      ? o.draculaPlayerId.trim()
      : undefined;
  return { draculaMode, draculaPlayerId };
}

// ============================================================
// Actions
// ============================================================

export type DvhAction =
  | { type: 'draw' }
  | { type: 'call_end' }
  | { type: 'discard_drawn' }
  | { type: 'swap_drawn'; slot: DvhDistrictIndex }
  | { type: 'choose_own_slot'; slot: DvhDistrictIndex }
  | { type: 'choose_opponent_slot'; slot: DvhDistrictIndex }
  | { type: 'choose_district'; district: DvhDistrictIndex }
  | { type: 'choose_trump_swap'; color: DvhColor }
  | { type: 'ack_resolution' };

// ============================================================
// Player view (hidden info stripped)
// ============================================================

/** Opponent unrevealed card — no color/value. */
export interface DvhHiddenCard {
  id: string;
  revealed: false;
  hidden: true;
}

export type DvhViewCard = DvhCard | DvhHiddenCard;

export interface DvhPublicSeat {
  id: string;
  name: string;
  role: DvhRole;
  /**
   * Own seat: full cards.
   * Opponent: revealed cards full; unrevealed → hidden placeholders.
   * During resolving / game_over: all cards revealed.
   */
  slots: [DvhViewCard, DvhViewCard, DvhViewCard, DvhViewCard, DvhViewCard];
}

export interface DvhPlayerView {
  phase: DvhPhase;
  round: number;
  maxRounds: number;
  draculaHp: number;
  districts: DvhState['districts'];
  colorRanking: DvhColorRanking;
  trumpColor: DvhColor;
  discard: DvhCard[];
  deckCount: number;
  /** Present only while effect 2 has the top card face-up. */
  revealedDeckTopCard: DvhCard | null;
  seats: DvhPublicSeat[];
  playerOrder: [string, string];
  draculaId: string;
  vanHelsingId: string;
  currentPlayerId: string;
  endCalled: boolean;
  endCallerId: string | null;
  myId: string;
  myRole: DvhRole | null;
  canAct: boolean;
  awaitingPlayerIds: string[];
  /** Drawn card — only for the drawer; also public if already revealed (effect 2). */
  drawnCard: DvhCard | null;
  /** Opponent sees a revealed drawn card; otherwise null. */
  drawnCardPublic: DvhCard | null;
  pendingEffect: DvhPendingEffect;
  pendingEffectPlayerId: string | null;
  canCallEnd: boolean;
  canDiscardDrawnAsEight: boolean;
  resolution: DvhResolutionEntry[];
  resolutionAcks: string[];
  log: DvhLogEntry[];
  lastEvent: string;
  motion: DvhMotionEvent | null;
  result: GameResult | null;
}

export function isDvhColor(value: unknown): value is DvhColor {
  return typeof value === 'string' && (DVH_COLORS as readonly string[]).includes(value);
}

export function isDvhDistrictIndex(value: unknown): value is DvhDistrictIndex {
  return value === 0 || value === 1 || value === 2 || value === 3 || value === 4;
}

export function dvhHumansInDistrict(district: DvhDistrictState): number {
  return DRACULA_VS_VAN_HELSING_DISTRICT_HUMANS - district.vampires;
}

export function dvhCardLabel(card: Pick<DvhCard, 'color' | 'value'>): string {
  return `${DVH_COLOR_LABEL_TH[card.color]} ${card.value}`;
}

export function dvhTrumpColor(ranking: DvhColorRanking): DvhColor {
  return ranking[0];
}

/** Rank index on the colour board (0 = trump / highest priority). */
export function dvhColorRankIndex(ranking: DvhColorRanking, color: DvhColor): number {
  const i = ranking.indexOf(color);
  return i >= 0 ? i : 99;
}
