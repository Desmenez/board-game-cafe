import {
  GAME_THUMBNAIL_BY_ID,
  SEVEN_WONDERS_DUEL_ID,
  SWD_PROGRESS_TOKENS,
  SWD_WONDERS,
  buildSwdStructureSlots,
  collectScienceSymbols,
  computeBuildCost,
  computeWonderCost,
  discardCoinValue,
  distinctScienceCount,
  getSwdCard,
  getSwdProgress,
  getSwdWonder,
  playerBuildings,
  playerHasProgress,
  sciencePairJustCompleted,
  scorePlayer,
  swdCardsForAge,
  swdGuildCards,
  swdShuffle,
  swdSlotIsAccessible,
  type GameDefinition,
  type GameResult,
  type Player,
  type SwdAction,
  type SwdAge,
  type SwdCardDef,
  type SwdMotionMove,
  type SwdPhase,
  type SwdPlayerPublic,
  type SwdPlayerView,
  type SwdState,
  type SwdStructureCard,
  type SwdStructureSlot,
} from 'shared';
import { GameActionRejectedError } from '../../game-action-rejected.js';

const reject = (message: string): never => {
  throw new GameActionRejectedError(message);
};

function clone(state: SwdState): SwdState {
  return structuredClone(state);
}

function pushMotion(state: SwdState, moves: SwdMotionMove[]): void {
  state.motionSeq = (state.motionSeq ?? 0) + 1;
  state.motion = { seq: state.motionSeq, moves };
}

function opponentIndex(i: number): number {
  return i === 0 ? 1 : 0;
}

function playerIndex(state: SwdState, playerId: string): number {
  const idx = state.players.findIndex((p) => p.id === playerId);
  if (idx < 0) return reject('ไม่พบผู้เล่น');
  return idx;
}

function slotsForAge(age: SwdAge): SwdStructureSlot[] {
  return buildSwdStructureSlots(age);
}

function refreshScience(player: SwdPlayerPublic): void {
  player.scienceSymbols = collectScienceSymbols(player);
}

function revealAccessible(state: SwdState): void {
  const slots = slotsForAge(state.age);
  for (const entry of state.structure) {
    if (entry.removed || entry.faceUp) continue;
    if (swdSlotIsAccessible(slots, state.structure, entry.slotIndex)) {
      entry.faceUp = true;
    }
  }
}

function structureEmpty(state: SwdState): boolean {
  return state.structure.every((s) => s.removed);
}

function applyMilitary(
  state: SwdState,
  actorIndex: number,
  shields: number,
): 'military_win' | null {
  if (shields <= 0) return null;
  const delta = actorIndex === 0 ? -shields : shields;
  const before = state.conflictPawn;
  const after = Math.max(-9, Math.min(9, before + delta));
  state.conflictPawn = after;

  // Four loot tokens at ±3 (2 coins) and ±6 (5 coins). Remove only the crossed side.
  for (const loot of [...state.militaryLoot]) {
    const entered =
      delta < 0 ? before > loot.pos && after <= loot.pos : before < loot.pos && after >= loot.pos;
    if (!entered) continue;
    const victim = state.players[opponentIndex(actorIndex)]!;
    victim.coins = Math.max(0, victim.coins - loot.coins);
    state.militaryLoot = state.militaryLoot.filter((t) => t.pos !== loot.pos);
    state.lastEvent = `ทหารปล้น ${loot.coins} เหรียญ`;
  }

  if (Math.abs(state.conflictPawn) >= 9) {
    const winner = state.conflictPawn <= -9 ? state.players[0]! : state.players[1]!;
    state.phase = 'game_over';
    state.result = {
      winners: [winner.id],
      reason: `${winner.name} ชนะด้วยชัยชนะทางทหาร`,
      kind: 'military',
    };
    return 'military_win';
  }
  return null;
}

