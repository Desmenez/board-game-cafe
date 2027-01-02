import {
  CRYPT_DICE_PER_PLAYER,
  CRYPT_ID,
  CRYPT_MAX_PLAYERS,
  CRYPT_MIN_PLAYERS,
  CRYPT_PLAYER_COLORS,
  CRYPT_POTTERY_B_MS,
  CRYPT_REMAINS_A_RECOVER_COUNT,
  CRYPT_TITLE,
  CRYPT_TREASURE_DEFS,
  CRYPT_TREASURE_TYPES,
  GAME_THUMBNAIL_BY_ID,
  cryptBackPublicId,
  cryptCollectorPublicId,
  cryptComputeScores,
  cryptSetupForPlayerCount,
  parseCryptLobbyOptions,
  type CryptAction,
  type CryptDie,
  type CryptOwnedTreasure,
  type CryptPileView,
  type CryptPlacedDie,
  type CryptPlayer,
  type CryptPlayerView,
  type CryptPublicPlayer,
  type CryptSlot,
  type CryptState,
  type CryptTreasureCard,
  type CryptTreasureType,
  type CryptViewCard,
  type CryptViewSlot,
  type GameDefinition,
  type GameResult,
  type Player,
} from 'shared';
import { GameActionRejectedError } from '../../game-action-rejected.js';

const reject = (message: string): never => {
  throw new GameActionRejectedError(message);
};

function cloneState(state: CryptState): CryptState {
  return structuredClone(state);
}

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

function rollDie(): number {
  return Math.floor(Math.random() * 6) + 1;
}

function nextId(prefix: string, seq: number): string {
  return `${prefix}-${seq}`;
}

function player(state: CryptState, playerId: string): CryptPlayer {
  const p = state.players[playerId];
  if (!p) return reject('ไม่พบผู้เล่น');
  return p;
}

function assertNotOver(state: CryptState): void {
  if (state.phase === 'game_over') reject('เกมจบแล้ว');
}

function currentDispatchPlayerId(state: CryptState): string | null {
  if (state.phase !== 'dispatch') return null;
  return state.dispatchOrder[state.dispatchTurnIndex] ?? null;
}

function currentRollDieId(state: CryptState): string | null {
  if (state.phase !== 'roll') return null;
  if (state.pendingIdolADieId) return state.pendingIdolADieId;
  return state.rollQueue[state.rollQueueIndex] ?? null;
}

function currentActorId(state: CryptState): string | null {
  if (state.phase === 'pottery_b') return state.potteryBQueue[0] ?? null;
  if (state.phase === 'dispatch') return currentDispatchPlayerId(state);
  if (state.phase === 'roll') {
    const dieId = currentRollDieId(state);
    if (!dieId) return null;
    return state.dice[dieId]?.ownerId ?? null;
  }
  if (state.phase === 'tiebreak') {
    return (
      state.tiebreak?.contenders.find((id) => {
        const rolls = state.tiebreak?.diceByPlayer[id];
        return !rolls || rolls.length === 0;
      }) ?? null
    );
  }
  return null;
}

function faceDownOwned(p: CryptPlayer, type: CryptTreasureType): CryptOwnedTreasure[] {
  return p.treasures.filter((t) => t.type === type && !t.faceUp);
}

function canFlipCount(p: CryptPlayer, type: CryptTreasureType, n: number): boolean {
  return faceDownOwned(p, type).length >= n;
}

function flipOwned(
  p: CryptPlayer,
  ids: readonly string[],
  expectedType: CryptTreasureType,
): CryptOwnedTreasure[] {
  if (ids.length === 0) return reject('ไม่ได้เลือกสมบัติ');
  const seen = new Set<string>();
  const flipped: CryptOwnedTreasure[] = [];
  for (const id of ids) {
    if (seen.has(id)) return reject('เลือกสมบัติซ้ำ');
    seen.add(id);
    const card = p.treasures.find((t) => t.id === id);
    if (!card) return reject('ไม่พบสมบัติ');
    if (card.type !== expectedType) return reject('ประเภทสมบัติไม่ตรง');
    if (card.faceUp) return reject('การ์ดใบนี้หงายแล้ว');
    card.faceUp = true;
    flipped.push(card);
  }
  return flipped;
}

/** Pottery B / Remains A: always flip exactly `need` face-down cards of that type (Board Gang: 2). */
function assertFlipIdsCount(
  p: CryptPlayer,
  type: CryptTreasureType,
  ids: readonly string[],
  need = 2,
): void {
  if (!canFlipCount(p, type, need)) {
    return reject(`ต้องมี${type}คว่ำอย่างน้อย ${need} ใบ`);
  }
  if (ids.length !== need) {
    return reject(`ต้องใช้ ${need} ใบ`);
  }
}

function buildTreasureDeck(playerCount: number): CryptTreasureCard[] {
  const { remove } = cryptSetupForPlayerCount(playerCount);
  const removeSet = new Set(remove);
  const filtered = CRYPT_TREASURE_DEFS.filter((d) => !d.setup || !removeSet.has(d.setup));
  let seq = 0;
  return shuffle(
    filtered.map((d) => ({
      id: nextId('t', seq++),
      publicId: d.publicId,
      type: d.type,
      value: d.value,
      copy: d.copy,
    })),
  );
}

function buildDice(players: CryptPlayer[]): Record<string, CryptDie> {
  const dice: Record<string, CryptDie> = {};
  for (const p of players) {
    for (let i = 0; i < CRYPT_DICE_PER_PLAYER; i += 1) {
      const id = `${p.id}-die-${i}`;
      dice[id] = {
        id,
        ownerId: p.id,
        location: 'available',
        cryptIndex: null,
        effort: null,
        rollResult: null,
      };
    }
  }
  return dice;
}

function leftOf(state: CryptState, playerId: string): string {
  const idx = state.playerOrder.indexOf(playerId);
  return state.playerOrder[(idx + 1) % state.playerOrder.length]!;
}

