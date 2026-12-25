import {
  GOODCRITTERS_ACTION_KINDS,
  GOODCRITTERS_MAX_CONSECUTIVE_BOSS_ROUNDS,
  GOODCRITTERS_MAX_PLAYERS,
  GOODCRITTERS_MIN_PLAYERS,
  GOODCRITTERS_PAYOFF_TOKENS_PER_PLAYER,
  GOODCRITTERS_STARTING_STASH_TOTAL,
  assignCritters,
  buildLootPileWithFuzz,
  clockwiseFrom,
  createFullLootDeck,
  createPayoffCards,
  dealStartingStash,
  lootValueTotal,
  nextClockwiseId,
  parseGoodCrittersLobbyOptions,
  scoreSeatTotal,
  shuffleGoodCritters,
  type GoodCrittersAction,
  type GoodCrittersActionKind,
  type GoodCrittersFuzzCard,
  type GoodCrittersLootCard,
  type GoodCrittersPayoffOffer,
  type GoodCrittersPileCard,
  type GoodCrittersResolveLog,
  type GoodCrittersSeat,
  type GoodCrittersState,
  type GoodCrittersStealEvent,
  type Player,
} from 'shared';
import { GameActionRejectedError } from '../../game-action-rejected.js';

function reject(message: string): never {
  throw new GameActionRejectedError(message);
}

function cloneState(state: GoodCrittersState): GoodCrittersState {
  return structuredClone(state);
}

function drawTop(pile: GoodCrittersPileCard[]): GoodCrittersPileCard | undefined {
  return pile.shift();
}

function isFuzz(card: GoodCrittersPileCard | undefined): card is GoodCrittersFuzzCard {
  return card?.kind === 'fuzz';
}

function endGame(
  state: GoodCrittersState,
  reason: string,
  confiscateCenter: boolean,
): GoodCrittersState {
  if (confiscateCenter) {
    state.centerLoot = [];
    for (const id of state.playerOrder) {
      state.seats[id]!.assignedLoot = [];
    }
  }

  const finalScores: GoodCrittersState['finalScores'] = {};
  let best = -1;
  const winners: string[] = [];
  for (const id of state.playerOrder) {
    const seat = state.seats[id]!;
    const total = scoreSeatTotal(seat.stash, seat.payoffCards.length);
    finalScores[id] = {
      stash: [...seat.stash],
      payoffCount: seat.payoffCards.length,
      total,
    };
    if (total > best) {
      best = total;
      winners.length = 0;
      winners.push(id);
    } else if (total === best) {
      winners.push(id);
    }
  }

  state.phase = 'game_over';
  state.finalScores = finalScores;
  state.result = { winners, reason };
  state.lastEvent = reason;
  return state;
}

function resetRoundChoices(state: GoodCrittersState): void {
  for (const id of state.playerOrder) {
    const seat = state.seats[id]!;
    seat.threatTargetId = null;
    seat.selectedAction = null;
    seat.lockedIn = false;
    seat.revealedAction = null;
    seat.payoffTokensAvailable = state.options.payoffs ? GOODCRITTERS_PAYOFF_TOKENS_PER_PLAYER : 0;
  }
  state.payoffOffers = {};
  state.resolveIndex = 0;
  if (state.resolveLog) {
    state.lastResolveLog = structuredClone(state.resolveLog);
  }
  state.resolveLog = null;
  state.resolveAckPending = [];
  state.privateStealSight = {};
}

/** After vote outcomes are applied, pause so everyone can inspect the reveal. */
function pauseForResolveAcks(state: GoodCrittersState): GoodCrittersState {
  state.phase = 'resolve';
  state.resolveAckPending = [...state.playerOrder];
  return state;
}

function beginShowLoot(state: GoodCrittersState): GoodCrittersState {
  const n = state.playerOrder.length;
  const drawCount = n + 2;
  const drawn: GoodCrittersLootCard[] = [];
  for (let i = 0; i < drawCount; i += 1) {
    const card = drawTop(state.lootPile);
    if (!card) break;
    if (isFuzz(card)) {
      state.fuzzTriggered = true;
      state.centerLoot = drawn;
      return endGame(state, 'เจอ The Fuzz! ตอนเปิดของกลาง — ของบนโต๊ะถูกยึด', true);
    }
    drawn.push(card);
  }
  state.centerLoot = drawn;
  state.phase = 'distribute';
  state.lastEvent = `บอสเปิดของกลาง ${drawn.length} ใบ`;
  return state;
}

