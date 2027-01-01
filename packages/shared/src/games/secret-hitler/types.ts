// ============================================================
// Secret Hitler — shared types
// ============================================================

export const SECRET_HITLER_ID = 'secret-hitler' as const;
export const SECRET_HITLER_TITLE = 'Secret Hitler';
export const SECRET_HITLER_MIN_PLAYERS = 5;
export const SECRET_HITLER_MAX_PLAYERS = 10;

export type SecretHitlerRole = 'liberal' | 'fascist' | 'hitler';
export type SecretHitlerParty = 'liberal' | 'fascist';
export type SecretHitlerPolicy = 'liberal' | 'fascist';

export type SecretHitlerExecutivePower =
  | 'investigate'
  | 'policy_peek'
  | 'special_election'
  | 'execution';

/**
 * Game phases. TurnSteps map onto nominate → vote → legislate → power.
 * Intermediate reveals (election_reveal, power_result) keep the current step lit.
 */
export type SecretHitlerPhase =
  | 'role_reveal'
  | 'nomination'
  | 'election'
  | 'election_reveal'
  | 'legislative_president'
  | 'legislative_chancellor'
  | 'veto_decision'
  | 'executive_action'
  | 'power_result'
  | 'game_over';

export type SecretHitlerTurnStep = 'nominate' | 'vote' | 'legislate' | 'power';

export type SecretHitlerWinReason =
  | 'liberal_policies'
  | 'hitler_executed'
  | 'fascist_policies'
  | 'hitler_elected';

/** Opaque policy card — type is secret except to entitled viewers. */
export interface SecretHitlerPolicyCard {
  id: string;
  type: SecretHitlerPolicy;
}

export interface SecretHitlerPlayer {
  id: string;
  name: string;
  role: SecretHitlerRole;
  /** Party membership card (Hitler is Fascist). */
  party: SecretHitlerParty;
  /** Distinct role illustration key (e.g. secret-hitler-role-liberal-3). */
  roleArtKey: string;
  alive: boolean;
  /** Public: confirmed not Hitler after election with ≥3 Fascist policies. */
  confirmedNotHitler: boolean;
}

export interface SecretHitlerState {
  phase: SecretHitlerPhase;
  players: SecretHitlerPlayer[];
  /** Seat order (clockwise). */
  playerOrder: string[];
  /** Index into playerOrder for the current presidential candidate / president. */
  presidentialCandidateIndex: number;
  chancellorNomineeId: string | null;
  presidentId: string | null;
  chancellorId: string | null;
  /** Last successfully elected government (term-limit source). Null after chaos / start. */
  lastElectedPresidentId: string | null;
  lastElectedChancellorId: string | null;
  electionTracker: number;
  liberalPolicies: number;
  fascistPolicies: number;
  drawPile: SecretHitlerPolicyCard[];
  discardPile: SecretHitlerPolicyCard[];
  /** President’s drawn 3 (or remaining after discard). Never public. */
  presidentHand: SecretHitlerPolicyCard[];
  /** Chancellor’s received 2. Never public. */
  chancellorHand: SecretHitlerPolicyCard[];
  /** Votes during election: playerId → Ja (true) / Nein (false). */
  votes: Record<string, boolean>;
  /** Who acknowledged the election reveal. */
  electionAcknowledgedBy: string[];
  /** Who acknowledged their role during role_reveal. */
  roleAcknowledgedBy: string[];
  /** Who acknowledged a private power result (peek / investigate). */
  powerAcknowledgedBy: string[];
  /** Players already investigated (cannot re-investigate). */
  investigatedIds: string[];
  /** Pending private investigate result for the current President. */
  investigateResult: { targetId: string; party: SecretHitlerParty } | null;
  /** Pending private policy peek (top 3, in order) for the current President. */
  policyPeek: SecretHitlerPolicyCard[] | null;
  /** After Special Election: next normal presidency advances from left of this player. */
  specialElectionReturnId: string | null;
  /** True once ≥5 Fascist policies have been enacted (permanent). */
  vetoUnlocked: boolean;
  /** Chancellor requested veto; waiting for President yes/no. */
  vetoRequested: boolean;
  /**
   * President already rejected a veto in this legislative session —
   * Chancellor must enact and cannot request veto again until the next session.
   */
  vetoUsedThisSession: boolean;
  /** Most recently enacted policy (for UI / chaos banner). */
  lastEnactedPolicy: SecretHitlerPolicy | null;
  /** Last election passed? */
  lastElectionPassed: boolean | null;
  /**
   * Chaos just fired (for banner). Kept through the following nomination;
   * cleared when the next policy is enacted or the next vote resolves.
   */
  chaosJustOccurred: boolean;
  /** Rebalance lobby option (default off). */
  rebalance: boolean;
  winner: 'liberal' | 'fascist' | null;
  winReason: SecretHitlerWinReason | null;
  /** Short public status line (Thai), safe to show everyone. */
  lastEvent: string;
}

