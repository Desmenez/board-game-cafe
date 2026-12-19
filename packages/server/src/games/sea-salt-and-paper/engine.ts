import {
  GAME_THUMBNAIL_BY_ID,
  SEA_SALT_AND_PAPER_ID,
  SEA_SALT_AND_PAPER_MAX_PLAYERS,
  SEA_SALT_AND_PAPER_MIN_PLAYERS,
  SEA_SALT_AND_PAPER_TITLE,
  SSAP_BASE_CARD_DEFS,
  SSAP_EXTRA_PEPPER_CARD_DEFS,
  SSAP_EXTRA_SALT_CARD_DEFS,
  SSAP_TYPE_LABEL_TH,
  endRoundThreshold,
  hasInstantMermaidWin,
  isCollectorType,
  parseSeaSaltAndPaperLobbyOptions,
  scoreSsapCards,
  scoringCardsFromSeat,
  victoryTargetForPlayerCount,
  type GameDefinition,
  type GameResult,
  type Player,
  type SeaSaltAndPaperAction,
  type SeaSaltAndPaperPlayerView,
  type SeaSaltAndPaperState,
  type SsapCard,
  type SsapCardType,
  type SsapDiscardPileId,
  type SsapEventCard,
  type SsapMotionEvent,
  type SsapPendingEffect,
  type SsapPlayedDuo,
  type SsapPlayerRoundScore,
  type SsapPlayerSeat,
  type SsapRoundSummary,
  type SsapScoreBreakdown,
  type SsapScoringModifiers,
} from 'shared';
import { GameActionRejectedError } from '../../game-action-rejected.js';

const reject = (message: string): never => {
  throw new GameActionRejectedError(message);
};

function assertCond(cond: unknown, message: string): asserts cond {
  if (!cond) reject(message);
}

