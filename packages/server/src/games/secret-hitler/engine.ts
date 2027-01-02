import {
  GAME_THUMBNAIL_BY_ID,
  SECRET_HITLER_ID,
  SECRET_HITLER_MAX_PLAYERS,
  SECRET_HITLER_MIN_PLAYERS,
  SECRET_HITLER_ROLE_ART,
  SECRET_HITLER_ROLE_COUNTS,
  SECRET_HITLER_TITLE,
  parseSecretHitlerLobbyOptions,
  secretHitlerHitlerKnowsFascists,
  secretHitlerPowerForFascistSlot,
  secretHitlerTurnStepFromPhase,
  type GameDefinition,
  type GameResult,
  type Player,
  type SecretHitlerAction,
  type SecretHitlerExecutivePower,
  type SecretHitlerKnownAlly,
  type SecretHitlerPlayer,
  type SecretHitlerPlayerView,
  type SecretHitlerPolicy,
  type SecretHitlerPolicyCard,
  type SecretHitlerPublicPlayer,
  type SecretHitlerRole,
  type SecretHitlerState,
  type SecretHitlerViewPolicyCard,
} from 'shared';
import { GameActionRejectedError } from '../../game-action-rejected.js';

function reject(message: string): never {
  throw new GameActionRejectedError(message);
}

function cloneState(state: SecretHitlerState): SecretHitlerState {
  return structuredClone(state);
}