function buildDispatchOrder(state: CryptState): void {
  const start = state.playerOrder.indexOf(state.firstPlayerId);
  const order: string[] = [];
  for (let i = 0; i < state.playerOrder.length; i += 1) {
    order.push(state.playerOrder[(start + i) % state.playerOrder.length]!);
  }
  // 2 players: First → Second → First again as Last Player (1 card only).
  if (state.playerOrder.length === 2) {
    state.dispatchOrder = [order[0]!, order[1]!, order[0]!];
  } else {
    state.dispatchOrder = order;
  }
  state.dispatchTurnIndex = 0;
  refreshDispatchLastFlag(state);
}

function refreshDispatchLastFlag(state: CryptState): void {
  const n = state.dispatchOrder.length;
  state.dispatchIsLastPlayerTurn = state.dispatchTurnIndex === n - 1;
}

function revealCrypt(state: CryptState): void {
  const { faceUp, faceDown } = cryptSetupForPlayerCount(state.playerOrder.length);
  state.faceUpCount = faceUp;
  state.faceDownCount = faceDown;
  const need = faceUp + faceDown;
  const drawn: CryptTreasureCard[] = [];
  for (let i = 0; i < need; i += 1) {
    const card = state.deck.shift();
    if (!card) break;
    drawn.push(card);
  }
  state.crypt = drawn.map((card, index) => ({
    card,
    faceUp: index < faceUp,
    dice: [],
  }));
  state.roundStep = 'reveal';
  state.lastEvent = `รอบ ${state.roundIndex + 1}/${state.totalRounds} — เปิด Crypt ${state.crypt.length} ใบ`;
  state.eventSeq += 1;
}

function potteryBEligible(state: CryptState, playerId: string): boolean {
  if (state.collectorSides.pottery !== 'B') return false;
  const p = state.players[playerId];
  if (!p) return false;
  if (!canFlipCount(p, 'pottery', 2)) return false;
  return state.crypt.some((s) => !s.faceUp);
}

function startPotteryBOrDispatch(state: CryptState): void {
  if (state.collectorSides.pottery === 'B') {
    const queue: string[] = [];
    const start = state.playerOrder.indexOf(state.firstPlayerId);
    for (let i = 0; i < state.playerOrder.length; i += 1) {
      const id = state.playerOrder[(start + i) % state.playerOrder.length]!;
      if (potteryBEligible(state, id)) queue.push(id);
    }
    if (queue.length > 0) {
      state.phase = 'pottery_b';
      state.roundStep = 'pottery_b';
      state.potteryBQueue = queue;
      state.potteryBEndsAtMs = Date.now() + CRYPT_POTTERY_B_MS;
      state.lastEvent = 'Pottery B — เลือกใช้หรือข้าม';
      state.eventSeq += 1;
      return;
    }
  }
  startDispatch(state);
}

function startDispatch(state: CryptState): void {
  state.phase = 'dispatch';
  state.roundStep = 'dispatch';
  state.potteryBQueue = [];
  state.potteryBEndsAtMs = null;
  state.pendingPlacements = [];
  buildDispatchOrder(state);
  const actor = currentDispatchPlayerId(state);
  const name = actor ? state.players[actor]?.name : '…';
  state.lastEvent = `ส่งคนรับใช้ — ตาของ ${name ?? '…'}`;
  state.eventSeq += 1;
}

function advancePotteryBQueue(state: CryptState): void {
  const faceDownLeft = state.crypt.some((s) => !s.faceUp);
  if (state.potteryBQueue.length === 0 || !faceDownLeft) {
    startDispatch(state);
    return;
  }
  state.potteryBEndsAtMs = Date.now() + CRYPT_POTTERY_B_MS;
}

function playerHasAvailableDice(state: CryptState, playerId: string): boolean {
  return Object.values(state.dice).some(
    (d) => d.ownerId === playerId && d.location === 'available',
  );
}

function startRoll(state: CryptState): void {
  // Build roll queue: First Player's dice left-to-right across crypt, then next players.
  const start = state.playerOrder.indexOf(state.firstPlayerId);
  const order: string[] = [];
  for (let i = 0; i < state.playerOrder.length; i += 1) {
    order.push(state.playerOrder[(start + i) % state.playerOrder.length]!);
  }
  const queue: string[] = [];
  for (const pid of order) {
    for (let ci = 0; ci < state.crypt.length; ci += 1) {
      const slot = state.crypt[ci]!;
      for (const pd of slot.dice) {
        if (pd.ownerId === pid) queue.push(pd.dieId);
      }
    }
  }
  state.rollQueue = queue;
  state.rollQueueIndex = 0;
  state.pendingIdolADieId = null;
  state.pendingPlacements = [];
  state.phase = 'roll';
  state.roundStep = 'roll';

  // Auto-resolve effort-1 dice without rolling.
  advancePastEffortOne(state);
  if (state.phase === 'roll' && state.rollQueueIndex >= state.rollQueue.length) {
    finishRollPhase(state);
    return;
  }
  const dieId = state.rollQueue[state.rollQueueIndex];
  const die = dieId ? state.dice[dieId] : null;
  const name = die ? state.players[die.ownerId]?.name : '…';
  state.lastEvent = `ทอยเต๋า — ตาของ ${name ?? '…'}`;
  state.eventSeq += 1;
}

function findPlacedDie(
  state: CryptState,
  dieId: string,
): { slot: CryptSlot; pd: CryptPlacedDie } | null {
  for (const slot of state.crypt) {
    const pd = slot.dice.find((d) => d.dieId === dieId);
    if (pd) return { slot, pd };
  }
  return null;
}

function advancePastEffortOne(state: CryptState): void {
  while (state.rollQueueIndex < state.rollQueue.length) {
    const dieId = state.rollQueue[state.rollQueueIndex]!;
    const found = findPlacedDie(state, dieId);
    if (!found) {
      state.rollQueueIndex += 1;
      continue;
    }
    if (found.pd.effort === 1) {
      found.pd.rollResult = 1;
      found.pd.exhausted = false;
      const die = state.dice[dieId];
      if (die) die.rollResult = 1;
      state.rollQueueIndex += 1;
      continue;
    }
    break;
  }
}

