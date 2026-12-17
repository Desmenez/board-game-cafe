import {
  GAME_THUMBNAIL_BY_ID,
  SPOTS_DICE_TOTAL,
  SPOTS_DOG_BY_ID,
  SPOTS_DOGS,
  SPOTS_ID,
  SPOTS_MAX_DOGS,
  SPOTS_MAX_PLAYERS,
  SPOTS_MIN_PLAYERS,
  SPOTS_STARTER_TRICK_IDS,
  SPOTS_STARTING_DOGS,
  SPOTS_STARTING_TREATS,
  SPOTS_TREAT_TOTAL,
  createEmptySpotsTurn,
  getSpotsDog,
  getSpotsTrick,
  spotsAllGreyComplete,
  spotsDogComplete,
  spotsHasCompleteGrey,
  spotsIsBust,
  spotsPawprintsOnGrey,
  spotsScoredCount,
  spotsYardTotal,
  type GameDefinition,
  type GameResult,
  type Player,
  type SpotsAction,
  type SpotsDieValue,
  type SpotsDogInstance,
  type SpotsPendingDie,
  type SpotsPlayer,
  type SpotsPlayerView,
  type SpotsPublicPlayer,
  type SpotsState,
  type SpotsTrickTile,
  type SpotsTurnState,
} from 'shared';
import { GameActionRejectedError } from '../../game-action-rejected.js';

const reject = (message: string): never => {
  throw new GameActionRejectedError(message);
};

function assertCurrentPlayer(state: SpotsState, playerId: string): void {
  if (state.currentPlayerId !== playerId) reject('ยังไม่ถึงตาคุณ');
}

function nextInstanceId(state: SpotsState, prefix: string): string {
  state.nextInstanceSeq += 1;
  return `${prefix}-${state.nextInstanceSeq}`;
}

function cloneState(state: SpotsState): SpotsState {
  return structuredClone(state);
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}

function rollDie(): SpotsDieValue {
  return (Math.floor(Math.random() * 6) + 1) as SpotsDieValue;
}

function rollDice(count: number): SpotsDieValue[] {
  return Array.from({ length: count }, () => rollDie());
}

function playerOf(state: SpotsState, playerId: string): SpotsPlayer {
  const player = state.players[playerId];
  if (!player) return reject('ไม่พบผู้เล่น');
  return player;
}

function makeDogInstance(state: SpotsState, dogId: string): SpotsDogInstance {
  const def = getSpotsDog(dogId);
  return {
    instanceId: nextInstanceId(state, 'dog'),
    dogId,
    scored: false,
    placedDice: def.spots.map(() => null),
  };
}

function drawDog(state: SpotsState, player: SpotsPlayer): boolean {
  if (player.dogs.length >= SPOTS_MAX_DOGS) return false;
  const nextId = state.dogDeck.shift();
  if (!nextId) return false;
  player.dogs.push(makeDogInstance(state, nextId));
  return true;
}

function takeTreats(state: SpotsState, player: SpotsPlayer, amount: number): number {
  const take = Math.min(amount, state.treatSupply);
  state.treatSupply -= take;
  player.treats += take;
  return take;
}

function returnTreat(state: SpotsState, player: SpotsPlayer): boolean {
  if (player.treats <= 0) return false;
  player.treats -= 1;
  state.treatSupply += 1;
  return true;
}

function takeDiceFromSupply(state: SpotsState, count: number): number {
  const take = Math.min(count, state.diceSupply);
  state.diceSupply -= take;
  return take;
}

function returnDiceToSupply(state: SpotsState, count: number): void {
  state.diceSupply += count;
}

function discardPlayerDice(state: SpotsState, player: SpotsPlayer): void {
  let returned = player.yard.length;
  player.yard = [];
  for (const dog of player.dogs) {
    if (dog.scored) continue;
    for (let i = 0; i < dog.placedDice.length; i += 1) {
      if (dog.placedDice[i] != null) {
        dog.placedDice[i] = null;
        returned += 1;
      }
    }
  }
  returnDiceToSupply(state, returned);
}

function bustPlayer(state: SpotsState, player: SpotsPlayer): void {
  discardPlayerDice(state, player);
}

