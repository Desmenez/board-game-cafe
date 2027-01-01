import {
  DRACULA_VS_VAN_HELSING_CALL_MIN_DISCARD,
  DRACULA_VS_VAN_HELSING_HAND_SIZE,
  DRACULA_VS_VAN_HELSING_ID,
  DRACULA_VS_VAN_HELSING_MAX_PLAYERS,
  DRACULA_VS_VAN_HELSING_MAX_ROUNDS,
  DRACULA_VS_VAN_HELSING_MIN_PLAYERS,
  DRACULA_VS_VAN_HELSING_START_HP,
  DRACULA_VS_VAN_HELSING_TITLE,
  DRACULA_VS_VAN_HELSING_TITLE_TH,
  DVH_COLOR_LABEL_TH,
  DVH_ROLE_LABEL_TH,
  GAME_THUMBNAIL_BY_ID,
  compareDvhDistrictCards,
  createDvhDeck,
  createRandomDvhColorRanking,
  dvhCardLabel,
  dvhCoverPath,
  dvhTrumpColor,
  gatherAllDvhCards,
  isDvhColor,
  isDvhDistrictIndex,
  parseDvhLobbyOptions,
  shuffleDvhCards,
  type DvhAction,
  type DvhCard,
  type DvhColor,
  type DvhDistrictIndex,
  type DvhHiddenCard,
  type DvhMotionEvent,
  type DvhMotionMove,
  type DvhPendingEffect,
  type DvhPlayerView,
  type DvhPublicSeat,
  type DvhResolutionEntry,
  type DvhRole,
  type DvhSeat,
  type DvhState,
  type DvhViewCard,
  type GameDefinition,
  type GameResult,
  type Player,
} from 'shared';
import { GameActionRejectedError } from '../../game-action-rejected.js';

const reject = (message: string): never => {
  throw new GameActionRejectedError(message);
};

const coverFallback = (() => {
  const path = dvhCoverPath();
  return path ? `https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/${path}` : '';
})();

function cloneState(state: DvhState): DvhState {
  return structuredClone(state);
}

function pushLog(state: DvhState, message: string): void {
  state.log = [...state.log, { id: state.nextLogId, message }].slice(-40);
  state.nextLogId += 1;
  state.lastEvent = message;
}

function setMotion(state: DvhState, message: string, moves: DvhMotionMove[]): void {
  state.motionSeq += 1;
  const event: DvhMotionEvent = { seq: state.motionSeq, moves, message };
  state.motion = event;
}

function otherId(state: DvhState, playerId: string): string {
  return state.playerOrder[0] === playerId ? state.playerOrder[1]! : state.playerOrder[0]!;
}

function seatOf(state: DvhState, playerId: string): DvhSeat {
  const seat = state.seats[playerId];
  if (!seat) reject('ไม่พบผู้เล่น');
  return seat;
}

function emptyDistricts(): DvhState['districts'] {
  return [{ vampires: 0 }, { vampires: 0 }, { vampires: 0 }, { vampires: 0 }, { vampires: 0 }];
}

function dealSlots(deck: DvhCard[]): [DvhCard, DvhCard, DvhCard, DvhCard, DvhCard] {
  const slots = deck.splice(0, DRACULA_VS_VAN_HELSING_HAND_SIZE);
  if (slots.length !== 5) throw new Error('dealSlots: not enough cards');
  return [slots[0]!, slots[1]!, slots[2]!, slots[3]!, slots[4]!];
}

function assignRoles(
  players: Player[],
  options: unknown,
  random: () => number,
): { draculaId: string; vanHelsingId: string } {
  if (players.length !== 2) throw new Error('Dracula vs Van Helsing เล่นได้เฉพาะ 2 คน');
  const lobby = parseDvhLobbyOptions(options);
  let draculaId: string;
  if (lobby.draculaMode === 'manual' && lobby.draculaPlayerId) {
    const found = players.find((p) => p.id === lobby.draculaPlayerId);
    if (!found) throw new Error('ไม่พบผู้เล่นที่เลือกเป็นแดรกคูลา');
    draculaId = found.id;
  } else {
    draculaId = players[Math.floor(random() * players.length)]!.id;
  }
  const vanHelsingId = players.find((p) => p.id !== draculaId)!.id;
  return { draculaId, vanHelsingId };
}