function checkScienceVictory(state: SwdState, idx: number): boolean {
  const player = state.players[idx]!;
  refreshScience(player);
  if (distinctScienceCount(player) >= 6) {
    state.phase = 'game_over';
    state.result = {
      winners: [player.id],
      reason: `${player.name} ชนะด้วยชัยชนะทางวิทยาศาสตร์`,
      kind: 'science',
    };
    return true;
  }
  return false;
}

function grantCoinsFromEffects(
  player: SwdPlayerPublic,
  card: SwdCardDef,
  opponent: SwdPlayerPublic,
): void {
  for (const effect of card.effects) {
    if (effect.kind === 'coins') {
      player.coins += effect.amount;
    } else if (effect.kind === 'coins_per_own') {
      const n = playerBuildings(player).filter((c) => c.color === effect.color).length;
      player.coins += n * effect.amount;
    } else if (effect.kind === 'coins_per_own_wonder') {
      player.coins += builtWonders(player) * effect.amount;
    } else if (effect.kind === 'coins_per_best_city') {
      const metric = (p: SwdPlayerPublic) => {
        if (effect.color === 'brown_grey') {
          return playerBuildings(p).filter((c) => c.color === 'brown' || c.color === 'grey').length;
        }
        return playerBuildings(p).filter((c) => c.color === effect.color).length;
      };
      player.coins += Math.max(metric(player), metric(opponent)) * effect.amount;
    }
  }
}

function builtWonders(player: SwdPlayerPublic): number {
  return player.wonders.filter((w) => w.built).length;
}

function payCost(
  state: SwdState,
  buyerIndex: number,
  breakdown: ReturnType<typeof computeBuildCost>,
): void {
  const buyer = state.players[buyerIndex]!;
  const opponent = state.players[opponentIndex(buyerIndex)]!;
  if (buyer.coins < breakdown.total) return reject('เหรียญไม่พอ');
  buyer.coins -= breakdown.total;
  if (breakdown.economyToOpponent > 0) {
    opponent.coins += breakdown.economyToOpponent;
  }
}

function finishCivilian(state: SwdState): void {
  const scores = [
    scorePlayer(state.players[0]!, state.players[1]!, state.conflictPawn, 0),
    scorePlayer(state.players[1]!, state.players[0]!, state.conflictPawn, 1),
  ];
  let winners: string[] = [];
  let kind: 'civilian' | 'shared' = 'civilian';
  if (scores[0]!.total !== scores[1]!.total) {
    winners = [scores[0]!.total > scores[1]!.total ? scores[0]!.playerId : scores[1]!.playerId];
  } else if (scores[0]!.blueCardPoints !== scores[1]!.blueCardPoints) {
    winners = [
      scores[0]!.blueCardPoints > scores[1]!.blueCardPoints
        ? scores[0]!.playerId
        : scores[1]!.playerId,
    ];
  } else {
    winners = [scores[0]!.playerId, scores[1]!.playerId];
    kind = 'shared';
  }
  state.phase = 'game_over';
  state.result = {
    winners,
    reason:
      kind === 'shared'
        ? 'เสมอกัน — แบ่งชัยชนะ'
        : `${state.players.find((p) => p.id === winners[0])?.name ?? ''} ชนะด้วยคะแนน`,
    kind,
    scores,
  };
}

interface SwdInternalState extends SwdState {
  agePiles: Record<1 | 2 | 3, string[]>;
  wonderReserve: string[];
}

function dealAge(state: SwdInternalState, age: SwdAge, starterIndex: number): void {
  state.age = age;
  state.phase = 'playing';
  state.currentPlayerIndex = starterIndex;
  state.pendingExtraTurn = null;
  state.ageStarterChooserIndex = null;
  const slots = slotsForAge(age);
  const cardIds = state.agePiles[age];
  if (cardIds.length !== 20) {
    throw new Error(`Age ${age} pile has ${cardIds.length} cards, expected 20`);
  }
  state.structure = slots.map((slot, i) => ({
    slotIndex: slot.index,
    cardId: cardIds[i]!,
    faceUp: slot.faceUp,
    removed: false,
  }));
  // consume pile
  state.agePiles[age] = [];
  revealAccessible(state);
  state.lastEvent = `ยุค ${age} เริ่มแล้ว`;
}