function beginDistributeAfterFail(state: GoodCrittersState): GoodCrittersState {
  // Draw +2 onto existing center loot
  for (let i = 0; i < 2; i += 1) {
    const card = drawTop(state.lootPile);
    if (!card) break;
    if (isFuzz(card)) {
      state.fuzzTriggered = true;
      return endGame(state, 'เจอ The Fuzz! ตอนจั่ว +2 หลังโหวตไม่ผ่าน — ของบนโต๊ะถูกยึด', true);
    }
    state.centerLoot.push(card);
  }
  state.phase = 'distribute';
  state.skipShowLootNextRound = false;
  state.lastEvent = `บอสใหม่จั่ว +2 รวมกลางโต๊ะ ${state.centerLoot.length} ใบ`;
  return state;
}

function startRound(state: GoodCrittersState): GoodCrittersState {
  resetRoundChoices(state);
  state.round += 1;
  if (state.skipShowLootNextRound) {
    return beginDistributeAfterFail(state);
  }
  state.phase = 'show_loot';
  return beginShowLoot(state);
}

export function createInitialState(
  players: Player[],
  optionsRaw?: unknown,
  random: () => number = Math.random,
): GoodCrittersState {
  const n = players.length;
  if (n < GOODCRITTERS_MIN_PLAYERS || n > GOODCRITTERS_MAX_PLAYERS) {
    reject(`GoodCritters รองรับ ${GOODCRITTERS_MIN_PLAYERS}–${GOODCRITTERS_MAX_PLAYERS} คน`);
  }

  const options = parseGoodCrittersLobbyOptions(optionsRaw);
  const order = players.map((p) => p.id);
  const critters = assignCritters(n, random);
  const deck = createFullLootDeck();
  shuffleGoodCritters(deck, random);

  const seats: Record<string, GoodCrittersSeat> = {};
  for (let i = 0; i < n; i += 1) {
    const p = players[i]!;
    const stash = dealStartingStash(deck, random);
    if (lootValueTotal(stash) !== GOODCRITTERS_STARTING_STASH_TOTAL) {
      reject('Starting stash total must be $14,000');
    }
    seats[p.id] = {
      id: p.id,
      name: p.name,
      critterId: critters[i]!,
      stash,
      payoffCards: options.payoffs ? createPayoffCards(p.id) : [],
      payoffTokensAvailable: options.payoffs ? GOODCRITTERS_PAYOFF_TOKENS_PER_PLAYER : 0,
      threatTargetId: null,
      selectedAction: null,
      lockedIn: false,
      revealedAction: null,
      assignedLoot: [],
    };
  }

  const lootPile = buildLootPileWithFuzz(deck, n, random);
  const bossId = order[0]!;

  const state: GoodCrittersState = {
    phase: 'show_loot',
    playerOrder: order,
    seats,
    options,
    bossId,
    consecutiveBossRounds: 1,
    lootPile,
    centerLoot: [],
    skipShowLootNextRound: false,
    fuzzTriggered: false,
    resolveIndex: 0,
    resolveLog: null,
    lastResolveLog: null,
    resolveAckPending: [],
    payoffOffers: {},
    privateStealSight: {},
    lastEvent: 'เริ่มเกม',
    round: 0,
    result: null,
    finalScores: null,
  };

  return startRound(state);
}

function allCenterAssigned(state: GoodCrittersState): boolean {
  const assigned = new Set<string>();
  for (const id of state.playerOrder) {
    for (const c of state.seats[id]!.assignedLoot) assigned.add(c.id);
  }
  return (
    assigned.size === state.centerLoot.length && state.centerLoot.every((c) => assigned.has(c.id))
  );
}