export function createDvhState(
  players: Player[],
  options?: unknown,
  random: () => number = Math.random,
): DvhState {
  const { draculaId, vanHelsingId } = assignRoles(players, options, random);
  const byId = Object.fromEntries(players.map((p) => [p.id, p]));
  const deck = shuffleDvhCards(createDvhDeck(), random);
  const ranking = createRandomDvhColorRanking(random);

  const seats: Record<string, DvhSeat> = {
    [draculaId]: {
      id: draculaId,
      name: byId[draculaId]!.name,
      role: 'dracula',
      slots: dealSlots(deck),
    },
    [vanHelsingId]: {
      id: vanHelsingId,
      name: byId[vanHelsingId]!.name,
      role: 'van_helsing',
      slots: dealSlots(deck),
    },
  };

  const state: DvhState = {
    phase: 'turn',
    round: 1,
    draculaHp: DRACULA_VS_VAN_HELSING_START_HP,
    districts: emptyDistricts(),
    colorRanking: ranking,
    deck,
    discard: [],
    revealedDeckTop: false,
    seats,
    playerOrder: [draculaId, vanHelsingId],
    draculaId,
    vanHelsingId,
    currentPlayerId: draculaId,
    endCalled: false,
    endCallerId: null,
    postCallExtraTurns: false,
    drawnCard: null,
    pendingEffect: null,
    pendingEffectPlayerId: null,
    resolution: [],
    resolutionAcks: [],
    log: [],
    nextLogId: 1,
    lastEvent: '',
    motion: null,
    motionSeq: 0,
    result: null,
  };

  const trump = dvhTrumpColor(ranking);
  pushLog(
    state,
    `เริ่มเกม — ${seats[draculaId]!.name} เป็นแดรกคูลา · ทรัมป์${DVH_COLOR_LABEL_TH[trump]} · แดรกคูลาเริ่มก่อน`,
  );
  setMotion(state, state.lastEvent, [{ kind: 'deal' }]);
  return state;
}

/** Test helper with injectable RNG. */
export function createDvhStateForTest(
  players: Player[],
  options?: unknown,
  random: () => number = Math.random,
): DvhState {
  return createDvhState(players, options, random);
}

function finishGame(state: DvhState, winner: DvhRole, reason: string): void {
  state.phase = 'game_over';
  const winnerId = winner === 'dracula' ? state.draculaId : state.vanHelsingId;
  state.result = { winners: [winnerId], reason };
  pushLog(state, `เกมจบ — ${reason}`);
  setMotion(state, state.lastEvent, [{ kind: 'district' }]);
}

function startNewRound(state: DvhState, random: () => number = Math.random): void {
  const gathered = gatherAllDvhCards({
    deck: state.deck,
    discard: state.discard,
    slotsA: state.seats[state.draculaId]!.slots,
    slotsB: state.seats[state.vanHelsingId]!.slots,
    drawnCard: state.drawnCard,
  });
  const deck = shuffleDvhCards(gathered, random);
  state.seats[state.draculaId]!.slots = dealSlots(deck);
  state.seats[state.vanHelsingId]!.slots = dealSlots(deck);
  state.deck = deck;
  state.discard = [];
  state.revealedDeckTop = false;
  state.drawnCard = null;
  state.pendingEffect = null;
  state.pendingEffectPlayerId = null;
  state.endCalled = false;
  state.endCallerId = null;
  state.postCallExtraTurns = false;
  state.resolution = [];
  state.resolutionAcks = [];
  state.phase = 'turn';
  // Section 9: Dracula starts every round.
  state.currentPlayerId = state.draculaId;
  state.round += 1;
  pushLog(
    state,
    `เริ่มรอบ ${state.round}/${DRACULA_VS_VAN_HELSING_MAX_ROUNDS} — แดรกคูลาเริ่มก่อน`,
  );
  setMotion(state, state.lastEvent, [{ kind: 'deal' }]);
}

function resolveRound(state: DvhState): void {
  const entries: DvhResolutionEntry[] = [];
  const dSlots = state.seats[state.draculaId]!.slots;
  const vSlots = state.seats[state.vanHelsingId]!.slots;

  // Reveal all for resolution UI.
  for (const seat of Object.values(state.seats)) {
    for (let i = 0; i < 5; i += 1) {
      seat.slots[i] = { ...seat.slots[i]!, revealed: true };
    }
  }

  for (let i = 0; i < 5; i += 1) {
    const district = i as DvhDistrictIndex;
    const dCard = dSlots[district]!;
    const vCard = vSlots[district]!;
    const { winner, reason } = compareDvhDistrictCards(dCard, vCard, state.colorRanking);

    let endedGame = false;
    if (winner === 'dracula') {
      state.districts[district] = {
        vampires: Math.min(4, state.districts[district]!.vampires + 1),
      };
      if (state.districts[district]!.vampires >= 4) {
        endedGame = true;
      }
    } else {
      state.draculaHp = Math.max(0, state.draculaHp - 1);
      if (state.draculaHp <= 0) {
        endedGame = true;
      }
    }

    entries.push({
      district,
      winner,
      draculaCard: { ...dCard, revealed: true },
      vanHelsingCard: { ...vCard, revealed: true },
      reason,
      endedGame,
    });

    const winnerName =
      winner === 'dracula'
        ? state.seats[state.draculaId]!.name
        : state.seats[state.vanHelsingId]!.name;
    pushLog(
      state,
      `เขต ${district + 1}: ${winnerName} ชนะ (${reason})` +
        (winner === 'dracula'
          ? ` → แวมไพร์ ${state.districts[district]!.vampires}/4`
          : ` → HP ${state.draculaHp}`),
    );
    setMotion(state, state.lastEvent, [
      {
        kind: winner === 'dracula' ? 'vampire' : 'damage',
        district,
        playerId: winner === 'dracula' ? state.draculaId : state.vanHelsingId,
      },
    ]);

    if (endedGame) {
      state.resolution = entries;
      if (winner === 'dracula') {
        finishGame(
          state,
          'dracula',
          `แดรกคูลาเปลี่ยนชาวเมืองเขต ${district + 1} เป็นแวมไพร์ครบ 4 คน`,
        );
      } else {
        finishGame(state, 'van_helsing', 'แวน เฮลซิงลด HP แดรกคูลาเหลือ 0');
      }
      return;
    }
  }

  state.resolution = entries;

  if (state.round >= DRACULA_VS_VAN_HELSING_MAX_ROUNDS) {
    finishGame(state, 'dracula', `แดรกคูลาอยู่รอดจนจบรอบ ${DRACULA_VS_VAN_HELSING_MAX_ROUNDS}`);
    return;
  }

  state.phase = 'resolving';
  state.resolutionAcks = [];
  pushLog(state, `จบรอบ ${state.round} — รอผู้เล่นยืนยันเพื่อเข้าสู่รอบถัดไป`);
}