function cloneState(state: SeaSaltAndPaperState): SeaSaltAndPaperState {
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

function pileIndex(id: SsapDiscardPileId): 0 | 1 {
  return id === 'left' ? 0 : 1;
}

function pileIdFromIndex(i: 0 | 1): SsapDiscardPileId {
  return i === 0 ? 'left' : 'right';
}

function emit(state: SeaSaltAndPaperState, message: string, moves: SsapMotionEvent['moves'] = []) {
  state.lastEvent = message;
  state.eventSeq += 1;
  state.motion = moves.length > 0 ? { seq: state.eventSeq, moves } : null;
}

function createPlayingDeck(extraSalt: boolean): SsapCard[] {
  const defs = extraSalt
    ? [...SSAP_BASE_CARD_DEFS, ...SSAP_EXTRA_SALT_CARD_DEFS]
    : [...SSAP_BASE_CARD_DEFS];
  const cards: SsapCard[] = [];
  let seq = 0;
  for (const d of defs) {
    for (let i = 0; i < d.copies; i += 1) {
      seq += 1;
      cards.push({
        id: `${d.artId}#${seq}`,
        artId: d.artId,
        edition: d.edition,
        category: d.category,
        type: d.type,
        color: d.color,
      });
    }
  }
  return shuffle(cards);
}

function createEventDeck(): SsapEventCard[] {
  return shuffle(
    SSAP_EXTRA_PEPPER_CARD_DEFS.map((d, i) => ({
      id: `${d.artId}#${i + 1}`,
      artId: d.artId,
      type: d.type,
      trophy: d.trophy!,
    })),
  );
}

function emptySeat(p: Player): SsapPlayerSeat {
  return {
    id: p.id,
    name: p.name,
    hand: [],
    playedDuos: [],
    coralShield: null,
    totalScore: 0,
    personalEvent: null,
    handRevealed: false,
    jellyfishLocked: false,
  };
}

function scoringModsForPlayer(
  state: SeaSaltAndPaperState,
  playerId: string,
): SsapScoringModifiers & {
  threeMermaids?: boolean;
  treasureChest?: boolean;
  noStop?: boolean;
  hermitCrab?: boolean;
  sunfish?: boolean;
  angelfish?: boolean;
  pinkDolphins?: boolean;
  coralShield?: boolean;
} {
  const events: SsapCardType[] = [];
  if (state.activeEvent) events.push(state.activeEvent.type);
  const personal = state.players[playerId]?.personalEvent;
  if (personal) events.push(personal.type);

  const has = (t: SsapCardType) => events.includes(t);
  return {
    extraSalt: state.extraSalt,
    shellsDouble: has('shells_2_12'),
    krakenOctopus: has('kraken_1_5'),
    whirlpoolMermaids: has('whirlpool_mermaid'),
    waterRodeo: has('shark_swimmer'),
    threeMermaids: has('three_mermaids'),
    treasureChest: has('treasure_chest_10'),
    noStop: has('pufferfish_no_stop'),
    hermitCrab: has('hermit_crab'),
    sunfish: has('sunfish'),
    angelfish: has('angelfish'),
    pinkDolphins: has('pink_dolphins'),
    coralShield: has('coral_shield'),
  };
}

function scoreSeat(state: SeaSaltAndPaperState, seat: SsapPlayerSeat): SsapScoreBreakdown {
  const mods = scoringModsForPlayer(state, seat.id);
  const cards = scoringCardsFromSeat(seat.hand, seat.playedDuos);
  return scoreSsapCards(cards, seat.playedDuos, mods);
}

function mermaidWinThreshold(state: SeaSaltAndPaperState, playerId: string): number {
  return scoringModsForPlayer(state, playerId).threeMermaids ? 3 : 4;
}

function checkMermaidWin(state: SeaSaltAndPaperState, playerId: string): boolean {
  const seat = state.players[playerId]!;
  const mods = scoringModsForPlayer(state, playerId);
  return hasInstantMermaidWin(seat.hand, { threeMermaids: mods.threeMermaids });
}

function finishGameMermaids(state: SeaSaltAndPaperState, winnerId: string): void {
  const seat = state.players[winnerId]!;
  const need = mermaidWinThreshold(state, winnerId);
  state.phase = 'game_over';
  state.result = {
    winners: [winnerId],
    reason: `${seat.name} รวบรวมนางเงือกครบ ${need} ใบ — ชนะทันที!`,
  };
  emit(state, state.result.reason, [{ kind: 'game-over' }]);
}

function validDiscardTargets(state: SeaSaltAndPaperState): SsapDiscardPileId[] {
  const leftEmpty = state.discardPiles[0].length === 0;
  const rightEmpty = state.discardPiles[1].length === 0;
  if (leftEmpty && !rightEmpty) return ['left'];
  if (rightEmpty && !leftEmpty) return ['right'];
  return ['left', 'right'];
}

function topDiscard(state: SeaSaltAndPaperState, pileId: SsapDiscardPileId): SsapCard | null {
  const pile = state.discardPiles[pileIndex(pileId)];
  return pile.length > 0 ? (pile[pile.length - 1] ?? null) : null;
}

function pushDiscard(state: SeaSaltAndPaperState, pileId: SsapDiscardPileId, card: SsapCard): void {
  state.discardPiles[pileIndex(pileId)].push(card);
}

function popDiscard(state: SeaSaltAndPaperState, pileId: SsapDiscardPileId): SsapCard | null {
  return state.discardPiles[pileIndex(pileId)].pop() ?? null;
}

function drawFromDeck(state: SeaSaltAndPaperState): SsapCard | null {
  return state.deck.pop() ?? null;
}

function nextClockwise(state: SeaSaltAndPaperState, fromId: string): string {
  const order = state.playerOrder;
  const idx = order.indexOf(fromId);
  return order[(idx + 1) % order.length]!;
}

function isAttackImmune(state: SeaSaltAndPaperState, targetId: string): boolean {
  const seat = state.players[targetId]!;
  if (seat.handRevealed) return true;
  if (seat.coralShield) return true;
  return false;
}

function revealActiveEvent(state: SeaSaltAndPaperState): void {
  if (!state.extraPepper) {
    state.activeEvent = null;
    return;
  }
  if (state.eventDeck.length === 0) {
    state.eventDeck = shuffle(state.eventDiscard);
    state.eventDiscard = [];
  }
  state.activeEvent = state.eventDeck.pop() ?? null;
}

function startRound(state: SeaSaltAndPaperState, starterId: string): void {
  state.deck = createPlayingDeck(state.extraSalt);
  state.discardPiles = [[], []];
  const a = drawFromDeck(state);
  const b = drawFromDeck(state);
  if (a) pushDiscard(state, 'left', a);
  if (b) pushDiscard(state, 'right', b);

  for (const id of state.playerOrder) {
    const seat = state.players[id]!;
    seat.hand = [];
    seat.playedDuos = [];
    seat.coralShield = null;
    seat.handRevealed = false;
    seat.jellyfishLocked = false;
  }

  state.currentPlayerId = starterId;
  state.turnStep = 'draw';
  state.drawChoice = null;
  state.pending = null;
  state.lastChance = null;
  state.extraTurnQueue = [];
  state.inBoatExtraTurn = false;
  state.currentRoundSummary = null;
  state.roundAcks = [];
  state.phase = 'playing';

  revealActiveEvent(state);
  const starter = state.players[starterId]!;
  const eventLabel = state.activeEvent
    ? ` · อีเวนต์: ${SSAP_TYPE_LABEL_TH[state.activeEvent.type]}`
    : '';
  emit(state, `รอบ ${state.roundNumber} — ${starter.name} เริ่มก่อน${eventLabel}`, [
    { kind: 'draw', from: 'deck' },
  ]);
}

function setup(players: Player[], options?: unknown): SeaSaltAndPaperState {
  if (
    players.length < SEA_SALT_AND_PAPER_MIN_PLAYERS ||
    players.length > SEA_SALT_AND_PAPER_MAX_PLAYERS
  ) {
    throw new Error(
      `Sea Salt & Paper เล่นได้ ${SEA_SALT_AND_PAPER_MIN_PLAYERS}–${SEA_SALT_AND_PAPER_MAX_PLAYERS} คน`,
    );
  }
  const lobby = parseSeaSaltAndPaperLobbyOptions(options);
  const order = shuffle(players.map((p) => p.id));
  const seats: Record<string, SsapPlayerSeat> = {};
  for (const p of players) seats[p.id] = emptySeat(p);

  let target = victoryTargetForPlayerCount(players.length);
  if (lobby.doublePoints) target *= 2;

  const state: SeaSaltAndPaperState = {
    phase: 'playing',
    extraSalt: lobby.extraSalt,
    extraPepper: lobby.extraPepper,
    doublePoints: lobby.doublePoints === true,
    victoryTarget: target,
    roundNumber: 1,
    playerOrder: order,
    players: seats,
    currentPlayerId: order[0]!,
    lastRoundEnderId: null,
    turnStep: 'draw',
    extraTurnQueue: [],
    inBoatExtraTurn: false,
    deck: [],
    discardPiles: [[], []],
    drawChoice: null,
    lastChance: null,
    eventDeck: lobby.extraPepper ? createEventDeck() : [],
    eventDiscard: [],
    activeEvent: null,
    pending: null,
    roundSummaries: [],
    currentRoundSummary: null,
    roundAcks: [],
    lastEvent: '',
    eventSeq: 0,
    result: null,
    motion: null,
  };

  startRound(state, order[0]!);
  return state;
}

function takeFromHand(seat: SsapPlayerSeat, cardId: string): SsapCard {
  const idx = seat.hand.findIndex((c) => c.id === cardId);
  if (idx < 0) reject('ไม่พบการ์ดในมือ');
  const [card] = seat.hand.splice(idx, 1);
  return card!;
}

function duoKindForPair(
  a: SsapCard,
  b: SsapCard,
  waterRodeo: boolean,
): SsapPlayedDuo['duoKind'] | null {
  const types = new Set([a.type, b.type]);
  if (types.size === 1) {
    const t = a.type;
    if (t === 'crab') return 'crab';
    if (t === 'boat') return 'boat';
    if (t === 'fish') return 'fish';
    if (waterRodeo && t === 'shark') return 'shark_shark';
    if (waterRodeo && t === 'swimmer') return 'swimmer_swimmer';
    return null;
  }
  if (types.has('shark') && types.has('swimmer')) return 'shark_swimmer';
  if (types.has('swimmer') && types.has('jellyfish')) return 'swimmer_jellyfish';
  if (types.has('lobster') && types.has('crab')) return 'lobster_crab';
  return null;
}

function beginPlayStep(state: SeaSaltAndPaperState): void {
  state.turnStep = 'play';
  state.pending = null;
  const seat = state.players[state.currentPlayerId]!;
  if (checkMermaidWin(state, seat.id)) {
    finishGameMermaids(state, seat.id);
  }
}

function afterDrawIntoHand(
  state: SeaSaltAndPaperState,
  playerId: string,
  drawn: SsapCard,
  source: 'deck' | SsapDiscardPileId,
): void {
  const seat = state.players[playerId]!;
  seat.hand.push(drawn);
  emit(state, `${seat.name} ได้การ์ดเข้ามือ`, [{ kind: 'draw', from: source }]);
  if (checkMermaidWin(state, playerId)) {
    finishGameMermaids(state, playerId);
    return;
  }
  beginPlayStep(state);
}

function handlePinkDolphins(
  state: SeaSaltAndPaperState,
  playerId: string,
  discarded: SsapCard,
): void {
  const mods = scoringModsForPlayer(state, playerId);
  if (!mods.pinkDolphins) return;
  if (!isCollectorType(discarded.type)) return;
  const top = drawFromDeck(state);
  if (!top) return;
  state.players[playerId]!.hand.push(top);
  emit(state, `${state.players[playerId]!.name} ได้โบนัสโลมาชมพู!`, [
    { kind: 'draw', from: 'deck' },
  ]);
}

function advanceAfterTurn(state: SeaSaltAndPaperState): void {
  if (state.phase !== 'playing') return;

  // Angelfish check before ending turn
  const mods = scoringModsForPlayer(state, state.currentPlayerId);
  if (mods.angelfish && state.turnStep === 'play' && !state.pending) {
    const left = topDiscard(state, 'left');
    const right = topDiscard(state, 'right');
    if (left && right && left.color && right.color && left.color === right.color) {
      state.turnStep = 'angelfish';
      state.pending = { kind: 'angelfish_pick' };
      emit(state, 'ปลาเทวดา: เลือกใบบนกองทิ้งใบใดใบหนึ่ง');
      return;
    }
  }

  finishTurnAdvance(state);
}

function finishTurnAdvance(state: SeaSaltAndPaperState): void {
  if (state.phase !== 'playing') return;
  const current = state.currentPlayerId;

  // Empty deck at end of normal turn (not during last chance resolution scoring)
  if (!state.lastChance && state.deck.length === 0) {
    endRoundEmptyDeck(state, current);
    return;
  }

  // Clear jellyfish lock for the player who just finished their locked turn
  const justFinished = state.players[current]!;
  if (justFinished.jellyfishLocked) {
    justFinished.jellyfishLocked = false;
  }

  // Boat extra turns for current player first
  if (state.extraTurnQueue.length > 0 && state.extraTurnQueue[0] === current) {
    state.extraTurnQueue.shift();
    state.inBoatExtraTurn = true;
    state.turnStep = 'draw';
    state.pending = null;
    state.drawChoice = null;
    emit(state, `${justFinished.name} ได้ตาพิเศษจากเรือ!`);
    return;
  }

  if (state.lastChance) {
    // Mark current opponent as done with final turn
    if (current !== state.lastChance.callerId) {
      justFinished.handRevealed = true;
      state.lastChance.remainingIds = state.lastChance.remainingIds.filter((id) => id !== current);
    }

    // Process boat extras for this opponent before moving on
    if (state.extraTurnQueue.length > 0 && state.extraTurnQueue[0] === current) {
      state.extraTurnQueue.shift();
      state.turnStep = 'draw';
      state.pending = null;
      emit(state, `${justFinished.name} ได้ตาพิเศษจากเรือ!`);
      return;
    }

    if (state.lastChance.remainingIds.length === 0) {
      resolveLastChance(state);
      return;
    }

    const nextId = state.lastChance.remainingIds[0]!;
    state.currentPlayerId = nextId;
    state.turnStep = 'draw';
    state.pending = null;
    state.drawChoice = null;
    state.inBoatExtraTurn = false;
    emit(state, `LAST CHANCE — ตาสุดท้ายของ ${state.players[nextId]!.name}`);
    return;
  }

  // Drain other players' queued boat turns (shouldn't normally happen across players)
  while (state.extraTurnQueue.length > 0) {
    const nextExtra = state.extraTurnQueue.shift()!;
    state.currentPlayerId = nextExtra;
    state.turnStep = 'draw';
    state.pending = null;
    state.drawChoice = null;
    state.inBoatExtraTurn = true;
    emit(state, `${state.players[nextExtra]!.name} ได้ตาพิเศษจากเรือ!`);
    return;
  }

  const next = nextClockwise(state, current);
  state.currentPlayerId = next;
  state.turnStep = 'draw';
  state.pending = null;
  state.drawChoice = null;
  state.inBoatExtraTurn = false;
  emit(state, `ตาของ ${state.players[next]!.name}`);

  // Jellyfish-locked + empty deck: cannot draw or take discard — end round now
  // (same empty-deck rule) so the game never deadlocks waiting for an illegal action.
  if (state.players[next]!.jellyfishLocked && state.deck.length === 0) {
    endRoundEmptyDeck(state, next);
  }
}

function endRoundEmptyDeck(state: SeaSaltAndPaperState, enderId: string): void {
  const summary = buildRoundSummary(state, 'empty_deck', enderId, null);
  for (const p of summary.players) {
    // 0 points for everyone
    p.roundPoints = 0;
    p.cumulativeTotal = state.players[p.playerId]!.totalScore;
  }
  applyRoundSummary(state, summary, enderId);
  emit(state, 'สำรับหมด — จบรอบโดยไม่คิดคะแนน', [{ kind: 'round-end' }]);
}

function buildRoundSummary(
  state: SeaSaltAndPaperState,
  reason: SsapRoundSummary['reason'],
  callerId: string | null,
  lastChanceWon: boolean | null,
): SsapRoundSummary {
  const players: SsapPlayerRoundScore[] = state.playerOrder.map((id) => {
    const seat = state.players[id]!;
    const breakdown = scoreSeat(state, seat);
    return {
      playerId: id,
      name: seat.name,
      breakdown,
      roundPoints: 0,
      cumulativeTotal: seat.totalScore,
      hand: [...seat.hand],
      playedDuos: structuredClone(seat.playedDuos),
      coralShield: seat.coralShield ? { ...seat.coralShield } : null,
      personalEvent: seat.personalEvent ? { ...seat.personalEvent } : null,
    };
  });
  return {
    roundNumber: state.roundNumber,
    reason,
    callerId,
    lastChanceWon,
    players,
    activeEvent: state.activeEvent ? { ...state.activeEvent } : null,
  };
}

function awardRoundPoints(summary: SsapRoundSummary, state: SeaSaltAndPaperState): void {
  if (summary.reason === 'empty_deck') {
    for (const p of summary.players) {
      p.roundPoints = 0;
      p.cumulativeTotal = state.players[p.playerId]!.totalScore;
    }
    return;
  }

  if (summary.reason === 'stop' || summary.reason === 'mermaids') {
    for (const p of summary.players) {
      p.roundPoints = p.breakdown.cardPoints;
      p.cumulativeTotal = state.players[p.playerId]!.totalScore + p.roundPoints;
    }
    return;
  }

  // LAST CHANCE
  const callerId = summary.callerId!;
  const caller = summary.players.find((p) => p.playerId === callerId)!;
  const oppMax = Math.max(
    0,
    ...summary.players.filter((p) => p.playerId !== callerId).map((p) => p.breakdown.cardPoints),
  );
  const won = caller.breakdown.cardPoints >= oppMax;
  summary.lastChanceWon = won;

  for (const p of summary.players) {
    if (won) {
      if (p.playerId === callerId) {
        p.roundPoints = p.breakdown.cardPoints + p.breakdown.colorBonus;
      } else {
        p.roundPoints = p.breakdown.colorBonus;
      }
    } else if (p.playerId === callerId) {
      p.roundPoints = p.breakdown.colorBonus;
    } else {
      p.roundPoints = p.breakdown.cardPoints;
    }
    p.cumulativeTotal = state.players[p.playerId]!.totalScore + p.roundPoints;
  }
}

function applyPersonalEvents(state: SeaSaltAndPaperState): void {
  if (!state.extraPepper) return;

  // Drop personal events that no longer hold strict lead/last
  const totals = state.playerOrder.map((id) => ({
    id,
    score: state.players[id]!.totalScore,
  }));
  const max = Math.max(...totals.map((t) => t.score));
  const min = Math.min(...totals.map((t) => t.score));
  const leaders = totals.filter((t) => t.score === max);
  const lasts = totals.filter((t) => t.score === min);

  for (const id of state.playerOrder) {
    const seat = state.players[id]!;
    if (!seat.personalEvent) continue;
    const trophy = seat.personalEvent.trophy;
    const ok =
      trophy === '+'
        ? leaders.length === 1 && leaders[0]!.id === id
        : lasts.length === 1 && lasts[0]!.id === id;
    if (!ok) {
      state.eventDiscard.push(seat.personalEvent);
      seat.personalEvent = null;
    }
  }

  // Award active event
  if (!state.activeEvent) return;
  const event = state.activeEvent;
  const winners =
    event.trophy === '+' ? (leaders.length === 1 ? leaders : []) : lasts.length === 1 ? lasts : [];

  if (winners.length !== 1) {
    state.eventDiscard.push(event);
    state.activeEvent = null;
    return;
  }

  const winnerId = winners[0]!.id;
  const seat = state.players[winnerId]!;
  if (!seat.personalEvent) {
    seat.personalEvent = event;
    state.activeEvent = null;
    return;
  }

  state.pending = {
    kind: 'keep_event',
    playerId: winnerId,
    options: [seat.personalEvent, event],
  };
  state.activeEvent = null;
}

function applyRoundSummary(
  state: SeaSaltAndPaperState,
  summary: SsapRoundSummary,
  enderId: string,
): void {
  awardRoundPoints(summary, state);
  for (const p of summary.players) {
    state.players[p.playerId]!.totalScore = p.cumulativeTotal;
  }
  state.currentRoundSummary = summary;
  state.roundSummaries = [...state.roundSummaries, summary];
  state.lastRoundEnderId = enderId;
  state.roundAcks = [];
  state.phase = 'round_end';
  state.pending = null;
  state.lastChance = null;
  state.drawChoice = null;
  state.extraTurnQueue = [];

  const reached = state.playerOrder.some(
    (id) => state.players[id]!.totalScore >= state.victoryTarget,
  );
  if (reached) {
    finishMatch(state);
    // Match is over — do not award personal events / keep_event prompts
    state.pending = null;
  } else {
    applyPersonalEvents(state);
  }
}

function finishMatch(state: SeaSaltAndPaperState): void {
  state.phase = 'game_over';
  const ranked = [...state.playerOrder].sort(
    (a, b) => state.players[b]!.totalScore - state.players[a]!.totalScore,
  );
  const topScore = state.players[ranked[0]!]!.totalScore;
  let winners = ranked.filter((id) => state.players[id]!.totalScore === topScore);

  // Tiebreaker: most points in last round
  if (winners.length > 1 && state.roundSummaries.length > 0) {
    const last = state.roundSummaries[state.roundSummaries.length - 1]!;
    const lastPts = Object.fromEntries(last.players.map((p) => [p.playerId, p.roundPoints]));
    const bestLast = Math.max(...winners.map((id) => lastPts[id] ?? 0));
    const narrowed = winners.filter((id) => (lastPts[id] ?? 0) === bestLast);
    winners = narrowed;
  }

  const names = winners.map((id) => state.players[id]!.name).join(', ');
  state.result = {
    winners,
    reason:
      winners.length === 1
        ? `${names} ชนะด้วย ${topScore} แต้ม`
        : `เสมอกัน: ${names} (${topScore} แต้ม)`,
  };
  emit(state, `เกมจบ — ${state.result.reason}`, [{ kind: 'game-over' }]);
}

function resolveLastChance(state: SeaSaltAndPaperState): void {
  const callerId = state.lastChance!.callerId;
  const summary = buildRoundSummary(state, 'last_chance_won', callerId, null);
  awardRoundPoints(summary, state);
  summary.reason = summary.lastChanceWon ? 'last_chance_won' : 'last_chance_lost';
  applyRoundSummary(state, summary, callerId);
  if (state.phase !== 'game_over') {
    const msg = summary.lastChanceWon
      ? `${state.players[callerId]!.name} ชนะเดิมพัน LAST CHANCE!`
      : `${state.players[callerId]!.name} แพ้เดิมพัน LAST CHANCE!`;
    emit(state, msg, [{ kind: 'round-end' }]);
  }
}

function endRoundStop(state: SeaSaltAndPaperState, callerId: string): void {
  for (const id of state.playerOrder) {
    state.players[id]!.handRevealed = true;
  }
  const summary = buildRoundSummary(state, 'stop', callerId, null);
  applyRoundSummary(state, summary, callerId);
  if (state.phase !== 'game_over') {
    emit(state, `${state.players[callerId]!.name} เรียก STOP — จบรอบ!`, [{ kind: 'round-end' }]);
  }
}

function startLastChance(state: SeaSaltAndPaperState, callerId: string): void {
  const seat = state.players[callerId]!;
  seat.handRevealed = true;
  const remaining: string[] = [];
  let id = nextClockwise(state, callerId);
  while (id !== callerId) {
    remaining.push(id);
    id = nextClockwise(state, id);
  }
  state.lastChance = { callerId, remainingIds: remaining };
  state.extraTurnQueue = [];
  if (remaining.length === 0) {
    resolveLastChance(state);
    return;
  }
  state.currentPlayerId = remaining[0]!;
  state.turnStep = 'draw';
  state.pending = null;
  state.drawChoice = null;
  emit(state, `${seat.name} เรียก LAST CHANCE!`, [{ kind: 'round-end' }]);
}

function resolveDuoEffect(state: SeaSaltAndPaperState, duo: SsapPlayedDuo): void {
  if (duo.effectCancelled) {
    emit(state, 'ปลาดาวยกเลิกเอฟเฟกต์ดูโอ', [{ kind: 'play-duo', duoKind: duo.duoKind }]);
    return;
  }
  const playerId = state.currentPlayerId;
  const seat = state.players[playerId]!;
  const mods = scoringModsForPlayer(state, playerId);

  switch (duo.duoKind) {
    case 'crab': {
      const nonEmpty: SsapDiscardPileId[] = [];
      if (state.discardPiles[0].length > 0) nonEmpty.push('left');
      if (state.discardPiles[1].length > 0) nonEmpty.push('right');
      if (nonEmpty.length === 0) {
        emit(state, 'เล่นปู+ปู — กองทิ้งว่างทั้งคู่');
        return;
      }
      const maxTake = mods.hermitCrab ? Math.min(2, nonEmpty.length) : 1;
      state.pending = {
        kind: 'crab_inspect',
        pileId: null,
        hermitMode: Boolean(mods.hermitCrab),
        takenFrom: [],
        cardsTaken: 0,
        maxTake,
      };
      state.turnStep = 'resolve_effect';
      emit(state, 'เลือกกองทิ้งเพื่อดูการ์ดทั้งหมด', [{ kind: 'play-duo', duoKind: 'crab' }]);
      return;
    }
    case 'boat': {
      state.extraTurnQueue.push(playerId);
      emit(state, `${seat.name} ได้ตาพิเศษจากเรือ!`, [{ kind: 'play-duo', duoKind: 'boat' }]);
      return;
    }
    case 'fish': {
      const n = mods.sunfish ? 2 : 1;
      for (let i = 0; i < n; i += 1) {
        const c = drawFromDeck(state);
        if (c) seat.hand.push(c);
      }
      emit(state, `${seat.name} จั่วจากการเล่นปลา+ปลา`, [
        { kind: 'play-duo', duoKind: 'fish' },
        { kind: 'draw', from: 'deck' },
      ]);
      if (checkMermaidWin(state, playerId)) finishGameMermaids(state, playerId);
      return;
    }
    case 'shark_swimmer': {
      const targets = state.playerOrder.filter(
        (id) => id !== playerId && state.players[id]!.hand.length > 0 && !isAttackImmune(state, id),
      );
      if (targets.length === 0) {
        emit(state, 'เล่นฉลาม+นักว่ายน้ำ — ไม่มีเป้าหมาย');
        return;
      }
      state.pending = {
        kind: 'steal_target',
        mode: 'steal_hand',
        selectedTargetId: null,
      };
      state.turnStep = 'resolve_effect';
      emit(state, 'เลือกผู้เล่นเพื่อขโมยการ์ดสุ่ม 1 ใบ', [
        { kind: 'play-duo', duoKind: 'shark_swimmer' },
      ]);
      return;
    }
    case 'swimmer_jellyfish': {
      // Extra Salt: lock EVERY unshielded opponent on their next turn (no target pick)
      const targets = state.playerOrder.filter(
        (id) => id !== playerId && !isAttackImmune(state, id),
      );
      for (const id of targets) {
        state.players[id]!.jellyfishLocked = true;
      }
      if (targets.length === 0) {
        emit(state, 'เล่นนักว่ายน้ำ+แมงกะพรุน — ไม่มีเป้าหมาย');
      } else {
        const names = targets.map((id) => state.players[id]!.name).join(', ');
        emit(state, `${names} ถูกล็อกแมงกะพรุนในตาถัดไป`, [
          { kind: 'play-duo', duoKind: 'swimmer_jellyfish' },
        ]);
      }
      return;
    }
    case 'lobster_crab': {
      const revealed: SsapCard[] = [];
      for (let i = 0; i < 5; i += 1) {
        const c = drawFromDeck(state);
        if (!c) break;
        revealed.push(c);
      }
      if (revealed.length === 0) {
        emit(state, 'เล่นล็อบสเตอร์ — สำรับว่าง');
        return;
      }
      state.pending = { kind: 'lobster_reveal', revealed };
      state.turnStep = 'resolve_effect';
      emit(state, 'เลือก 1 จาก 5 ใบบนสำรับ', [{ kind: 'play-duo', duoKind: 'lobster_crab' }]);
      return;
    }
    case 'shark_shark': {
      const targets = state.playerOrder.filter(
        (id) =>
          id !== playerId && state.players[id]!.playedDuos.length > 0 && !isAttackImmune(state, id),
      );
      if (targets.length === 0) {
        emit(state, 'เล่นฉลาม+ฉลาม — ไม่มีเป้าหมาย');
        return;
      }
      state.pending = {
        kind: 'steal_target',
        mode: 'steal_duo',
        selectedTargetId: null,
      };
      state.turnStep = 'resolve_effect';
      emit(state, 'เลือกผู้เล่นเพื่อขโมยดูโอที่เล่นแล้ว', [
        { kind: 'play-duo', duoKind: 'shark_shark' },
      ]);
      return;
    }
    case 'swimmer_swimmer': {
      const targets = state.playerOrder.filter(
        (id) => id !== playerId && state.players[id]!.hand.length > 0 && !isAttackImmune(state, id),
      );
      if (targets.length === 0) {
        emit(state, 'เล่นนักว่ายน้ำ+นักว่ายน้ำ — ไม่มีเป้าหมาย');
        return;
      }
      state.pending = {
        kind: 'steal_target',
        mode: 'swap_hand',
        selectedTargetId: null,
      };
      state.turnStep = 'resolve_effect';
      emit(state, 'เลือกผู้เล่นเพื่อดูมือและสลับการ์ด', [
        { kind: 'play-duo', duoKind: 'swimmer_swimmer' },
      ]);
      return;
    }
    default:
      break;
  }
}

function onAction(
  prev: SeaSaltAndPaperState,
  playerId: string,
  action: SeaSaltAndPaperAction,
): SeaSaltAndPaperState {
  const state = cloneState(prev);

  if (state.phase === 'game_over') reject('เกมจบแล้ว');

  if (state.phase === 'round_end') {
    if (action.type === 'keep_personal_event') {
      assertCond(state.pending?.kind === 'keep_event', 'ไม่มีการเลือกอีเวนต์');
      const pending = state.pending;
      assertCond(pending.playerId === playerId, 'ไม่ใช่ตาคุณเลือกอีเวนต์');
      const seat = state.players[playerId]!;
      const options = pending.options;
      const keep = options.find((e: { id: string }) => e.id === action.eventId);
      assertCond(keep, 'อีเวนต์ไม่ถูกต้อง');
      for (const e of options) {
        if (e.id !== keep.id) state.eventDiscard.push(e);
      }
      seat.personalEvent = keep;
      state.pending = null;
      emit(state, `${seat.name} เก็บอีเวนต์ ${SSAP_TYPE_LABEL_TH[keep.type]}`);
      // If everyone already acked while waiting on keep_event, advance immediately
      if (state.roundAcks.length >= state.playerOrder.length) {
        const reached = state.playerOrder.some(
          (id) => state.players[id]!.totalScore >= state.victoryTarget,
        );
        if (reached) {
          finishMatch(state);
          state.pending = null;
          return state;
        }
        state.roundNumber += 1;
        const ender = state.lastRoundEnderId ?? state.playerOrder[0]!;
        const starter = nextClockwise(state, ender);
        startRound(state, starter);
      }
      return state;
    }
    if (action.type !== 'ack_round') reject('รอสรุปรอบ');
    if (!state.roundAcks.includes(playerId)) state.roundAcks.push(playerId);
    if (state.roundAcks.length >= state.playerOrder.length) {
      if (state.pending?.kind === 'keep_event') return state;

      const reached = state.playerOrder.some(
        (id) => state.players[id]!.totalScore >= state.victoryTarget,
      );
      if (reached) {
        finishMatch(state);
        return state;
      }
      state.roundNumber += 1;
      const ender = state.lastRoundEnderId ?? state.playerOrder[0]!;
      const starter = nextClockwise(state, ender);
      startRound(state, starter);
    }
    return state;
  }

  // Playing phase
  if (playerId !== state.currentPlayerId && action.type !== 'ack_round') {
    return reject('ยังไม่ถึงตาคุณ');
  }

  const seat = state.players[playerId]!;
  const locked = seat.jellyfishLocked && !state.lastChance;

  switch (action.type) {
    case 'draw_from_deck': {
      if (state.turnStep !== 'draw') reject('ไม่ใช่ขั้นจั่ว');
      if (locked) {
        // Jellyfish lock: draw top 1 only. Empty deck must not deadlock —
        // advance the turn (empty-deck rule ends the round with 0 points).
        if (state.deck.length === 0) {
          emit(state, `${seat.name} ถูกล็อกแต่สำรับว่าง — จบตา`);
          advanceAfterTurn(state);
          return state;
        }
        const c = drawFromDeck(state)!;
        afterDrawIntoHand(state, playerId, c, 'deck');
        // Locked turn: skip play and end
        if (state.phase === 'playing') {
          state.turnStep = 'play';
          advanceAfterTurn(state);
        }
        return state;
      }
      if (state.deck.length === 0) reject('สำรับว่าง — ต้องหยิบจากกองทิ้ง');
      if (state.deck.length === 1) {
        const c = drawFromDeck(state)!;
        afterDrawIntoHand(state, playerId, c, 'deck');
        return state;
      }
      const c1 = drawFromDeck(state)!;
      const c2 = drawFromDeck(state)!;
      state.drawChoice = [c1, c2];
      state.turnStep = 'draw_choose';
      emit(state, 'เลือกเก็บ 1 ใบ แล้วทิ้งอีกใบลงกองทิ้ง', [{ kind: 'draw', from: 'deck' }]);
      return state;
    }

    case 'take_discard': {
      if (state.turnStep !== 'draw') reject('ไม่ใช่ขั้นจั่ว');
      if (locked) reject('ถูกล็อกแมงกะพรุน — จั่วจากสำรับเท่านั้น');
      const discarded = popDiscard(state, action.pileId);
      assertCond(discarded, 'กองทิ้งว่าง');
      afterDrawIntoHand(state, playerId, discarded, action.pileId);
      return state;
    }

    case 'choose_draw_keep': {
      assertCond(state.turnStep === 'draw_choose' && state.drawChoice, 'ไม่ได้จั่ว 2 ใบ');
      const choice = state.drawChoice;
      const [a, b] = choice;
      const keepCard = a.id === action.keepCardId ? a : b.id === action.keepCardId ? b : null;
      const discardCard = keepCard === a ? b : keepCard === b ? a : null;
      assertCond(keepCard && discardCard, 'การ์ดไม่ถูกต้อง');
      const valid = validDiscardTargets(state);
      if (!valid.includes(action.discardPileId)) {
        return reject('ต้องทิ้งลงกองที่ว่างตามกติกา');
      }
      seat.hand.push(keepCard);
      pushDiscard(state, action.discardPileId, discardCard);
      state.drawChoice = null;
      handlePinkDolphins(state, playerId, discardCard);
      emit(
        state,
        `${seat.name} ทิ้งการ์ดลงกอง${action.discardPileId === 'left' ? 'ซ้าย' : 'ขวา'}`,
        [{ kind: 'discard', pile: action.discardPileId }],
      );
      if (checkMermaidWin(state, playerId)) {
        finishGameMermaids(state, playerId);
        return state;
      }
      beginPlayStep(state);
      return state;
    }

    case 'play_duo': {
      if (state.turnStep !== 'play') reject('ไม่ใช่ขั้นเล่นดูโอ');
      if (locked) reject('ถูกล็อก — เล่นดูโอไม่ได้');
      if (state.pending) reject('ต้องแก้เอฟเฟกต์ก่อน');
      const foundA = seat.hand.find((c) => c.id === action.cardIdA);
      const foundB = seat.hand.find((c) => c.id === action.cardIdB);
      assertCond(foundA && foundB && action.cardIdA !== action.cardIdB, 'เลือกการ์ดไม่ถูกต้อง');
      const cardA: SsapCard = foundA;
      const cardB: SsapCard = foundB;
      const mods = scoringModsForPlayer(state, playerId);
      const kind = duoKindForPair(cardA, cardB, Boolean(mods.waterRodeo));
      assertCond(kind, 'ไม่ใช่คู่ดูโอที่ถูกต้อง');
      const duoKind = kind;

      let starfish: SsapCard | null = null;
      if (action.starfishCardId) {
        assertCond(state.extraSalt, 'ไม่มีปลาดาวในเกมนี้');
        const sf = seat.hand.find((c) => c.id === action.starfishCardId);
        assertCond(sf && sf.type === 'starfish', 'ปลาดาวไม่ถูกต้อง');
        starfish = sf;
      }

      takeFromHand(seat, cardA.id);
      takeFromHand(seat, cardB.id);
      if (starfish) takeFromHand(seat, starfish.id);

      const duo: SsapPlayedDuo = {
        id: `duo-${state.eventSeq + 1}-${cardA.id}`,
        cardIds: [cardA.id, cardB.id],
        cards: [cardA, cardB],
        duoKind,
        starfishCardId: starfish ? starfish.id : null,
        starfishCard: starfish,
        effectCancelled: Boolean(starfish),
      };
      seat.playedDuos.push(duo);
      emit(state, `${seat.name} เล่นดูโอ`, [{ kind: 'play-duo', duoKind }]);
      resolveDuoEffect(state, duo);
      if (state.phase === 'game_over') return state;
      if (checkMermaidWin(state, playerId)) {
        finishGameMermaids(state, playerId);
        return state;
      }
      // If no pending effect, stay in play step
      if (!state.pending && state.turnStep === 'resolve_effect') {
        state.turnStep = 'play';
      }
      return state;
    }

    case 'place_coral_shield': {
      if (state.turnStep !== 'play') reject('ไม่ใช่ขั้นเล่น');
      const mods = scoringModsForPlayer(state, playerId);
      if (!mods.coralShield) reject('ไม่มีอีเวนต์โล่ปะการัง');
      if (seat.coralShield) reject('มีโล่ปะการังแล้ว');
      const foundShell = seat.hand.find((c) => c.id === action.shellCardId);
      assertCond(foundShell && foundShell.type === 'shell', 'ต้องใช้เปลือกหอย');
      const shell: SsapCard = foundShell;
      takeFromHand(seat, shell.id);
      seat.coralShield = shell;
      emit(state, `${seat.name} วางโล่ปะการัง`);
      return state;
    }

    case 'skip_play': {
      if (state.turnStep !== 'play') reject('ไม่ใช่ขั้นเล่น');
      if (state.pending) reject('ต้องแก้เอฟเฟกต์ก่อน');
      advanceAfterTurn(state);
      return state;
    }

    case 'open_end_choice': {
      if (state.turnStep !== 'play') reject('ไม่ใช่ขั้นเล่น');
      if (state.lastChance) reject('อยู่ใน LAST CHANCE แล้ว');
      if (locked) reject('ถูกล็อก');
      const mods = scoringModsForPlayer(state, playerId);
      const score = scoreSeat(state, seat);
      const threshold = endRoundThreshold({ treasureChest: mods.treasureChest });
      if (score.cardPoints < threshold) reject(`ต้องมีอย่างน้อย ${threshold} แต้ม`);
      state.turnStep = 'end_choice';
      emit(state, 'เลือก STOP หรือ LAST CHANCE');
      return state;
    }

    case 'cancel_end_choice': {
      if (state.turnStep !== 'end_choice') reject('ไม่ได้เปิดเมนูจบรอบ');
      state.turnStep = 'play';
      return state;
    }

    case 'call_stop': {
      if (state.turnStep !== 'end_choice' && state.turnStep !== 'play') reject('เรียก STOP ไม่ได้');
      if (state.lastChance) reject('อยู่ใน LAST CHANCE');
      const mods = scoringModsForPlayer(state, playerId);
      if (mods.noStop) reject('อีเวนต์ปลามีพิษ — ห้าม STOP ต้องเรียก LAST CHANCE');
      const score = scoreSeat(state, seat);
      const threshold = endRoundThreshold({ treasureChest: mods.treasureChest });
      if (score.cardPoints < threshold) reject(`ต้องมีอย่างน้อย ${threshold} แต้ม`);
      endRoundStop(state, playerId);
      return state;
    }

    case 'call_last_chance': {
      if (state.turnStep !== 'end_choice' && state.turnStep !== 'play') {
        return reject('เรียก LAST CHANCE ไม่ได้');
      }
      if (state.lastChance) reject('อยู่ใน LAST CHANCE แล้ว');
      const mods = scoringModsForPlayer(state, playerId);
      const score = scoreSeat(state, seat);
      const threshold = endRoundThreshold({ treasureChest: mods.treasureChest });
      if (score.cardPoints < threshold) reject(`ต้องมีอย่างน้อย ${threshold} แต้ม`);
      startLastChance(state, playerId);
      return state;
    }

    case 'crab_select_pile': {
      assertCond(state.pending?.kind === 'crab_inspect', 'ไม่ได้เล่นปู');
      const pending = state.pending as Extract<SsapPendingEffect, { kind: 'crab_inspect' }>;
      const pile = state.discardPiles[pileIndex(action.pileId)];
      assertCond(pile.length > 0, 'กองทิ้งว่าง');
      if (pending.hermitMode && pending.takenFrom.includes(action.pileId)) {
        return reject('เลือกจากกองนี้ไปแล้ว');
      }
      state.pending = { ...pending, pileId: action.pileId };
      return state;
    }

    case 'crab_take_card': {
      assertCond(
        state.pending?.kind === 'crab_inspect' && !!state.pending.pileId,
        'ยังไม่ได้เลือกกองทิ้ง',
      );
      const pending = state.pending as Extract<SsapPendingEffect, { kind: 'crab_inspect' }> & {
        pileId: SsapDiscardPileId;
      };
      const pileId = pending.pileId;
      const pIdx = pileIndex(pileId);
      const pile = state.discardPiles[pIdx];
      const idx = pile.findIndex((c) => c.id === action.cardId);
      if (idx < 0) reject('ไม่พบการ์ดในกอง');
      const [taken] = pile.splice(idx, 1);
      seat.hand.push(taken!);
      const takenFrom = [...pending.takenFrom, pileId];
      const cardsTaken = pending.cardsTaken + 1;
      emit(state, `${seat.name} หยิบการ์ดจากกองทิ้ง (ปู)`, [{ kind: 'steal' }]);
      if (checkMermaidWin(state, playerId)) {
        finishGameMermaids(state, playerId);
        return state;
      }
      if (cardsTaken >= pending.maxTake) {
        state.pending = null;
        state.turnStep = 'play';
      } else {
        state.pending = {
          ...pending,
          pileId: null,
          takenFrom,
          cardsTaken,
        };
      }
      return state;
    }

    case 'crab_done': {
      if (!state.pending || state.pending.kind !== 'crab_inspect') reject('ไม่ได้เล่นปู');
      state.pending = null;
      state.turnStep = 'play';
      return state;
    }

    case 'lobster_pick': {
      assertCond(state.pending?.kind === 'lobster_reveal', 'ไม่ได้เล่นล็อบสเตอร์');
      const pending = state.pending;
      const revealed = pending.revealed;
      const pick = revealed.find((c: SsapCard) => c.id === action.cardId);
      assertCond(pick, 'การ์ดไม่ถูกต้อง');
      seat.hand.push(pick);
      const rest = revealed.filter((c: SsapCard) => c.id !== pick.id);
      state.deck = shuffle([...state.deck, ...rest]);
      state.pending = null;
      state.turnStep = 'play';
      emit(state, `${seat.name} เลือกการ์ดจากล็อบสเตอร์`, [{ kind: 'draw', from: 'deck' }]);
      if (checkMermaidWin(state, playerId)) finishGameMermaids(state, playerId);
      return state;
    }

    case 'pick_steal_target': {
      assertCond(state.pending?.kind === 'steal_target', 'ไม่ได้เลือกเป้าหมาย');
      const pending = state.pending;
      const target = state.players[action.targetId];
      if (!target || action.targetId === playerId) reject('เป้าหมายไม่ถูกต้อง');
      if (isAttackImmune(state, action.targetId)) reject('เป้าหมายมีเกราะป้องกัน');

      if (pending.mode === 'steal_hand') {
        if (target.hand.length === 0) reject('มือว่าง');
        const ri = Math.floor(Math.random() * target.hand.length);
        const [stolen] = target.hand.splice(ri, 1);
        seat.hand.push(stolen!);
        state.pending = null;
        state.turnStep = 'play';
        emit(state, `${seat.name} ขโมยการ์ดจาก ${target.name}`, [{ kind: 'steal' }]);
        if (checkMermaidWin(state, playerId)) finishGameMermaids(state, playerId);
        return state;
      }

      if (pending.mode === 'jellyfish_lock') {
        target.jellyfishLocked = true;
        state.pending = null;
        state.turnStep = 'play';
        emit(state, `${target.name} ถูกล็อกแมงกะพรุนในตาถัดไป`);
        return state;
      }

      if (pending.mode === 'steal_duo') {
        if (target.playedDuos.length === 0) reject('ไม่มีดูโอ');
        state.pending = { kind: 'steal_duo_pick', targetId: action.targetId };
        return state;
      }

      if (pending.mode === 'swap_hand') {
        state.pending = {
          kind: 'swap_pick',
          targetId: action.targetId,
          opponentHand: [...target.hand],
          myCardId: null,
          theirCardId: null,
        };
        return state;
      }
      return state;
    }

    case 'confirm_steal_duo': {
      assertCond(state.pending?.kind === 'steal_duo_pick', 'ไม่ได้ขโมยดูโอ');
      const pending = state.pending;
      const target = state.players[pending.targetId]!;
      const duoIdx = target.playedDuos.findIndex((d) => d.id === action.duoId);
      if (duoIdx < 0) reject('ไม่พบดูโอ');
      const [duo] = target.playedDuos.splice(duoIdx, 1);
      seat.playedDuos.push(duo!);
      state.pending = null;
      state.turnStep = 'play';
      emit(state, `${seat.name} ขโมยดูโอจาก ${target.name}`, [{ kind: 'steal' }]);
      return state;
    }

    case 'swap_select_my_card': {
      assertCond(state.pending?.kind === 'swap_pick', 'ไม่ได้สลับการ์ด');
      const pending = state.pending;
      if (!seat.hand.some((c) => c.id === action.cardId)) reject('การ์ดไม่ใช่ของคุณ');
      state.pending = { ...pending, myCardId: action.cardId };
      return state;
    }

    case 'swap_select_their_card': {
      assertCond(state.pending?.kind === 'swap_pick', 'ไม่ได้สลับการ์ด');
      const pending = state.pending;
      if (!pending.opponentHand.some((c) => c.id === action.cardId)) {
        return reject('การ์ดไม่ใช่ของเป้าหมาย');
      }
      state.pending = { ...pending, theirCardId: action.cardId };
      return state;
    }

    case 'swap_confirm': {
      assertCond(state.pending?.kind === 'swap_pick', 'ไม่ได้สลับการ์ด');
      const pending = state.pending as Extract<SsapPendingEffect, { kind: 'swap_pick' }>;
      const { myCardId, theirCardId, targetId } = pending;
      assertCond(myCardId && theirCardId, 'เลือกการ์ดให้ครบ');
      const target = state.players[targetId]!;
      const myCard = takeFromHand(seat, myCardId);
      const theirIdx = target.hand.findIndex((c) => c.id === theirCardId);
      if (theirIdx < 0) reject('การ์ดเป้าหมายหายไป');
      const [theirCard] = target.hand.splice(theirIdx, 1);
      seat.hand.push(theirCard!);
      target.hand.push(myCard);
      state.pending = null;
      state.turnStep = 'play';
      emit(state, `${seat.name} สลับการ์ดกับ ${target.name}`, [{ kind: 'steal' }]);
      if (checkMermaidWin(state, playerId)) finishGameMermaids(state, playerId);
      return state;
    }

    case 'swap_skip': {
      if (state.pending?.kind !== 'swap_pick' && state.pending?.kind !== 'steal_target') {
        return reject('ข้ามไม่ได้');
      }
      state.pending = null;
      state.turnStep = 'play';
      emit(state, `${seat.name} ไม่สลับการ์ด`);
      return state;
    }

    case 'angelfish_pick': {
      if (state.turnStep !== 'angelfish') reject('ไม่ใช่จังหวะปลาเทวดา');
      const angelCard = popDiscard(state, action.pileId);
      assertCond(angelCard, 'กองทิ้งว่าง');
      seat.hand.push(angelCard);
      state.pending = null;
      emit(state, `${seat.name} ได้การ์ดจากปลาเทวดา`, [{ kind: 'draw', from: action.pileId }]);
      if (checkMermaidWin(state, playerId)) {
        finishGameMermaids(state, playerId);
        return state;
      }
      finishTurnAdvance(state);
      return state;
    }

    case 'angelfish_skip': {
      if (state.turnStep !== 'angelfish') reject('ไม่ใช่จังหวะปลาเทวดา');
      state.pending = null;
      finishTurnAdvance(state);
      return state;
    }

    default:
      return reject('แอ็กชันไม่รู้จัก');
  }
  return state;
}

function getPlayerView(state: SeaSaltAndPaperState, playerId: string): SeaSaltAndPaperPlayerView {
  const me = state.players[playerId];
  const isCurrent = state.currentPlayerId === playerId;
  const mods = me ? scoringModsForPlayer(state, playerId) : {};
  const myScore = me
    ? scoreSsapCards(scoringCardsFromSeat(me.hand, me.playedDuos), me.playedDuos, mods)
    : scoreSsapCards([], [], {});

  const threshold = endRoundThreshold({ treasureChest: mods.treasureChest });
  const canEnd =
    isCurrent &&
    state.phase === 'playing' &&
    !state.lastChance &&
    state.turnStep === 'play' &&
    !state.pending &&
    !me?.jellyfishLocked &&
    myScore.cardPoints >= threshold;

  let discardInspect: SeaSaltAndPaperPlayerView['discardInspect'] = null;
  if (isCurrent && state.pending?.kind === 'crab_inspect' && state.pending.pileId) {
    discardInspect = {
      pileId: state.pending.pileId,
      cards: [...state.discardPiles[pileIndex(state.pending.pileId)]],
    };
  }

  let lobsterReveal: SsapCard[] | null = null;
  if (isCurrent && state.pending?.kind === 'lobster_reveal') {
    lobsterReveal = [...state.pending.revealed];
  }

  // Sanitize pending for other players / hide secrets
  let pending: SsapPendingEffect | null = state.pending;
  if (pending?.kind === 'lobster_reveal' && !isCurrent) {
    pending = { kind: 'lobster_reveal', revealed: [] };
  }
  if (pending?.kind === 'swap_pick' && !isCurrent) {
    pending = {
      ...pending,
      opponentHand: pending.opponentHand.map((c) => ({
        ...c,
        artId: 'hidden',
        type: 'crab' as SsapCardType,
        color: null,
      })),
    };
  }

  const players = state.playerOrder.map((id) => {
    const seat = state.players[id]!;
    const live = seat.handRevealed || id === playerId ? scoreSeat(state, seat).cardPoints : null;
    return {
      id: seat.id,
      name: seat.name,
      handCount: seat.hand.length,
      revealedHand: seat.handRevealed ? [...seat.hand] : null,
      playedDuos: structuredClone(seat.playedDuos),
      hasCoralShield: Boolean(seat.coralShield),
      // Face-down shield: only the owner sees the actual shell card (color)
      coralShield: id === playerId && seat.coralShield ? { ...seat.coralShield } : null,
      totalScore: seat.totalScore,
      personalEvent: seat.personalEvent ? { ...seat.personalEvent } : null,
      handRevealed: seat.handRevealed,
      jellyfishLocked: seat.jellyfishLocked,
      liveCardPoints: live,
    };
  });

  const canAct =
    state.phase === 'round_end'
      ? !state.roundAcks.includes(playerId) || state.pending?.kind === 'keep_event'
      : isCurrent && state.phase === 'playing';

  return {
    phase: state.phase,
    extraSalt: state.extraSalt,
    extraPepper: state.extraPepper,
    doublePoints: state.doublePoints,
    victoryTarget: state.victoryTarget,
    roundNumber: state.roundNumber,
    playerOrder: [...state.playerOrder],
    players,
    currentPlayerId: state.currentPlayerId,
    turnStep: state.turnStep,
    canAct,
    myHand: me ? [...me.hand] : [],
    myScore,
    deckCount: state.deck.length,
    discardTops: [
      { top: topDiscard(state, 'left'), count: state.discardPiles[0].length },
      { top: topDiscard(state, 'right'), count: state.discardPiles[1].length },
    ],
    discardInspect,
    lobsterReveal,
    drawChoice: isCurrent && state.drawChoice ? [...state.drawChoice] : null,
    lastChance: state.lastChance ? structuredClone(state.lastChance) : null,
    activeEvent: state.activeEvent ? { ...state.activeEvent } : null,
    pending:
      state.pending?.kind === 'keep_event'
        ? pending
        : isCurrent
          ? pending
          : state.pending
            ? ({
                kind: 'steal_target',
                mode: 'steal_hand',
                selectedTargetId: null,
              } as SsapPendingEffect)
            : null,
    currentRoundSummary: state.currentRoundSummary
      ? structuredClone(state.currentRoundSummary)
      : null,
    roundSummaries: structuredClone(state.roundSummaries),
    roundAcks: [...state.roundAcks],
    lastEvent: state.lastEvent,
    eventSeq: state.eventSeq,
    result: state.result,
    motion: state.motion,
    endThreshold: threshold,
    canCallStop: Boolean(canEnd && !mods.noStop),
    canCallLastChance: Boolean(canEnd),
    validDiscardTargets: validDiscardTargets(state),
  };
}

function getAwaitingPlayerIds(state: SeaSaltAndPaperState): string[] {
  if (state.phase === 'game_over') return [];
  if (state.phase === 'round_end') {
    if (state.pending?.kind === 'keep_event') return [state.pending.playerId];
    return state.playerOrder.filter((id) => !state.roundAcks.includes(id));
  }
  return state.currentPlayerId ? [state.currentPlayerId] : [];
}

function isGameOver(state: SeaSaltAndPaperState): GameResult | null {
  return state.phase === 'game_over' ? state.result : null;
}

export const seaSaltAndPaper: GameDefinition<SeaSaltAndPaperState, SeaSaltAndPaperAction> = {
  id: SEA_SALT_AND_PAPER_ID,
  name: SEA_SALT_AND_PAPER_TITLE,
  description: 'เกมไพ่ทะเลพับกระดาษ — เก็บคู่ดูโอและสะสมแต้มให้ถึงเป้า',
  minPlayers: SEA_SALT_AND_PAPER_MIN_PLAYERS,
  maxPlayers: SEA_SALT_AND_PAPER_MAX_PLAYERS,
  thumbnail:
    GAME_THUMBNAIL_BY_ID[SEA_SALT_AND_PAPER_ID] ??
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1797676156/board-game-cafe/sea-salt-and-paper/cover',
  setup,
  onAction,
  getPlayerView,
  getAwaitingPlayerIds,
  isGameOver,
};

// Fix typo in Thai string used above - "เลือ¡" should be "เลือก"
// (patched via search below if needed)
void pileIdFromIndex;