/** Public seat row — no role/party until game over (except confirmedNotHitler / dead). */
export interface SecretHitlerPublicPlayer {
  id: string;
  name: string;
  alive: boolean;
  confirmedNotHitler: boolean;
  isPresident: boolean;
  isChancellor: boolean;
  isPresidentialCandidate: boolean;
  isChancellorNominee: boolean;
  /** Term-limit placards from the last elected government. */
  previouslyElectedPresident: boolean;
  previouslyElectedChancellor: boolean;
  /** During election: voted or not (not the ballot). */
  hasVoted: boolean;
  /** After reveal / game over: Ja/Nein. */
  vote: boolean | null;
  /** Only on game_over (or Hitler executed / Hitler elected win paths). */
  role?: SecretHitlerRole;
  roleArtKey?: string;
  party?: SecretHitlerParty;
}

/** Card shown in a private policy hand. */
export interface SecretHitlerViewPolicyCard {
  id: string;
  type: SecretHitlerPolicy;
}

export interface SecretHitlerKnownAlly {
  id: string;
  name: string;
  role: SecretHitlerRole;
  roleArtKey: string;
}

export interface SecretHitlerPlayerView {
  phase: SecretHitlerPhase;
  turnStep: SecretHitlerTurnStep | null;
  players: SecretHitlerPublicPlayer[];
  playerOrder: string[];
  myId: string;
  myRole: SecretHitlerRole | null;
  myParty: SecretHitlerParty | null;
  myRoleArtKey: string | null;
  /** Fascists (and Hitler in 5–6) the viewer is allowed to know. */
  knownAllies: SecretHitlerKnownAlly[];
  canAct: boolean;
  liberalPolicies: number;
  fascistPolicies: number;
  electionTracker: number;
  drawPileCount: number;
  discardPileCount: number;
  vetoUnlocked: boolean;
  vetoRequested: boolean;
  /** True after the President rejects a veto in this legislative session. */
  vetoUsedThisSession: boolean;
  lastEnactedPolicy: SecretHitlerPolicy | null;
  lastElectionPassed: boolean | null;
  chaosJustOccurred: boolean;
  lastEvent: string;
  playerCount: number;
  /** President legislative hand (3 or remaining). */
  presidentHand: SecretHitlerViewPolicyCard[] | null;
  /** Chancellor legislative hand (2 or remaining). */
  chancellorHand: SecretHitlerViewPolicyCard[] | null;
  /** Election progress while voting. */
  voteProgress: { current: number; total: number } | null;
  hasVoted: boolean;
  hasAcknowledgedElection: boolean;
  electionAcknowledgeProgress: { current: number; total: number } | null;
  hasAcknowledgedRole: boolean;
  roleAcknowledgeProgress: { current: number; total: number } | null;
  hasAcknowledgedPower: boolean;
  powerAcknowledgeProgress: { current: number; total: number } | null;
  /** Pending executive power the President must resolve. */
  pendingPower: SecretHitlerExecutivePower | null;
  /** Private investigate result (President only). */
  investigateResult: { targetId: string; targetName: string; party: SecretHitlerParty } | null;
  /** Private policy peek (President only). */
  policyPeek: SecretHitlerViewPolicyCard[] | null;
  /** Eligible chancellor nominee ids for the current President. */
  eligibleChancellorIds: string[];
  /** Eligible investigate / execute / special-election targets. */
  eligiblePowerTargetIds: string[];
  winner: 'liberal' | 'fascist' | null;
  winReason: SecretHitlerWinReason | null;
  rebalance: boolean;
}