function validatePayoffOffers(
  state: GoodCrittersState,
  briberId: string,
  offers: GoodCrittersPayoffOffer[],
): void {
  if (!state.options.payoffs) {
    if (offers.length > 0) reject('โหมด Payoffs ยังไม่เปิด');
    return;
  }
  if (offers.length > GOODCRITTERS_PAYOFF_TOKENS_PER_PLAYER) {
    reject('ใช้ Payoff token ได้สูงสุด 2 อันต่อรอบ');
  }
  const seat = state.seats[briberId]!;
  const usedTokens = new Set<number>();
  const usedCards = new Set<string>();
  for (const offer of offers) {
    if (offer.tokenIndex !== 0 && offer.tokenIndex !== 1) reject('tokenIndex ไม่ถูกต้อง');
    if (usedTokens.has(offer.tokenIndex)) reject('ใช้ token ซ้ำ');
    usedTokens.add(offer.tokenIndex);
    if (offer.targetId === briberId) reject('ห้ามติดสินบนตัวเอง');
    if (!state.seats[offer.targetId]) reject('เป้าหมาย Payoff ไม่มีอยู่');
    if (offer.side !== 'yes' && offer.side !== 'no') reject('ด้าน Payoff ไม่ถูกต้อง');
    if (!Array.isArray(offer.offeredCardIds) || offer.offeredCardIds.length === 0) {
      reject('ต้องมีของติดสินบนอย่างน้อย 1 ใบ');
    }
    for (const cardId of offer.offeredCardIds) {
      if (usedCards.has(cardId)) reject('ใช้การ์ดซ้ำในข้อเสนอ');
      usedCards.add(cardId);
      const inStash = seat.stash.some((c) => c.id === cardId);
      const inPayoff = seat.payoffCards.some((c) => c.id === cardId);
      if (!inStash && !inPayoff) reject('การ์ดติดสินบนไม่อยู่ในมือคุณ');
    }
  }
}

function recordStealSight(state: GoodCrittersState, event: GoodCrittersStealEvent): void {
  // rob: robberId receives from targetId; guard: targetId (guarder) receives from robberId
  const giver = event.via === 'rob' ? event.targetId : event.robberId;
  const receiver = event.via === 'rob' ? event.robberId : event.targetId;
  for (const id of [giver, receiver]) {
    const list = state.privateStealSight[id] ?? [];
    list.push(event);
    state.privateStealSight[id] = list;
  }
}

function resolvePayoffsForPlayer(
  state: GoodCrittersState,
  revealedId: string,
  log: GoodCrittersResolveLog,
): void {
  if (!state.options.payoffs) return;
  const revealed = state.seats[revealedId]!.revealedAction;
  for (const briberId of state.playerOrder) {
    const offers = state.payoffOffers[briberId] ?? [];
    for (const offer of offers) {
      if (offer.targetId !== revealedId) continue;
      const matched =
        (offer.side === 'yes' && revealed === 'vote_yes') ||
        (offer.side === 'no' && revealed === 'vote_no');
      const briber = state.seats[briberId]!;
      const target = state.seats[revealedId]!;
      const transferredLoot: GoodCrittersLootCard[] = [];
      const transferredPayoffs = [];
      if (matched) {
        for (const cardId of offer.offeredCardIds) {
          const stashIdx = briber.stash.findIndex((c) => c.id === cardId);
          if (stashIdx >= 0) {
            const card = briber.stash.splice(stashIdx, 1)[0]!;
            target.stash.push(card);
            transferredLoot.push(card);
            continue;
          }
          const payIdx = briber.payoffCards.findIndex((c) => c.id === cardId);
          if (payIdx >= 0) {
            const card = briber.payoffCards.splice(payIdx, 1)[0]!;
            target.payoffCards.push(card);
            transferredPayoffs.push(card);
          }
        }
      }
      // Unmatched: offered cards stay with briber (never left their piles).
      log.payoffs.push({
        briberId,
        targetId: revealedId,
        side: offer.side,
        matched,
        transferredLoot,
        transferredPayoffs,
      });
    }
  }
}

function applySkim(state: GoodCrittersState, playerId: string, log: GoodCrittersResolveLog): void {
  if (log.skim != null && !log.skim.noop) {
    state.lastEvent = `${state.seats[playerId]!.name} Skim แต่ไม่ได้ผล (มีคน Skim ก่อนแล้ว)`;
    return;
  }

  let hitFuzz = false;
  let card: GoodCrittersLootCard | null = null;
  const top = drawTop(state.lootPile);
  if (isFuzz(top)) {
    hitFuzz = true;
    state.fuzzTriggered = true;
    const next = drawTop(state.lootPile);
    if (next && !isFuzz(next)) {
      card = next;
      state.seats[playerId]!.stash.push(next);
    }
  } else if (top && top.kind === 'loot') {
    card = top;
    state.seats[playerId]!.stash.push(top);
  }

  log.skim = { playerId, card, hitFuzz, noop: false };
  state.lastEvent = hitFuzz
    ? `${state.seats[playerId]!.name} Skim เจอ The Fuzz!`
    : `${state.seats[playerId]!.name} Skim ได้ของลับ`;
}