function bustEveryone(state: SpotsState): void {
  for (const id of state.playerOrder) {
    const p = state.players[id];
    if (p) bustPlayer(state, p);
  }
}

function faceUpTrickCount(state: SpotsState): number {
  return state.tricks.filter((t) => t.faceUp).length;
}

function maybeResetTricks(state: SpotsState): void {
  if (faceUpTrickCount(state) !== 1) return;
  const only = state.tricks.find((t) => t.faceUp);
  if (!only) return;
  if (state.treatSupply > 0) {
    state.treatSupply -= 1;
    only.treats += 1;
  }
  for (const tile of state.tricks) {
    tile.faceUp = true;
  }
  state.lastEvent = `รีเซ็ตทริก — วางขนมบน ${getSpotsTrick(only.trickId).name}`;
}

function beginTurn(state: SpotsState): void {
  if (state.diceSupply === 0) {
    bustEveryone(state);
    state.lastEvent = 'ลูกเต๋าหมด — ทุกคนบัสพร้อมกัน';
  }
  maybeResetTricks(state);
  state.turn = createEmptySpotsTurn();
}

function advanceToNextPlayer(state: SpotsState): void {
  if (state.phase === 'game_over') return;
  const idx = state.playerOrder.indexOf(state.currentPlayerId);
  const next = state.playerOrder[(idx + 1) % state.playerOrder.length];
  if (!next) return;
  state.currentPlayerId = next;
  beginTurn(state);
}

function endCurrentTurn(state: SpotsState, event?: string): void {
  if (event) state.lastEvent = event;
  state.turn = createEmptySpotsTurn();
  if (state.phase === 'game_over') return;
  advanceToNextPlayer(state);
}

function checkWin(state: SpotsState, player: SpotsPlayer): boolean {
  if (spotsScoredCount(player.dogs) < SPOTS_MAX_DOGS) return false;
  state.phase = 'game_over';
  state.result = {
    winners: [player.id],
    reason: `${player.name} มีหมา scored ครบ 6 ใบ!`,
  };
  state.turn = createEmptySpotsTurn();
  state.lastEvent = state.result.reason;
  return true;
}

function scoreCompletedDogs(state: SpotsState, player: SpotsPlayer): number {
  const completed = player.dogs.filter((d) => spotsDogComplete(d));
  if (completed.length === 0) return 0;

  let returned = 0;
  for (const dog of completed) {
    for (let i = 0; i < dog.placedDice.length; i += 1) {
      if (dog.placedDice[i] != null) {
        dog.placedDice[i] = null;
        returned += 1;
      }
    }
    dog.scored = true;
  }
  returnDiceToSupply(state, returned);

  const scored = completed.length;
  for (let i = 0; i < scored; i += 1) {
    if (player.dogs.length >= SPOTS_MAX_DOGS) break;
    drawDog(state, player);
  }
  return scored;
}

function tryFastScore(state: SpotsState, player: SpotsPlayer): boolean {
  if (!spotsAllGreyComplete(player.dogs)) return false;
  const n = scoreCompletedDogs(state, player);
  if (n > 0) {
    state.lastEvent = `${player.name} Fast Score! scored ${n} หมา`;
  }
  return checkWin(state, player);
}

function pendingFromValues(values: SpotsDieValue[]): SpotsPendingDie[] {
  return values.map((value, index) => ({ index, value, resolved: false }));
}

function unresolvedPending(turn: SpotsTurnState): SpotsPendingDie[] {
  return turn.pending.filter((d) => !d.resolved);
}

function enterPlacing(
  state: SpotsState,
  trickId: string,
  stepIndex: number,
  values: SpotsDieValue[],
  options?: { allowReroll?: boolean },
): void {
  const allowReroll = options?.allowReroll ?? true;
  state.turn = {
    mode: 'placing',
    trickId,
    stepIndex,
    pending: pendingFromValues(values),
    canReroll: allowReroll && values.length > 0,
    optionalCount: 0,
    fetchRoll: [],
  };
  if (values.length === 0) {
    // Nothing to place — continue the trick immediately.
    afterPlacementComplete(state);
  }
}