function shuffle<T>(arr: readonly T[], random: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

let policySeq = 0;
function makePolicy(type: SecretHitlerPolicy): SecretHitlerPolicyCard {
  policySeq += 1;
  return { id: `sh-pol-${policySeq}-${Math.random().toString(36).slice(2, 8)}`, type };
}

function buildPolicyDeck(rebalance: boolean, playerCount: number): SecretHitlerPolicyCard[] {
  let fascistCount = 11;
  const liberalCount = 6;
  // Optional secrethitler.io rebalance (lobby default off).
  if (rebalance) {
    if (playerCount === 6) {
      // Start with 1 Fascist already enacted — deck loses 1 Fascist.
      fascistCount = 10;
    } else if (playerCount === 7) {
      fascistCount = 10;
    } else if (playerCount === 9) {
      fascistCount = 9;
    }
  }
  const deck: SecretHitlerPolicyCard[] = [];
  for (let i = 0; i < liberalCount; i++) deck.push(makePolicy('liberal'));
  for (let i = 0; i < fascistCount; i++) deck.push(makePolicy('fascist'));
  return shuffle(deck);
}

function assignRoles(players: Player[]): SecretHitlerPlayer[] {
  const counts = SECRET_HITLER_ROLE_COUNTS[players.length];
  if (!counts)
    reject(`Secret Hitler รองรับ ${SECRET_HITLER_MIN_PLAYERS}–${SECRET_HITLER_MAX_PLAYERS} คน`);

  const roles: SecretHitlerRole[] = [
    ...Array(counts.liberal).fill('liberal'),
    ...Array(counts.fascist).fill('fascist'),
    ...Array(counts.hitler).fill('hitler'),
  ];
  const shuffledRoles = shuffle(roles);
  const liberalArts = shuffle([...SECRET_HITLER_ROLE_ART.liberal]);
  const fascistArts = shuffle([...SECRET_HITLER_ROLE_ART.fascist]);
  let li = 0;
  let fi = 0;

  return players.map((p, idx) => {
    const role = shuffledRoles[idx]!;
    let roleArtKey: string;
    if (role === 'hitler') {
      roleArtKey = SECRET_HITLER_ROLE_ART.hitler.publicId;
    } else if (role === 'fascist') {
      roleArtKey = fascistArts[fi % fascistArts.length]!.publicId;
      fi += 1;
    } else {
      roleArtKey = liberalArts[li % liberalArts.length]!.publicId;
      li += 1;
    }
    return {
      id: p.id,
      name: p.name,
      role,
      party: role === 'liberal' ? 'liberal' : 'fascist',
      roleArtKey,
      alive: true,
      confirmedNotHitler: false,
    };
  });
}

function playerById(state: SecretHitlerState, id: string): SecretHitlerPlayer {
  const p = state.players.find((x) => x.id === id);
  if (!p) reject('ไม่พบผู้เล่น');
  return p;
}

function aliveOrderedIds(state: SecretHitlerState): string[] {
  return state.playerOrder.filter((id) => playerById(state, id).alive);
}

function nextAliveIndex(state: SecretHitlerState, fromIndex: number): number {
  const n = state.playerOrder.length;
  for (let step = 1; step <= n; step++) {
    const idx = (fromIndex + step) % n;
    if (playerById(state, state.playerOrder[idx]!).alive) return idx;
  }
  reject('ไม่มีผู้เล่นที่ยังมีชีวิต');
}

function presidentialCandidateId(state: SecretHitlerState): string {
  return state.playerOrder[state.presidentialCandidateIndex]!;
}

function reshuffleIfNeeded(state: SecretHitlerState): void {
  if (state.drawPile.length >= 3) return;
  if (state.discardPile.length === 0 && state.drawPile.length === 0) return;
  state.drawPile = shuffle([...state.drawPile, ...state.discardPile]);
  state.discardPile = [];
}

function drawPolicies(state: SecretHitlerState, count: number): SecretHitlerPolicyCard[] {
  reshuffleIfNeeded(state);
  if (state.drawPile.length < count) {
    reshuffleIfNeeded(state);
  }
  if (state.drawPile.length < count) reject('กองนโยบายไม่พอ');
  return state.drawPile.splice(0, count);
}

function endGame(
  state: SecretHitlerState,
  winner: 'liberal' | 'fascist',
  winReason: SecretHitlerState['winReason'],
  lastEvent: string,
): void {
  state.phase = 'game_over';
  state.winner = winner;
  state.winReason = winReason;
  state.lastEvent = lastEvent;
  state.presidentHand = [];
  state.chancellorHand = [];
  state.policyPeek = null;
  state.investigateResult = null;
}

function checkPolicyWins(state: SecretHitlerState): boolean {
  if (state.liberalPolicies >= 5) {
    endGame(state, 'liberal', 'liberal_policies', 'ลิเบอรัลชนะ — นโยบายลิเบอรัลครบ 5 ใบ');
    return true;
  }
  if (state.fascistPolicies >= 6) {
    endGame(state, 'fascist', 'fascist_policies', 'ฟาสซิสต์ชนะ — นโยบายฟาสซิสต์ครบ 6 ใบ');
    return true;
  }
  return false;
}

function eligibleChancellorIds(state: SecretHitlerState): string[] {
  const presidentId = presidentialCandidateId(state);
  const alive = aliveOrderedIds(state);
  const aliveCount = alive.length;
  return alive.filter((id) => {
    if (id === presidentId) return false;
    if (aliveCount <= 5) {
      return id !== state.lastElectedChancellorId;
    }
    return id !== state.lastElectedPresidentId && id !== state.lastElectedChancellorId;
  });
}

function eligibleInvestigateIds(state: SecretHitlerState): string[] {
  const presidentId = state.presidentId;
  if (!presidentId) return [];
  return aliveOrderedIds(state).filter(
    (id) => id !== presidentId && !state.investigatedIds.includes(id),
  );
}

function eligibleExecutionIds(state: SecretHitlerState): string[] {
  const presidentId = state.presidentId;
  if (!presidentId) return [];
  return aliveOrderedIds(state).filter((id) => id !== presidentId);
}

function eligibleSpecialElectionIds(state: SecretHitlerState): string[] {
  const presidentId = state.presidentId;
  if (!presidentId) return [];
  return aliveOrderedIds(state).filter((id) => id !== presidentId);
}

function beginNomination(state: SecretHitlerState): void {
  state.phase = 'nomination';
  state.chancellorNomineeId = null;
  state.presidentId = null;
  state.chancellorId = null;
  state.votes = {};
  state.electionAcknowledgedBy = [];
  state.powerAcknowledgedBy = [];
  state.investigateResult = null;
  state.policyPeek = null;
  state.vetoRequested = false;
  state.presidentHand = [];
  state.chancellorHand = [];
  const cand = presidentialCandidateId(state);
  state.lastEvent = `${playerById(state, cand).name} — เสนอชื่อนายกรัฐมนตรี`;
}

function advancePresidency(state: SecretHitlerState): void {
  if (state.specialElectionReturnId) {
    const returnIdx = state.playerOrder.indexOf(state.specialElectionReturnId);
    state.specialElectionReturnId = null;
    state.presidentialCandidateIndex = nextAliveIndex(state, returnIdx);
  } else {
    state.presidentialCandidateIndex = nextAliveIndex(state, state.presidentialCandidateIndex);
  }
}

function startLegislativeSession(state: SecretHitlerState): void {
  state.phase = 'legislative_president';
  state.presidentHand = drawPolicies(state, 3);
  state.chancellorHand = [];
  state.vetoRequested = false;
  state.vetoUsedThisSession = false;
  state.lastEvent = `${playerById(state, state.presidentId!).name} จั่ว 3 ใบ — ทิ้ง 1`;
}

function afterPolicyEnacted(state: SecretHitlerState, policy: SecretHitlerPolicy): void {
  state.chaosJustOccurred = false;
  state.lastEnactedPolicy = policy;
  state.electionTracker = 0;
  state.presidentHand = [];
  state.chancellorHand = [];
  reshuffleIfNeeded(state);

  if (checkPolicyWins(state)) return;

  if (policy === 'fascist') {
    if (state.fascistPolicies >= 5) state.vetoUnlocked = true;
    const power = secretHitlerPowerForFascistSlot(state.players.length, state.fascistPolicies);
    if (power) {
      state.phase = 'executive_action';
      state.powerAcknowledgedBy = [];
      state.investigateResult = null;
      state.policyPeek = null;
      state.lastEvent = `ฟาสซิสต์ใบที่ ${state.fascistPolicies} — ใช้พลัง`;
      // Policy Peek auto-loads the top 3 for the President to view.
      if (power === 'policy_peek') {
        reshuffleIfNeeded(state);
        state.policyPeek = state.drawPile.slice(0, 3).map((c) => ({ ...c }));
        state.phase = 'power_result';
        state.lastEvent = 'แอบดูนโยบาย 3 ใบบนสุด';
      }
      return;
    }
  }

  advancePresidency(state);
  beginNomination(state);
}

function enactTopPolicyChaos(state: SecretHitlerState): void {
  const [card] = drawPolicies(state, 1);
  if (!card) reject('ไม่มีนโยบายให้ลง');
  if (card.type === 'liberal') state.liberalPolicies += 1;
  else state.fascistPolicies += 1;
  state.lastEnactedPolicy = card.type;
  state.electionTracker = 0;
  state.lastElectedPresidentId = null;
  state.lastElectedChancellorId = null;
  state.chaosJustOccurred = true;
  state.lastEvent = `โกลาหล! นโยบาย${card.type === 'liberal' ? 'ลิเบอรัล' : 'ฟาสซิสต์'}ถูกลงจากกองจั่ว (ไม่มีพลัง)`;
  if (card.type === 'fascist' && state.fascistPolicies >= 5) state.vetoUnlocked = true;
  if (checkPolicyWins(state)) return;
  // Chaos grants no executive power.
  reshuffleIfNeeded(state);
  advancePresidency(state);
  beginNomination(state);
}

function resolveFailedElection(state: SecretHitlerState): void {
  state.chaosJustOccurred = false;
  state.electionTracker += 1;
  state.lastElectionPassed = false;
  state.presidentId = null;
  state.chancellorId = null;
  state.chancellorNomineeId = null;
  if (state.electionTracker >= 3) {
    enactTopPolicyChaos(state);
    return;
  }
  advancePresidency(state);
  beginNomination(state);
}

function resolveSuccessfulElection(state: SecretHitlerState): void {
  state.chaosJustOccurred = false;
  const presidentId = presidentialCandidateId(state);
  const chancellorId = state.chancellorNomineeId!;
  state.presidentId = presidentId;
  state.chancellorId = chancellorId;
  state.lastElectedPresidentId = presidentId;
  state.lastElectedChancellorId = chancellorId;
  state.lastElectionPassed = true;
  state.electionTracker = 0;

  // Hitler elected chancellor after ≥3 Fascist policies → Fascists win.
  if (state.fascistPolicies >= 3 && playerById(state, chancellorId).role === 'hitler') {
    endGame(
      state,
      'fascist',
      'hitler_elected',
      'ฟาสซิสต์ชนะ — ฮิตเลอร์ได้รับเลือกเป็นนายกรัฐมนตรี',
    );
    return;
  }

  if (state.fascistPolicies >= 3) {
    playerById(state, chancellorId).confirmedNotHitler = true;
    state.lastEvent = `${playerById(state, chancellorId).name} ไม่ใช่ฮิตเลอร์ — เริ่มออกกฎหมาย`;
  } else {
    state.lastEvent = 'รัฐบาลผ่าน — เริ่มออกกฎหมาย';
  }

  startLegislativeSession(state);
}

function finishElectionReveal(state: SecretHitlerState): void {
  const alive = aliveOrderedIds(state);
  let ja = 0;
  for (const id of alive) {
    if (state.votes[id]) ja += 1;
  }
  const passed = ja > alive.length / 2;
  if (passed) resolveSuccessfulElection(state);
  else resolveFailedElection(state);
}

function knownAlliesFor(
  viewer: SecretHitlerPlayer,
  state: SecretHitlerState,
): SecretHitlerKnownAlly[] {
  const n = state.players.length;
  if (viewer.role === 'liberal') return [];
  if (viewer.role === 'fascist') {
    return state.players
      .filter((p) => p.id !== viewer.id && (p.role === 'fascist' || p.role === 'hitler'))
      .map((p) => ({ id: p.id, name: p.name, role: p.role, roleArtKey: p.roleArtKey }));
  }
  // Hitler
  if (!secretHitlerHitlerKnowsFascists(n)) return [];
  return state.players
    .filter((p) => p.role === 'fascist')
    .map((p) => ({ id: p.id, name: p.name, role: p.role, roleArtKey: p.roleArtKey }));
}

function pendingPower(state: SecretHitlerState): SecretHitlerExecutivePower | null {
  if (state.phase !== 'executive_action' && state.phase !== 'power_result') return null;
  if (state.policyPeek) return 'policy_peek';
  if (state.investigateResult) return 'investigate';
  return secretHitlerPowerForFascistSlot(state.players.length, state.fascistPolicies);
}

function buildPublicPlayers(
  state: SecretHitlerState,
  viewerId: string,
): SecretHitlerPublicPlayer[] {
  const gameOver = state.phase === 'game_over';
  // Only reveal ballots during election_reveal (and game over if votes remain).
  const showVotes =
    state.phase === 'election_reveal' || (gameOver && Object.keys(state.votes).length > 0);

  const candId = presidentialCandidateId(state);
  const aliveCount = aliveOrderedIds(state).length;

  return state.playerOrder.map((id) => {
    const p = playerById(state, id);
    const isPresCand =
      state.phase === 'nomination' ||
      state.phase === 'election' ||
      state.phase === 'election_reveal'
        ? id === candId
        : false;
    const row: SecretHitlerPublicPlayer = {
      id: p.id,
      name: p.name,
      alive: p.alive,
      confirmedNotHitler: p.confirmedNotHitler,
      isPresident: state.presidentId === id,
      isChancellor: state.chancellorId === id,
      isPresidentialCandidate: isPresCand,
      isChancellorNominee: state.chancellorNomineeId === id,
      previouslyElectedPresident:
        state.lastElectedPresidentId === id && state.phase === 'nomination' && aliveCount > 5,
      previouslyElectedChancellor:
        state.lastElectedChancellorId === id && state.phase === 'nomination',
      hasVoted:
        state.phase === 'election' || state.phase === 'election_reveal'
          ? Object.prototype.hasOwnProperty.call(state.votes, id)
          : false,
      vote:
        showVotes && Object.prototype.hasOwnProperty.call(state.votes, id)
          ? state.votes[id]!
          : null,
    };

    if (gameOver) {
      row.role = p.role;
      row.roleArtKey = p.roleArtKey;
      row.party = p.party;
    }
    void viewerId;
    return row;
  });
}

function toViewPolicy(card: SecretHitlerPolicyCard): SecretHitlerViewPolicyCard {
  return { id: card.id, type: card.type };
}

function buildPlayerView(state: SecretHitlerState, playerId: string): SecretHitlerPlayerView {
  const me = state.players.find((p) => p.id === playerId);
  const isSpectator = !me;
  const alive = me?.alive ?? false;
  const gameOver = state.phase === 'game_over';

  const aliveIds = aliveOrderedIds(state);
  const voteTotal = aliveIds.length;
  const voteCurrent = aliveIds.filter((id) =>
    Object.prototype.hasOwnProperty.call(state.votes, id),
  ).length;

  let canAct = false;
  if (!gameOver && me && alive) {
    switch (state.phase) {
      case 'role_reveal':
        canAct = !state.roleAcknowledgedBy.includes(playerId);
        break;
      case 'nomination':
        canAct = presidentialCandidateId(state) === playerId;
        break;
      case 'election':
        canAct = !Object.prototype.hasOwnProperty.call(state.votes, playerId);
        break;
      case 'election_reveal':
        canAct = !state.electionAcknowledgedBy.includes(playerId);
        break;
      case 'legislative_president':
        canAct = state.presidentId === playerId;
        break;
      case 'legislative_chancellor':
        canAct = state.chancellorId === playerId;
        break;
      case 'veto_decision':
        canAct = state.presidentId === playerId;
        break;
      case 'executive_action': {
        const power = pendingPower(state);
        canAct =
          state.presidentId === playerId &&
          (power === 'investigate' || power === 'special_election' || power === 'execution');
        break;
      }
      case 'power_result':
        canAct = state.presidentId === playerId && !state.powerAcknowledgedBy.includes(playerId);
        break;
      default:
        canAct = false;
    }
  }

  const showPresHand =
    !isSpectator &&
    alive &&
    !gameOver &&
    state.presidentId === playerId &&
    (state.phase === 'legislative_president' ||
      (state.phase === 'veto_decision' && state.presidentHand.length > 0));
  const showCancHand =
    !isSpectator &&
    alive &&
    !gameOver &&
    state.chancellorId === playerId &&
    (state.phase === 'legislative_chancellor' || state.phase === 'veto_decision');

  const power = pendingPower(state);

  return {
    phase: state.phase,
    turnStep: secretHitlerTurnStepFromPhase(state.phase),
    players: buildPublicPlayers(state, playerId),
    playerOrder: [...state.playerOrder],
    myId: playerId,
    myRole: me?.role ?? null,
    myParty: me?.party ?? null,
    myRoleArtKey: me?.roleArtKey ?? null,
    knownAllies: me && !gameOver ? knownAlliesFor(me, state) : [],
    canAct,
    liberalPolicies: state.liberalPolicies,
    fascistPolicies: state.fascistPolicies,
    electionTracker: state.electionTracker,
    drawPileCount: state.drawPile.length,
    discardPileCount: state.discardPile.length,
    vetoUnlocked: state.vetoUnlocked,
    vetoRequested: state.vetoRequested,
    vetoUsedThisSession: state.vetoUsedThisSession,
    lastEnactedPolicy: state.lastEnactedPolicy,
    lastElectionPassed: state.lastElectionPassed,
    chaosJustOccurred: state.chaosJustOccurred,
    lastEvent: state.lastEvent,
    playerCount: state.players.length,
    presidentHand: showPresHand ? state.presidentHand.map(toViewPolicy) : null,
    chancellorHand: showCancHand ? state.chancellorHand.map(toViewPolicy) : null,
    voteProgress:
      state.phase === 'election' || state.phase === 'election_reveal'
        ? { current: voteCurrent, total: voteTotal }
        : null,
    hasVoted: me ? Object.prototype.hasOwnProperty.call(state.votes, playerId) : false,
    hasAcknowledgedElection: state.electionAcknowledgedBy.includes(playerId),
    electionAcknowledgeProgress:
      state.phase === 'election_reveal'
        ? {
            current: state.electionAcknowledgedBy.length,
            total: aliveIds.length,
          }
        : null,
    hasAcknowledgedRole: state.roleAcknowledgedBy.includes(playerId),
    roleAcknowledgeProgress:
      state.phase === 'role_reveal'
        ? {
            current: state.roleAcknowledgedBy.length,
            total: state.players.length,
          }
        : null,
    hasAcknowledgedPower: state.powerAcknowledgedBy.includes(playerId),
    powerAcknowledgeProgress:
      state.phase === 'power_result'
        ? { current: state.powerAcknowledgedBy.length, total: 1 }
        : null,
    pendingPower: power,
    investigateResult:
      state.investigateResult && state.presidentId === playerId && !gameOver
        ? {
            targetId: state.investigateResult.targetId,
            targetName: playerById(state, state.investigateResult.targetId).name,
            party: state.investigateResult.party,
          }
        : null,
    policyPeek:
      state.policyPeek && state.presidentId === playerId && !gameOver
        ? state.policyPeek.map(toViewPolicy)
        : null,
    eligibleChancellorIds:
      state.phase === 'nomination' && presidentialCandidateId(state) === playerId
        ? eligibleChancellorIds(state)
        : [],
    eligiblePowerTargetIds: (() => {
      if (state.phase !== 'executive_action' || state.presidentId !== playerId) return [];
      const p = pendingPower(state);
      if (p === 'investigate') return eligibleInvestigateIds(state);
      if (p === 'execution') return eligibleExecutionIds(state);
      if (p === 'special_election') return eligibleSpecialElectionIds(state);
      return [];
    })(),
    winner: state.winner,
    winReason: state.winReason,
    rebalance: state.rebalance,
  };
}

function continueAfterPower(state: SecretHitlerState): void {
  state.investigateResult = null;
  state.policyPeek = null;
  state.powerAcknowledgedBy = [];
  advancePresidency(state);
  beginNomination(state);
}

export const secretHitlerGame: GameDefinition<SecretHitlerState, SecretHitlerAction> = {
  id: SECRET_HITLER_ID,
  name: SECRET_HITLER_TITLE,
  description:
    'เกมซ่อนบทบาท 5–10 คน — ลิเบอรัลปะทะฟาสซิสต์ในสภา · CC BY-NC-SA 4.0 โดย Mike Boxleiter, Tommy Maranges, Max Temkin, Mac Schubert · https://www.secrethitler.com',
  minPlayers: SECRET_HITLER_MIN_PLAYERS,
  maxPlayers: SECRET_HITLER_MAX_PLAYERS,
  thumbnail:
    GAME_THUMBNAIL_BY_ID[SECRET_HITLER_ID] ??
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1798800962/secret-hitler-cover.webp',

  setup(players: Player[], options?: unknown): SecretHitlerState {
    if (players.length < SECRET_HITLER_MIN_PLAYERS || players.length > SECRET_HITLER_MAX_PLAYERS) {
      reject(
        `Secret Hitler ต้องมีผู้เล่น ${SECRET_HITLER_MIN_PLAYERS}–${SECRET_HITLER_MAX_PLAYERS} คน`,
      );
    }
    const lobby = parseSecretHitlerLobbyOptions(options);
    const seated = assignRoles(players);
    const order = shuffle(seated.map((p) => p.id));
    const deck = buildPolicyDeck(lobby.rebalance === true, players.length);

    const state: SecretHitlerState = {
      phase: 'role_reveal',
      players: seated,
      playerOrder: order,
      presidentialCandidateIndex: 0,
      chancellorNomineeId: null,
      presidentId: null,
      chancellorId: null,
      lastElectedPresidentId: null,
      lastElectedChancellorId: null,
      electionTracker: 0,
      liberalPolicies: lobby.rebalance && players.length === 6 ? 0 : 0,
      fascistPolicies: lobby.rebalance && players.length === 6 ? 1 : 0,
      drawPile: deck,
      discardPile: [],
      presidentHand: [],
      chancellorHand: [],
      votes: {},
      electionAcknowledgedBy: [],
      roleAcknowledgedBy: [],
      powerAcknowledgedBy: [],
      investigatedIds: [],
      investigateResult: null,
      policyPeek: null,
      specialElectionReturnId: null,
      vetoUnlocked: lobby.rebalance && players.length === 6 ? false : false,
      vetoRequested: false,
      vetoUsedThisSession: false,
      lastEnactedPolicy: null,
      lastElectionPassed: null,
      chaosJustOccurred: false,
      rebalance: lobby.rebalance === true,
      winner: null,
      winReason: null,
      lastEvent: 'ดูบทบาทลับของคุณ — อย่าให้คนข้างๆ เห็นหน้าจอ',
    };

    if (state.rebalance && players.length === 6) {
      state.vetoUnlocked = false;
      state.lastEvent = 'โหมดปรับสมดุล: เริ่มด้วยนโยบายฟาสซิสต์ 1 ใบบนแทร็ก — ดูบทบาทลับของคุณ';
    }

    return state;
  },

  onAction(
    state: SecretHitlerState,
    playerId: string,
    action: SecretHitlerAction,
  ): SecretHitlerState {
    const next = cloneState(state);
    const me = next.players.find((p) => p.id === playerId);
    if (!me) reject('คุณไม่ได้อยู่ในเกมนี้');
    if (next.phase === 'game_over') reject('เกมจบแล้ว');

    switch (action.type) {
      case 'acknowledge_role': {
        if (next.phase !== 'role_reveal') reject('ยังไม่ใช่ช่วงเปิดบทบาท');
        if (!next.roleAcknowledgedBy.includes(playerId)) {
          next.roleAcknowledgedBy.push(playerId);
        }
        if (next.roleAcknowledgedBy.length >= next.players.length) {
          beginNomination(next);
        }
        return next;
      }

      case 'nominate_chancellor': {
        if (next.phase !== 'nomination') reject('ยังไม่ใช่ช่วงเสนอชื่อ');
        if (presidentialCandidateId(next) !== playerId) reject('คุณไม่ใช่ผู้สมัครประธานาธิบดี');
        if (!me.alive) reject('คุณถูกประหารแล้ว');
        const eligible = eligibleChancellorIds(next);
        if (!eligible.includes(action.playerId)) reject('เสนอชื่อคนนี้ไม่ได้');
        next.chancellorNomineeId = action.playerId;
        next.phase = 'election';
        next.votes = {};
        next.electionAcknowledgedBy = [];
        next.lastEvent = `${me.name} เสนอ ${playerById(next, action.playerId).name} เป็นนายกรัฐมนตรี — โหวต Ja! หรือ Nein`;
        return next;
      }

      case 'vote': {
        if (next.phase !== 'election') reject('ยังไม่ใช่ช่วงโหวต');
        if (!me.alive) reject('คนตายโหวตไม่ได้');
        if (Object.prototype.hasOwnProperty.call(next.votes, playerId)) {
          reject('คุณโหวตไปแล้ว');
        }
        next.votes[playerId] = action.ja === true;
        const alive = aliveOrderedIds(next);
        const allIn = alive.every((id) => Object.prototype.hasOwnProperty.call(next.votes, id));
        if (allIn) {
          next.phase = 'election_reveal';
          next.electionAcknowledgedBy = [];
          let ja = 0;
          for (const id of alive) if (next.votes[id]) ja += 1;
          const passed = ja > alive.length / 2;
          next.lastEvent = passed
            ? `ผลโหวต: Ja ${ja} / Nein ${alive.length - ja} — ผ่าน`
            : `ผลโหวต: Ja ${ja} / Nein ${alive.length - ja} — ไม่ผ่าน`;
        }
        return next;
      }

      case 'acknowledge_election': {
        if (next.phase !== 'election_reveal') reject('ยังไม่ใช่ช่วงเปิดผลโหวต');
        if (!me.alive) reject('คนตายกดรับทราบไม่ได้');
        if (!next.electionAcknowledgedBy.includes(playerId)) {
          next.electionAcknowledgedBy.push(playerId);
        }
        const alive = aliveOrderedIds(next);
        if (next.electionAcknowledgedBy.length >= alive.length) {
          finishElectionReveal(next);
        }
        return next;
      }

      case 'president_discard': {
        if (next.phase !== 'legislative_president') reject('ยังไม่ใช่ตาประธานาธิบดี');
        if (next.presidentId !== playerId) reject('คุณไม่ใช่ประธานาธิบดี');
        const idx = next.presidentHand.findIndex((c) => c.id === action.policyId);
        if (idx < 0) reject('ไม่พบนโยบายนี้');
        const [discarded] = next.presidentHand.splice(idx, 1);
        next.discardPile.push(discarded!);
        next.chancellorHand = next.presidentHand.map((c) => ({ ...c }));
        next.presidentHand = [];
        next.phase = 'legislative_chancellor';
        next.lastEvent = `${me.name} ส่งนโยบาย 2 ใบให้นายกรัฐมนตรี`;
        return next;
      }

      case 'request_veto': {
        if (next.phase !== 'legislative_chancellor') reject('ขอ Veto ตอนนี้ไม่ได้');
        if (next.chancellorId !== playerId) reject('คุณไม่ใช่นายกรัฐมนตรี');
        if (!next.vetoUnlocked) reject('ยังไม่ปลดล็อก Veto');
        if (next.vetoUsedThisSession) reject('ขอ Veto ในเซสชันนี้ไม่ได้แล้ว');
        if (next.vetoRequested) reject('ขอ Veto ไปแล้ว');
        next.vetoRequested = true;
        next.phase = 'veto_decision';
        next.lastEvent = 'นายกรัฐมนตรีขอ Veto — รอประธานาธิบดีตัดสิน';
        return next;
      }

      case 'resolve_veto': {
        if (next.phase !== 'veto_decision') reject('ไม่มีคำขอ Veto');
        if (next.presidentId !== playerId) reject('คุณไม่ใช่ประธานาธิบดี');
        if (action.accept) {
          for (const c of next.chancellorHand) next.discardPile.push(c);
          next.chancellorHand = [];
          next.vetoRequested = false;
          next.electionTracker += 1;
          next.lastEvent = 'Veto สำเร็จ — ทั้ง 2 ใบถูกทิ้ง';
          if (next.electionTracker >= 3) {
            enactTopPolicyChaos(next);
          } else {
            advancePresidency(next);
            beginNomination(next);
          }
        } else {
          next.vetoRequested = false;
          next.vetoUsedThisSession = true;
          next.phase = 'legislative_chancellor';
          next.lastEvent = 'ประธานาธิบดีปฏิเสธ Veto — นายกรัฐมนตรีต้องลงนโยบาย';
        }
        return next;
      }

      case 'chancellor_enact': {
        if (next.phase !== 'legislative_chancellor') reject('ยังไม่ใช่ตานายกรัฐมนตรี');
        if (next.chancellorId !== playerId) reject('คุณไม่ใช่นายกรัฐมนตรี');
        const idx = next.chancellorHand.findIndex((c) => c.id === action.policyId);
        if (idx < 0) reject('ไม่พบนโยบายนี้');
        const enacted = next.chancellorHand[idx]!;
        const rest = next.chancellorHand.filter((c) => c.id !== action.policyId);
        for (const c of rest) next.discardPile.push(c);
        next.chancellorHand = [];
        if (enacted.type === 'liberal') next.liberalPolicies += 1;
        else next.fascistPolicies += 1;
        next.lastEvent = `ลงนโยบาย${enacted.type === 'liberal' ? 'ลิเบอรัล' : 'ฟาสซิสต์'}`;
        afterPolicyEnacted(next, enacted.type);
        return next;
      }

      case 'investigate': {
        if (next.phase !== 'executive_action') reject('ยังไม่ใช่ช่วงใช้พลัง');
        if (next.presidentId !== playerId) reject('คุณไม่ใช่ประธานาธิบดี');
        if (pendingPower(next) !== 'investigate') reject('พลังนี้ไม่ใช่ Investigate');
        if (!eligibleInvestigateIds(next).includes(action.playerId)) {
          reject('สืบคนนี้ไม่ได้');
        }
        const target = playerById(next, action.playerId);
        next.investigatedIds.push(target.id);
        next.investigateResult = { targetId: target.id, party: target.party };
        next.phase = 'power_result';
        next.powerAcknowledgedBy = [];
        next.lastEvent = `${me.name} สืบสมาชิกภาพพรรคของ ${target.name}`;
        return next;
      }

      case 'acknowledge_power': {
        if (next.phase !== 'power_result') reject('ไม่มีผลพลังให้รับทราบ');
        if (next.presidentId !== playerId) reject('มีแต่ประธานาธิบดีที่ต้องรับทราบ');
        if (!next.powerAcknowledgedBy.includes(playerId)) {
          next.powerAcknowledgedBy.push(playerId);
        }
        continueAfterPower(next);
        return next;
      }

      case 'call_special_election': {
        if (next.phase !== 'executive_action') reject('ยังไม่ใช่ช่วงใช้พลัง');
        if (next.presidentId !== playerId) reject('คุณไม่ใช่ประธานาธิบดี');
        if (pendingPower(next) !== 'special_election') reject('พลังนี้ไม่ใช่ Special Election');
        if (!eligibleSpecialElectionIds(next).includes(action.playerId)) {
          reject('เลือกคนนี้ไม่ได้');
        }
        next.specialElectionReturnId = playerId;
        const targetIdx = next.playerOrder.indexOf(action.playerId);
        if (targetIdx < 0) reject('ไม่พบผู้เล่น');
        next.presidentialCandidateIndex = targetIdx;
        next.lastEvent = `${me.name} เรียกเลือกตั้งพิเศษ — ${playerById(next, action.playerId).name} เป็นผู้สมัครประธานาธิบดี`;
        beginNomination(next);
        return next;
      }

      case 'execute': {
        if (next.phase !== 'executive_action') reject('ยังไม่ใช่ช่วงใช้พลัง');
        if (next.presidentId !== playerId) reject('คุณไม่ใช่ประธานาธิบดี');
        if (pendingPower(next) !== 'execution') reject('พลังนี้ไม่ใช่ประหาร');
        if (!eligibleExecutionIds(next).includes(action.playerId)) {
          reject('ประหารคนนี้ไม่ได้');
        }
        const target = playerById(next, action.playerId);
        target.alive = false;
        if (target.role === 'hitler') {
          endGame(
            next,
            'liberal',
            'hitler_executed',
            `ลิเบอรัลชนะ — ${target.name} คือฮิตเลอร์และถูกประหาร`,
          );
          return next;
        }
        next.lastEvent = `${me.name} ประหาร ${target.name} (ไม่ใช่ฮิตเลอร์)`;
        // Do not reveal role.
        continueAfterPower(next);
        return next;
      }

      default:
        reject('คำสั่งไม่รู้จัก');
    }
  },

  getPlayerView(state: SecretHitlerState, playerId: string): SecretHitlerPlayerView {
    return buildPlayerView(state, playerId);
  },

  getAwaitingPlayerIds(state: SecretHitlerState): string[] {
    if (state.phase === 'game_over') return [];
    const alive = aliveOrderedIds(state);
    switch (state.phase) {
      case 'role_reveal':
        return state.playerOrder.filter((id) => !state.roleAcknowledgedBy.includes(id));
      case 'nomination':
        return [presidentialCandidateId(state)];
      case 'election':
        return alive.filter((id) => !Object.prototype.hasOwnProperty.call(state.votes, id));
      case 'election_reveal':
        return alive.filter((id) => !state.electionAcknowledgedBy.includes(id));
      case 'legislative_president':
      case 'veto_decision':
        return state.presidentId ? [state.presidentId] : [];
      case 'legislative_chancellor':
        return state.chancellorId ? [state.chancellorId] : [];
      case 'executive_action':
      case 'power_result':
        return state.presidentId ? [state.presidentId] : [];
      default:
        return [];
    }
  },

  isGameOver(state: SecretHitlerState): GameResult | null {
    if (state.phase !== 'game_over' || !state.winner) return null;
    const winners = state.players
      .filter((p) => (state.winner === 'liberal' ? p.role === 'liberal' : p.role !== 'liberal'))
      .map((p) => p.id);
    return {
      winners,
      reason: state.lastEvent || (state.winner === 'liberal' ? 'ลิเบอรัลชนะ' : 'ฟาสซิสต์ชนะ'),
    };
  },
};