function applyRob(state: GoodCrittersState, robberId: string, log: GoodCrittersResolveLog): void {
  const robber = state.seats[robberId]!;
  const targetId = robber.threatTargetId;
  if (!targetId || !state.seats[targetId]) {
    state.lastEvent = `${robber.name} Rob แต่ไม่มี Threat marker`;
    return;
  }
  const target = state.seats[targetId]!;

  // Out-of-turn Guard reveal
  if (target.selectedAction === 'guard' && target.revealedAction == null) {
    target.revealedAction = 'guard';
  }

  if (target.revealedAction === 'guard' || target.selectedAction === 'guard') {
    target.revealedAction = 'guard';
    // Guard steals from robber
    let card: GoodCrittersLootCard | null = null;
    if (robber.stash.length > 0) {
      const idx = Math.floor(Math.random() * robber.stash.length);
      card = robber.stash.splice(idx, 1)[0]!;
      target.stash.push(card);
    }
    const event: GoodCrittersStealEvent = {
      robberId,
      targetId,
      card,
      via: 'guard',
      blocked: true,
    };
    log.steals.push(event);
    recordStealSight(state, event);
    state.lastEvent = `${target.name} Guard กัน Rob ของ ${robber.name}`;
    return;
  }

  let card: GoodCrittersLootCard | null = null;
  if (target.stash.length > 0) {
    const idx = Math.floor(Math.random() * target.stash.length);
    card = target.stash.splice(idx, 1)[0]!;
    robber.stash.push(card);
  }
  const event: GoodCrittersStealEvent = {
    robberId,
    targetId,
    card,
    via: 'rob',
    blocked: false,
  };
  log.steals.push(event);
  recordStealSight(state, event);
  state.lastEvent =
    card == null
      ? `${robber.name} Rob ${target.name} แต่ Stash ว่าง`
      : `${robber.name} Rob ${target.name} สำเร็จ`;
}

function finishVote(state: GoodCrittersState, log: GoodCrittersResolveLog): GoodCrittersState {
  const yes = log.yesVotes;
  const no = log.noVotes;
  let voteResult: 'pass' | 'tie' | 'fail';
  if (yes > no) voteResult = 'pass';
  else if (yes === no) voteResult = 'tie';
  else voteResult = 'fail';
  log.voteResult = voteResult;

  if (voteResult === 'pass' || voteResult === 'tie') {
    // Accept distribution into stashes
    for (const id of state.playerOrder) {
      const seat = state.seats[id]!;
      seat.stash.push(...seat.assignedLoot);
      seat.assignedLoot = [];
    }
    state.centerLoot = [];

    if (voteResult === 'tie') {
      state.bossId = nextClockwiseId(state.playerOrder, state.bossId);
      state.consecutiveBossRounds = 1;
      state.lastEvent = `โหวตเสมอ (${yes}-${no}) — บอสเปลี่ยน`;
    } else {
      // pass
      let forcedPass = false;
      if (
        state.options.limitedBossTerms &&
        state.consecutiveBossRounds >= GOODCRITTERS_MAX_CONSECUTIVE_BOSS_ROUNDS
      ) {
        forcedPass = true;
        const outgoing = state.bossId;
        const bonus = drawTop(state.lootPile);
        if (isFuzz(bonus)) {
          state.fuzzTriggered = true;
          const reward = drawTop(state.lootPile);
          if (reward && reward.kind === 'loot') {
            state.seats[outgoing]!.stash.push(reward);
          }
          state.bossId = nextClockwiseId(state.playerOrder, outgoing);
          state.consecutiveBossRounds = 1;
          return endGame(state, 'บอสครบ 3 เทิร์น ได้โบนัสแต่เจอ The Fuzz! — จบเกม', false);
        }
        if (bonus && bonus.kind === 'loot') {
          state.seats[outgoing]!.stash.push(bonus);
        }
        state.bossId = nextClockwiseId(state.playerOrder, outgoing);
        state.consecutiveBossRounds = 1;
        state.lastEvent = `โหวตผ่าน — บอสครบ ${GOODCRITTERS_MAX_CONSECUTIVE_BOSS_ROUNDS} รอบ ส่งต่อ + ได้โบนัส`;
      } else {
        state.consecutiveBossRounds += 1;
        state.lastEvent = `โหวตผ่าน (${yes}-${no}) — บอสคนเดิม`;
      }
      void forcedPass;
    }

    if (state.fuzzTriggered) {
      return endGame(state, 'The Fuzz! จาก Skim — จบหลังโหวต (ของแจกเข้า Stash แล้ว)', false);
    }
    state.skipShowLootNextRound = false;
    return pauseForResolveAcks(state);
  }

  // Vote fails
  // Return assigned loot to center
  const returned: GoodCrittersLootCard[] = [];
  for (const id of state.playerOrder) {
    const seat = state.seats[id]!;
    returned.push(...seat.assignedLoot);
    seat.assignedLoot = [];
  }
  state.centerLoot = returned;

  if (state.fuzzTriggered) {
    return endGame(state, 'The Fuzz! จาก Skim — โหวตไม่ผ่าน ของบนโต๊ะถูกยึด', true);
  }

  // New boss: first clockwise from current boss who played Vote No
  const order = clockwiseFrom(state.playerOrder, state.bossId);
  // order[0] is current boss; search from order[1]... then boss themselves
  let newBoss: string | null = null;
  for (let i = 1; i < order.length; i += 1) {
    const id = order[i]!;
    if (state.seats[id]!.revealedAction === 'vote_no') {
      newBoss = id;
      break;
    }
  }
  if (newBoss == null && state.seats[state.bossId]!.revealedAction === 'vote_no') {
    // Only boss voted No — keeps role
    newBoss = state.bossId;
  }
  if (newBoss == null) {
    // Shouldn't happen if no > yes, but fall back to clockwise
    newBoss = nextClockwiseId(state.playerOrder, state.bossId);
  }

  if (newBoss !== state.bossId) {
    state.bossId = newBoss;
    state.consecutiveBossRounds = 1;
  }
  // If same boss, consecutiveBossRounds unchanged (keeps role on self-No)

  state.skipShowLootNextRound = true;
  state.lastEvent = `โหวตไม่ผ่าน (${yes}-${no}) — บอสใหม่จั่ว +2`;
  return pauseForResolveAcks(state);
}