function afterPlacementComplete(state: SpotsState): void {
  if (state.phase === 'game_over') return;
  const player = playerOf(state, state.currentPlayerId);
  const { trickId, stepIndex } = state.turn;
  if (!trickId) {
    endCurrentTurn(state);
    return;
  }

  if (spotsIsBust(player.yard)) {
    bustPlayer(state, player);
    endCurrentTurn(state, `${player.name} บัส! ทิ้งลูกเต๋าทั้งหมด`);
    return;
  }

  if (tryFastScore(state, player)) return;

  continueTrick(state, trickId, stepIndex + 1);
}

function continueTrick(state: SpotsState, trickId: string, stepIndex: number): void {
  if (state.phase === 'game_over') return;
  const trick = getSpotsTrick(trickId);
  const step = trick.steps[stepIndex];
  if (!step) {
    endCurrentTurn(state, `${playerOf(state, state.currentPlayerId).name} ทำ ${trick.name} เสร็จ`);
    return;
  }

  const player = playerOf(state, state.currentPlayerId);
  state.turn.trickId = trickId;
  state.turn.stepIndex = stepIndex;

  switch (step.kind) {
    case 'howl-draw': {
      if (player.dogs.length < SPOTS_MAX_DOGS) {
        const ok = drawDog(state, player);
        state.lastEvent = ok
          ? `${player.name} Howl — จั่วหมาใหม่`
          : `${player.name} Howl — เด็คหมด`;
      } else {
        state.lastEvent = `${player.name} Howl — มีหมาครบ 6 แล้ว ข้ามจั่ว`;
      }
      continueTrick(state, trickId, stepIndex + 1);
      return;
    }
    case 'beg': {
      const paws = spotsPawprintsOnGrey(player.dogs, SPOTS_DOG_BY_ID);
      const got = takeTreats(state, player, 1 + paws);
      state.lastEvent = `${player.name} Beg — ได้ขนม ${got}`;
      endCurrentTurn(state);
      return;
    }
    case 'roll': {
      const want = step.count ?? 1;
      const got = takeDiceFromSupply(state, want);
      const values = rollDice(got);
      state.lastEvent = `${player.name} ทอย ${got} ลูก`;
      enterPlacing(state, trickId, stepIndex, values);
      return;
    }
    case 'may-roll': {
      state.turn = {
        mode: 'may-roll',
        trickId,
        stepIndex,
        pending: [],
        canReroll: false,
        optionalCount: step.count ?? 1,
        fetchRoll: [],
      };
      return;
    }
    case 'may-repeat-roll': {
      state.turn = {
        mode: 'may-repeat',
        trickId,
        stepIndex,
        pending: [],
        canReroll: false,
        optionalCount: step.count ?? 1,
        fetchRoll: [],
      };
      return;
    }
    case 'roll-over': {
      if (player.yard.length === 0) {
        state.lastEvent = `${player.name} Roll Over — ไม่มีลูกเต๋าฝัง ข้าม`;
        continueTrick(state, trickId, stepIndex + 1);
        return;
      }
      const values = player.yard.map(() => rollDie());
      // Dice stay "out" of yard until re-placed/buried; temporarily clear yard
      // without returning to supply (same physical dice).
      player.yard = [];
      state.lastEvent = `${player.name} Roll Over — ทอยลูกเต๋าในลานใหม่`;
      enterPlacing(state, trickId, stepIndex, values);
      return;
    }
    case 'fetch': {
      const want = step.count ?? 8;
      const got = takeDiceFromSupply(state, want);
      const values = rollDice(got);
      state.turn = {
        mode: 'fetch-choose',
        trickId,
        stepIndex,
        pending: [],
        canReroll: values.length > 0,
        optionalCount: 0,
        fetchRoll: values,
      };
      state.lastEvent = `${player.name} Fetch — ทอยได้ ${got} ลูก เลือกเลข`;
      if (values.length === 0) {
        endCurrentTurn(state, `${player.name} Fetch — ไม่มีลูกเต๋า`);
      }
      return;
    }
    case 'unimplemented':
      state.lastEvent = `ทริก ${trick.name} ยังไม่รองรับใน v1`;
      endCurrentTurn(state);
      return;
    default:
      endCurrentTurn(state);
  }
}