function finishRollPhase(state: CryptState): void {
  state.pendingIdolADieId = null;
  collectPhase(state);
}

function gainTreasure(
  state: CryptState,
  playerId: string,
  card: CryptTreasureCard,
  faceUp = false,
): void {
  const p = player(state, playerId);
  p.treasures.push({
    ...card,
    faceUp,
    gainedRound: state.roundIndex,
  });
  p.gainedTreasureThisRound = true;
}

function maybeClaimIdolB(state: CryptState): void {
  if (state.collectorSides.idol !== 'B') return;
  const newly: CryptPlayer[] = [];
  for (const id of state.playerOrder) {
    const p = state.players[id]!;
    if (p.idolBBonus != null) continue;
    if (treasuresOfType(p, 'idol').length >= 2) newly.push(p);
  }
  if (newly.length === 0) return;

  if (state.idolBFirstClaimRound == null) {
    state.idolBFirstClaimRound = state.roundIndex;
    for (const p of newly) {
      const idols = faceDownOwned(p, 'idol').slice(0, 2);
      if (idols.length < 2) {
        // Prefer flipping face-down; if somehow face-up already, still grant bonus.
        p.idolBBonus = 4;
        continue;
      }
      flipOwned(
        p,
        idols.map((c) => c.id),
        'idol',
      );
      p.idolBBonus = 4;
    }
    state.lastEvent = `${newly.map((p) => p.name).join(', ')} ได้ Idol B (4)`;
    state.eventSeq += 1;
    return;
  }

  if (state.idolBFirstClaimRound === state.roundIndex) {
    for (const p of newly) {
      const idols = faceDownOwned(p, 'idol').slice(0, 2);
      if (idols.length >= 2) {
        flipOwned(
          p,
          idols.map((c) => c.id),
          'idol',
        );
      }
      p.idolBBonus = 4;
    }
    return;
  }

  for (const p of newly) {
    p.idolBBonus = 2;
  }
}

function treasuresOfType(p: CryptPlayer, type: CryptTreasureType): CryptOwnedTreasure[] {
  return p.treasures.filter((t) => t.type === type);
}

function collectPhase(state: CryptState): void {
  state.roundStep = 'collect';
  const winnersBySlot = new Map<number, string>();

  for (let i = 0; i < state.crypt.length; i += 1) {
    const slot = state.crypt[i]!;
    if (slot.dice.length === 0) {
      state.discarded.push(slot.card);
      continue;
    }
    // Owner of any die on the card gets it (exhausted dice still count).
    const owners = [...new Set(slot.dice.map((d) => d.ownerId))];
    // Rules: each card has at most one player's dice after dispatch (push), so one owner.
    const ownerId = owners[0]!;
    winnersBySlot.set(i, ownerId);
    gainTreasure(state, ownerId, slot.card, false);
  }

  // Return non-exhausted dice to owners; exhausted stay exhausted.
  for (const slot of state.crypt) {
    for (const pd of slot.dice) {
      const die = state.dice[pd.dieId];
      if (!die) continue;
      if (pd.exhausted) {
        die.location = 'exhausted';
        die.cryptIndex = null;
        die.effort = null;
        die.rollResult = pd.rollResult;
      } else {
        die.location = 'available';
        die.cryptIndex = null;
        die.effort = null;
        die.rollResult = pd.rollResult;
      }
    }
  }

  state.lastRound = {
    roundIndex: state.roundIndex,
    slots: state.crypt.map((slot, i) => ({ ...slot, ownerId: winnersBySlot.get(i) ?? null })),
  };
  state.crypt = [];
  maybeClaimIdolB(state);

  const gainedNames = state.playerOrder
    .filter((id) => state.players[id]?.gainedTreasureThisRound)
    .map((id) => state.players[id]!.name);
  state.lastEvent =
    gainedNames.length > 0
      ? `เก็บสมบัติ — ${gainedNames.join(', ')}`
      : 'เก็บสมบัติ — ไม่มีใครได้สมบัติ';
  state.eventSeq += 1;

  recoverPhase(state);
}

function recoverPhase(state: CryptState): void {
  state.roundStep = 'recover';
  for (const id of state.playerOrder) {
    const p = state.players[id]!;
    if (p.gainedTreasureThisRound) continue;
    for (const die of Object.values(state.dice)) {
      if (die.ownerId === id && die.location === 'exhausted') {
        die.location = 'available';
        die.cryptIndex = null;
        die.effort = null;
      }
    }
  }
  passTorch(state);
}

function passTorch(state: CryptState): void {
  state.roundStep = 'pass_torch';
  // End game after finishing the round when deck is empty (or planned rounds done).
  const roundsLeftByDeck =
    state.faceUpCount + state.faceDownCount > 0
      ? Math.ceil(state.deck.length / (state.faceUpCount + state.faceDownCount))
      : 0;
  const moreRounds =
    state.deck.length >= state.faceUpCount + state.faceDownCount &&
    state.roundIndex + 1 < state.totalRounds &&
    roundsLeftByDeck > 0;

  if (!moreRounds || state.deck.length === 0) {
    endGame(state);
    return;
  }

  state.firstPlayerId = leftOf(state, state.firstPlayerId);
  state.lastPlayerId =
    state.playerOrder.length === 2
      ? state.firstPlayerId
      : state.playerOrder[
          (state.playerOrder.indexOf(state.firstPlayerId) - 1 + state.playerOrder.length) %
            state.playerOrder.length
        ]!;

  state.roundIndex += 1;
  for (const id of state.playerOrder) {
    state.players[id]!.gainedTreasureThisRound = false;
  }
  state.pendingPlacements = [];
  state.rollQueue = [];
  state.rollQueueIndex = 0;
  state.manuscriptPeekByPlayer = {};

  revealCrypt(state);
  startPotteryBOrDispatch(state);
}