function endTurnOrRound(state: DvhState, opts?: { forceRoundEnd?: boolean }): void {
  state.drawnCard = null;
  state.pendingEffect = null;
  state.pendingEffectPlayerId = null;

  if (opts?.forceRoundEnd) {
    resolveRound(state);
    return;
  }

  // Section 9: empty deck after turn → end round.
  if (state.deck.length === 0) {
    pushLog(state, 'กองจั่วหมด — จบรอบ');
    resolveRound(state);
    return;
  }

  if (state.endCalled) {
    // After call: if current player was the non-caller and just finished a
    // non-extra-turn chain (postCallExtraTurns cleared elsewhere), end round.
    // If postCallExtraTurns is still true, they get another turn (effect 5).
    if (state.postCallExtraTurns) {
      // Stay on same player for extra turn.
      state.phase = 'turn';
      pushLog(state, `${seatOf(state, state.currentPlayerId).name} ได้ตาเพิ่มจาก 5`);
      return;
    }
    // Final turn after call is done → resolve.
    if (state.currentPlayerId !== state.endCallerId) {
      resolveRound(state);
      return;
    }
  }

  state.currentPlayerId = otherId(state, state.currentPlayerId);
  state.phase = 'turn';
}

/**
 * After discarding a card, apply its effect.
 * Returns whether the turn should continue to the same player (effect 5).
 */
function clearPostCallChain(state: DvhState): void {
  // Any resolved non-5 effect ends the post-call extra-turn chain (section 9).
  if (state.endCalled) state.postCallExtraTurns = false;
}