function startTrick(state: SpotsState, player: SpotsPlayer, trickId: string): void {
  const tile = state.tricks.find((t) => t.trickId === trickId);
  if (!tile) return reject('ไม่พบทริก');
  if (!tile.faceUp) return reject('ทริกนี้หงายคว่ำอยู่');

  if (tile.treats > 0) {
    player.treats += tile.treats;
    state.lastEvent = `${player.name} เก็บขนม ${tile.treats} จากทริก`;
    tile.treats = 0;
  }

  tile.faceUp = false;
  const trick = getSpotsTrick(trickId);
  state.lastEvent = `${player.name} เลือก ${trick.name}`;
  continueTrick(state, trickId, 0);
}

function resolveOptionalRoll(
  state: SpotsState,
  playerId: string,
  doIt: boolean,
): SpotsState {
  const next = cloneState(state);
  assertCurrentPlayer(next, playerId);
  const turn = next.turn;
  if (turn.mode !== 'may-roll' && turn.mode !== 'may-repeat') {
    return reject('ตอนนี้เลือกรอลไม่ได้');
  }
  const trickId = turn.trickId;
  if (!trickId) return reject('ไม่มีทริก');

  if (!doIt) {
    if (turn.mode === 'may-repeat') {
      // Stopping the repeatable step ends the trick.
      endCurrentTurn(next, `${playerOf(next, next.currentPlayerId).name} หยุดรอลเพิ่ม`);
      return next;
    }
    continueTrick(next, trickId, turn.stepIndex + 1);
    return next;
  }

  if (next.diceSupply <= 0) {
    return reject('ลูกเต๋าในกองหมด ทอยเพิ่มไม่ได้');
  }

  const got = takeDiceFromSupply(next, turn.optionalCount);
  if (got <= 0) {
    return reject('ลูกเต๋าในกองหมด ทอยเพิ่มไม่ได้');
  }
  const values = rollDice(got);
  const player = playerOf(next, next.currentPlayerId);
  next.lastEvent = `${player.name} ทอยเพิ่ม ${got} ลูก`;

  if (turn.mode === 'may-repeat') {
    enterPlacingForRepeat(next, trickId, turn.stepIndex, values);
  } else {
    enterPlacing(next, trickId, turn.stepIndex, values);
  }
  return next;
}

/**
 * Like enterPlacing, but after placement returns to the same may-repeat step
 * instead of advancing past it.
 */
function enterPlacingForRepeat(
  state: SpotsState,
  trickId: string,
  repeatStepIndex: number,
  values: SpotsDieValue[],
): void {
  state.turn = {
    mode: 'placing',
    trickId,
    // afterPlacementComplete calls continueTrick(..., stepIndex + 1).
    // We want continueTrick(..., repeatStepIndex) which re-enters may-repeat.
    stepIndex: repeatStepIndex - 1,
    pending: pendingFromValues(values),
    canReroll: values.length > 0,
    optionalCount: 0,
    fetchRoll: [],
  };
  if (values.length === 0) {
    // Should not happen when supply was checked; end the repeat step safely.
    continueTrick(state, trickId, repeatStepIndex + 1);
  }
}