function endAgeOrGame(state: SwdInternalState, lastPlayerIndex: number): void {
  state.lastCardPlayerIndex = lastPlayerIndex;
  if (state.age >= 3) {
    finishCivilian(state);
    return;
  }
  // P0 pushes negative: conflictPawn < 0 means P0 is stronger → P1 is weaker and chooses.
  // Tie (0) → player who took the last card chooses.
  let chooser: number;
  if (state.conflictPawn === 0) {
    chooser = lastPlayerIndex;
  } else if (state.conflictPawn < 0) {
    chooser = 1;
  } else {
    chooser = 0;
  }
  state.phase = 'choose_age_starter';
  state.ageStarterChooserIndex = chooser;
  state.currentPlayerIndex = chooser;
  state.lastEvent = 'เลือกผู้เริ่มยุคถัดไป';
}

function advanceTurn(state: SwdInternalState, fromIndex: number): void {
  if (state.phase === 'game_over') return;
  if (structureEmpty(state)) {
    // Extra turn at end of age is lost
    state.pendingExtraTurn = null;
    endAgeOrGame(state, fromIndex);
    return;
  }
  if (state.pendingExtraTurn != null) {
    state.currentPlayerIndex = state.pendingExtraTurn;
    state.pendingExtraTurn = null;
    return;
  }
  state.currentPlayerIndex = opponentIndex(fromIndex);
}

function removeEighthWonder(state: SwdState): void {
  if (state.wondersBuiltCount < 7) return;
  for (const player of state.players) {
    for (const w of player.wonders) {
      if (!w.built) {
        // mark as removed by deleting from list
        player.wonders = player.wonders.filter((x) => x.wonderId !== w.wonderId);
        state.lastEvent = `Wonder ชิ้นที่ 8 ถูกนำออกจากเกม`;
        return;
      }
    }
  }
}

function maybeOfferProgress(state: SwdInternalState, idx: number, card: SwdCardDef): boolean {
  if (!card.science) return false;
  if (!sciencePairJustCompleted(state.players[idx]!, card.science)) return false;
  if (state.boardProgress.length === 0) return false;
  state.phase = 'choose_progress';
  state.currentPlayerIndex = idx;
  return true;
}

function applyProgressToken(state: SwdInternalState, idx: number, tokenId: string): void {
  const player = state.players[idx]!;
  const token = getSwdProgress(tokenId);
  player.progress.push(tokenId);
  for (const effect of token.effects) {
    if (effect.kind === 'coins') player.coins += effect.amount;
  }
  refreshScience(player);
  if (checkScienceVictory(state, idx)) return;
}