function applyDiscardEffect(state: DvhState, playerId: string, card: DvhCard): void {
  const value = card.value;
  const name = seatOf(state, playerId).name;
  const roleLabel = DVH_ROLE_LABEL_TH[seatOf(state, playerId).role];

  const needsTarget = (pending: DvhPendingEffect): void => {
    state.pendingEffect = pending;
    state.pendingEffectPlayerId = playerId;
    state.phase = 'effect';
  };

  switch (value) {
    case 1: {
      const seat = seatOf(state, playerId);
      const hasHidden = seat.slots.some((c) => !c.revealed);
      if (!hasHidden) {
        pushLog(state, `${name} (${roleLabel}) ใช้ 1 — การ์ดเปิดหมดแล้ว ไม่มีผล`);
        clearPostCallChain(state);
        endTurnOrRound(state);
        return;
      }
      pushLog(state, `${name} (${roleLabel}) ใช้ 1 — เลือกเปิดการ์ดของตัวเอง`);
      needsTarget({ kind: 'reveal_own' });
      return;
    }
    case 2: {
      if (state.deck.length === 0) {
        // Section 9: no effect when deck empty.
        pushLog(state, `${name} (${roleLabel}) ใช้ 2 — กองจั่วว่าง ไม่มีผล`);
      } else {
        state.revealedDeckTop = true;
        state.deck[0] = { ...state.deck[0]!, revealed: true };
        pushLog(
          state,
          `${name} (${roleLabel}) ใช้ 2 — เปิดใบบนกองจั่ว (${dvhCardLabel(state.deck[0]!)})`,
        );
        setMotion(state, state.lastEvent, [{ kind: 'reveal', playerId }]);
      }
      clearPostCallChain(state);
      endTurnOrRound(state);
      return;
    }
    case 3: {
      const opp = seatOf(state, otherId(state, playerId));
      const hasHidden = opp.slots.some((c) => !c.revealed);
      if (!hasHidden) {
        pushLog(state, `${name} (${roleLabel}) ใช้ 3 — การ์ดคู่แข่งเปิดหมดแล้ว ไม่มีผล`);
        clearPostCallChain(state);
        endTurnOrRound(state);
        return;
      }
      pushLog(state, `${name} (${roleLabel}) ใช้ 3 — เลือกเปิดการ์ดคู่แข่ง`);
      needsTarget({ kind: 'reveal_opponent' });
      return;
    }
    case 4: {
      pushLog(state, `${name} (${roleLabel}) ใช้ 4 — สลับการ์ดของตัวเอง 2 ใบ`);
      needsTarget({ kind: 'swap_own', firstSlot: null });
      return;
    }
    case 5: {
      pushLog(state, `${name} (${roleLabel}) ใช้ 5 — ได้เล่นอีกครั้งทันที`);
      setMotion(state, state.lastEvent, [{ kind: 'draw', playerId }]);
      if (state.endCalled && playerId !== state.endCallerId) {
        // Section 9: opponent can chain extra turns after a call.
        state.postCallExtraTurns = true;
      }
      // Section 9: empty deck → no real extra turn.
      if (state.deck.length === 0) {
        state.postCallExtraTurns = false;
        pushLog(state, 'กองจั่วหมด — จบรอบแทนตาพิเศษ');
        endTurnOrRound(state, { forceRoundEnd: true });
        return;
      }
      state.phase = 'turn';
      state.drawnCard = null;
      state.pendingEffect = null;
      state.pendingEffectPlayerId = null;
      // Same current player.
      return;
    }
    case 6: {
      pushLog(state, `${name} (${roleLabel}) ใช้ 6 — สลับการ์ดเขตเดียวกันกับคู่แข่ง`);
      needsTarget({ kind: 'swap_district' });
      return;
    }
    case 7: {
      pushLog(state, `${name} (${roleLabel}) ใช้ 7 — สลับโทเคนทรัมป์กับสีอื่น`);
      needsTarget({ kind: 'swap_trump' });
      return;
    }
    case 8: {
      pushLog(state, `${name} (${roleLabel}) ใช้ 8 — จบรอบทันที`);
      setMotion(state, state.lastEvent, [{ kind: 'discard', playerId, cardId: card.id }]);
      clearPostCallChain(state);
      endTurnOrRound(state, { forceRoundEnd: true });
      return;
    }
    default: {
      clearPostCallChain(state);
      endTurnOrRound(state);
    }
  }
}

function afterTargetedEffect(state: DvhState): void {
  // If we were in a post-call extra-turn chain, a non-5 effect ends the chain.
  if (state.endCalled && state.postCallExtraTurns) {
    state.postCallExtraTurns = false;
  }
  endTurnOrRound(state);
}

function discardCardToPile(state: DvhState, card: DvhCard): void {
  state.discard = [...state.discard, { ...card, revealed: true }];
}

function handleDraw(state: DvhState, playerId: string): DvhState {
  if (state.phase !== 'turn') reject('ยังไม่ถึงขั้นจั่ว');
  if (state.currentPlayerId !== playerId) reject('ยังไม่ถึงตาคุณ');
  if (state.deck.length === 0) reject('กองจั่วหมดแล้ว');

  const next = cloneState(state);
  const card = next.deck.shift()!;
  // Keep revealed status from effect 2.
  next.revealedDeckTop = false;
  next.drawnCard = card;
  next.phase = 'drawn';
  const name = seatOf(next, playerId).name;
  pushLog(
    next,
    card.revealed
      ? `${name} จั่วการ์ดที่เปิดอยู่ (${dvhCardLabel(card)})`
      : `${name} จั่วการ์ด 1 ใบ`,
  );
  // Face-down draws must not publish the real card id to either player via motion.
  setMotion(next, next.lastEvent, [
    card.revealed ? { kind: 'draw', playerId, cardId: card.id } : { kind: 'draw', playerId },
  ]);
  return next;
}

function handleCallEnd(state: DvhState, playerId: string): DvhState {
  if (state.phase !== 'turn') reject('ยังไม่ถึงขั้นเรียกจบรอบ');
  if (state.currentPlayerId !== playerId) reject('ยังไม่ถึงตาคุณ');
  if (state.endCalled) reject('มีการเรียกจบรอบไปแล้ว');
  // Section 9: count discard before the action (call doesn't discard).
  if (state.discard.length < DRACULA_VS_VAN_HELSING_CALL_MIN_DISCARD) {
    reject(`กองทิ้งต้องมีอย่างน้อย ${DRACULA_VS_VAN_HELSING_CALL_MIN_DISCARD} ใบ`);
  }

  const next = cloneState(state);
  next.endCalled = true;
  next.endCallerId = playerId;
  next.postCallExtraTurns = false;
  const name = seatOf(next, playerId).name;
  pushLog(next, `${name} เรียกจบรอบ — คู่แข่งได้เล่นตาสุดท้าย`);
  next.currentPlayerId = otherId(next, playerId);
  next.phase = 'turn';
  setMotion(next, next.lastEvent, [{ kind: 'discard', playerId }]);
  return next;
}