function setup(players: Player[]): SpotsState {
  if (players.length < SPOTS_MIN_PLAYERS || players.length > SPOTS_MAX_PLAYERS) {
    throw new Error(`Spots ต้องมีผู้เล่น ${SPOTS_MIN_PLAYERS}–${SPOTS_MAX_PLAYERS} คน`);
  }

  const deck = shuffle(SPOTS_DOGS.map((d) => d.id));
  const playerOrder = players.map((p) => p.id);
  const tricks: SpotsTrickTile[] = SPOTS_STARTER_TRICK_IDS.map((trickId) => ({
    trickId,
    faceUp: true,
    treats: 0,
  }));

  // Allocate state first so dog instance ids are scoped to this room.
  const state: SpotsState = {
    phase: 'playing',
    playerOrder,
    currentPlayerId: playerOrder[0]!,
    players: {},
    dogDeck: deck,
    tricks,
    diceSupply: SPOTS_DICE_TOTAL,
    treatSupply: SPOTS_TREAT_TOTAL,
    turn: createEmptySpotsTurn(),
    lastEvent: 'เริ่มเกม Spots',
    result: null,
    nextInstanceSeq: 0,
  };

  for (const p of players) {
    const dogs: SpotsDogInstance[] = [];
    for (let i = 0; i < SPOTS_STARTING_DOGS; i += 1) {
      const dogId = state.dogDeck.shift();
      if (dogId) dogs.push(makeDogInstance(state, dogId));
    }
    const treatTake = Math.min(SPOTS_STARTING_TREATS, state.treatSupply);
    state.treatSupply -= treatTake;
    const dieTake = Math.min(1, state.diceSupply);
    state.diceSupply -= dieTake;
    const buried: SpotsDieValue[] = dieTake > 0 ? [rollDie()] : [];

    state.players[p.id] = {
      id: p.id,
      name: p.name,
      dogs,
      yard: buried,
      treats: treatTake,
    };
  }

  // First player: highest buried die; ties — only tied players reroll.
  let candidates = [...playerOrder];
  while (candidates.length > 1) {
    const values = candidates.map((id) => state.players[id]!.yard[0] ?? 0);
    const best = Math.max(...values);
    const tied = candidates.filter((_, i) => values[i] === best);
    if (tied.length === 1) {
      candidates = tied;
      break;
    }
    for (const id of tied) {
      const p = state.players[id]!;
      // Reroll in place (same physical die).
      p.yard = [rollDie()];
    }
    candidates = tied;
  }

  state.currentPlayerId = candidates[0]!;
  beginTurn(state);
  return state;
}

function handleChooseTrick(state: SpotsState, playerId: string, trickId: string): SpotsState {
  const next = cloneState(state);
  assertCurrentPlayer(next, playerId);
  if (next.turn.mode !== 'choose') return reject('ตอนนี้เลือกทริกไม่ได้');
  const player = playerOf(next, playerId);
  startTrick(next, player, trickId);
  return next;
}

function handleSlowScore(state: SpotsState, playerId: string): SpotsState {
  const next = cloneState(state);
  assertCurrentPlayer(next, playerId);
  if (next.turn.mode !== 'choose') return reject('ตอนนี้ Score ไม่ได้');
  const player = playerOf(next, playerId);
  if (!spotsHasCompleteGrey(player.dogs)) {
    return reject('ต้องมีหมาที่ครบช่องอย่างน้อย 1 ใบ');
  }
  const n = scoreCompletedDogs(next, player);
  next.lastEvent = `${player.name} Slow Score — scored ${n} หมา`;
  if (checkWin(next, player)) return next;
  endCurrentTurn(next);
  return next;
}

function handleReroll(state: SpotsState, playerId: string): SpotsState {
  const next = cloneState(state);
  assertCurrentPlayer(next, playerId);
  const turn = next.turn;
  if (!turn.canReroll) return reject('รีโรลด้วยขนมไม่ได้แล้ว');
  const player = playerOf(next, playerId);
  if (player.treats <= 0) return reject('ไม่มีขนม');

  if (turn.mode === 'fetch-choose') {
    if (turn.fetchRoll.length === 0) return reject('ไม่มีลูกเต๋าให้รีโรล');
    if (!returnTreat(next, player)) return reject('ไม่มีขนม');
    turn.fetchRoll = rollDice(turn.fetchRoll.length);
    turn.canReroll = true;
    next.lastEvent = `${player.name} ใช้ขนมรีโรล Fetch`;
    return next;
  }

  if (turn.mode !== 'placing') return reject('รีโรลได้หลังทอยเท่านั้น');
  const unresolved = unresolvedPending(turn);
  if (unresolved.length === 0) return reject('ไม่มีลูกเต๋าให้รีโรล');
  // Must not have started placing/burying.
  if (turn.pending.some((d) => d.resolved)) return reject('วาง/ฝังไปแล้ว รีโรลไม่ได้');
  if (!returnTreat(next, player)) return reject('ไม่มีขนม');

  for (const die of turn.pending) {
    die.value = rollDie();
    die.resolved = false;
  }
  turn.canReroll = true;
  next.lastEvent = `${player.name} ใช้ขนมรีโรลทั้งชุด`;
  return next;
}

