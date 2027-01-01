import {
  DIXIT_CLUE_MAX_LENGTH,
  DIXIT_DEFAULT_TARGET_SCORE,
  DIXIT_ID,
  DIXIT_MAX_PLAYERS,
  DIXIT_MIN_PLAYERS,
  DIXIT_TITLE,
  GAME_THUMBNAIL_BY_ID,
  buildDixitDeck,
  dixitTurnStepFromPhase,
  handSizeForMode,
  isDixitModeValidForCount,
  parseDixitLobbyOptions,
  votesPerPlayer,
  type DixitAction,
  type DixitMode,
  type DixitPhase,
  type DixitPlayerSeat,
  type DixitPlayerView,
  type DixitPublicPlayer,
  type DixitScoreGain,
  type DixitState,
  type DixitTableCard,
  type DixitTeam,
  type DixitViewTableCard,
  type GameDefinition,
  type GameResult,
  type Player,
} from 'shared';
import { GameActionRejectedError } from '../../game-action-rejected.js';

function reject(message: string): never {
  throw new GameActionRejectedError(message);
}

function cloneState(state: DixitState): DixitState {
  return structuredClone(state);
}

function shuffle<T>(arr: readonly T[], random: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

function teamNames(count: number): string[] {
  const palette = ['น้ำเงิน', 'เขียว', 'ม่วง', 'ส้ม', 'ชมพู', 'เหลือง'];
  return palette.slice(0, count).map((c) => `ทีม${c}`);
}

/**
 * Seat partners opposite each other: A0 B0 C0 … A1 B1 C1 …
 * Storyteller then advances left one seat each turn.
 */
function seatTeams(players: Player[]): { order: string[]; teams: DixitTeam[] } {
  const n = players.length;
  if (n % 2 !== 0) reject('โหมดทีมต้องมีผู้เล่นเป็นคู่');
  const teamCount = n / 2;
  const names = teamNames(teamCount);
  const shuffled = shuffle(players);
  const teams: DixitTeam[] = [];
  const firstHalf: string[] = [];
  const secondHalf: string[] = [];
  for (let t = 0; t < teamCount; t += 1) {
    const a = shuffled[t]!;
    const b = shuffled[t + teamCount]!;
    teams.push({
      id: `team-${t}`,
      name: names[t] ?? `ทีม ${t + 1}`,
      memberIds: [a.id, b.id],
      score: 0,
    });
    firstHalf.push(a.id);
    secondHalf.push(b.id);
  }
  return { order: [...firstHalf, ...secondHalf], teams };
}

function handSize(state: DixitState): number {
  return handSizeForMode(state.mode, state.playerOrder.length);
}

function storytellerId(state: DixitState): string {
  return state.playerOrder[state.storytellerIndex]!;
}

function isStoryteller(state: DixitState, playerId: string): boolean {
  return storytellerId(state) === playerId;
}

function partnerId(state: DixitState, playerId: string): string | null {
  if (!state.teams) return null;
  const team = state.teams.find((t) => t.memberIds.includes(playerId));
  if (!team) return null;
  return team.memberIds[0] === playerId ? team.memberIds[1]! : team.memberIds[0]!;
}

function teamOf(state: DixitState, playerId: string): DixitTeam | null {
  if (!state.teams) return null;
  return state.teams.find((t) => t.memberIds.includes(playerId)) ?? null;
}

function bumpEvent(state: DixitState, message: string): void {
  state.eventSeq += 1;
  state.lastEvent = message;
}

function drawCards(state: DixitState, count: number): string[] {
  const drawn: string[] = [];
  for (let i = 0; i < count; i += 1) {
    if (state.drawPile.length === 0) {
      if (state.discardPile.length === 0) break;
      state.drawPile = shuffle(state.discardPile);
      state.discardPile = [];
    }
    const card = state.drawPile.shift();
    if (!card) break;
    drawn.push(card);
  }
  return drawn;
}

function refillHands(state: DixitState): void {
  const target = handSize(state);
  if (state.mode === 'party') {
    for (const pid of state.playerOrder) {
      const p = state.players[pid]!;
      const need = Math.max(0, target - p.hand.length);
      if (need > 0) p.hand.push(...drawCards(state, need));
    }
    // Pass whole hand left (face-down); recipients must not look until next clue.
    const hands = state.playerOrder.map((pid) => [...state.players[pid]!.hand]);
    for (let i = 0; i < state.playerOrder.length; i += 1) {
      const from = hands[i]!;
      const toPid = state.playerOrder[(i + 1) % state.playerOrder.length]!;
      state.players[toPid]!.hand = from;
    }
    state.partyHandsHidden = true;
    return;
  }

  if (state.mode === 'teams') {
    for (const pid of state.playerOrder) {
      const p = state.players[pid]!;
      if (p.submittedCardIds.length > 0 || isStoryteller(state, pid)) {
        const need = Math.max(0, target - p.hand.length);
        if (need > 0) p.hand.push(...drawCards(state, need));
      }
    }
    return;
  }

  // Classic / Odyssey
  const n = state.playerOrder.length;
  for (const pid of state.playerOrder) {
    const p = state.players[pid]!;
    const need = Math.max(0, target - p.hand.length);
    // 3-player: non-storytellers submitted 2 → draw 2; storyteller drew 1.
    if (n === 3 && !isStoryteller(state, pid)) {
      p.hand.push(...drawCards(state, Math.max(need, 0)));
    } else {
      p.hand.push(...drawCards(state, need));
    }
  }
}

function clearTurnSecrets(state: DixitState): void {
  for (const pid of state.playerOrder) {
    const p = state.players[pid]!;
    p.submittedCardIds = [];
    p.voteSlotNumbers = [];
    p.scoreAcked = false;
  }
  state.storytellerCardId = null;
  state.clue = null;
  state.tableCards = null;
  state.trappedSlotNumber = null;
  state.scoreGains = [];
}

function advanceStoryteller(state: DixitState): void {
  state.storytellerIndex = (state.storytellerIndex + 1) % state.playerOrder.length;
  state.turnNo += 1;
}

function beginCluePhase(state: DixitState): void {
  clearTurnSecrets(state);
  state.phase = 'clue';
  if (state.mode === 'party') {
    state.partyHandsHidden = true;
  }
  bumpEvent(state, `${state.players[storytellerId(state)]!.name} เป็นผู้เล่าเรื่อง`);
}

function submissionsNeeded(state: DixitState, playerId: string): number {
  const n = state.playerOrder.length;
  if (state.mode === 'party') return 1;
  if (state.mode === 'teams') {
    if (isStoryteller(state, playerId)) return 0;
    return 1;
  }
  if (isStoryteller(state, playerId)) return 0;
  return n === 3 ? 2 : 1;
}

function whoMustSubmit(state: DixitState): string[] {
  if (state.mode === 'party') return [...state.playerOrder];
  if (state.mode === 'teams') {
    const st = storytellerId(state);
    const partner = partnerId(state, st);
    const out: string[] = [];
    if (partner) out.push(partner);
    for (const team of state.teams ?? []) {
      if (team.memberIds.includes(st)) continue;
      // Either member may submit; both are eligible until one locks.
      const already = team.memberIds.some((id) => state.players[id]!.submittedCardIds.length > 0);
      if (!already) out.push(...team.memberIds);
    }
    return out;
  }
  return state.playerOrder.filter((id) => !isStoryteller(state, id));
}

function allSubmissionsIn(state: DixitState): boolean {
  if (state.mode === 'teams') {
    const st = storytellerId(state);
    const partner = partnerId(state, st);
    if (!partner || state.players[partner]!.submittedCardIds.length === 0) return false;
    for (const team of state.teams ?? []) {
      if (team.memberIds.includes(st)) continue;
      const submitted = team.memberIds.some((id) => state.players[id]!.submittedCardIds.length > 0);
      if (!submitted) return false;
    }
    return true;
  }
  return whoMustSubmit(state).every((id) => {
    const need = submissionsNeeded(state, id);
    return state.players[id]!.submittedCardIds.length >= need;
  });
}

function buildTable(state: DixitState): DixitTableCard[] {
  const cards: DixitTableCard[] = [];
  if (state.mode === 'party') {
    for (const pid of state.playerOrder) {
      const cid = state.players[pid]!.submittedCardIds[0];
      if (!cid) continue;
      cards.push({
        slotNumber: 0,
        cardId: cid,
        ownerId: pid,
        isStorytellerCard: false,
      });
    }
  } else if (state.mode === 'teams') {
    const st = storytellerId(state);
    if (!state.storytellerCardId) reject('ไม่มีไพ่ผู้เล่า');
    cards.push({
      slotNumber: 0,
      cardId: state.storytellerCardId,
      ownerId: st,
      isStorytellerCard: true,
    });
    for (const team of state.teams ?? []) {
      if (team.memberIds.includes(st)) {
        // Partner's card also goes on the table.
        const partner = partnerId(state, st)!;
        const cid = state.players[partner]!.submittedCardIds[0];
        if (cid) {
          cards.push({
            slotNumber: 0,
            cardId: cid,
            ownerId: partner,
            isStorytellerCard: false,
          });
        }
        continue;
      }
      const submitter = team.memberIds.find((id) => state.players[id]!.submittedCardIds.length > 0);
      if (!submitter) continue;
      const cid = state.players[submitter]!.submittedCardIds[0]!;
      cards.push({
        slotNumber: 0,
        cardId: cid,
        ownerId: submitter,
        isStorytellerCard: false,
      });
    }
  } else {
    const st = storytellerId(state);
    if (!state.storytellerCardId) reject('ไม่มีไพ่ผู้เล่า');
    cards.push({
      slotNumber: 0,
      cardId: state.storytellerCardId,
      ownerId: st,
      isStorytellerCard: true,
    });
    for (const pid of state.playerOrder) {
      if (pid === st) continue;
      for (const cid of state.players[pid]!.submittedCardIds) {
        cards.push({
          slotNumber: 0,
          cardId: cid,
          ownerId: pid,
          isStorytellerCard: false,
        });
      }
    }
  }
  const shuffled = shuffle(cards);
  return shuffled.map((c, i) => ({ ...c, slotNumber: i + 1 }));
}

function enterVotePhase(state: DixitState): void {
  state.tableCards = buildTable(state);
  state.phase = 'vote';
  bumpEvent(state, 'เปิดไพ่บนโต๊ะแล้ว — โหวตได้');
}

function whoMustVote(state: DixitState): string[] {
  const st = storytellerId(state);
  if (state.mode === 'party') return [...state.playerOrder];
  if (state.mode === 'teams') {
    // Every player who did not submit, except the storyteller.
    return state.playerOrder.filter((id) => {
      if (id === st) return false;
      return state.players[id]!.submittedCardIds.length === 0;
    });
  }
  return state.playerOrder.filter((id) => id !== st);
}

function allVotesIn(state: DixitState): boolean {
  const need = votesPerPlayer(state.mode);
  return whoMustVote(state).every((id) => state.players[id]!.voteSlotNumbers.length >= need);
}

function myOwnSlots(state: DixitState, playerId: string): number[] {
  if (!state.tableCards) return [];
  if (state.mode === 'teams') {
    const team = teamOf(state, playerId);
    if (!team) return [];
    return state.tableCards
      .filter((c) => team.memberIds.includes(c.ownerId))
      .map((c) => c.slotNumber);
  }
  return state.tableCards.filter((c) => c.ownerId === playerId).map((c) => c.slotNumber);
}

function addPoints(
  state: DixitState,
  playerId: string,
  points: number,
  detail: string,
  gains: DixitScoreGain[],
): void {
  if (points === 0) return;
  const team = teamOf(state, playerId);
  if (state.mode === 'teams' && team) {
    team.score += points;
    // Mirror onto both members for seat display.
    for (const mid of team.memberIds) state.players[mid]!.score = team.score;
    gains.push({ playerId, teamId: team.id, points, detail });
  } else {
    state.players[playerId]!.score += points;
    gains.push({ playerId, teamId: null, points, detail });
  }
}

function addTeamPoints(
  state: DixitState,
  team: DixitTeam,
  points: number,
  detail: string,
  gains: DixitScoreGain[],
  viaPlayerId: string,
): void {
  if (points === 0) return;
  team.score += points;
  for (const mid of team.memberIds) state.players[mid]!.score = team.score;
  gains.push({ playerId: viaPlayerId, teamId: team.id, points, detail });
}

function scoreClassicOrOdyssey(state: DixitState): DixitScoreGain[] {
  const gains: DixitScoreGain[] = [];
  const table = state.tableCards ?? [];
  const st = storytellerId(state);
  const stCard = table.find((c) => c.isStorytellerCard);
  if (!stCard) return gains;

  const voters = whoMustVote(state);
  const votesOnSt: number[] = [];
  const voteList: { playerId: string; slot: number }[] = [];
  for (const pid of voters) {
    for (const slot of state.players[pid]!.voteSlotNumbers) {
      voteList.push({ playerId: pid, slot });
      if (slot === stCard.slotNumber) votesOnSt.push(slot);
    }
  }
  const totalVotes = voteList.length;
  const onSt = votesOnSt.length;
  const allFound = totalVotes > 0 && onSt === totalVotes;
  const noneFound = onSt === 0;
  const odyssey = state.mode === 'odyssey';

  if (allFound || noneFound) {
    addPoints(state, st, 0, allFound ? 'ทุกคนโหวตถูก' : 'ไม่มีใครโหวตถูก', gains);
    const otherPts = odyssey ? (allFound ? 4 : 2) : 2;
    for (const pid of state.playerOrder) {
      if (pid === st) continue;
      addPoints(state, pid, otherPts, allFound ? 'ทุกคนโหวตถูก (+)' : 'ไม่มีใครโหวตถูก (+)', gains);
    }
  } else {
    addPoints(state, st, 3, 'บางคนโหวตถูก', gains);
    if (odyssey) {
      for (const pid of voters) {
        const hits = state.players[pid]!.voteSlotNumbers.filter(
          (s) => s === stCard.slotNumber,
        ).length;
        if (hits > 0) addPoints(state, pid, hits * 3, `โหวตถูก ${hits} ครั้ง`, gains);
      }
    } else {
      for (const pid of voters) {
        if (state.players[pid]!.voteSlotNumbers.includes(stCard.slotNumber)) {
          addPoints(state, pid, 3, 'โหวตถูก', gains);
        }
      }
    }
  }

  // Bonus: +1 per vote on own card(s)
  for (const pid of state.playerOrder) {
    if (pid === st) continue;
    const ownSlots = myOwnSlots(state, pid);
    let bonus = 0;
    for (const v of voteList) {
      if (ownSlots.includes(v.slot)) bonus += 1;
    }
    if (bonus > 0) addPoints(state, pid, bonus, `โบนัสจากโหวตบนไพ่ตน (${bonus})`, gains);
  }

  return gains;
}

function scoreParty(state: DixitState): DixitScoreGain[] {
  const gains: DixitScoreGain[] = [];
  const table = state.tableCards ?? [];
  const trapped = state.trappedSlotNumber;
  const voteCounts = new Map<number, number>();
  for (const pid of state.playerOrder) {
    for (const slot of state.players[pid]!.voteSlotNumbers) {
      voteCounts.set(slot, (voteCounts.get(slot) ?? 0) + 1);
    }
  }
  for (const pid of state.playerOrder) {
    const slot = state.players[pid]!.voteSlotNumbers[0];
    if (slot == null) continue;
    if (trapped != null && slot === trapped) {
      addPoints(state, pid, 0, 'โหวตไพ่กับดัก', gains);
      continue;
    }
    const count = voteCounts.get(slot) ?? 0;
    if (count <= 1) {
      addPoints(state, pid, 0, 'โหวตคนเดียว', gains);
      continue;
    }
    addPoints(state, pid, count, `โหวตร่วม ${count} เสียง`, gains);
  }
  // Ensure trapped card is marked even if nobody scored.
  void table;
  return gains;
}

function scoreTeams(state: DixitState): DixitScoreGain[] {
  const gains: DixitScoreGain[] = [];
  const table = state.tableCards ?? [];
  const st = storytellerId(state);
  const stTeam = teamOf(state, st);
  const stCard = table.find((c) => c.isStorytellerCard);
  if (!stCard || !stTeam || !state.teams) return gains;

  const voters = whoMustVote(state);
  const voteList: { playerId: string; slot: number; teamId: string }[] = [];
  for (const pid of voters) {
    const team = teamOf(state, pid);
    if (!team) continue;
    for (const slot of state.players[pid]!.voteSlotNumbers) {
      voteList.push({ playerId: pid, slot, teamId: team.id });
    }
  }
  const totalVotes = voteList.length;
  const onSt = voteList.filter((v) => v.slot === stCard.slotNumber).length;
  const allFound = totalVotes > 0 && onSt === totalVotes;
  const noneFound = onSt === 0;

  if (allFound || noneFound) {
    addTeamPoints(state, stTeam, 0, allFound ? 'ทุกโหวตถูก' : 'ไม่มีโหวตถูก', gains, st);
    for (const team of state.teams) {
      if (team.id === stTeam.id) continue;
      addTeamPoints(
        state,
        team,
        2,
        allFound ? 'ทุกโหวตถูก (+)' : 'ไม่มีโหวตถูก (+)',
        gains,
        team.memberIds[0]!,
      );
    }
  } else {
    addTeamPoints(state, stTeam, 3, 'บางโหวตถูก', gains, st);
    for (const team of state.teams) {
      if (team.id === stTeam.id) continue;
      const voter = team.memberIds.find((id) => voters.includes(id));
      if (!voter) continue;
      const found = state.players[voter]!.voteSlotNumbers.includes(stCard.slotNumber);
      if (found) addTeamPoints(state, team, 3, 'โหวตถูก', gains, voter);
    }
  }

  // Bonus: +1 per vote on a card submitted by a team member (not the storyteller's own card).
  for (const team of state.teams) {
    const bonusSlots = table
      .filter((c) => team.memberIds.includes(c.ownerId) && !c.isStorytellerCard)
      .map((c) => c.slotNumber);
    let bonus = 0;
    for (const v of voteList) {
      if (bonusSlots.includes(v.slot)) bonus += 1;
    }
    if (bonus > 0) {
      addTeamPoints(state, team, bonus, `โบนัสจากไพ่ของทีม (${bonus})`, gains, team.memberIds[0]!);
    }
  }

  return gains;
}

function applyScoring(state: DixitState): void {
  if (state.mode === 'party') state.scoreGains = scoreParty(state);
  else if (state.mode === 'teams') state.scoreGains = scoreTeams(state);
  else state.scoreGains = scoreClassicOrOdyssey(state);
  state.phase = 'score';
  bumpEvent(state, 'เปิดคะแนนรอบนี้');
}

function checkEndOrNext(state: DixitState): void {
  // Discard used cards.
  if (state.tableCards) {
    for (const c of state.tableCards) state.discardPile.push(c.cardId);
  }

  const reached =
    state.mode === 'teams' && state.teams
      ? state.teams.some((t) => t.score >= state.targetScore)
      : state.playerOrder.some((id) => state.players[id]!.score >= state.targetScore);

  if (reached) {
    state.phase = 'game_over';
    state.result = buildResult(state);
    bumpEvent(state, state.result.reason);
    return;
  }

  refillHands(state);
  advanceStoryteller(state);
  beginCluePhase(state);
}

function buildResult(state: DixitState): GameResult {
  if (state.mode === 'teams' && state.teams) {
    const best = Math.max(...state.teams.map((t) => t.score));
    const winners = state.teams.filter((t) => t.score === best).flatMap((t) => t.memberIds);
    const names = state.teams
      .filter((t) => t.score === best)
      .map((t) => t.name)
      .join(', ');
    return {
      winners,
      reason:
        winners.length > 2 ? `เสมอที่ ${best} แต้ม — ${names}` : `${names} ชนะด้วย ${best} แต้ม`,
    };
  }
  const best = Math.max(...state.playerOrder.map((id) => state.players[id]!.score));
  const winners = state.playerOrder.filter((id) => state.players[id]!.score === best);
  const names = winners.map((id) => state.players[id]!.name).join(', ');
  return {
    winners,
    reason:
      winners.length > 1 ? `เสมอที่ ${best} แต้ม — ${names}` : `${names} ชนะด้วย ${best} แต้ม`,
  };
}

function teamSubmitterFlag(state: DixitState, playerId: string): boolean | null {
  if (state.mode !== 'teams') return null;
  const st = storytellerId(state);
  if (playerId === st) return false;
  const team = teamOf(state, playerId);
  if (!team) return null;
  if (team.memberIds.includes(st)) {
    // Storyteller's partner must submit.
    return playerId !== st;
  }
  const locked = team.memberIds.find((id) => state.players[id]!.submittedCardIds.length > 0);
  if (locked) return locked === playerId;
  // Both still eligible.
  return state.phase === 'submit';
}

// ============================================================
// Setup
// ============================================================

function setup(
  players: Player[],
  options?: unknown,
  random: () => number = Math.random,
): DixitState {
  const n = players.length;
  if (n < DIXIT_MIN_PLAYERS || n > DIXIT_MAX_PLAYERS) {
    reject(`Dixit รองรับ ${DIXIT_MIN_PLAYERS}–${DIXIT_MAX_PLAYERS} คน`);
  }
  const lobby = parseDixitLobbyOptions(options, n);
  if (!isDixitModeValidForCount(lobby.mode, n)) {
    reject(`โหมด ${lobby.mode} ไม่รองรับผู้เล่น ${n} คน`);
  }
  if (lobby.cardSets.length === 0) reject('ต้องเลือกชุดการ์ดอย่างน้อย 1 ชุด');

  let order: string[];
  let teams: DixitTeam[] | null = null;
  if (lobby.mode === 'teams') {
    const seated = seatTeams(players);
    order = seated.order;
    teams = seated.teams;
  } else {
    order = shuffle(
      players.map((p) => p.id),
      random,
    );
  }

  const byId = new Map(players.map((p) => [p.id, p]));
  const deck = shuffle(buildDixitDeck(lobby.cardSets), random);
  const hs = handSizeForMode(lobby.mode, n);
  const playerSeats: Record<string, DixitPlayerSeat> = {};
  for (const pid of order) {
    const p = byId.get(pid)!;
    const team = teams?.find((t) => t.memberIds.includes(pid)) ?? null;
    playerSeats[pid] = {
      id: pid,
      name: p.name,
      hand: [],
      score: 0,
      teamId: team?.id ?? null,
      submittedCardIds: [],
      voteSlotNumbers: [],
      scoreAcked: false,
    };
  }

  // Deal
  for (let i = 0; i < hs; i += 1) {
    for (const pid of order) {
      const card = deck.shift();
      if (card) playerSeats[pid]!.hand.push(card);
    }
  }

  const state: DixitState = {
    phase: 'clue',
    mode: lobby.mode,
    targetScore: lobby.targetScore || DIXIT_DEFAULT_TARGET_SCORE,
    cardSets: [...lobby.cardSets],
    playerOrder: order,
    players: playerSeats,
    teams,
    storytellerIndex: 0,
    turnNo: 1,
    drawPile: deck,
    discardPile: [],
    storytellerCardId: null,
    clue: null,
    partyHandsHidden: lobby.mode === 'party',
    tableCards: null,
    trappedSlotNumber: null,
    scoreGains: [],
    lastEvent: 'เริ่มเกม Dixit',
    eventSeq: 1,
    result: null,
  };
  bumpEvent(state, `${playerSeats[storytellerId(state)]!.name} เป็นผู้เล่าเรื่องคนแรก`);
  return state;
}

// ============================================================
// Actions
// ============================================================

function onGiveClue(
  state: DixitState,
  playerId: string,
  action: Extract<DixitAction, { type: 'give_clue' }>,
): void {
  if (state.phase !== 'clue') reject('ตอนนี้ไม่ใช่ขั้นให้คำใบ้');
  if (!isStoryteller(state, playerId)) reject('มีแค่ผู้เล่าเรื่องที่ให้คำใบ้ได้');
  const clue = action.clue.trim();
  if (clue.length < 1 || clue.length > DIXIT_CLUE_MAX_LENGTH) {
    reject(`คำใบ้ต้องยาว 1–${DIXIT_CLUE_MAX_LENGTH} ตัวอักษร`);
  }
  const me = state.players[playerId]!;

  if (state.mode === 'party') {
    // Clue first, without looking at / picking a card.
    state.clue = clue;
    state.partyHandsHidden = false;
    state.phase = 'submit';
    bumpEvent(state, `คำใบ้: «${clue}» — ทุกคนเลือกไพ่`);
    return;
  }

  const cardId = action.cardId;
  if (!cardId) reject('ต้องเลือกไพ่ประกอบคำใบ้');
  const idx = me.hand.indexOf(cardId);
  if (idx < 0) reject('ไพ่นั้นไม่ได้อยู่ในมือคุณ');
  me.hand.splice(idx, 1);
  state.storytellerCardId = cardId;
  state.clue = clue;
  state.phase = 'submit';
  bumpEvent(state, `คำใบ้: «${clue}» — เลือกไพ่ที่เข้ากับคำใบ้`);
}

function onSubmit(
  state: DixitState,
  playerId: string,
  action: Extract<DixitAction, { type: 'submit' }>,
): void {
  if (state.phase !== 'submit') reject('ตอนนี้ไม่ใช่ขั้นส่งไพ่');
  const me = state.players[playerId]!;
  if (me.submittedCardIds.length > 0) reject('คุณส่งไพ่ไปแล้ว');

  if (state.mode === 'teams') {
    const st = storytellerId(state);
    if (playerId === st) reject('ผู้เล่าเรื่องไม่ส่งไพ่เพิ่ม');
    const partner = partnerId(state, st);
    const myTeam = teamOf(state, playerId);
    if (!myTeam) reject('ไม่พบทีม');
    if (myTeam.memberIds.includes(st)) {
      if (playerId !== partner) reject('คู่ของผู้เล่าเท่านั้นที่ส่งไพ่ได้');
    } else {
      const locked = myTeam.memberIds.find((id) => state.players[id]!.submittedCardIds.length > 0);
      if (locked && locked !== playerId) reject('เพื่อนร่วมทีมส่งไพ่ไปแล้ว — คุณเป็นผู้โหวต');
    }
  } else if (state.mode !== 'party') {
    if (isStoryteller(state, playerId)) reject('ผู้เล่าเรื่องไม่ต้องส่งไพ่');
  }

  const need =
    state.mode === 'party' || state.mode === 'teams' ? 1 : submissionsNeeded(state, playerId);
  if (action.cardIds.length !== need) reject(`ต้องส่งไพ่ ${need} ใบ`);
  const unique = [...new Set(action.cardIds)];
  if (unique.length !== action.cardIds.length) reject('ห้ามส่งไพ่ซ้ำ');
  for (const cid of unique) {
    if (!me.hand.includes(cid)) reject('ไพ่นั้นไม่ได้อยู่ในมือคุณ');
  }
  for (const cid of unique) {
    const idx = me.hand.indexOf(cid);
    me.hand.splice(idx, 1);
  }
  me.submittedCardIds = unique;
  bumpEvent(state, `${me.name} ส่งไพ่แล้ว`);

  if (allSubmissionsIn(state)) enterVotePhase(state);
}

function onVote(
  state: DixitState,
  playerId: string,
  action: Extract<DixitAction, { type: 'vote' }>,
): void {
  if (state.phase !== 'vote') reject('ตอนนี้ไม่ใช่ขั้นโหวต');
  if (!whoMustVote(state).includes(playerId)) reject('คุณโหวตไม่ได้ในรอบนี้');
  const me = state.players[playerId]!;
  if (me.voteSlotNumbers.length > 0) reject('คุณโหวตไปแล้ว');

  const need = votesPerPlayer(state.mode);
  if (action.slotNumbers.length !== need) reject(`ต้องโหวต ${need} ครั้ง`);

  const table = state.tableCards ?? [];
  const validSlots = new Set(table.map((c) => c.slotNumber));
  for (const s of action.slotNumbers) {
    if (!validSlots.has(s)) reject('หมายเลขช่องไม่ถูกต้อง');
  }

  if (state.mode === 'odyssey') {
    // Two votes on different cards OR both on the same card — both allowed.
  } else if (action.slotNumbers.length === 1) {
    // ok
  }

  if (state.mode !== 'party') {
    const blocked = new Set(myOwnSlots(state, playerId));
    for (const s of action.slotNumbers) {
      if (blocked.has(s)) reject('โหวตไพ่ของตัวเอง / ทีมตัวเองไม่ได้');
    }
  }

  me.voteSlotNumbers = [...action.slotNumbers];
  bumpEvent(state, `${me.name} โหวตแล้ว`);

  if (allVotesIn(state)) {
    if (state.mode === 'party') {
      state.phase = 'trap';
      bumpEvent(state, 'ผู้เล่าเรื่องเลือกไพ่กับดัก');
    } else {
      applyScoring(state);
    }
  }
}

function onTrap(
  state: DixitState,
  playerId: string,
  action: Extract<DixitAction, { type: 'trap' }>,
): void {
  if (state.phase !== 'trap') reject('ตอนนี้ไม่ใช่ขั้นวางกับดัก');
  if (!isStoryteller(state, playerId)) reject('มีแค่ผู้เล่าเรื่องที่วางกับดักได้');
  const table = state.tableCards ?? [];
  if (!table.some((c) => c.slotNumber === action.slotNumber)) reject('หมายเลขช่องไม่ถูกต้อง');
  state.trappedSlotNumber = action.slotNumber;
  applyScoring(state);
}

function onAckScore(state: DixitState, playerId: string): void {
  if (state.phase !== 'score') reject('ตอนนี้ไม่ใช่ขั้นสรุปคะแนน');
  const me = state.players[playerId]!;
  if (me.scoreAcked) return;
  me.scoreAcked = true;
  bumpEvent(state, `${me.name} พร้อมรอบถัดไป`);
  if (state.playerOrder.every((id) => state.players[id]!.scoreAcked)) {
    checkEndOrNext(state);
  }
}

function onAction(state: DixitState, playerId: string, action: DixitAction): DixitState {
  if (!state.players[playerId]) reject('ไม่พบผู้เล่น');
  if (state.phase === 'game_over') reject('เกมจบแล้ว');
  const next = cloneState(state);
  switch (action.type) {
    case 'give_clue':
      onGiveClue(next, playerId, action);
      break;
    case 'submit':
      onSubmit(next, playerId, action);
      break;
    case 'vote':
      onVote(next, playerId, action);
      break;
    case 'trap':
      onTrap(next, playerId, action);
      break;
    case 'ack_score':
      onAckScore(next, playerId);
      break;
    default:
      reject('แอ็กชันไม่รู้จัก');
  }
  return next;
}

// ============================================================
// Views
// ============================================================

function canAct(state: DixitState, playerId: string): boolean {
  switch (state.phase) {
    case 'clue':
      return isStoryteller(state, playerId);
    case 'submit': {
      if (state.mode === 'teams') {
        return (
          whoMustSubmit(state).includes(playerId) &&
          state.players[playerId]!.submittedCardIds.length === 0
        );
      }
      if (state.mode === 'party') {
        return state.players[playerId]!.submittedCardIds.length === 0;
      }
      return (
        !isStoryteller(state, playerId) && state.players[playerId]!.submittedCardIds.length === 0
      );
    }
    case 'vote':
      return (
        whoMustVote(state).includes(playerId) &&
        state.players[playerId]!.voteSlotNumbers.length === 0
      );
    case 'trap':
      return isStoryteller(state, playerId) && state.trappedSlotNumber == null;
    case 'score':
      return !state.players[playerId]!.scoreAcked;
    default:
      return false;
  }
}

function toPublicPlayer(state: DixitState, pid: string): DixitPublicPlayer {
  const p = state.players[pid]!;
  const revealVotes =
    state.phase === 'score' || state.phase === 'game_over' || state.phase === 'trap';
  return {
    id: p.id,
    name: p.name,
    score: p.score,
    handCount: p.hand.length,
    teamId: p.teamId,
    hasSubmitted:
      p.submittedCardIds.length > 0 ||
      (isStoryteller(state, pid) && state.storytellerCardId != null && state.mode !== 'party'),
    hasVoted: revealVotes
      ? p.voteSlotNumbers.length > 0
      : state.phase === 'vote' || state.phase === 'trap' || state.phase === 'score'
        ? p.voteSlotNumbers.length > 0
        : false,
    // During vote we only expose the boolean hasVoted, never the target — already the case.
    isTeamSubmitter: teamSubmitterFlag(state, pid),
    scoreAcked: p.scoreAcked,
  };
}

function viewTableCards(state: DixitState, viewerId: string): DixitViewTableCard[] | null {
  if (!state.tableCards) return null;
  const revealOwners = state.phase === 'score' || state.phase === 'game_over';
  const votersBySlot = new Map<number, string[]>();
  if (revealOwners || state.phase === 'trap') {
    for (const pid of state.playerOrder) {
      for (const slot of state.players[pid]!.voteSlotNumbers) {
        const list = votersBySlot.get(slot) ?? [];
        list.push(pid);
        votersBySlot.set(slot, list);
      }
    }
  }
  // During trap, votes are in but not yet shown as counts to everyone? Spec: reveal votes then trap.
  // "Reveal votes, then reveal the trapped card." So at trap time votes can be shown.
  const showVotes = state.phase === 'trap' || revealOwners;

  return state.tableCards.map((c) => {
    const isMine =
      state.mode === 'teams'
        ? (teamOf(state, viewerId)?.memberIds.includes(c.ownerId) ?? false)
        : c.ownerId === viewerId;
    const voterIds = showVotes ? (votersBySlot.get(c.slotNumber) ?? []) : null;
    return {
      slotNumber: c.slotNumber,
      slotId: `slot-${c.slotNumber}`,
      artKey: c.cardId,
      isMine,
      ownerId: revealOwners ? c.ownerId : null,
      ownerName: revealOwners ? (state.players[c.ownerId]?.name ?? null) : null,
      isStorytellerCard: revealOwners ? c.isStorytellerCard : null,
      voteCount: voterIds ? voterIds.length : null,
      voterIds,
      isTrapped:
        revealOwners || state.phase === 'trap' ? state.trappedSlotNumber === c.slotNumber : null,
    };
  });
}

function getPlayerView(state: DixitState, playerId: string): DixitPlayerView {
  const me = state.players[playerId];
  if (!me) {
    // Spectator-ish fallback
    return {
      phase: state.phase,
      turnStep: dixitTurnStepFromPhase(state.phase),
      mode: state.mode,
      targetScore: state.targetScore,
      cardSets: state.cardSets,
      myId: playerId,
      canAct: false,
      playerOrder: state.playerOrder,
      players: state.playerOrder.map((id) => toPublicPlayer(state, id)),
      teams: state.teams,
      storytellerId: storytellerId(state),
      turnNo: state.turnNo,
      clue: state.clue,
      hand: [],
      handCount: 0,
      handHidden: true,
      mySubmittedCardIds: [],
      myVoteSlotNumbers: [],
      tableCards: viewTableCards(state, playerId),
      trappedSlotNumber:
        state.phase === 'score' || state.phase === 'game_over' || state.phase === 'trap'
          ? state.trappedSlotNumber
          : null,
      scoreGains: state.phase === 'score' || state.phase === 'game_over' ? state.scoreGains : [],
      drawCount: state.drawPile.length,
      discardCount: state.discardPile.length,
      votesNeeded: votesPerPlayer(state.mode),
      submitsNeeded: 0,
      lastEvent: state.lastEvent,
      eventSeq: state.eventSeq,
      result: state.result,
    };
  }

  const handHidden = state.mode === 'party' && state.partyHandsHidden;
  const revealVotes =
    state.phase === 'score' || state.phase === 'game_over' || state.phase === 'trap';

  return {
    phase: state.phase,
    turnStep: dixitTurnStepFromPhase(state.phase),
    mode: state.mode,
    targetScore: state.targetScore,
    cardSets: state.cardSets,
    myId: playerId,
    canAct: canAct(state, playerId),
    playerOrder: state.playerOrder,
    players: state.playerOrder.map((id) => toPublicPlayer(state, id)),
    teams: state.teams,
    storytellerId: storytellerId(state),
    turnNo: state.turnNo,
    clue: state.clue,
    hand: handHidden ? [] : [...me.hand],
    handCount: me.hand.length,
    handHidden,
    mySubmittedCardIds: [...me.submittedCardIds],
    myVoteSlotNumbers: revealVotes ? [...me.voteSlotNumbers] : [...me.voteSlotNumbers],
    tableCards: viewTableCards(state, playerId),
    trappedSlotNumber:
      state.phase === 'score' || state.phase === 'game_over' || state.phase === 'trap'
        ? state.trappedSlotNumber
        : null,
    scoreGains: state.phase === 'score' || state.phase === 'game_over' ? state.scoreGains : [],
    drawCount: state.drawPile.length,
    discardCount: state.discardPile.length,
    votesNeeded: votesPerPlayer(state.mode),
    submitsNeeded: submissionsNeeded(state, playerId),
    lastEvent: state.lastEvent,
    eventSeq: state.eventSeq,
    result: state.result,
  };
}

function getAwaitingPlayerIds(state: DixitState): string[] {
  if (state.phase === 'game_over') return [];
  return state.playerOrder.filter((id) => canAct(state, id));
}

function isGameOver(state: DixitState): GameResult | null {
  return state.phase === 'game_over' ? state.result : null;
}

export const dixitGame: GameDefinition<DixitState, DixitAction> = {
  id: DIXIT_ID,
  name: DIXIT_TITLE,
  description: 'เล่าเรื่องด้วยภาพ — ให้คำใบ้ เลือกไพ่ โหวตหาไพ่ของผู้เล่า ใครถึงแต้มก่อนชนะ',
  minPlayers: DIXIT_MIN_PLAYERS,
  maxPlayers: DIXIT_MAX_PLAYERS,
  thumbnail:
    GAME_THUMBNAIL_BY_ID[DIXIT_ID] ??
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/board-game-cafe/dixit/cover',
  setup,
  onAction,
  getPlayerView,
  getAwaitingPlayerIds,
  isGameOver,
};

export type { DixitState, DixitPhase, DixitMode };
