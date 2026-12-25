import {
  CASTLE_COMBO_CASTLE_DEFS,
  CASTLE_COMBO_FACE_DOWN_GOLD,
  CASTLE_COMBO_FACE_DOWN_KEYS,
  CASTLE_COMBO_SHIELDS,
  CASTLE_COMBO_STARTING_GOLD,
  CASTLE_COMBO_STARTING_KEYS,
  CASTLE_COMBO_TURNS_PER_PLAYER,
  CASTLE_COMBO_VILLAGE_DEFS,
  allocateGoldToPurses,
  castleComboDefById,
  isValidCastleComboPlacement,
  rankCastleComboWinners,
  scoreCastleComboSeat,
  type CastleComboAbility,
  type CastleComboAction,
  type CastleComboCardDef,
  type CastleComboLocation,
  type CastleComboPlacedCard,
  type CastleComboPlayerSeat,
  type CastleComboShield,
  type CastleComboState,
  type Player,
} from 'shared';
import { GameActionRejectedError } from '../../game-action-rejected.js';

const reject = (message: string): never => {
  throw new GameActionRejectedError(message);
};

function assertCond(cond: unknown, message: string): asserts cond {
  if (!cond) reject(message);
}

function cloneState(state: CastleComboState): CastleComboState {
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

function emit(state: CastleComboState, message: string) {
  state.lastEvent = message;
  state.eventSeq += 1;
  state.motion = { seq: state.eventSeq, kind: 'event', message };
  state.history.push(message);
}

function seatById(state: CastleComboState, id: string): CastleComboPlayerSeat {
  const seat = state.players.find((p) => p.id === id);
  assertCond(seat, 'ไม่พบผู้เล่น');
  return seat!;
}

function currentSeat(state: CastleComboState): CastleComboPlayerSeat {
  return state.players[state.currentPlayerIndex]!;
}

function otherLocation(loc: CastleComboLocation): CastleComboLocation {
  return loc === 'castle' ? 'village' : 'castle';
}

function displayOf(state: CastleComboState, loc: CastleComboLocation): string[] {
  return loc === 'castle' ? state.castleDisplay : state.villageDisplay;
}

function setDisplay(state: CastleComboState, loc: CastleComboLocation, cards: string[]) {
  if (loc === 'castle') state.castleDisplay = cards;
  else state.villageDisplay = cards;
}

function deckOf(state: CastleComboState, loc: CastleComboLocation): string[] {
  return loc === 'castle' ? state.castleDeck : state.villageDeck;
}

function setDeck(state: CastleComboState, loc: CastleComboLocation, cards: string[]) {
  if (loc === 'castle') state.castleDeck = cards;
  else state.villageDeck = cards;
}

function discardOf(state: CastleComboState, loc: CastleComboLocation): string[] {
  return loc === 'castle' ? state.castleDiscard : state.villageDiscard;
}

function setDiscard(state: CastleComboState, loc: CastleComboLocation, cards: string[]) {
  if (loc === 'castle') state.castleDiscard = cards;
  else state.villageDiscard = cards;
}

function isRemoved(state: CastleComboState, loc: CastleComboLocation): boolean {
  return state.removedLocations.includes(loc);
}

function drawOne(state: CastleComboState, loc: CastleComboLocation): string | null {
  let deck = deckOf(state, loc);
  if (deck.length === 0) {
    const discard = discardOf(state, loc);
    if (discard.length === 0) return null;
    deck = shuffle(discard);
    setDiscard(state, loc, []);
    setDeck(state, loc, deck);
  }
  deck = deckOf(state, loc);
  const card = deck.shift();
  setDeck(state, loc, deck);
  return card ?? null;
}

function refillDisplay(state: CastleComboState, loc: CastleComboLocation) {
  if (isRemoved(state, loc)) {
    setDisplay(state, loc, []);
    return;
  }
  const display = [...displayOf(state, loc)];
  while (display.length < 3) {
    const card = drawOne(state, loc);
    if (!card) break;
    display.push(card);
  }
  if (display.length < 3) {
    // Empty Location edge case (rulebook p.9)
    setDiscard(state, loc, [...discardOf(state, loc), ...display]);
    setDisplay(state, loc, []);
    setDeck(state, loc, []);
    if (!state.removedLocations.includes(loc)) {
      state.removedLocations.push(loc);
    }
    const other = otherLocation(loc);
    if (!isRemoved(state, other)) {
      state.messengerAt = other;
      state.messengerLocked = true;
      emit(state, `สถานที่ ${loc} หมดแล้ว — Messenger ถูกล็อกที่ ${other}`);
    }
    return;
  }
  setDisplay(state, loc, display);
}

function refillBoth(state: CastleComboState) {
  refillDisplay(state, 'castle');
  refillDisplay(state, 'village');
}

function discountForPurchase(seat: CastleComboPlayerSeat, location: CastleComboLocation): number {
  let total = 0;
  for (const card of seat.tableau) {
    if (!card.faceUp) continue;
    const def = castleComboDefById(card.defId);
    if (!def.discount) continue;
    const applies =
      def.discount.appliesTo === 'any' || def.discount.appliesTo === location;
    if (applies) total += def.discount.amount;
  }
  return total;
}

function faceUpDefs(seat: CastleComboPlayerSeat): CastleComboCardDef[] {
  return seat.tableau.filter((c) => c.faceUp).map((c) => castleComboDefById(c.defId));
}

function countShieldsInSeat(seat: CastleComboPlayerSeat, shield: CastleComboShield): number {
  let n = 0;
  for (const def of faceUpDefs(seat)) {
    for (const s of def.shields) if (s === shield) n += 1;
  }
  return n;
}

function distinctShieldTypes(seat: CastleComboPlayerSeat): number {
  const set = new Set<CastleComboShield>();
  for (const def of faceUpDefs(seat)) for (const s of def.shields) set.add(s);
  return set.size;
}

function missingShieldTypes(seat: CastleComboPlayerSeat): number {
  const present = new Set<CastleComboShield>();
  for (const def of faceUpDefs(seat)) for (const s of def.shields) present.add(s);
  return CASTLE_COMBO_SHIELDS.filter((s) => !present.has(s)).length;
}

function bannerCount(seat: CastleComboPlayerSeat, banner: CastleComboLocation): number {
  return faceUpDefs(seat).filter((d) => d.location === banner).length;
}

function addPurseGold(seat: CastleComboPlayerSeat, instanceId: string, amount: number) {
  const card = seat.tableau.find((c) => c.instanceId === instanceId);
  if (!card || !card.faceUp) return;
  const def = castleComboDefById(card.defId);
  if (def.purseCapacity == null) return;
  card.purseGold = Math.min(def.purseCapacity, card.purseGold + amount);
}

function placeGoldOnEachPurse(seat: CastleComboPlayerSeat, amount: number) {
  for (const card of seat.tableau) {
    if (!card.faceUp) continue;
    const def = castleComboDefById(card.defId);
    if (def.purseCapacity == null) continue;
    card.purseGold = Math.min(def.purseCapacity, card.purseGold + amount);
  }
}

function fillPursesToCapacity(seat: CastleComboPlayerSeat, maxPurses?: number) {
  const purseCards = seat.tableau.filter((c) => {
    if (!c.faceUp) return false;
    const def = castleComboDefById(c.defId);
    return def.purseCapacity != null && c.purseGold < def.purseCapacity;
  });
  const targets = maxPurses != null ? purseCards.slice(0, maxPurses) : purseCards;
  for (const card of targets) {
    const def = castleComboDefById(card.defId);
    card.purseGold = def.purseCapacity!;
  }
}

function neighborsOf(state: CastleComboState, playerId: string): CastleComboPlayerSeat[] {
  const idx = state.players.findIndex((p) => p.id === playerId);
  assertCond(idx >= 0, 'ไม่พบผู้เล่น');
  const n = state.players.length;
  if (n === 2) {
    return [state.players[(idx + 1) % n]!];
  }
  const left = state.players[(idx - 1 + n) % n]!;
  const right = state.players[(idx + 1) % n]!;
  return [left, right];
}

function resolveGainAmount(
  ability: CastleComboAbility,
  seat: CastleComboPlayerSeat,
  neighborSeat?: CastleComboPlayerSeat,
): { gold: number; keys: number } {
  const target = ability.scope === 'oneNeighborTableau' && neighborSeat ? neighborSeat : seat;
  const resource = ability.resource ?? 'gold';
  const amount = ability.amount ?? 0;
  let units = 1;

  if (ability.effects && Array.isArray(ability.effects)) {
    let gold = 0;
    let keys = 0;
    for (const effect of ability.effects) {
      const scopeSeat =
        (effect.scope === 'oneNeighborTableau' || ability.scope === 'oneNeighborTableau') &&
        neighborSeat
          ? neighborSeat
          : seat;
      let u = 1;
      switch (effect.per) {
        case 'shield':
          u = countShieldsInSeat(scopeSeat, effect.shield as CastleComboShield);
          break;
        case 'banner':
          u = bannerCount(scopeSeat, (effect.banner ?? ability.banner) as CastleComboLocation);
          break;
        case 'differentShieldType':
          u = distinctShieldTypes(scopeSeat);
          break;
        case 'missingShieldType':
          u = missingShieldTypes(scopeSeat);
          break;
        case 'emptySpace':
          u = Math.max(0, 9 - scopeSeat.tableau.length);
          break;
        case 'occupiedSpace':
          u = scopeSeat.tableau.length;
          break;
        case 'cardWithExactlyOneShield':
          u = faceUpDefs(scopeSeat).filter((d) => d.shields.length === 1).length;
          break;
        case 'cardWithTwoShields':
          u = faceUpDefs(scopeSeat).filter((d) => d.shields.length === 2).length;
          break;
        case 'cardWithDiscount':
          u = faceUpDefs(scopeSeat).filter((d) => d.discount != null).length;
          break;
        case 'cardWithPrintedCost':
          u = faceUpDefs(scopeSeat).filter((d) => d.printedCost === effect.printedCost).length;
          break;
        case 'cardWithPurse':
          u = faceUpDefs(scopeSeat).filter((d) => d.purseCapacity != null).length;
          break;
        default:
          u = 1;
      }
      const gained = (effect.amount ?? 0) * u;
      if (effect.resource === 'key') keys += gained;
      else gold += gained;
    }
    return { gold, keys };
  }

  switch (ability.per) {
    case 'shield':
      units = countShieldsInSeat(target, ability.shield as CastleComboShield);
      break;
    case 'banner':
      units = bannerCount(target, ability.banner as CastleComboLocation);
      break;
    case 'differentShieldType':
      units = distinctShieldTypes(target);
      break;
    case 'missingShieldType':
      units = missingShieldTypes(target);
      break;
    case 'emptySpace':
      units = Math.max(0, 9 - target.tableau.length);
      break;
    case 'occupiedSpace':
      units = target.tableau.length;
      break;
    case 'cardWithExactlyOneShield':
      units = faceUpDefs(target).filter((d) => d.shields.length === 1).length;
      break;
    case 'cardWithTwoShields':
      units = faceUpDefs(target).filter((d) => d.shields.length === 2).length;
      break;
    case 'cardWithDiscount':
      units = faceUpDefs(target).filter((d) => d.discount != null).length;
      break;
    case 'cardWithPrintedCost':
      units = faceUpDefs(target).filter((d) => d.printedCost === ability.printedCost).length;
      break;
    case 'cardWithPurse':
      units = faceUpDefs(target).filter((d) => d.purseCapacity != null).length;
      break;
    default:
      units = ability.per ? units : 1;
  }

  const gained = amount * units;
  return resource === 'key' ? { gold: 0, keys: gained } : { gold: gained, keys: 0 };
}

function applyResolvedAbility(
  state: CastleComboState,
  seat: CastleComboPlayerSeat,
  ability: CastleComboAbility,
  neighborSeat?: CastleComboPlayerSeat,
) {
  switch (ability.type) {
    case 'gain': {
      const { gold, keys } = resolveGainAmount(ability, seat, neighborSeat);
      seat.gold += gold;
      seat.keys += keys;
      if (typeof ability.opponentsGainKey === 'number') {
        for (const p of state.players) {
          if (p.id !== seat.id) p.keys += ability.opponentsGainKey;
        }
      }
      if (typeof ability.opponentsGainGold === 'number') {
        for (const p of state.players) {
          if (p.id !== seat.id) p.gold += ability.opponentsGainGold;
        }
      }
      break;
    }
    case 'placeGoldOnEachPurse': {
      placeGoldOnEachPurse(seat, ability.amount ?? 0);
      if (typeof ability.opponentsGainGold === 'number') {
        for (const p of state.players) {
          if (p.id !== seat.id) p.gold += ability.opponentsGainGold;
        }
      }
      break;
    }
    case 'fillPursesToCapacity': {
      fillPursesToCapacity(seat, ability.maxPurses);
      break;
    }
    case 'opponentsGain': {
      for (const p of state.players) {
        if (p.id === seat.id) continue;
        if (ability.resource === 'key') p.keys += ability.amount ?? 0;
        else p.gold += ability.amount ?? 0;
      }
      break;
    }
    case 'allPlayersGain': {
      for (const p of state.players) {
        if (ability.resource === 'key') p.keys += ability.amount ?? 0;
        else p.gold += ability.amount ?? 0;
      }
      break;
    }
    default:
      reject(`ความสามารถยังไม่รองรับ: ${ability.type}`);
  }
}

function abilityNeedsNeighbor(ability: CastleComboAbility): boolean {
  if (ability.scope === 'oneNeighborTableau') return true;
  if (ability.effects?.some((e) => e.scope === 'oneNeighborTableau')) return true;
  if (ability.type === 'choice' && ability.options) {
    return ability.options.some(abilityNeedsNeighbor);
  }
  return false;
}

function beginAbilityOrFinish(
  state: CastleComboState,
  seat: CastleComboPlayerSeat,
  def: CastleComboCardDef,
  instanceId: string,
) {
  const ability = def.ability;
  if (!ability) {
    finishTurnCleanup(state, def, true);
    return;
  }

  if (ability.type === 'choice' && ability.options) {
    state.phase = 'ability';
    state.turnStep = 'resolve_ability';
    state.pendingAbility = {
      kind: 'choice',
      playerId: seat.id,
      cardInstanceId: instanceId,
      defId: def.id,
      options: ability.options,
    };
    emit(state, `${seat.name} ต้องเลือกความสามารถของ ${def.nameTh}`);
    return;
  }

  if (
    ability.type === 'discardFaceUpCastleCharacter' ||
    ability.type === 'discardFaceUpVillageCharacter'
  ) {
    const loc: CastleComboLocation =
      ability.type === 'discardFaceUpCastleCharacter' ? 'castle' : 'village';
    if (isRemoved(state, loc) || displayOf(state, loc).length === 0) {
      emit(state, `${def.nameTh}: ไม่มีใบในแถว ${loc} ให้ทิ้ง`);
      finishTurnCleanup(state, def, true);
      return;
    }
    state.phase = 'ability';
    state.turnStep = 'resolve_ability';
    state.pendingAbility = {
      kind: 'discard_display',
      playerId: seat.id,
      cardInstanceId: instanceId,
      defId: def.id,
      location: loc,
      gainGoldEqualToPrintedCost: ability.gainGoldEqualToPrintedCost === true,
      gainKeysEqualToPrintedCost: ability.gainKeysEqualToPrintedCost === true,
    };
    emit(state, `${seat.name} เลือกใบจากแถว ${loc} เพื่อทิ้ง`);
    return;
  }

  if (abilityNeedsNeighbor(ability)) {
    const neigh = neighborsOf(state, seat.id);
    if (neigh.length === 1) {
      applyResolvedAbility(state, seat, ability, neigh[0]);
      finishTurnCleanup(state, def, true);
      return;
    }
    state.phase = 'ability';
    state.turnStep = 'resolve_ability';
    state.pendingAbility = {
      kind: 'neighbor',
      playerId: seat.id,
      cardInstanceId: instanceId,
      defId: def.id,
      ability,
    };
    emit(state, `${seat.name} เลือกเพื่อนบ้านซ้ายหรือขวา`);
    return;
  }

  applyResolvedAbility(state, seat, ability);
  finishTurnCleanup(state, def, true);
}

function finishTurnCleanup(
  state: CastleComboState,
  recruitedDef: CastleComboCardDef | null,
  faceUp: boolean,
) {
  state.pendingAbility = null;
  state.pendingRecruit = null;
  state.phase = 'turn';
  state.turnStep = 'cleanup';

  // Step 4: messenger move
  if (faceUp && recruitedDef?.messengerIcon && !state.messengerLocked) {
    if (!isRemoved(state, recruitedDef.messengerIcon)) {
      state.messengerAt = recruitedDef.messengerIcon;
    }
  }

  refillBoth(state);

  const seat = currentSeat(state);
  seat.turnsCompleted += 1;

  if (state.players.every((p) => p.turnsCompleted >= CASTLE_COMBO_TURNS_PER_PLAYER)) {
    endGame(state);
    return;
  }

  // Advance turn
  state.currentPlayerIndex = (state.currentPlayerIndex + 1) % state.players.length;
  state.keySpentThisTurn = false;
  state.turnStep = 'key_or_recruit';
  emit(state, `ตาของ ${currentSeat(state).name}`);
}

function endGame(state: CastleComboState) {
  // Auto-allocate leftover gold to purses for scoring
  for (const seat of state.players) {
    const { tableau, leftoverGold } = allocateGoldToPurses(seat);
    seat.tableau = tableau;
    seat.gold = leftoverGold;
  }

  const scores = state.players.map((p) => scoreCastleComboSeat(p));
  // scoreCastleComboSeat allocates again — sync leftover into seat.gold already set
  for (const s of scores) {
    const seat = seatById(state, s.playerId);
    seat.gold = s.leftoverGold;
  }

  const winners = rankCastleComboWinners(scores);
  state.scores = scores;
  state.winners = winners;
  state.phase = 'game_over';
  state.turnStep = 'cleanup';
  state.result = {
    winners,
    reason:
      winners.length > 1
        ? 'เสมอกัน — คะแนนและทองเหลือเท่ากัน'
        : `${scores.find((s) => s.playerId === winners[0])?.name ?? ''} ชนะ!`,
  };
  emit(state, `จบเกม — ${state.result.reason}`);
}

let instanceSeq = 0;
function nextInstanceId(defId: string): string {
  instanceSeq += 1;
  return `${defId}#${instanceSeq}`;
}

export function createCastleComboState(players: Player[]): CastleComboState {
  assertCond(
    players.length >= 2 && players.length <= 5,
    'Castle Combo รองรับ 2–5 ผู้เล่น',
  );

  const castleDeck = shuffle(CASTLE_COMBO_CASTLE_DEFS.map((d) => d.id));
  const villageDeck = shuffle(CASTLE_COMBO_VILLAGE_DEFS.map((d) => d.id));
  const castleDisplay = castleDeck.splice(0, 3);
  const villageDisplay = villageDeck.splice(0, 3);

  const seats: CastleComboPlayerSeat[] = players.map((p) => ({
    id: p.id,
    name: p.name,
    gold: CASTLE_COMBO_STARTING_GOLD,
    keys: CASTLE_COMBO_STARTING_KEYS,
    tableau: [],
    turnsCompleted: 0,
  }));

  const state: CastleComboState = {
    phase: 'turn',
    turnStep: 'key_or_recruit',
    players: seats,
    currentPlayerIndex: Math.floor(Math.random() * seats.length),
    keySpentThisTurn: false,
    messengerAt: 'village',
    messengerLocked: false,
    castleDeck,
    villageDeck,
    castleDisplay,
    villageDisplay,
    castleDiscard: [],
    villageDiscard: [],
    removedLocations: [],
    pendingAbility: null,
    pendingRecruit: null,
    scores: null,
    winners: [],
    result: null,
    lastEvent: 'เริ่มเกม Castle Combo',
    eventSeq: 1,
    motion: null,
    history: ['เริ่มเกม Castle Combo'],
  };
  emit(state, `ตาของ ${currentSeat(state).name}`);
  return state;
}

export function applyCastleComboAction(
  prev: CastleComboState,
  playerId: string,
  action: CastleComboAction,
): CastleComboState {
  const state = cloneState(prev);

  if (state.phase === 'game_over') reject('เกมจบแล้ว');

  if (state.phase === 'end_gold_alloc') {
    assertCond(action.type === 'confirm_end_gold_alloc', 'รอการยืนยันจัดทองใส่กระเป๋า');
    // Auto path already scores in endGame; treat confirm as no-op if somehow here
    return state;
  }

  if (state.pendingAbility) {
    assertCond(state.pendingAbility.playerId === playerId, 'ยังไม่ถึงตาคุณ');
    return resolvePendingAbility(state, playerId, action);
  }

  const seat = currentSeat(state);
  assertCond(seat.id === playerId, 'ยังไม่ถึงตาคุณ');

  switch (action.type) {
    case 'spend_key':
      return spendKey(state, action.mode);
    case 'skip_key':
      // Optional — no state change beyond allowing recruit (already allowed)
      emit(state, `${seat.name} ไม่ใช้กุญแจ`);
      return state;
    case 'recruit':
      return recruit(state, action);
    default:
      reject('แอ็กชันไม่ถูกต้องในขั้นนี้');
  }
}

function spendKey(
  state: CastleComboState,
  mode: 'move_messenger' | 'refresh_display',
): CastleComboState {
  assertCond(state.turnStep === 'key_or_recruit', 'ใช้กุญแจได้เฉพาะต้นเทิร์น');
  assertCond(!state.keySpentThisTurn, 'ใช้กุญแจได้เทิร์นละ 1 ครั้ง');
  const seat = currentSeat(state);
  assertCond(seat.keys >= 1, 'กุญแจไม่พอ');

  seat.keys -= 1;
  state.keySpentThisTurn = true;

  if (mode === 'move_messenger') {
    assertCond(!state.messengerLocked, 'Messenger ถูกล็อกแล้ว — ย้ายไม่ได้');
    const next = otherLocation(state.messengerAt);
    assertCond(!isRemoved(state, next), 'สถานที่นั้นถูกลบแล้ว');
    state.messengerAt = next;
    emit(state, `${seat.name} ย้าย Messenger ไป ${next}`);
    return state;
  }

  // refresh_display
  const loc = state.messengerAt;
  assertCond(!isRemoved(state, loc), 'สถานที่นี้ถูกลบแล้ว');
  const display = displayOf(state, loc);
  setDiscard(state, loc, [...discardOf(state, loc), ...display]);
  setDisplay(state, loc, []);
  refillDisplay(state, loc);
  emit(state, `${seat.name} รีเฟรชแถว ${loc}`);
  return state;
}

function recruit(
  state: CastleComboState,
  action: Extract<CastleComboAction, { type: 'recruit' }>,
): CastleComboState {
  assertCond(
    state.turnStep === 'key_or_recruit' || state.turnStep === 'place_card',
    'รับใบไม่ได้ในขั้นนี้',
  );
  assertCond(!state.pendingAbility, 'ต้องแก้ความสามารถก่อน');

  const seat = currentSeat(state);
  const loc = state.messengerAt;
  assertCond(!isRemoved(state, loc), 'ไม่มีแถวให้รับใบ');

  const display = displayOf(state, loc);
  assertCond(
    action.displayIndex >= 0 && action.displayIndex < display.length,
    'เลือกใบไม่ถูกต้อง',
  );
  const defId = display[action.displayIndex]!;
  const def = castleComboDefById(defId);

  const occupied = seat.tableau.map((c) => ({ x: c.x, y: c.y }));
  assertCond(
    isValidCastleComboPlacement(occupied, { x: action.x, y: action.y }),
    'วางใบไม่ถูกต้อง (ต้องติดขอบและอยู่ในกรอบ 3×3)',
  );

  let paid = 0;
  if (action.faceUp) {
    const discount = discountForPurchase(seat, def.location);
    paid = Math.max(0, def.printedCost - discount);
    assertCond(seat.gold >= paid, `ทองไม่พอ (ต้องจ่าย ${paid})`);
    seat.gold -= paid;
  } else {
    seat.gold += CASTLE_COMBO_FACE_DOWN_GOLD;
    seat.keys += CASTLE_COMBO_FACE_DOWN_KEYS;
  }

  // Remove from display
  const nextDisplay = [...display];
  nextDisplay.splice(action.displayIndex, 1);
  setDisplay(state, loc, nextDisplay);

  const placed: CastleComboPlacedCard = {
    instanceId: nextInstanceId(defId),
    defId,
    faceUp: action.faceUp,
    x: action.x,
    y: action.y,
    purseGold: 0,
  };
  seat.tableau.push(placed);

  emit(
    state,
    action.faceUp
      ? `${seat.name} รับ ${def.nameTh} (จ่าย ${paid} ทอง)`
      : `${seat.name} คว่ำหน้าใบ (+${CASTLE_COMBO_FACE_DOWN_GOLD} ทอง +${CASTLE_COMBO_FACE_DOWN_KEYS} กุญแจ)`,
  );

  if (action.faceUp) {
    beginAbilityOrFinish(state, seat, def, placed.instanceId);
  } else {
    finishTurnCleanup(state, def, false);
  }
  return state;
}

function resolvePendingAbility(
  state: CastleComboState,
  playerId: string,
  action: CastleComboAction,
): CastleComboState {
  const pending = state.pendingAbility!;
  const seat = seatById(state, playerId);
  const def = castleComboDefById(pending.defId);

  if (pending.kind === 'choice') {
    assertCond(action.type === 'choose_ability_option', 'ต้องเลือกตัวเลือกความสามารถ');
    const opt = pending.options[action.optionIndex];
    assertCond(opt, 'ตัวเลือกไม่ถูกต้อง');
    state.pendingAbility = null;

    if (opt!.type === 'discardFaceUpCastleCharacter' || opt!.type === 'discardFaceUpVillageCharacter') {
      // Re-enter discard flow
      const loc: CastleComboLocation =
        opt!.type === 'discardFaceUpCastleCharacter' ? 'castle' : 'village';
      state.pendingAbility = {
        kind: 'discard_display',
        playerId,
        cardInstanceId: pending.cardInstanceId,
        defId: pending.defId,
        location: loc,
        gainGoldEqualToPrintedCost: opt!.gainGoldEqualToPrintedCost === true,
        gainKeysEqualToPrintedCost: opt!.gainKeysEqualToPrintedCost === true,
      };
      return state;
    }

    if (abilityNeedsNeighbor(opt!)) {
      const neigh = neighborsOf(state, playerId);
      if (neigh.length === 1) {
        applyResolvedAbility(state, seat, opt!, neigh[0]);
        finishTurnCleanup(state, def, true);
        return state;
      }
      state.pendingAbility = {
        kind: 'neighbor',
        playerId,
        cardInstanceId: pending.cardInstanceId,
        defId: pending.defId,
        ability: opt!,
      };
      return state;
    }

    applyResolvedAbility(state, seat, opt!);
    finishTurnCleanup(state, def, true);
    return state;
  }

  if (pending.kind === 'neighbor') {
    assertCond(action.type === 'choose_neighbor', 'ต้องเลือกเพื่อนบ้าน');
    const neigh = neighborsOf(state, playerId).find((n) => n.id === action.neighborId);
    assertCond(neigh, 'เพื่อนบ้านไม่ถูกต้อง');
    applyResolvedAbility(state, seat, pending.ability, neigh);
    finishTurnCleanup(state, def, true);
    return state;
  }

  if (pending.kind === 'discard_display') {
    assertCond(action.type === 'choose_display_discard', 'ต้องเลือกใบจากแถวเพื่อทิ้ง');
    const display = displayOf(state, pending.location);
    assertCond(
      action.displayIndex >= 0 && action.displayIndex < display.length,
      'เลือกใบไม่ถูกต้อง',
    );
    const discardedId = display[action.displayIndex]!;
    const discardedDef = castleComboDefById(discardedId);
    const next = [...display];
    next.splice(action.displayIndex, 1);
    setDisplay(state, pending.location, next);
    setDiscard(state, pending.location, [...discardOf(state, pending.location), discardedId]);

    if (pending.gainGoldEqualToPrintedCost) seat.gold += discardedDef.printedCost;
    if (pending.gainKeysEqualToPrintedCost) seat.keys += discardedDef.printedCost;

    emit(
      state,
      `${seat.name} ทิ้ง ${discardedDef.nameTh} (+${discardedDef.printedCost} ${pending.gainKeysEqualToPrintedCost ? 'กุญแจ' : 'ทอง'})`,
    );
    finishTurnCleanup(state, def, true);
    return state;
  }

  reject('สถานะความสามารถไม่ถูกต้อง');
}

/** Test helper: expose purse add */
export const __test = { addPurseGold, placeGoldOnEachPurse, discountForPurchase };