function canDiscardEight(discardCountBefore: number): boolean {
  return discardCountBefore >= DRACULA_VS_VAN_HELSING_CALL_MIN_DISCARD;
}

function handleDiscardDrawn(state: DvhState, playerId: string): DvhState {
  if (state.phase !== 'drawn') reject('ยังไม่ได้จั่วการ์ด');
  if (state.currentPlayerId !== playerId) reject('ยังไม่ถึงตาคุณ');
  const card = state.drawnCard;
  if (!card) return reject('ไม่มีการ์ดที่จั่ว');

  if (card.value === 8 && !canDiscardEight(state.discard.length)) {
    reject(
      `ทิ้ง 8 ได้เมื่อกองทิ้งมีอย่างน้อย ${DRACULA_VS_VAN_HELSING_CALL_MIN_DISCARD} ใบ — ต้องสลับเข้าที่วางแทน`,
    );
  }

  const next = cloneState(state);
  next.drawnCard = null;
  discardCardToPile(next, card);
  const name = seatOf(next, playerId).name;
  pushLog(next, `${name} ทิ้ง ${dvhCardLabel(card)}`);
  setMotion(next, next.lastEvent, [{ kind: 'discard', playerId, cardId: card.id }]);
  applyDiscardEffect(next, playerId, card);
  return next;
}

function handleSwapDrawn(state: DvhState, playerId: string, slot: DvhDistrictIndex): DvhState {
  if (state.phase !== 'drawn') reject('ยังไม่ได้จั่วการ์ด');
  if (state.currentPlayerId !== playerId) reject('ยังไม่ถึงตาคุณ');
  if (!state.drawnCard) reject('ไม่มีการ์ดที่จั่ว');
  if (!isDvhDistrictIndex(slot)) reject('ช่องไม่ถูกต้อง');

  const next = cloneState(state);
  const seat = seatOf(next, playerId);
  const drawn = next.drawnCard!;
  const outgoing = seat.slots[slot]!;

  // Outgoing card is what gets discarded — check 8 against pile BEFORE adding.
  if (outgoing.value === 8 && !canDiscardEight(next.discard.length)) {
    reject(`ทิ้ง 8 ได้เมื่อกองทิ้งมีอย่างน้อย ${DRACULA_VS_VAN_HELSING_CALL_MIN_DISCARD} ใบ`);
  }

  // Swap: drawn keeps its revealed status into the slot.
  seat.slots[slot] = drawn;
  next.drawnCard = null;
  discardCardToPile(next, outgoing);
  const name = seat.name;
  pushLog(
    next,
    `${name} สลับเข้าเขต ${slot + 1} แล้วทิ้ง ${dvhCardLabel(outgoing)}` +
      (drawn.revealed ? ` (การ์ดที่สลับเข้ายังเปิดอยู่)` : ''),
  );
  // Drawn id is public only when the card was already face-up; outgoing is discarded face-up.
  setMotion(next, next.lastEvent, [
    drawn.revealed
      ? { kind: 'swap', playerId, district: slot, cardId: drawn.id }
      : { kind: 'swap', playerId, district: slot },
    { kind: 'discard', playerId, cardId: outgoing.id },
  ]);
  applyDiscardEffect(next, playerId, outgoing);
  return next;
}

function handleChooseOwnSlot(state: DvhState, playerId: string, slot: DvhDistrictIndex): DvhState {
  if (state.phase !== 'effect') reject('ไม่ได้อยู่ขั้นเลือกเป้าหมาย');
  if (state.pendingEffectPlayerId !== playerId) reject('ยังไม่ถึงตาคุณ');
  if (!isDvhDistrictIndex(slot)) reject('ช่องไม่ถูกต้อง');

  const pending = state.pendingEffect;
  if (!pending) return reject('ไม่มีเอฟเฟกต์ค้าง');

  const next = cloneState(state);
  const seat = seatOf(next, playerId);

  if (pending.kind === 'reveal_own') {
    const card = seat.slots[slot]!;
    if (card.revealed) reject('การ์ดใบนี้เปิดอยู่แล้ว');
    seat.slots[slot] = { ...card, revealed: true };
    pushLog(next, `${seat.name} เปิดการ์ดเขต ${slot + 1} (${dvhCardLabel(card)})`);
    setMotion(next, next.lastEvent, [{ kind: 'reveal', playerId, district: slot }]);
    afterTargetedEffect(next);
    return next;
  }

  if (pending.kind === 'swap_own') {
    const swap = pending;
    if (swap.firstSlot == null) {
      next.pendingEffect = { kind: 'swap_own', firstSlot: slot };
      pushLog(next, `${seat.name} เลือกเขต ${slot + 1} ใบแรก — เลือกใบที่สอง`);
      return next;
    }
    if (swap.firstSlot === slot) reject('เลือกคนละช่อง');
    const a = swap.firstSlot;
    const tmp = seat.slots[a]!;
    seat.slots[a] = seat.slots[slot]!;
    seat.slots[slot] = tmp;
    // Statuses kept automatically (cards moved as wholes).
    pushLog(next, `${seat.name} สลับเขต ${a + 1} ↔ ${slot + 1}`);
    setMotion(next, next.lastEvent, [
      { kind: 'swap', playerId, district: a },
      { kind: 'swap', playerId, district: slot },
    ]);
    afterTargetedEffect(next);
    return next;
  }

  return reject('เอฟเฟกต์นี้ไม่ใช้ช่องของตัวเอง');
}