export type SecretHitlerAction =
  | { type: 'acknowledge_role' }
  | { type: 'nominate_chancellor'; playerId: string }
  | { type: 'vote'; ja: boolean }
  | { type: 'acknowledge_election' }
  | { type: 'president_discard'; policyId: string }
  | { type: 'chancellor_enact'; policyId: string }
  | { type: 'request_veto' }
  | { type: 'resolve_veto'; accept: boolean }
  | { type: 'investigate'; playerId: string }
  | { type: 'acknowledge_power' }
  | { type: 'call_special_election'; playerId: string }
  | { type: 'execute'; playerId: string };

export interface SecretHitlerLobbyOptions {
  /** secrethitler.io-style rebalance (default false). */
  rebalance?: boolean;
}

export function parseSecretHitlerLobbyOptions(raw: unknown): SecretHitlerLobbyOptions {
  if (!raw || typeof raw !== 'object') return { rebalance: false };
  const o = raw as Record<string, unknown>;
  return { rebalance: o.rebalance === true };
}

/** Liberal / Fascist / Hitler counts by player count. */
export const SECRET_HITLER_ROLE_COUNTS: Record<
  number,
  { liberal: number; fascist: number; hitler: number }
> = {
  5: { liberal: 3, fascist: 1, hitler: 1 },
  6: { liberal: 4, fascist: 1, hitler: 1 },
  7: { liberal: 4, fascist: 2, hitler: 1 },
  8: { liberal: 5, fascist: 2, hitler: 1 },
  9: { liberal: 5, fascist: 3, hitler: 1 },
  10: { liberal: 6, fascist: 3, hitler: 1 },
};

/** Hitler learns Fascist identities only at 5–6 players. */
export function secretHitlerHitlerKnowsFascists(playerCount: number): boolean {
  return playerCount <= 6;
}

/** Fascist track power granted when the nth Fascist policy is enacted (1-based). */
export function secretHitlerPowerForFascistSlot(
  playerCount: number,
  fascistPolicyNumber: number,
): SecretHitlerExecutivePower | null {
  const track = playerCount <= 6 ? '5-6' : playerCount <= 8 ? '7-8' : ('9-10' as const);
  const table: Record<typeof track, (SecretHitlerExecutivePower | null)[]> = {
    '5-6': [null, null, 'policy_peek', 'execution', 'execution'],
    '7-8': [null, 'investigate', 'special_election', 'execution', 'execution'],
    '9-10': ['investigate', 'investigate', 'special_election', 'execution', 'execution'],
  };
  if (fascistPolicyNumber < 1 || fascistPolicyNumber > 5) return null;
  return table[track][fascistPolicyNumber - 1] ?? null;
}

export function secretHitlerTurnStepFromPhase(
  phase: SecretHitlerPhase,
): SecretHitlerTurnStep | null {
  switch (phase) {
    case 'nomination':
      return 'nominate';
    case 'election':
    case 'election_reveal':
      return 'vote';
    case 'legislative_president':
    case 'legislative_chancellor':
    case 'veto_decision':
      return 'legislate';
    case 'executive_action':
    case 'power_result':
      return 'power';
    default:
      return null;
  }
}

export const SECRET_HITLER_TURN_STEPS: { id: SecretHitlerTurnStep; label: string }[] = [
  { id: 'nominate', label: 'เสนอชื่อ' },
  { id: 'vote', label: 'โหวต' },
  { id: 'legislate', label: 'ออกกฎหมาย' },
  { id: 'power', label: 'ใช้พลัง' },
];

export function secretHitlerRoleLabelTh(role: SecretHitlerRole): string {
  switch (role) {
    case 'liberal':
      return 'ลิเบอรัล';
    case 'fascist':
      return 'ฟาสซิสต์';
    case 'hitler':
      return 'ฮิตเลอร์';
  }
}

export function secretHitlerPartyLabelTh(party: SecretHitlerParty): string {
  return party === 'liberal' ? 'ลิเบอรัล' : 'ฟาสซิสต์';
}

export function secretHitlerWinReasonLabelTh(reason: SecretHitlerWinReason | null): string {
  switch (reason) {
    case 'liberal_policies':
      return 'ลิเบอรัลผ่านนโยบายครบ 5 ใบ';
    case 'hitler_executed':
      return 'ฮิตเลอร์ถูกประหาร';
    case 'fascist_policies':
      return 'ฟาสซิสต์ผ่านนโยบายครบ 6 ใบ';
    case 'hitler_elected':
      return 'ฮิตเลอร์ได้รับเลือกเป็นนายกรัฐมนตรี';
    default:
      return '';
  }
}