function handlePlaceDie(
  state: SpotsState,
  playerId: string,
  dieIndex: number,
  dogInstanceId: string,
  spotIndex: number,
): SpotsState {
  const next = cloneState(state);
  assertCurrentPlayer(next, playerId);
  if (next.turn.mode !== 'placing') return reject('ตอนนี้วางลูกเต๋าไม่ได้');
  const player = playerOf(next, playerId);
  const die = next.turn.pending.find((d) => d.index === dieIndex);
  if (!die || die.resolved) return reject('ลูกเต๋าไม่ถูกต้อง');

  const dog = player.dogs.find((d) => d.instanceId === dogInstanceId);
  if (!dog || dog.scored) return reject('หมาใบนี้วางไม่ได้');
  const def = getSpotsDog(dog.dogId);
  if (spotIndex < 0 || spotIndex >= def.spots.length) return reject('ช่องไม่ถูกต้อง');
  if (dog.placedDice[spotIndex] != null) return reject('ช่องนี้มีลูกเต๋าแล้ว');
  if (def.spots[spotIndex] !== die.value) {
    return reject(`ต้องวางแต้ม ${def.spots[spotIndex]} บนช่องนี้`);
  }

  dog.placedDice[spotIndex] = die.value;
  die.resolved = true;
  next.turn.canReroll = false;

  if (unresolvedPending(next.turn).length === 0) {
    afterPlacementComplete(next);
  }
  return next;
}

function buryOne(state: SpotsState, player: SpotsPlayer, die: SpotsPendingDie): void {
  player.yard.push(die.value);
  die.resolved = true;
}

function handleBuryDie(state: SpotsState, playerId: string, dieIndex: number): SpotsState {
  const next = cloneState(state);
  assertCurrentPlayer(next, playerId);
  if (next.turn.mode !== 'placing') return reject('ตอนนี้ฝังลูกเต๋าไม่ได้');
  const player = playerOf(next, playerId);
  const die = next.turn.pending.find((d) => d.index === dieIndex);
  if (!die || die.resolved) return reject('ลูกเต๋าไม่ถูกต้อง');

  buryOne(next, player, die);
  next.turn.canReroll = false;

  if (spotsIsBust(player.yard)) {
    // Still need to finish resolving remaining pending? Rules: bust ends turn
    // immediately. Discard remaining pending dice back to supply, then bust.
    const leftover = unresolvedPending(next.turn);
    for (const d of leftover) {
      d.resolved = true;
    }
    returnDiceToSupply(next, leftover.length);
    bustPlayer(next, player);
    endCurrentTurn(next, `${player.name} บัส!`);
    return next;
  }

  if (unresolvedPending(next.turn).length === 0) {
    afterPlacementComplete(next);
  }
  return next;
}

function handleBuryRemaining(state: SpotsState, playerId: string): SpotsState {
  const next = cloneState(state);
  assertCurrentPlayer(next, playerId);
  if (next.turn.mode !== 'placing') return reject('ตอนนี้ฝังลูกเต๋าไม่ได้');
  const player = playerOf(next, playerId);

  for (const die of unresolvedPending(next.turn)) {
    buryOne(next, player, die);
  }
  next.turn.canReroll = false;

  if (spotsIsBust(player.yard)) {
    bustPlayer(next, player);
    endCurrentTurn(next, `${player.name} บัส!`);
    return next;
  }

  afterPlacementComplete(next);
  return next;
}

function handleFetchChoose(
  state: SpotsState,
  playerId: string,
  value: SpotsDieValue,
): SpotsState {
  const next = cloneState(state);
  assertCurrentPlayer(next, playerId);
  if (next.turn.mode !== 'fetch-choose') return reject('ตอนนี้เลือกเลข Fetch ไม่ได้');
  if (value < 1 || value > 6) return reject('เลขไม่ถูกต้อง');

  const roll = next.turn.fetchRoll;
  const keep = roll.filter((v) => v === value);
  if (keep.length === 0) {
    return reject('เลขนี้ไม่มีในผลการทอย');
  }
  const discard = roll.length - keep.length;
  returnDiceToSupply(next, discard);

  const trickId = next.turn.trickId;
  const stepIndex = next.turn.stepIndex;
  if (!trickId) return reject('ไม่มีทริก');

  next.lastEvent = `${playerOf(next, playerId).name} Fetch เลือก ${value} (${keep.length} ลูก)`;
  // Treat reroll is only for the full Fetch roll (fetch-choose), never the kept subset.
  enterPlacing(next, trickId, stepIndex, keep, { allowReroll: false });
  return next;
}