function handleChooseOpponentSlot(
  state: DvhState,
  playerId: string,
  slot: DvhDistrictIndex,
): DvhState {
  if (state.phase !== 'effect') reject('ไม่ได้อยู่ขั้นเลือกเป้าหมาย');
  if (state.pendingEffectPlayerId !== playerId) reject('ยังไม่ถึงตาคุณ');
  if (!state.pendingEffect || state.pendingEffect.kind !== 'reveal_opponent') {
    reject('เอฟเฟกต์นี้ไม่เปิดการ์ดคู่แข่ง');
  }
  if (!isDvhDistrictIndex(slot)) reject('ช่องไม่ถูกต้อง');

  const next = cloneState(state);
  const opp = seatOf(next, otherId(next, playerId));
  const card = opp.slots[slot]!;
  if (card.revealed) reject('การ์ดใบนี้เปิดอยู่แล้ว');
  opp.slots[slot] = { ...card, revealed: true };
  pushLog(
    next,
    `${seatOf(next, playerId).name} เปิดการ์ดคู่แข่งเขต ${slot + 1} (${dvhCardLabel(card)})`,
  );
  setMotion(next, next.lastEvent, [{ kind: 'reveal', playerId, district: slot }]);
  afterTargetedEffect(next);
  return next;
}

function handleChooseDistrict(
  state: DvhState,
  playerId: string,
  district: DvhDistrictIndex,
): DvhState {
  if (state.phase !== 'effect') reject('ไม่ได้อยู่ขั้นเลือกเป้าหมาย');
  if (state.pendingEffectPlayerId !== playerId) reject('ยังไม่ถึงตาคุณ');
  if (!state.pendingEffect || state.pendingEffect.kind !== 'swap_district') {
    reject('เอฟเฟกต์นี้ไม่สลับเขต');
  }
  if (!isDvhDistrictIndex(district)) reject('เขตไม่ถูกต้อง');

  const next = cloneState(state);
  const me = seatOf(next, playerId);
  const opp = seatOf(next, otherId(next, playerId));
  const myCard = me.slots[district]!;
  const oppCard = opp.slots[district]!;
  // Section 9: allowed even if opponent card is revealed; statuses kept.
  me.slots[district] = oppCard;
  opp.slots[district] = myCard;
  pushLog(
    next,
    `${me.name} ใช้ 6 สลับเขต ${district + 1}` +
      (oppCard.revealed || myCard.revealed ? ` (สถานะเปิด/ปิดตามเดิม)` : ''),
  );
  setMotion(next, next.lastEvent, [{ kind: 'swap', playerId, district }]);
  afterTargetedEffect(next);
  return next;
}

function handleChooseTrumpSwap(state: DvhState, playerId: string, color: DvhColor): DvhState {
  if (state.phase !== 'effect') reject('ไม่ได้อยู่ขั้นเลือกเป้าหมาย');
  if (state.pendingEffectPlayerId !== playerId) reject('ยังไม่ถึงตาคุณ');
  if (!state.pendingEffect || state.pendingEffect.kind !== 'swap_trump') {
    reject('เอฟเฟกต์นี้ไม่สลับทรัมป์');
  }
  if (!isDvhColor(color)) reject('สีไม่ถูกต้อง');

  const next = cloneState(state);
  const ranking = [...next.colorRanking] as DvhColor[];
  const trumpIdx = 0;
  const otherIdx = ranking.indexOf(color);
  if (otherIdx < 0) reject('ไม่พบสี');
  if (otherIdx === trumpIdx) reject('เลือกสีที่เป็นทรัมป์อยู่แล้วไม่ได้');

  const oldTrump = ranking[trumpIdx]!;
  ranking[trumpIdx] = color;
  ranking[otherIdx] = oldTrump;
  next.colorRanking = ranking as DvhState['colorRanking'];
  pushLog(
    next,
    `${seatOf(next, playerId).name} ใช้ 7 — ทรัมป์เป็น${DVH_COLOR_LABEL_TH[color]} (เดิม ${DVH_COLOR_LABEL_TH[oldTrump]})`,
  );
  setMotion(next, next.lastEvent, [{ kind: 'trump', playerId }]);
  afterTargetedEffect(next);
  return next;
}