function setup(players: Player[]): SwdInternalState {
  if (players.length !== 2) throw new Error('7 Wonders Duel ต้องมีผู้เล่น 2 คน');
  const [a, b] = players as [Player, Player];

  const age1 = swdShuffle(swdCardsForAge(1).map((c) => c.id)).slice(0, 20);
  const age2 = swdShuffle(swdCardsForAge(2).map((c) => c.id)).slice(0, 20);
  const age3Base = swdShuffle(swdCardsForAge(3).map((c) => c.id)).slice(0, 17);
  const guilds = swdShuffle(swdGuildCards().map((c) => c.id)).slice(0, 3);
  const age3 = swdShuffle([...age3Base, ...guilds]);

  const allProgress = swdShuffle(SWD_PROGRESS_TOKENS.map((t) => t.id));
  const boardProgress = allProgress.slice(0, 5);
  const boxProgress = allProgress.slice(5);

  const wonderOrder = swdShuffle(SWD_WONDERS.map((w) => w.id));
  // Draft: round1 A-B-B-A, round2 B-A-A-B
  const draftPickOrder = [0, 1, 1, 0, 1, 0, 0, 1];

  const mkPlayer = (p: Player): SwdPlayerPublic => ({
    id: p.id,
    name: p.name,
    coins: 7,
    buildings: [],
    wonders: [],
    progress: [],
    scienceSymbols: [],
  });

  const state: SwdInternalState = {
    phase: 'wonder_draft',
    age: 1,
    players: [mkPlayer(a), mkPlayer(b)],
    currentPlayerIndex: 0,
    conflictPawn: 0,
    militaryLoot: [
      { pos: -6, coins: 5 },
      { pos: -3, coins: 2 },
      { pos: 3, coins: 2 },
      { pos: 6, coins: 5 },
    ],
    structure: [],
    discard: [],
    boardProgress,
    boxProgress,
    draftOffer: wonderOrder.slice(0, 4),
    draftPickOrder,
    draftPickIndex: 0,
    wondersBuiltCount: 0,
    pendingDestroy: null,
    pendingLibrary: null,
    pendingExtraTurn: null,
    lastCardPlayerIndex: 0,
    ageStarterChooserIndex: null,
    result: null,
    lastEvent: 'เลือก Wonder — รอบที่ 1',
    motion: null,
    motionSeq: 0,
    agePiles: { 1: age1, 2: age2, 3: age3 },
    wonderReserve: wonderOrder.slice(4),
  };

  return state;
}

function handleDraft(
  state: SwdInternalState,
  playerId: string,
  wonderId: string,
): SwdInternalState {
  const idx = playerIndex(state, playerId);
  if (state.phase !== 'wonder_draft') return reject('ไม่ได้อยู่ในขั้นเลือก Wonder');
  if (state.draftPickOrder[state.draftPickIndex] !== idx) return reject('ยังไม่ถึงตาคุณ');
  if (!state.draftOffer.includes(wonderId)) return reject('Wonder นี้ไม่อยู่ในตัวเลือก');

  const next = clone(state) as SwdInternalState;
  next.draftOffer = next.draftOffer.filter((id) => id !== wonderId);
  next.players[idx]!.wonders.push({ wonderId, built: false });
  next.draftPickIndex += 1;
  pushMotion(next, [{ kind: 'draft', playerId, wonderId }]);

  if (next.draftPickIndex === 4) {
    next.draftOffer = next.wonderReserve.slice(0, 4);
    next.wonderReserve = [];
    next.currentPlayerIndex = next.draftPickOrder[4]!;
    next.lastEvent = 'เลือก Wonder — รอบที่ 2';
  } else if (next.draftPickIndex >= 8) {
    dealAge(next, 1, 0);
  } else {
    next.currentPlayerIndex = next.draftPickOrder[next.draftPickIndex]!;
  }
  return next;
}

function takeStructureCard(state: SwdInternalState, slotIndex: number): SwdStructureCard {
  const slots = slotsForAge(state.age);
  if (!swdSlotIsAccessible(slots, state.structure, slotIndex)) {
    return reject('การ์ดนี้ยังเอาไม่ได้');
  }
  const entry = state.structure.find((s) => s.slotIndex === slotIndex && !s.removed);
  if (!entry) return reject('ไม่พบการ์ด');
  entry.removed = true;
  return entry;
}

function buildCard(
  state: SwdInternalState,
  idx: number,
  cardId: string,
  opts?: { free?: boolean },
): void {
  const player = state.players[idx]!;
  const opponent = state.players[opponentIndex(idx)]!;
  const card = getSwdCard(cardId);
  const breakdown = computeBuildCost(cardId, player, opponent, { free: opts?.free });
  if (breakdown.total > 0) payCost(state, idx, breakdown);

  if (breakdown.chained && playerHasProgress(player, 'urbanism')) {
    player.coins += 4;
  }

  player.buildings.push(cardId);
  grantCoinsFromEffects(player, card, opponent);

  let shields = card.shields;
  if (shields > 0 && playerHasProgress(player, 'strategy') && card.color === 'red') {
    shields += 1;
  }
  if (applyMilitary(state, idx, shields) === 'military_win') return;

  refreshScience(player);
  if (checkScienceVictory(state, idx)) return;
  maybeOfferProgress(state, idx, card);
}