function endGame(state: CryptState): void {
  // Flip all treasures for scoring visibility.
  for (const id of state.playerOrder) {
    for (const t of state.players[id]!.treasures) t.faceUp = true;
  }
  const scores = cryptComputeScores(state);
  state.scores = scores;
  const max = Math.max(...scores.map((s) => s.total));
  const contenders = scores.filter((s) => s.total === max).map((s) => s.playerId);
  if (contenders.length === 1) {
    finishWithWinners(state, contenders, 'คะแนนสูงสุด');
    return;
  }
  if (!contenders.some((id) => playerHasAvailableDice(state, id))) {
    finishWithWinners(state, contenders, 'เสมอ — ไม่มีเต๋าเหลือตัดสิน (ชนะร่วมกัน)');
    return;
  }
  state.phase = 'tiebreak';
  state.roundStep = 'pass_torch';
  state.tiebreak = {
    round: 1,
    diceByPlayer: Object.fromEntries(contenders.map((id) => [id, [] as number[]])),
    totals: Object.fromEntries(contenders.map((id) => [id, 0])),
    contenders,
  };
  state.lastEvent = 'เสมอ — ทอยเต๋าที่เหลือเพื่อตัดสิน';
  state.eventSeq += 1;
}

function finishWithWinners(state: CryptState, winners: string[], reason: string): void {
  state.phase = 'game_over';
  state.result = { winners, reason };
  const names = winners.map((id) => state.players[id]?.name ?? id).join(', ');
  state.lastEvent = `จบเกม — ${names} ชนะ (${reason})`;
  state.eventSeq += 1;
}

function resolveTiebreakIfReady(state: CryptState): void {
  const tb = state.tiebreak;
  if (!tb) return;
  if (tb.contenders.some((id) => (tb.diceByPlayer[id] ?? []).length === 0)) return;

  let max = -1;
  for (const id of tb.contenders) {
    const total = (tb.diceByPlayer[id] ?? []).reduce((a, b) => a + b, 0);
    tb.totals[id] = total;
    if (total > max) max = total;
  }
  const winners = tb.contenders.filter((id) => (tb.totals[id] ?? 0) === max);
  if (winners.length === 1) {
    if (!state.scores) state.scores = cryptComputeScores(state);
    finishWithWinners(state, winners, `ทอยตัดสินได้ ${max}`);
    return;
  }
  // Still tied — if nobody has dice left, share the win instead of looping forever.
  if (!winners.some((id) => playerHasAvailableDice(state, id))) {
    if (!state.scores) state.scores = cryptComputeScores(state);
    finishWithWinners(state, winners, 'เสมอ — ไม่มีเต๋าเหลือตัดสิน (ชนะร่วมกัน)');
    return;
  }
  // Re-roll all contenders.
  tb.round += 1;
  tb.contenders = winners;
  tb.diceByPlayer = Object.fromEntries(winners.map((id) => [id, [] as number[]]));
  tb.totals = Object.fromEntries(winners.map((id) => [id, 0]));
  state.lastEvent = `ยังเสมอ — ทอยใหม่รอบที่ ${tb.round}`;
  state.eventSeq += 1;
}

function validatePlacements(
  state: CryptState,
  playerId: string,
  placements: Array<{ dieId: string; cryptIndex: number; effort: number }>,
): void {
  if (placements.length === 0) return;
  const usedDice = new Set<string>();
  const bySlot = new Map<number, number[]>();

  for (const pl of placements) {
    if (!Number.isInteger(pl.effort) || pl.effort < 1 || pl.effort > 6) {
      reject('หน้าเต๋าต้องเป็นจำนวนเต็ม 1–6');
    }
    if (pl.cryptIndex < 0 || pl.cryptIndex >= state.crypt.length) reject('ตำแหน่งสมบัติไม่ถูกต้อง');
    const die = state.dice[pl.dieId];
    if (!die || die.ownerId !== playerId) reject('ไม่ใช่ลูกเต๋าของคุณ');
    if (die.location !== 'available') reject('ลูกเต๋านี้ใช้ไม่ได้');
    if (usedDice.has(pl.dieId)) reject('ใช้ลูกเต๋าซ้ำ');
    usedDice.add(pl.dieId);
    const list = bySlot.get(pl.cryptIndex) ?? [];
    list.push(pl.effort);
    bySlot.set(pl.cryptIndex, list);
  }

  if (state.dispatchIsLastPlayerTurn && bySlot.size > 1) {
    reject('Last Player วางได้บนสมบัติใบเดียวเท่านั้น');
  }

  for (const [cryptIndex, efforts] of bySlot) {
    const slot = state.crypt[cryptIndex]!;
    // All own dice on a card must show the same face.
    if (efforts.some((e) => e !== efforts[0])) {
      reject('เต๋าบนใบเดียวกันต้องหน้าเท่ากัน');
    }
    const effort = efforts[0]!;
    const myExisting = slot.dice.filter((d) => d.ownerId === playerId);
    if (myExisting.length > 0) {
      // Spec §11.2: cannot add to a card you already occupy.
      reject('เพิ่มเต๋าบนใบที่ตัวเองครองอยู่แล้วไม่ได้');
    }
    const opponents = slot.dice.filter((d) => d.ownerId !== playerId);
    if (opponents.length > 0) {
      const oppTotal = opponents.reduce((s, d) => s + d.effort, 0);
      const myTotal = effort * efforts.length;
      if (myTotal <= oppTotal) reject('ต้องผลรวม effort สูงกว่าคู่แข่งเท่านั้น');
    }
  }
}