function handleAckResolution(state: DvhState, playerId: string): DvhState {
  if (state.phase !== 'resolving') reject('ยังไม่จบรอบ');
  if (!state.seats[playerId]) reject('ไม่พบผู้เล่น');
  if (state.resolutionAcks.includes(playerId)) reject('ยืนยันไปแล้ว');

  const next = cloneState(state);
  next.resolutionAcks = [...next.resolutionAcks, playerId];
  pushLog(next, `${seatOf(next, playerId).name} พร้อมรอบถัดไป`);
  if (next.resolutionAcks.length >= 2) {
    startNewRound(next);
  }
  return next;
}

function onAction(state: DvhState, playerId: string, action: DvhAction): DvhState {
  if (state.phase === 'game_over') reject('เกมจบแล้ว');

  switch (action.type) {
    case 'draw':
      return handleDraw(state, playerId);
    case 'call_end':
      return handleCallEnd(state, playerId);
    case 'discard_drawn':
      return handleDiscardDrawn(state, playerId);
    case 'swap_drawn':
      return handleSwapDrawn(state, playerId, action.slot);
    case 'choose_own_slot':
      return handleChooseOwnSlot(state, playerId, action.slot);
    case 'choose_opponent_slot':
      return handleChooseOpponentSlot(state, playerId, action.slot);
    case 'choose_district':
      return handleChooseDistrict(state, playerId, action.district);
    case 'choose_trump_swap':
      return handleChooseTrumpSwap(state, playerId, action.color);
    case 'ack_resolution':
      return handleAckResolution(state, playerId);
    default: {
      const _exhaustive: never = action;
      void _exhaustive;
      return reject('action ไม่รู้จัก');
    }
  }
}

/** Opaque id for opponent face-down slots — never the real deck id (`color-value`). */
export function dvhHiddenSlotId(seatId: string, slot: DvhDistrictIndex): string {
  return `hidden-${seatId}-${slot}`;
}

function toViewCard(
  card: DvhCard,
  opts: { revealAll: boolean; isOwner: boolean; seatId: string; slot: DvhDistrictIndex },
): DvhViewCard {
  if (opts.revealAll || opts.isOwner || card.revealed) {
    return { ...card };
  }
  const hidden: DvhHiddenCard = {
    id: dvhHiddenSlotId(opts.seatId, opts.slot),
    revealed: false,
    hidden: true,
  };
  return hidden;
}

function toPublicSeat(seat: DvhSeat, viewerId: string, revealAll: boolean): DvhPublicSeat {
  const isOwner = seat.id === viewerId;
  return {
    id: seat.id,
    name: seat.name,
    role: seat.role,
    slots: [
      toViewCard(seat.slots[0]!, { revealAll, isOwner, seatId: seat.id, slot: 0 }),
      toViewCard(seat.slots[1]!, { revealAll, isOwner, seatId: seat.id, slot: 1 }),
      toViewCard(seat.slots[2]!, { revealAll, isOwner, seatId: seat.id, slot: 2 }),
      toViewCard(seat.slots[3]!, { revealAll, isOwner, seatId: seat.id, slot: 3 }),
      toViewCard(seat.slots[4]!, { revealAll, isOwner, seatId: seat.id, slot: 4 }),
    ],
  };
}

/** True when `cardId` is already public knowledge for this viewer (or is not a deck id). */
function isCardIdPublicToViewer(state: DvhState, viewerId: string, cardId: string): boolean {
  if (cardId.startsWith('hidden-')) return true;

  const revealAll = state.phase === 'resolving' || state.phase === 'game_over';
  if (revealAll) return true;

  for (const seatId of state.playerOrder) {
    const seat = state.seats[seatId]!;
    for (let slot = 0; slot < seat.slots.length; slot += 1) {
      const card = seat.slots[slot]!;
      if (card.id !== cardId) continue;
      if (seatId === viewerId || card.revealed) return true;
      return false;
    }
  }

  if (state.drawnCard?.id === cardId) {
    if (state.currentPlayerId === viewerId) return true;
    if (state.drawnCard.revealed) return true;
    return false;
  }

  if (state.discard.some((c) => c.id === cardId)) return true;
  if (state.revealedDeckTop && state.deck[0]?.id === cardId) return true;

  // Unknown / already-moved id: strip rather than leak.
  return false;
}