function handlePlayCard(
  state: SwdInternalState,
  playerId: string,
  action: Extract<SwdAction, { type: 'play_card' }>,
): SwdInternalState {
  const idx = playerIndex(state, playerId);
  if (state.phase !== 'playing') return reject('ยังไม่ถึงเวลาเล่นการ์ด');
  if (state.currentPlayerIndex !== idx) return reject('ยังไม่ถึงตาคุณ');

  const next = clone(state) as SwdInternalState;
  const entry = takeStructureCard(next, action.slotIndex);
  const cardId = entry.cardId;
  const card = getSwdCard(cardId);
  const player = next.players[idx]!;
  const opponent = next.players[opponentIndex(idx)]!;

  if (action.disposition === 'discard') {
    const value = discardCoinValue(player);
    player.coins += value;
    next.discard.push(cardId);
    next.lastEvent = `${player.name} ทิ้งการ์ด ได้ ${value} เหรียญ`;
    pushMotion(next, [{ kind: 'discard', playerId, slotIndex: action.slotIndex, cardId }]);
  } else if (action.disposition === 'build') {
    const breakdown = computeBuildCost(cardId, player, opponent);
    if (player.coins < breakdown.total) return reject('เหรียญไม่พอสำหรับสร้าง');
    buildCard(next, idx, cardId);
    pushMotion(next, [{ kind: 'build', playerId, slotIndex: action.slotIndex, cardId }]);
    if (next.phase === 'game_over') {
      revealAccessible(next);
      return next;
    }
    next.lastEvent = `${player.name} สร้าง ${card.name}`;
  } else if (action.disposition === 'wonder') {
    if (!action.wonderId) return reject('ต้องระบุ Wonder');
    if (next.wondersBuiltCount >= 7) return reject('สร้าง Wonder ได้สูงสุด 7 ชิ้น');
    const wonderSlot = player.wonders.find((w) => w.wonderId === action.wonderId && !w.built);
    if (!wonderSlot) return reject('คุณไม่มี Wonder นี้');
    const wonder = getSwdWonder(action.wonderId);
    const cost = computeWonderCost(action.wonderId, player, opponent);
    if (player.coins < cost.total) return reject('เหรียญไม่พอสำหรับ Wonder');
    payCost(next, idx, cost);

    wonderSlot.built = true;
    wonderSlot.usedCardId = cardId;
    next.wondersBuiltCount += 1;
    removeEighthWonder(next);

    let extraTurn = false;
    for (const effect of wonder.effects) {
      if (effect.kind === 'coins') player.coins += effect.amount;
      if (effect.kind === 'opponent_loses_coins') {
        opponent.coins = Math.max(0, opponent.coins - effect.amount);
      }
      if (effect.kind === 'extra_turn') extraTurn = true;
      if (effect.kind === 'destroy_color') {
        const targets = opponent.buildings.filter((id) => getSwdCard(id).color === effect.color);
        if (targets.length > 0) {
          next.pendingDestroy = { color: effect.color, actorId: player.id };
          next.phase = 'destroy_card';
          next.currentPlayerIndex = idx;
        }
      }
      if (effect.kind === 'great_library') {
        const options = swdShuffle(next.boxProgress).slice(0, 3);
        if (options.length > 0) {
          next.pendingLibrary = { options };
          next.phase = 'choose_progress_library';
          next.currentPlayerIndex = idx;
        }
      }
      if (effect.kind === 'mausoleum') {
        if (next.discard.length > 0) {
          next.phase = 'choose_discard_build';
          next.currentPlayerIndex = idx;
        }
      }
    }
    if (playerHasProgress(player, 'theology') && !extraTurn) {
      extraTurn = true;
    }
    if (applyMilitary(next, idx, wonder.shields) === 'military_win') {
      pushMotion(next, [
        {
          kind: 'wonder',
          playerId,
          slotIndex: action.slotIndex,
          cardId,
          wonderId: action.wonderId,
        },
      ]);
      revealAccessible(next);
      return next;
    }
    // Keep extra turn across follow-up modals (Library / Mausoleum / destroy / etc.).
    if (extraTurn && !structureEmpty(next)) {
      next.pendingExtraTurn = idx;
    }
    next.lastEvent = `${player.name} สร้าง Wonder ${wonder.name}`;
    pushMotion(next, [
      {
        kind: 'wonder',
        playerId,
        slotIndex: action.slotIndex,
        cardId,
        wonderId: action.wonderId,
      },
    ]);
  } else {
    return reject('action ไม่ถูกต้อง');
  }

  revealAccessible(next);

  if (
    next.phase === 'choose_progress' ||
    next.phase === 'choose_progress_library' ||
    next.phase === 'choose_discard_build' ||
    next.phase === 'destroy_card' ||
    next.phase === 'game_over'
  ) {
    return next;
  }

  advanceTurn(next, idx);
  return next;
}