function applyConfirmedPlacements(state: CryptState, playerId: string): void {
  const placements = state.pendingPlacements;
  validatePlacements(state, playerId, placements);

  const bySlot = new Map<number, typeof placements>();
  for (const pl of placements) {
    const list = bySlot.get(pl.cryptIndex) ?? [];
    list.push(pl);
    bySlot.set(pl.cryptIndex, list);
  }

  for (const [cryptIndex, pls] of bySlot) {
    const slot = state.crypt[cryptIndex]!;
    // Push opponents off.
    const opponents = slot.dice.filter((d) => d.ownerId !== playerId);
    for (const opp of opponents) {
      const die = state.dice[opp.dieId];
      if (!die) continue;
      die.location = 'available';
      die.cryptIndex = null;
      die.effort = null;
      die.rollResult = null;
    }
    slot.dice = slot.dice.filter((d) => d.ownerId === playerId);

    for (const pl of pls) {
      const die = state.dice[pl.dieId]!;
      die.location = 'crypt';
      die.cryptIndex = cryptIndex;
      die.effort = pl.effort;
      die.rollResult = null;
      slot.dice.push({
        dieId: pl.dieId,
        ownerId: playerId,
        effort: pl.effort,
        rollResult: null,
        exhausted: false,
      });
    }
  }

  state.pendingPlacements = [];
}

function advanceDispatch(state: CryptState): void {
  state.dispatchTurnIndex += 1;
  state.pendingPlacements = [];
  if (state.dispatchTurnIndex >= state.dispatchOrder.length) {
    startRoll(state);
    return;
  }
  refreshDispatchLastFlag(state);
  const actor = currentDispatchPlayerId(state);
  state.lastEvent = `ส่งคนรับใช้ — ตาของ ${state.players[actor!]?.name ?? '…'}`;
  state.eventSeq += 1;
}

function idolAEligible(state: CryptState, playerId: string): boolean {
  if (state.collectorSides.idol !== 'A') return false;
  const p = state.players[playerId];
  if (!p) return false;
  return p.treasures.some(
    (t) => t.type === 'idol' && !t.faceUp && t.gainedRound < state.roundIndex,
  );
}

function remainsAEligible(state: CryptState, playerId: string): boolean {
  if (state.collectorSides.remains !== 'A') return false;
  const p = state.players[playerId];
  if (!p) return false;
  // Always needs 2 face-down Remains; may recover fewer than 2 exhausted dice if fewer exist.
  if (!canFlipCount(p, 'remains', 2)) return false;
  return Object.values(state.dice).some(
    (d) => d.ownerId === playerId && d.location === 'exhausted',
  );
}

function manuscriptBEligible(state: CryptState, playerId: string): boolean {
  if (state.collectorSides.manuscript !== 'B') return false;
  const p = state.players[playerId];
  if (!p) return false;
  if (!canFlipCount(p, 'manuscript', 1)) return false;
  return state.crypt.some((s) => !s.faceUp);
}

function blockAnytimeDuringOwnRoll(state: CryptState, playerId: string): void {
  if (state.phase !== 'roll') return;
  const dieId = currentRollDieId(state);
  if (!dieId) return;
  const die = state.dice[dieId];
  if (die?.ownerId === playerId && !state.pendingIdolADieId) {
    reject('รอทอยลูกนี้ให้เสร็จก่อน');
  }
}

function pileViewFor(p: CryptPlayer, viewerId: string): CryptPileView[] {
  return CRYPT_TREASURE_TYPES.map((type) => {
    const cards = treasuresOfType(p, type);
    const faceUp = cards
      .filter((c) => c.faceUp)
      .map((c) => ({ id: c.id, value: c.value, publicId: c.publicId }));
    const faceDown = cards.filter((c) => !c.faceUp);
    const view: CryptPileView = {
      type,
      faceDownCount: faceDown.length,
      faceUp,
    };
    if (p.id === viewerId && faceDown.length > 0) {
      view.faceDownMine = faceDown.map((c) => ({
        id: c.id,
        value: c.value,
        publicId: c.publicId,
      }));
    }
    return view;
  }).filter((pile) => pile.faceDownCount > 0 || pile.faceUp.length > 0);
}

function viewCardForSlot(slot: CryptSlot, index: number, seesFront: boolean): CryptViewCard {
  if (slot.faceUp || seesFront) {
    return {
      id: slot.card.id,
      type: slot.card.type,
      faceUp: slot.faceUp,
      publicId: slot.card.publicId,
      value: slot.card.value,
      imageKey: slot.card.publicId,
    };
  }

  // Face-down: type only — never value / front public id / source index.
  return {
    id: `hidden-${index}`,
    type: slot.card.type,
    faceUp: false,
    publicId: null,
    value: null,
    imageKey: cryptBackPublicId(slot.card.type),
  };
}