function runFullResolve(state: GoodCrittersState): GoodCrittersState {
  const order = clockwiseFrom(state.playerOrder, state.bossId);
  const log: GoodCrittersResolveLog = {
    order,
    skim: null,
    steals: [],
    payoffs: [],
    yesVotes: 0,
    noVotes: 0,
    voteResult: null,
  };
  state.resolveLog = log;
  state.phase = 'resolve';

  for (let i = 0; i < order.length; i += 1) {
    const playerId = order[i]!;
    state.resolveIndex = i;
    const seat = state.seats[playerId]!;
    if (seat.revealedAction == null) {
      seat.revealedAction = seat.selectedAction;
    }
    const action = seat.revealedAction;
    if (!action) continue;

    resolvePayoffsForPlayer(state, playerId, log);

    switch (action) {
      case 'vote_yes':
        log.yesVotes += 1;
        state.lastEvent = `${seat.name} โหวต Yes`;
        break;
      case 'vote_no':
        log.noVotes += 1;
        state.lastEvent = `${seat.name} โหวต No`;
        break;
      case 'skim':
        applySkim(state, playerId, log);
        break;
      case 'rob':
        applyRob(state, playerId, log);
        break;
      case 'guard':
        // Passive unless triggered by Rob earlier; if never robbed, no effect
        if (seat.revealedAction === 'guard') {
          state.lastEvent = `${seat.name} Guard`;
        }
        break;
    }
  }

  return finishVote(state, log);
}