function resumeAfterFollowUp(state: SwdInternalState, idx: number): void {
  if (state.phase === 'game_over') return;
  // If more follow-ups pending, stay
  if (state.pendingDestroy) {
    state.phase = 'destroy_card';
    state.currentPlayerIndex = idx;
    return;
  }
  if (state.pendingLibrary) {
    state.phase = 'choose_progress_library';
    state.currentPlayerIndex = idx;
    return;
  }
  if (state.phase === 'choose_discard_build') return;

  state.phase = 'playing';
  revealAccessible(state);
  advanceTurn(state, idx);
}

function onAction(state: SwdState, playerId: string, action: SwdAction): SwdState {
  const internal = state as SwdInternalState;
  if (internal.phase === 'game_over') return reject('เกมจบแล้ว');

  switch (action.type) {
    case 'draft_wonder':
      return handleDraft(internal, playerId, action.wonderId);

    case 'play_card':
      return handlePlayCard(internal, playerId, action);

    case 'choose_progress': {
      const idx = playerIndex(internal, playerId);
      if (internal.phase !== 'choose_progress' && internal.phase !== 'choose_progress_library') {
        return reject('ไม่ได้เลือก Progress');
      }
      if (internal.currentPlayerIndex !== idx) return reject('ยังไม่ถึงตาคุณ');
      const next = clone(internal) as SwdInternalState;

      if (next.phase === 'choose_progress_library') {
        const opts = next.pendingLibrary?.options ?? [];
        if (!opts.includes(action.tokenId)) return reject('โทเคนนี้ไม่อยู่ในตัวเลือก');
        applyProgressToken(next, idx, action.tokenId);
        // return unused to box
        next.boxProgress = [
          ...next.boxProgress.filter((id) => !opts.includes(id)),
          ...opts.filter((id) => id !== action.tokenId),
        ];
        next.pendingLibrary = null;
        if (next.result) return next;
        resumeAfterFollowUp(next, idx);
        return next;
      }

      if (!next.boardProgress.includes(action.tokenId)) return reject('โทเคนนี้ไม่อยู่บนกระดาน');
      next.boardProgress = next.boardProgress.filter((id) => id !== action.tokenId);
      applyProgressToken(next, idx, action.tokenId);
      if (next.result) return next;
      next.phase = 'playing';
      resumeAfterFollowUp(next, idx);
      return next;
    }

    case 'choose_discard_build': {
      const idx = playerIndex(internal, playerId);
      if (internal.phase !== 'choose_discard_build') return reject('ไม่ได้เลือกจากกองทิ้ง');
      if (internal.currentPlayerIndex !== idx) return reject('ยังไม่ถึงตาคุณ');
      if (!internal.discard.includes(action.cardId)) return reject('การ์ดไม่อยู่ในกองทิ้ง');
      const next = clone(internal) as SwdInternalState;
      next.discard = next.discard.filter((id) => id !== action.cardId);
      buildCard(next, idx, action.cardId, { free: true });
      pushMotion(next, [{ kind: 'mausoleum', playerId, cardId: action.cardId }]);
      if (next.phase === 'game_over') return next;
      if (next.phase === 'choose_progress') return next;
      next.phase = 'playing';
      resumeAfterFollowUp(next, idx);
      return next;
    }

    case 'destroy_opponent_card': {
      const idx = playerIndex(internal, playerId);
      if (internal.phase !== 'destroy_card' || !internal.pendingDestroy) {
        return reject('ไม่ได้ทำลายการ์ด');
      }
      if (internal.currentPlayerIndex !== idx) return reject('ยังไม่ถึงตาคุณ');
      const next = clone(internal) as SwdInternalState;
      const color = next.pendingDestroy!.color;
      const opponent = next.players[opponentIndex(idx)]!;
      if (!opponent.buildings.includes(action.cardId)) return reject('คู่แข่งไม่มีกา์ดนี้');
      if (getSwdCard(action.cardId).color !== color) return reject('สีการ์ดไม่ตรง');
      opponent.buildings = opponent.buildings.filter((id) => id !== action.cardId);
      next.discard.push(action.cardId);
      next.pendingDestroy = null;
      refreshScience(opponent);
      resumeAfterFollowUp(next, idx);
      return next;
    }

    case 'choose_age_starter': {
      const idx = playerIndex(internal, playerId);
      if (internal.phase !== 'choose_age_starter') return reject('ไม่ได้เลือกผู้เริ่มยุค');
      if (internal.ageStarterChooserIndex !== idx) return reject('คุณไม่ได้เป็นผู้เลือก');
      const starter = playerIndex(internal, action.starterId);
      const next = clone(internal) as SwdInternalState;
      const nextAge = (next.age + 1) as SwdAge;
      dealAge(next, nextAge, starter);
      return next;
    }

    default: {
      const _exhaustive: never = action;
      void _exhaustive;
      return reject('action ไม่รู้จัก');
    }
  }
}