function getPlayerView(state: CryptState, playerId: string): CryptPlayerView {
  const actor = currentActorId(state);
  const rollingDieId = state.phase === 'roll' ? currentRollDieId(state) : null;
  const peekIds = state.manuscriptPeekByPlayer[playerId] ?? [];

  const viewSlot = (slot: CryptSlot, index: number, seesFront: boolean): CryptViewSlot => {
    const effortMap = new Map<string, number>();
    for (const d of slot.dice) {
      effortMap.set(d.ownerId, (effortMap.get(d.ownerId) ?? 0) + d.effort);
    }
    return {
      index,
      card: viewCardForSlot(slot, index, seesFront),
      dice: slot.dice.map((d) => ({
        dieId: d.dieId,
        ownerId: d.ownerId,
        color: state.players[d.ownerId]!.color,
        effort: d.effort,
        rollResult: d.rollResult,
        exhausted: d.exhausted,
      })),
      effortByOwner: [...effortMap.entries()].map(([ownerId, total]) => ({
        ownerId,
        color: state.players[ownerId]!.color,
        total,
      })),
    };
  };
  const crypt = state.crypt.map((slot, index) =>
    viewSlot(slot, index, peekIds.includes(slot.card.id)),
  );

  const players: CryptPublicPlayer[] = state.playerOrder.map((id) => {
    const p = state.players[id]!;
    return {
      id: p.id,
      name: p.name,
      color: p.color,
      seatIndex: p.seatIndex,
      availableDice: Object.values(state.dice).filter(
        (d) => d.ownerId === id && d.location === 'available',
      ).length,
      exhaustedDice: Object.values(state.dice).filter(
        (d) => d.ownerId === id && d.location === 'exhausted',
      ).length,
      piles: pileViewFor(p, playerId),
      treasureCount: p.treasures.length,
      isFirstPlayer: state.firstPlayerId === id,
      isLastPlayer: state.lastPlayerId === id,
      idolBBonus: p.idolBBonus,
      canRemainsA:
        remainsAEligible(state, id) && state.phase !== 'game_over' && state.phase !== 'tiebreak',
      canManuscriptB:
        manuscriptBEligible(state, id) && state.phase !== 'game_over' && state.phase !== 'tiebreak',
      canPotteryB: state.phase === 'pottery_b' && state.potteryBQueue[0] === id,
      canIdolA:
        state.phase === 'roll' &&
        state.pendingIdolADieId != null &&
        state.dice[state.pendingIdolADieId]?.ownerId === id &&
        idolAEligible(state, id),
    };
  });

  const manuscriptPeek =
    peekIds.length > 0
      ? state.crypt
          .map((slot, cryptIndex) =>
            !slot.faceUp && peekIds.includes(slot.card.id)
              ? {
                  cryptIndex,
                  type: slot.card.type,
                  value: slot.card.value,
                  publicId: slot.card.publicId,
                }
              : null,
          )
          .filter((x): x is NonNullable<typeof x> => x != null)
      : null;

  const canAct =
    state.phase === 'game_over'
      ? false
      : state.phase === 'tiebreak'
        ? (state.tiebreak?.contenders.includes(playerId) &&
            (state.tiebreak.diceByPlayer[playerId] ?? []).length === 0) ||
          false
        : actor === playerId ||
          (players.find((p) => p.id === playerId)?.canRemainsA ?? false) ||
          (players.find((p) => p.id === playerId)?.canManuscriptB ?? false);

  return {
    gameId: CRYPT_ID,
    phase: state.phase,
    roundStep: state.roundStep,
    roundIndex: state.roundIndex,
    totalRounds: state.totalRounds,
    myId: playerId,
    currentPlayerId: actor,
    canAct,
    players,
    playerOrder: state.playerOrder,
    crypt,
    collectors: CRYPT_TREASURE_TYPES.map((type) => ({
      type,
      side: state.collectorSides[type],
      publicId: cryptCollectorPublicId(type, state.collectorSides[type]),
    })),
    deckCount: state.deck.length,
    dice: Object.values(state.dice).map((d) => ({
      id: d.id,
      ownerId: d.ownerId,
      color: state.players[d.ownerId]!.color,
      location: d.location,
      cryptIndex: d.cryptIndex,
      effort: d.effort,
      rollResult: d.rollResult,
    })),
    myDice: Object.values(state.dice)
      .filter((d) => d.ownerId === playerId)
      .map((d) => ({
        id: d.id,
        location: d.location,
        cryptIndex: d.cryptIndex,
        effort: d.effort,
        rollResult: d.rollResult,
      })),
    pendingPlacements: actor === playerId ? state.pendingPlacements : [],
    dispatchIsLastPlayerTurn: state.dispatchIsLastPlayerTurn,
    rollQueue: state.rollQueue,
    rollQueueIndex: state.rollQueueIndex,
    rollingDieId,
    pendingIdolADieId: state.pendingIdolADieId,
    potteryBEndsAtMs: state.potteryBEndsAtMs,
    potteryBCurrentId: state.phase === 'pottery_b' ? (state.potteryBQueue[0] ?? null) : null,
    manuscriptPeek,
    firstPlayerId: state.firstPlayerId,
    lastPlayerId: state.lastPlayerId,
    lastEvent: state.lastEvent,
    scores: state.scores,
    tiebreak: state.tiebreak,
    lastRound: state.lastRound
      ? {
          roundIndex: state.lastRound.roundIndex,
          slots: state.lastRound.slots.map((slot, index) => ({
            ...viewSlot(slot, index, slot.ownerId === playerId),
            ownerId: slot.ownerId,
          })),
        }
      : null,
    result: state.result,
    remainsARecoverCount: CRYPT_REMAINS_A_RECOVER_COUNT,
  };
}

function setup(players: Player[], options?: unknown): CryptState {
  if (players.length < CRYPT_MIN_PLAYERS || players.length > CRYPT_MAX_PLAYERS) {
    reject(`Crypt รองรับ ${CRYPT_MIN_PLAYERS}–${CRYPT_MAX_PLAYERS} คน`);
  }
  const lobby = parseCryptLobbyOptions(options);
  const order = shuffle(players.map((p) => p.id));
  const setupInfo = cryptSetupForPlayerCount(order.length);
  const seats: CryptPlayer[] = order.map((id, seatIndex) => {
    const src = players.find((p) => p.id === id)!;
    return {
      id,
      name: src.name,
      color: CRYPT_PLAYER_COLORS[seatIndex]!,
      seatIndex,
      treasures: [],
      idolBBonus: null,
      gainedTreasureThisRound: false,
    };
  });
  const firstPlayerId = order[0]!;
  const lastPlayerId = order.length === 2 ? firstPlayerId : order[order.length - 1]!;

  const state: CryptState = {
    phase: 'dispatch',
    roundStep: 'reveal',
    roundIndex: 0,
    totalRounds: setupInfo.totalRounds,
    playerOrder: order,
    players: Object.fromEntries(seats.map((p) => [p.id, p])),
    dice: buildDice(seats),
    collectorSides: lobby.collectorSides,
    deck: buildTreasureDeck(order.length),
    discarded: [],
    crypt: [],
    firstPlayerId,
    lastPlayerId,
    dispatchOrder: [],
    dispatchTurnIndex: 0,
    dispatchIsLastPlayerTurn: false,
    pendingPlacements: [],
    rollQueue: [],
    rollQueueIndex: 0,
    pendingIdolADieId: null,
    manuscriptPeekByPlayer: {},
    potteryBQueue: [],
    potteryBEndsAtMs: null,
    idolBFirstClaimRound: null,
    faceUpCount: setupInfo.faceUp,
    faceDownCount: setupInfo.faceDown,
    lastEvent: 'เริ่มเกม Crypt',
    eventSeq: 0,
    scores: null,
    tiebreak: null,
    lastRound: null,
    result: null,
  };

  revealCrypt(state);
  startPotteryBOrDispatch(state);
  return state;
}