function onAction(state: SpotsState, playerId: string, action: SpotsAction): SpotsState {
  if (state.phase === 'game_over') return reject('เกมจบแล้ว');
  // Central turn-owner gate — every action must belong to the current player.
  assertCurrentPlayer(state, playerId);

  switch (action.type) {
    case 'choose-trick':
      return handleChooseTrick(state, playerId, action.trickId);
    case 'slow-score':
      return handleSlowScore(state, playerId);
    case 'reroll-with-treat':
      return handleReroll(state, playerId);
    case 'place-die':
      return handlePlaceDie(
        state,
        playerId,
        action.dieIndex,
        action.dogInstanceId,
        action.spotIndex,
      );
    case 'bury-die':
      return handleBuryDie(state, playerId, action.dieIndex);
    case 'bury-remaining':
      return handleBuryRemaining(state, playerId);
    case 'choose-fetch-number':
      return handleFetchChoose(state, playerId, action.value);
    case 'decide-optional':
      return resolveOptionalRoll(state, playerId, action.doIt);
    default:
      return reject('แอ็กชันไม่รู้จัก');
  }
}

function toPublicPlayer(player: SpotsPlayer): SpotsPublicPlayer {
  return {
    id: player.id,
    name: player.name,
    dogs: player.dogs,
    yard: player.yard,
    yardTotal: spotsYardTotal(player.yard),
    treats: player.treats,
    scoredCount: spotsScoredCount(player.dogs),
    greyCount: player.dogs.filter((d) => !d.scored).length,
    pawprintsOnGrey: spotsPawprintsOnGrey(player.dogs, SPOTS_DOG_BY_ID),
    canSlowScore: spotsHasCompleteGrey(player.dogs),
  };
}

function getPlayerView(state: SpotsState, playerId: string): SpotsPlayerView {
  const canAct =
    state.phase === 'playing' &&
    state.currentPlayerId === playerId &&
    state.turn.mode !== undefined;

  const trickDefs = Object.fromEntries(
    state.tricks.map((t) => [t.trickId, getSpotsTrick(t.trickId)]),
  );

  // Only dogs currently on the board — never iterate dogDeck (leaks draw order via key order).
  const dogDefs: Record<string, (typeof SPOTS_DOG_BY_ID)[string]> = {};
  for (const p of Object.values(state.players)) {
    for (const d of p.dogs) {
      dogDefs[d.dogId] = getSpotsDog(d.dogId);
    }
  }

  return {
    phase: state.phase,
    playerOrder: state.playerOrder,
    currentPlayerId: state.currentPlayerId,
    canAct,
    players: state.playerOrder.map((id) => toPublicPlayer(state.players[id]!)),
    myPlayerId: playerId,
    tricks: state.tricks,
    diceSupply: state.diceSupply,
    treatSupply: state.treatSupply,
    dogDeckCount: state.dogDeck.length,
    turn: state.turn,
    lastEvent: state.lastEvent,
    result: state.result,
    dogDefs,
    trickDefs,
  };
}

export const spots: GameDefinition<SpotsState, SpotsAction> = {
  id: SPOTS_ID,
  name: 'Spots',
  description: 'ทอยลูกเต๋าวางบนการ์ดหมา ให้ครบช่องก่อนคู่แข่ง — ระวังบัสในลาน!',
  minPlayers: SPOTS_MIN_PLAYERS,
  maxPlayers: SPOTS_MAX_PLAYERS,
  thumbnail: GAME_THUMBNAIL_BY_ID[SPOTS_ID] ?? '',
  setup,
  onAction,
  getPlayerView,
  isGameOver: (s): GameResult | null => s.result,
};