function getPlayerView(state: SwdState, playerId: string): SwdPlayerView {
  const internal = state as SwdInternalState;
  const myIndex = internal.players.findIndex((p) => p.id === playerId);
  const me = internal.players[myIndex] ?? internal.players[0]!;
  const opponent = internal.players[opponentIndex(Math.max(0, myIndex))]!;
  const slots = internal.structure.length ? slotsForAge(internal.age) : [];
  const canAct =
    internal.phase !== 'game_over' &&
    ((internal.phase === 'wonder_draft' &&
      internal.draftPickOrder[internal.draftPickIndex] === myIndex) ||
      (internal.phase === 'playing' && internal.currentPlayerIndex === myIndex) ||
      (internal.phase === 'choose_progress' && internal.currentPlayerIndex === myIndex) ||
      (internal.phase === 'choose_progress_library' && internal.currentPlayerIndex === myIndex) ||
      (internal.phase === 'choose_discard_build' && internal.currentPlayerIndex === myIndex) ||
      (internal.phase === 'destroy_card' && internal.currentPlayerIndex === myIndex) ||
      (internal.phase === 'choose_age_starter' && internal.ageStarterChooserIndex === myIndex));

  const buildCosts: SwdPlayerView['buildCosts'] = {};
  const wonderCosts: SwdPlayerView['wonderCosts'] = {};
  if (canAct && internal.phase === 'playing' && myIndex >= 0) {
    for (const entry of internal.structure) {
      if (entry.removed) continue;
      if (!swdSlotIsAccessible(slots, internal.structure, entry.slotIndex)) continue;
      if (!entry.faceUp) continue;
      buildCosts[entry.slotIndex] = computeBuildCost(entry.cardId, me, opponent);
    }
    for (const w of me.wonders.filter((x) => !x.built)) {
      wonderCosts[w.wonderId] = computeWonderCost(w.wonderId, me, opponent);
    }
  }

  return {
    phase: internal.phase,
    age: internal.age,
    myPlayerId: playerId,
    currentPlayerId: internal.players[internal.currentPlayerIndex]?.id ?? playerId,
    canAct,
    players: internal.players,
    conflictPawn: internal.conflictPawn,
    conflictFromMySide: myIndex === 0 ? -internal.conflictPawn : internal.conflictPawn,
    militaryLoot: internal.militaryLoot,
    structure: internal.structure.map((entry) => {
      const slot = slots[entry.slotIndex]!;
      const accessible = swdSlotIsAccessible(slots, internal.structure, entry.slotIndex);
      const show = entry.faceUp || entry.removed;
      return {
        slotIndex: entry.slotIndex,
        row: slot?.row ?? 0,
        col: slot?.col ?? 0,
        absCol: slot?.absCol ?? 0,
        accessible: accessible && !entry.removed,
        faceUp: entry.faceUp,
        removed: entry.removed,
        card: show ? getSwdCard(entry.cardId) : null,
        cardBack: (() => {
          const age = getSwdCard(entry.cardId).age;
          return age === 'guild' ? 'guild' : (`age-${age}` as const);
        })(),
      };
    }),
    discard: internal.discard.map((id) => getSwdCard(id)),
    boardProgress: internal.boardProgress.map((id) => getSwdProgress(id)),
    draftOffer: internal.draftOffer.map((id) => getSwdWonder(id)),
    draftPickIndex: internal.draftPickIndex,
    wondersBuiltCount: internal.wondersBuiltCount,
    pendingDestroy: internal.pendingDestroy,
    pendingLibrary: internal.pendingLibrary,
    libraryOptions: (internal.pendingLibrary?.options ?? []).map((id) => getSwdProgress(id)),
    ageStarterChooserId:
      internal.ageStarterChooserIndex != null
        ? (internal.players[internal.ageStarterChooserIndex]?.id ?? null)
        : null,
    buildCosts,
    wonderCosts,
    discardValue: discardCoinValue(me),
    myUnbuiltWonders: me.wonders.filter((w) => !w.built).map((w) => getSwdWonder(w.wonderId)),
    result: internal.result,
    lastEvent: internal.lastEvent,
    motion: internal.motion ?? null,
  };
}