function sanitizeMotionForViewer(
  state: DvhState,
  viewerId: string,
  motion: DvhMotionEvent | null,
): DvhMotionEvent | null {
  if (!motion) return null;
  return {
    ...motion,
    moves: motion.moves.map((move) => {
      if (!move.cardId) return move;
      if (isCardIdPublicToViewer(state, viewerId, move.cardId)) return move;
      return {
        kind: move.kind,
        ...(move.playerId != null ? { playerId: move.playerId } : {}),
        ...(move.district != null ? { district: move.district } : {}),
      };
    }),
  };
}

export function awaitingDvhPlayerIds(state: DvhState): string[] {
  if (state.phase === 'game_over') return [];
  if (state.phase === 'resolving') {
    return state.playerOrder.filter((id) => !state.resolutionAcks.includes(id));
  }
  if (state.phase === 'effect' && state.pendingEffectPlayerId) {
    return [state.pendingEffectPlayerId];
  }
  if (state.phase === 'turn' || state.phase === 'drawn') {
    return [state.currentPlayerId];
  }
  return [];
}

function getPlayerView(state: DvhState, playerId: string): DvhPlayerView {
  const revealAll = state.phase === 'resolving' || state.phase === 'game_over';
  const mySeat = state.seats[playerId] ?? null;
  const awaiting = awaitingDvhPlayerIds(state);
  const canAct = awaiting.includes(playerId);

  const drawnForMe =
    state.drawnCard && state.currentPlayerId === playerId ? { ...state.drawnCard } : null;
  const drawnPublic = state.drawnCard && state.drawnCard.revealed ? { ...state.drawnCard } : null;

  const revealedDeckTopCard = state.revealedDeckTop && state.deck[0] ? { ...state.deck[0] } : null;

  return {
    phase: state.phase,
    round: state.round,
    maxRounds: DRACULA_VS_VAN_HELSING_MAX_ROUNDS,
    draculaHp: state.draculaHp,
    districts: structuredClone(state.districts),
    colorRanking: [...state.colorRanking] as DvhState['colorRanking'],
    trumpColor: dvhTrumpColor(state.colorRanking),
    discard: state.discard.map((c) => ({ ...c })),
    deckCount: state.deck.length,
    revealedDeckTopCard,
    seats: state.playerOrder.map((id) => toPublicSeat(state.seats[id]!, playerId, revealAll)),
    playerOrder: [...state.playerOrder] as [string, string],
    draculaId: state.draculaId,
    vanHelsingId: state.vanHelsingId,
    currentPlayerId: state.currentPlayerId,
    endCalled: state.endCalled,
    endCallerId: state.endCallerId,
    myId: playerId,
    myRole: mySeat?.role ?? null,
    canAct,
    awaitingPlayerIds: awaiting,
    drawnCard: drawnForMe,
    drawnCardPublic: drawnPublic,
    pendingEffect: state.pendingEffect ? structuredClone(state.pendingEffect) : null,
    pendingEffectPlayerId: state.pendingEffectPlayerId,
    canCallEnd:
      state.phase === 'turn' &&
      state.currentPlayerId === playerId &&
      !state.endCalled &&
      state.discard.length >= DRACULA_VS_VAN_HELSING_CALL_MIN_DISCARD,
    canDiscardDrawnAsEight:
      state.phase === 'drawn' &&
      state.currentPlayerId === playerId &&
      state.drawnCard != null &&
      (state.drawnCard.value !== 8 || canDiscardEight(state.discard.length)),
    resolution: state.resolution.map((e) => structuredClone(e)),
    resolutionAcks: [...state.resolutionAcks],
    log: state.log.map((e) => ({ ...e })),
    lastEvent: state.lastEvent,
    motion: sanitizeMotionForViewer(state, playerId, state.motion),
    result: state.result ? structuredClone(state.result) : null,
  };
}

function isGameOver(state: DvhState): GameResult | null {
  return state.phase === 'game_over' ? state.result : null;
}

function setup(players: Player[], options?: unknown): DvhState {
  return createDvhState(players, options);
}

export const draculaVsVanHelsingGame: GameDefinition<DvhState, DvhAction> = {
  id: DRACULA_VS_VAN_HELSING_ID,
  name: DRACULA_VS_VAN_HELSING_TITLE,
  description: `${DRACULA_VS_VAN_HELSING_TITLE_TH} — เกมไพ่ไม่สมมาตร 2 คน แดรกคูลา vs นักล่าวัมไพร์`,
  minPlayers: DRACULA_VS_VAN_HELSING_MIN_PLAYERS,
  maxPlayers: DRACULA_VS_VAN_HELSING_MAX_PLAYERS,
  thumbnail: GAME_THUMBNAIL_BY_ID[DRACULA_VS_VAN_HELSING_ID] || coverFallback,
  setup,
  onAction,
  getPlayerView,
  getAwaitingPlayerIds: awaitingDvhPlayerIds,
  isGameOver,
};

/** Expose resolve helpers for tests. */
export const __dvhTest = {
  resolveRound,
  startNewRound,
  applyDiscardEffect,
  canDiscardEight,
};