export function applyAction(
  state: GoodCrittersState,
  playerId: string,
  action: GoodCrittersAction,
): GoodCrittersState {
  if (state.phase === 'game_over') reject('เกมจบแล้ว');
  const seat = state.seats[playerId];
  if (!seat) reject('ไม่พบผู้เล่น');

  const next = cloneState(state);

  switch (action.type) {
    case 'assign_loot': {
      if (next.phase !== 'distribute') reject('ยังไม่ถึงขั้นแจกของ');
      if (playerId !== next.bossId) reject('เฉพาะบอสแจกของได้');
      const assignments = action.assignments ?? {};
      // Clear current assignments
      for (const id of next.playerOrder) next.seats[id]!.assignedLoot = [];
      const used = new Set<string>();
      const centerById = new Map(next.centerLoot.map((c) => [c.id, c]));
      for (const [targetId, cardIds] of Object.entries(assignments)) {
        if (!next.seats[targetId]) reject('ผู้รับไม่มีอยู่');
        for (const cardId of cardIds) {
          if (used.has(cardId)) reject('แจกการ์ดซ้ำ');
          const card = centerById.get(cardId);
          if (!card) reject('การ์ดไม่อยู่กองกลาง');
          used.add(cardId);
          next.seats[targetId]!.assignedLoot.push(card);
        }
      }
      next.lastEvent = 'บอสกำลังจัดแจกของ';
      return next;
    }

    case 'confirm_distribution': {
      if (next.phase !== 'distribute') reject('ยังไม่ถึงขั้นแจกของ');
      if (playerId !== next.bossId) reject('เฉพาะบอสยืนยันได้');
      if (!allCenterAssigned(next)) reject('ต้องแจกของกลางให้ครบทุกใบ');
      next.phase = 'choose_actions';
      next.lastEvent = 'เริ่มเลือกแอ็กชันพร้อมกัน';
      return next;
    }

    case 'set_threat': {
      if (next.phase !== 'choose_actions') reject('ยังไม่ถึงขั้นเลือกแอ็กชัน');
      if (next.seats[playerId]!.lockedIn) reject('ล็อกแล้ว ปลดล็อกก่อน');
      const targetId = action.targetId;
      if (targetId === playerId) reject('ห้ามวาง Threat ที่ตัวเอง');
      if (targetId != null && !next.seats[targetId]) reject('เป้าหมายไม่มีอยู่');
      next.seats[playerId]!.threatTargetId = targetId;
      next.lastEvent = `${seat.name} ปรับ Threat marker`;
      return next;
    }

    case 'select_action': {
      if (next.phase !== 'choose_actions') reject('ยังไม่ถึงขั้นเลือกแอ็กชัน');
      if (next.seats[playerId]!.lockedIn) reject('ล็อกแล้ว ปลดล็อกก่อน');
      if (!GOODCRITTERS_ACTION_KINDS.includes(action.action)) reject('แอ็กชันไม่ถูกต้อง');
      next.seats[playerId]!.selectedAction = action.action;
      next.lastEvent = `${seat.name} เลือกแอ็กชันแล้ว`;
      return next;
    }

    case 'set_payoff_offers': {
      if (next.phase !== 'choose_actions') reject('ยังไม่ถึงขั้นเลือกแอ็กชัน');
      if (next.seats[playerId]!.lockedIn) reject('ล็อกแล้ว ปลดล็อกก่อน');
      validatePayoffOffers(next, playerId, action.offers);
      next.payoffOffers[playerId] = action.offers;
      next.seats[playerId]!.payoffTokensAvailable =
        GOODCRITTERS_PAYOFF_TOKENS_PER_PLAYER - action.offers.length;
      next.lastEvent = `${seat.name} ตั้ง Payoff`;
      return next;
    }

    case 'lock_in': {
      if (next.phase !== 'choose_actions') reject('ยังไม่ถึงขั้นเลือกแอ็กชัน');
      const s = next.seats[playerId]!;
      if (s.selectedAction == null) reject('ต้องเลือกแอ็กชันก่อนล็อก');
      s.lockedIn = true;
      const allLocked = next.playerOrder.every((id) => next.seats[id]!.lockedIn);
      if (allLocked) {
        return runFullResolve(next);
      }
      next.lastEvent = `${seat.name} ล็อกแอ็กชันแล้ว`;
      return next;
    }

    case 'unlock': {
      if (next.phase !== 'choose_actions') reject('ยังไม่ถึงขั้นเลือกแอ็กชัน');
      next.seats[playerId]!.lockedIn = false;
      next.lastEvent = `${seat.name} ปลดล็อก`;
      return next;
    }

    case 'ack_resolve': {
      if (next.phase !== 'resolve') reject('ยังไม่ถึงขั้นเปิดแอ็กชัน');
      if (!next.resolveAckPending.includes(playerId)) {
        // Already acked — idempotent
        return next;
      }
      next.resolveAckPending = next.resolveAckPending.filter((id) => id !== playerId);
      next.lastEvent = `${seat.name} รับทราบผลรอบนี้`;
      if (next.resolveAckPending.length === 0) {
        return startRound(next);
      }
      return next;
    }

    default:
      reject('แอ็กชันไม่รู้จัก');
  }
}

export function getAwaitingPlayerIds(state: GoodCrittersState): string[] {
  switch (state.phase) {
    case 'show_loot':
      return [];
    case 'distribute':
      return [state.bossId];
    case 'choose_actions':
      return state.playerOrder.filter((id) => !state.seats[id]!.lockedIn);
    case 'resolve':
      return [...state.resolveAckPending];
    case 'game_over':
      return [];
  }
}

export type { GoodCrittersActionKind };