/** Who must act now — includes end-of-Age starter choice (not always currentPlayer). */
function getAwaitingPlayerIds(state: SwdState): string[] {
  const internal = state as SwdInternalState;
  if (internal.phase === 'game_over') return [];

  if (internal.phase === 'wonder_draft') {
    const seat = internal.draftPickOrder[internal.draftPickIndex];
    const id = seat != null ? internal.players[seat]?.id : undefined;
    return id ? [id] : [];
  }

  if (internal.phase === 'choose_age_starter') {
    const id =
      internal.ageStarterChooserIndex != null
        ? internal.players[internal.ageStarterChooserIndex]?.id
        : undefined;
    return id ? [id] : [];
  }

  // playing + follow-ups (progress / destroy / discard-build / library)
  const id = internal.players[internal.currentPlayerIndex]?.id;
  return id ? [id] : [];
}

export const sevenWondersDuel: GameDefinition<SwdState, SwdAction> = {
  id: SEVEN_WONDERS_DUEL_ID,
  name: '7 Wonders Duel',
  description: 'อารยธรรมสองฝ่ายปะทะกัน — ทหาร วิทยาศาสตร์ หรือคะแนน จาก Wonder และไพ่สามยุค',
  minPlayers: 2,
  maxPlayers: 2,
  thumbnail: GAME_THUMBNAIL_BY_ID[SEVEN_WONDERS_DUEL_ID] ?? '',
  setup,
  onAction,
  getPlayerView,
  getAwaitingPlayerIds,
  isGameOver: (state): GameResult | null => state.result,
};

// silence unused phase type import if tree-shaken
export type { SwdPhase };