function onAction(state: CryptState, playerId: string, action: CryptAction): CryptState {
  const next = cloneState(state);
  assertNotOver(next);

  switch (action.type) {
    case 'pottery-b-use': {
      if (next.phase !== 'pottery_b') reject('ไม่ใช่ช่วง Pottery B');
      if (next.potteryBQueue[0] !== playerId) reject('ยังไม่ถึงตาคุณ');
      const p = player(next, playerId);
      assertFlipIdsCount(p, 'pottery', action.potteryIds, 2);
      flipOwned(p, action.potteryIds, 'pottery');
      if (!next.crypt[action.faceDownCryptIndex] || next.crypt[action.faceDownCryptIndex]!.faceUp) {
        reject('เลือกการ์ดคว่ำใน Crypt ไม่ได้');
      }
      const [taken] = next.crypt.splice(action.faceDownCryptIndex, 1);
      gainTreasure(next, playerId, taken!.card, false);
      next.lastEvent = `${p.name} ใช้ Pottery B หยิบสมบัติคว่ำ 1 ใบ`;
      next.eventSeq += 1;
      next.potteryBQueue.shift();
      advancePotteryBQueue(next);
      return next;
    }
    case 'pottery-b-skip':
    case 'pottery-b-timeout': {
      if (next.phase !== 'pottery_b') reject('ไม่ใช่ช่วง Pottery B');
      const current = next.potteryBQueue[0];
      if (!current) reject('ไม่มีคิว Pottery B');
      if (action.type === 'pottery-b-skip' && current !== playerId) reject('ยังไม่ถึงตาคุณ');
      if (
        action.type === 'pottery-b-timeout' &&
        current !== playerId &&
        (next.potteryBEndsAtMs == null || Date.now() < next.potteryBEndsAtMs)
      ) {
        reject('ยังไม่หมดเวลา');
      }
      next.potteryBQueue.shift();
      next.lastEvent = `${next.players[current]?.name ?? '…'} ข้าม Pottery B`;
      next.eventSeq += 1;
      advancePotteryBQueue(next);
      return next;
    }
    case 'dispatch-set': {
      if (next.phase !== 'dispatch') reject('ไม่ใช่ช่วงวางคนรับใช้');
      if (currentDispatchPlayerId(next) !== playerId) reject('ยังไม่ถึงตาคุณ');
      validatePlacements(next, playerId, action.placements);
      next.pendingPlacements = action.placements;
      return next;
    }
    case 'dispatch-confirm': {
      if (next.phase !== 'dispatch') reject('ไม่ใช่ช่วงวางคนรับใช้');
      if (currentDispatchPlayerId(next) !== playerId) reject('ยังไม่ถึงตาคุณ');
      if (next.pendingPlacements.length === 0) reject('ยังไม่ได้วางเต๋า — กดผ่านถ้าไม่วาง');
      applyConfirmedPlacements(next, playerId);
      next.lastEvent = `${player(next, playerId).name} วางคนรับใช้แล้ว`;
      next.eventSeq += 1;
      advanceDispatch(next);
      return next;
    }
    case 'dispatch-pass': {
      if (next.phase !== 'dispatch') reject('ไม่ใช่ช่วงวางคนรับใช้');
      if (currentDispatchPlayerId(next) !== playerId) reject('ยังไม่ถึงตาคุณ');
      next.pendingPlacements = [];
      next.lastEvent = `${player(next, playerId).name} ไม่วางคนรับใช้`;
      next.eventSeq += 1;
      advanceDispatch(next);
      return next;
    }
    case 'roll-die': {
      if (next.phase !== 'roll') return reject('ไม่ใช่ช่วงทอย');
      if (next.pendingIdolADieId) return reject('เลือกรีโรลด้วย Idol A หรือข้ามก่อน');
      const dieId = next.rollQueue[next.rollQueueIndex];
      if (!dieId) return reject('ไม่มีเต๋าให้ทอย');
      const die = next.dice[dieId];
      if (!die || die.ownerId !== playerId) return reject('ยังไม่ถึงตาคุณ');
      const found = findPlacedDie(next, dieId);
      if (!found) return reject('ไม่พบเต๋าบนโต๊ะ');
      const placed = found.pd;
      const result = rollDie();
      placed.rollResult = result;
      die.rollResult = result;
      const exhausted = result < placed.effort;
      placed.exhausted = exhausted;
      if (exhausted) {
        next.lastEvent = `${player(next, playerId).name} ทอยได้ ${result} (effort ${placed.effort}) — หมดแรง`;
      } else {
        next.lastEvent = `${player(next, playerId).name} ทอยได้ ${result} (effort ${placed.effort}) — รอด`;
      }
      next.eventSeq += 1;

      if (exhausted && idolAEligible(next, playerId)) {
        next.pendingIdolADieId = dieId;
        return next;
      }

      next.rollQueueIndex += 1;
      advancePastEffortOne(next);
      if (next.rollQueueIndex >= next.rollQueue.length) finishRollPhase(next);
      else {
        const nid = next.rollQueue[next.rollQueueIndex]!;
        const nOwner = next.dice[nid]?.ownerId;
        next.lastEvent = `ทอยเต๋า — ตาของ ${next.players[nOwner!]?.name ?? '…'}`;
        next.eventSeq += 1;
      }
      return next;
    }
    case 'idol-a-reroll': {
      if (next.phase !== 'roll' || !next.pendingIdolADieId)
        return reject('ใช้ Idol A ไม่ได้ตอนนี้');
      const dieId = action.dieId;
      if (dieId !== next.pendingIdolADieId) return reject('เลือกลูกเต๋าไม่ถูกต้อง');
      const die = next.dice[dieId];
      if (!die || die.ownerId !== playerId) return reject('ไม่ใช่ลูกเต๋าของคุณ');
      const p = player(next, playerId);
      const idol = p.treasures.find(
        (t) =>
          t.id === action.idolId &&
          t.type === 'idol' &&
          !t.faceUp &&
          t.gainedRound < next.roundIndex,
      );
      if (!idol) return reject('ใช้ Idol ใบนี้ไม่ได้ (ต้องเป็นใบเก่าที่ยังคว่ำ)');
      flipOwned(p, [idol.id], 'idol');
      const found = findPlacedDie(next, dieId);
      if (!found) return reject('ไม่พบเต๋า');
      const placed = found.pd;
      const result = rollDie();
      placed.rollResult = result;
      die.rollResult = result;
      placed.exhausted = result < placed.effort;
      next.pendingIdolADieId = null;
      next.lastEvent = `${p.name} ใช้ Idol A รีโรลได้ ${result}`;
      next.eventSeq += 1;
      // Allow another Idol A on the same die if it failed again (§11.7).
      if (placed.exhausted && idolAEligible(next, playerId)) {
        next.pendingIdolADieId = dieId;
        return next;
      }
      next.rollQueueIndex += 1;
      advancePastEffortOne(next);
      if (next.rollQueueIndex >= next.rollQueue.length) finishRollPhase(next);
      return next;
    }
    case 'idol-a-skip': {
      const pendingDieId = next.pendingIdolADieId;
      if (next.phase !== 'roll' || !pendingDieId) return reject('ไม่มี Idol A ให้ข้าม');
      const die = next.dice[pendingDieId];
      if (!die || die.ownerId !== playerId) return reject('ยังไม่ถึงตาคุณ');
      next.pendingIdolADieId = null;
      next.rollQueueIndex += 1;
      advancePastEffortOne(next);
      if (next.rollQueueIndex >= next.rollQueue.length) finishRollPhase(next);
      return next;
    }
    case 'remains-a': {
      if (next.phase === 'tiebreak') reject('ใช้ Remains A ไม่ได้ช่วงตัดสินเสมอ');
      blockAnytimeDuringOwnRoll(next, playerId);
      if (!remainsAEligible(next, playerId)) reject('ใช้ Remains A ไม่ได้');
      const p = player(next, playerId);
      assertFlipIdsCount(p, 'remains', action.remainsIds, 2);
      flipOwned(p, action.remainsIds, 'remains');
      const exhausted = Object.values(next.dice).filter(
        (d) => d.ownerId === playerId && d.location === 'exhausted',
      );
      const recover = exhausted.slice(0, CRYPT_REMAINS_A_RECOVER_COUNT);
      for (const die of recover) {
        die.location = 'available';
        die.cryptIndex = null;
        die.effort = null;
      }
      next.lastEvent = `${p.name} ใช้ Remains A คืนเต๋า ${recover.length} ลูก`;
      next.eventSeq += 1;
      return next;
    }
    case 'manuscript-b': {
      if (next.phase === 'tiebreak') reject('ใช้ Manuscript B ไม่ได้ช่วงตัดสินเสมอ');
      blockAnytimeDuringOwnRoll(next, playerId);
      if (!manuscriptBEligible(next, playerId)) reject('ใช้ Manuscript B ไม่ได้');
      const p = player(next, playerId);
      flipOwned(p, [action.manuscriptId], 'manuscript');
      next.manuscriptPeekByPlayer[playerId] = next.crypt
        .filter((s) => !s.faceUp)
        .map((s) => s.card.id);
      // Public log must not leak values.
      next.lastEvent = `${p.name} ใช้ Manuscript B แอบดูการ์ดคว่ำใน Crypt`;
      next.eventSeq += 1;
      return next;
    }
    case 'tiebreak-roll': {
      if (next.phase !== 'tiebreak' || !next.tiebreak) return reject('ไม่ใช่ช่วงตัดสินเสมอ');
      const tb = next.tiebreak;
      if (!tb.contenders.includes(playerId)) return reject('คุณไม่ได้อยู่ในรอบตัดสิน');
      if ((tb.diceByPlayer[playerId] ?? []).length > 0) return reject('ทอยไปแล้ว');
      const available = Object.values(next.dice).filter(
        (d) => d.ownerId === playerId && d.location === 'available',
      );
      if (available.length === 0) {
        tb.diceByPlayer[playerId] = [0];
      } else {
        tb.diceByPlayer[playerId] = available.map(() => rollDie());
      }
      next.lastEvent = `${player(next, playerId).name} ทอยตัดสินแล้ว`;
      next.eventSeq += 1;
      resolveTiebreakIfReady(next);
      return next;
    }
    default:
      return reject('แอ็กชันไม่รู้จัก');
  }
}

function isGameOver(state: CryptState): GameResult | null {
  if (state.phase !== 'game_over') return null;
  return state.result;
}

function getAwaitingPlayerIds(state: CryptState): string[] {
  if (state.phase === 'game_over') return [];
  if (state.phase === 'tiebreak' && state.tiebreak) {
    return state.tiebreak.contenders.filter(
      (id) => (state.tiebreak!.diceByPlayer[id] ?? []).length === 0,
    );
  }
  const actor = currentActorId(state);
  // Anytime collector powers are optional, so holding one is not "the game waits for you".
  return actor ? [actor] : [];
}

export const crypt: GameDefinition<CryptState, CryptAction> = {
  id: CRYPT_ID,
  name: CRYPT_TITLE,
  description: 'สำรวจสุสาน วางคนรับใช้แย่งสมบัติ และสะสมชุดให้ Collector',
  minPlayers: CRYPT_MIN_PLAYERS,
  maxPlayers: CRYPT_MAX_PLAYERS,
  thumbnail: GAME_THUMBNAIL_BY_ID[CRYPT_ID] ?? '',
  setup,
  onAction,
  getPlayerView,
  getAwaitingPlayerIds,
  isGameOver,
};
