import {
  GAME_THUMBNAIL_BY_ID,
  THIRTEEN_CLUES_COVER_VERSION,
  THIRTEEN_CLUES_ID,
  THIRTEEN_CLUES_MAGNIFYING_GLASS_TOTAL,
  THIRTEEN_CLUES_MAX_PLAYERS,
  THIRTEEN_CLUES_MIN_PLAYERS,
  THIRTEEN_CLUES_TITLE,
  cardDefsFromIds,
  closestClockwiseZeroGlasses,
  countMatchingCards,
  getThirteenCluesCard,
  isValidMysterySelection,
  leftNeighborId,
  orderMysteryCards,
  parseThirteenCluesLobbyOptions,
  parseThirteenCluesQuestion,
  shuffleThirteenClues,
  thirteenCluesActiveCards,
  thirteenCluesInformantLetters,
  thirteenCluesQuestionLabelTh,
  thirteenCluesRemovedSuits,
  thirteenCluesTwoPlayerWitnessCards,
  thirteenCluesVisibleCardIds,
  thirteenCluesWitnessVisibleCards,
  type GameDefinition,
  type GameResult,
  type Player,
  type ThirteenCluesAction,
  type ThirteenCluesCardDef,
  type ThirteenCluesHiddenSlot,
  type ThirteenCluesInformantLetter,
  type ThirteenCluesInformantView,
  type ThirteenCluesLogEntry,
  type ThirteenCluesMotionMove,
  type ThirteenCluesPlayerSeat,
  type ThirteenCluesPlayerView,
  type ThirteenCluesPublicPlayer,
  type ThirteenCluesQuestionKind,
  type ThirteenCluesRevealSeat,
  type ThirteenCluesState,
  type ThirteenCluesYouView,
} from 'shared';
import { GameActionRejectedError } from '../../game-action-rejected.js';

const reject = (message: string): never => {
  throw new GameActionRejectedError(message);
};

function cloneState(state: ThirteenCluesState): ThirteenCluesState {
  return structuredClone(state);
}

function pushMotion(state: ThirteenCluesState, moves: ThirteenCluesMotionMove[]): void {
  state.eventSeq += 1;
  state.motion = { seq: state.eventSeq, moves };
}

type LogInput = ThirteenCluesLogEntry extends infer E
  ? E extends { id: number }
    ? Omit<E, 'id'>
    : never
  : never;

function addLog(state: ThirteenCluesState, entry: LogInput): void {
  state.log.push({ ...entry, id: state.nextLogId } as ThirteenCluesLogEntry);
  state.nextLogId += 1;
}

function isTwoPlayer(state: ThirteenCluesState): boolean {
  return state.playerCount === 2;
}

function nameOf(state: ThirteenCluesState, playerId: string): string {
  return state.players[playerId]?.name ?? playerId;
}

// ============================================================
// Setup
// ============================================================

function setup(players: Player[], options?: unknown): ThirteenCluesState {
  const n = players.length;
  if (n < THIRTEEN_CLUES_MIN_PLAYERS || n > THIRTEEN_CLUES_MAX_PLAYERS) {
    throw new Error(
      `${THIRTEEN_CLUES_TITLE} เล่นได้ ${THIRTEEN_CLUES_MIN_PLAYERS}–${THIRTEEN_CLUES_MAX_PLAYERS} คน`,
    );
  }

  const lobby = parseThirteenCluesLobbyOptions(options);
  const topSecretVariant = lobby.topSecretVariant && n >= 3;

  const playerOrder = shuffleThirteenClues(players.map((p) => p.id));
  const removedSuits = [...thirteenCluesRemovedSuits(n)];
  const active = thirteenCluesActiveCards(n);
  const activeCardIds = active.map((c) => c.id);

  const piles = {
    person: shuffleThirteenClues(active.filter((c) => c.type === 'person').map((c) => c.id)),
    location: shuffleThirteenClues(active.filter((c) => c.type === 'location').map((c) => c.id)),
    weapon: shuffleThirteenClues(active.filter((c) => c.type === 'weapon').map((c) => c.id)),
  };

  const dealt: Record<string, string[]> = {};
  for (const id of playerOrder) {
    dealt[id] = [piles.person.pop()!, piles.location.pop()!, piles.weapon.pop()!];
  }

  const rest = shuffleThirteenClues([...piles.person, ...piles.location, ...piles.weapon]);
  for (const id of playerOrder) {
    dealt[id]!.push(rest.pop()!, rest.pop()!);
  }

  const letters = thirteenCluesInformantLetters(n);
  const informants = letters.map((letter) => ({
    letter,
    cardId: rest.pop()!,
    consultedBy: [] as string[],
  }));

  const twoPlayer = n === 2;
  const seats: Record<string, ThirteenCluesPlayerSeat> = {};
  for (const p of players) {
    seats[p.id] = {
      id: p.id,
      name: p.name,
      dealtCards: shuffleThirteenClues(dealt[p.id]!),
      mysterySelection: null,
      outwardMystery: null,
      hiddenCards: null,
      magnifyingGlasses: twoPlayer ? 0 : 1,
      topSecretTokens: topSecretVariant ? 1 : 0,
      consultedInformants: [],
    };
  }

  return {
    phase: 'mystery_selection',
    topSecretVariant,
    playerCount: n,
    removedSuits,
    activeCardIds,
    playerOrder,
    players: seats,
    informants,
    magnifyingGlassSupply: twoPlayer ? 0 : THIRTEEN_CLUES_MAGNIFYING_GLASS_TOTAL - n,
    currentPlayerId: null,
    turnStep: null,
    log: [],
    lastEvent: 'เลือกปริศนา 1 ผู้ต้องสงสัย + 1 สถานที่ + 1 อาวุธ จากใบในมือ',
    result: null,
    eventSeq: 0,
    reveal: null,
    nextLogId: 1,
  };
}

// ============================================================
// Turn flow
// ============================================================

/** Apply start-of-turn glass rule for the (already set) current player. */
function startTurn(state: ThirteenCluesState, moves: ThirteenCluesMotionMove[]): void {
  const pid = state.currentPlayerId!;
  if (isTwoPlayer(state)) {
    state.turnStep = 'act';
    return;
  }
  const seat = state.players[pid]!;
  if (seat.magnifyingGlasses > 0) {
    state.turnStep = 'act';
    return;
  }
  if (state.magnifyingGlassSupply > 0) {
    state.magnifyingGlassSupply -= 1;
    seat.magnifyingGlasses += 1;
    addLog(state, { kind: 'take_glass_supply', playerId: pid });
    moves.push({ kind: 'take-glass', playerId: pid, count: 1 });
    state.turnStep = 'act';
    return;
  }
  state.turnStep = 'steal_glass';
}

function advanceTurn(state: ThirteenCluesState, moves: ThirteenCluesMotionMove[]): void {
  const order = state.playerOrder;
  const idx = order.indexOf(state.currentPlayerId!);
  state.currentPlayerId = order[(idx + 1) % order.length]!;
  startTurn(state, moves);
}

/** After a glass-spending action resolved without ending the game. */
function endAction(
  state: ThirteenCluesState,
  playerId: string,
  moves: ThirteenCluesMotionMove[],
): void {
  if (isTwoPlayer(state) || state.players[playerId]!.magnifyingGlasses === 0) {
    advanceTurn(state, moves);
  } else {
    state.turnStep = 'act';
  }
}

/** Spend 1 glass from the actor: 3–6p only. */
function spendGlass(state: ThirteenCluesState, playerId: string): void {
  const seat = state.players[playerId]!;
  if (seat.magnifyingGlasses < 1) reject('ไม่มีแว่นขยายเหลือ');
  seat.magnifyingGlasses -= 1;
}

/** Pass the spent glass to the closest clockwise player with 0 glasses, else supply. */
function passSpentGlass(
  state: ThirteenCluesState,
  playerId: string,
  moves: ThirteenCluesMotionMove[],
): void {
  const targetId = closestClockwiseZeroGlasses(state, playerId);
  if (targetId) {
    state.players[targetId]!.magnifyingGlasses += 1;
    moves.push({ kind: 'pass-glass', playerId, targetId, count: 1 });
  } else {
    state.magnifyingGlassSupply += 1;
    moves.push({ kind: 'pass-glass', playerId, count: 1 });
  }
}

function assertCanAct(state: ThirteenCluesState, playerId: string): void {
  if (state.phase !== 'playing') reject('ยังไม่ถึงช่วงสืบสวน');
  if (state.currentPlayerId !== playerId) reject('ยังไม่ถึงตาคุณ');
  if (state.turnStep === 'steal_glass') reject('ต้องขโมยแว่นขยายก่อนทำการอื่น');
  if (state.turnStep !== 'act') reject('ยังไม่ถึงขั้นลงมือ');
}

// ============================================================
// Actions
// ============================================================

function handleSelectMystery(
  state: ThirteenCluesState,
  playerId: string,
  cardIds: readonly string[],
): ThirteenCluesState {
  if (state.phase !== 'mystery_selection') reject('ไม่ใช่ช่วงเลือกปริศนา');
  const seat = state.players[playerId];
  if (!seat) reject('ไม่พบผู้เล่น');
  if (seat!.mysterySelection) reject('คุณเลือกปริศนาแล้ว');
  if (!Array.isArray(cardIds) || cardIds.length !== 3) reject('ต้องเลือก 3 ใบ');
  if (cardIds.some((id) => typeof id !== 'string')) reject('การ์ดไม่ถูกต้อง');
  if (!isValidMysterySelection(seat!.dealtCards, cardIds)) {
    reject('ต้องเลือกผู้ต้องสงสัย 1 + สถานที่ 1 + อาวุธ 1 จากใบในมือ');
  }

  const next = cloneState(state);
  const mine = next.players[playerId]!;
  mine.mysterySelection = orderMysteryCards(cardIds as [string, string, string]);

  const allSubmitted = next.playerOrder.every((id) => next.players[id]!.mysterySelection !== null);
  if (!allSubmitted) {
    next.lastEvent = `${mine.name} เลือกปริศนาแล้ว`;
    return next;
  }

  const moves: ThirteenCluesMotionMove[] = [];
  for (const id of next.playerOrder) {
    const s = next.players[id]!;
    const chosen = s.mysterySelection!;
    const leftId = leftNeighborId(next.playerOrder, id);
    next.players[leftId]!.outwardMystery = [...chosen];
    const remaining = s.dealtCards.filter((c) => !chosen.includes(c));
    s.hiddenCards = [remaining[0]!, remaining[1]!];
    moves.push({ kind: 'mystery-assign', playerId: id, targetId: leftId });
  }
  for (const id of next.playerOrder) {
    const s = next.players[id]!;
    s.dealtCards = [];
    s.mysterySelection = null;
  }

  next.phase = 'playing';
  const starterId = next.playerOrder[Math.floor(Math.random() * next.playerOrder.length)]!;
  next.currentPlayerId = starterId;
  startTurn(next, moves);
  next.lastEvent = `แจกปริศนาให้เพื่อนทางซ้ายแล้ว — ${nameOf(next, starterId)} เริ่มก่อน`;
  pushMotion(next, moves);
  return next;
}

function handleStealGlass(
  state: ThirteenCluesState,
  playerId: string,
  fromPlayerId: string,
): ThirteenCluesState {
  if (state.phase !== 'playing') reject('ยังไม่ถึงช่วงสืบสวน');
  if (isTwoPlayer(state)) reject('โหมด 2 คนไม่ใช้แว่นขยาย');
  if (state.currentPlayerId !== playerId) reject('ยังไม่ถึงตาคุณ');
  if (state.turnStep !== 'steal_glass') reject('ไม่ต้องขโมยแว่นขยาย');
  if (fromPlayerId === playerId) reject('ขโมยจากตัวเองไม่ได้');
  const victim = state.players[fromPlayerId];
  if (!victim) reject('ไม่พบผู้เล่นเป้าหมาย');
  if (victim!.magnifyingGlasses < 1) reject('ผู้เล่นนั้นไม่มีแว่นขยาย');

  const next = cloneState(state);
  next.players[fromPlayerId]!.magnifyingGlasses -= 1;
  next.players[playerId]!.magnifyingGlasses += 1;
  next.turnStep = 'act';
  addLog(next, { kind: 'steal_glass', playerId, fromPlayerId });
  next.lastEvent = `${nameOf(next, playerId)} ขโมยแว่นขยายจาก ${nameOf(next, fromPlayerId)}`;
  pushMotion(next, [{ kind: 'steal-glass', playerId, targetId: fromPlayerId, count: 1 }]);
  return next;
}

function handleQuestion(
  state: ThirteenCluesState,
  playerId: string,
  action: Extract<ThirteenCluesAction, { type: 'question-witness' }>,
): ThirteenCluesState {
  assertCanAct(state, playerId);
  const twoPlayer = isTwoPlayer(state);

  const target = state.players[action.targetId];
  if (!target) reject('ไม่พบผู้เล่นเป้าหมาย');
  if (action.targetId === playerId) reject('ถามตัวเองไม่ได้');

  const question: ThirteenCluesQuestionKind | null = parseThirteenCluesQuestion(action.question);
  if (!question) reject('คำถามไม่ถูกต้อง — ถามได้เฉพาะสีหรือหมวดย่อย');

  let slot: ThirteenCluesHiddenSlot | undefined;
  if (twoPlayer) {
    if (action.hiddenSlot !== 'left' && action.hiddenSlot !== 'right') {
      reject('โหมด 2 คน ต้องเลือกการ์ดซ้ายหรือขวาของอีกฝ่าย');
    }
    slot = action.hiddenSlot;
  }

  const useTopSecret = action.useTopSecret === true;
  if (useTopSecret) {
    if (twoPlayer) reject('Top Secret ใช้ได้เฉพาะ 3–6 คน');
    if (!state.topSecretVariant) reject('ไม่ได้เปิดกติกา Top Secret');
    if (state.players[playerId]!.topSecretTokens < 1) reject('ไม่มีโทเคน Top Secret เหลือ');
  }
  if (!twoPlayer && state.players[playerId]!.magnifyingGlasses < 1) reject('ไม่มีแว่นขยายเหลือ');

  const next = cloneState(state);
  const asker = next.players[playerId]!;
  const cardIds = twoPlayer
    ? thirteenCluesTwoPlayerWitnessCards(next, playerId, action.targetId, slot!)
    : thirteenCluesWitnessVisibleCards(next, action.targetId);
  const answer = countMatchingCards(cardIds, question!);

  const moves: ThirteenCluesMotionMove[] = [
    { kind: 'question', playerId, targetId: action.targetId },
  ];

  if (!twoPlayer) {
    asker.magnifyingGlasses -= 1;
    next.players[action.targetId]!.magnifyingGlasses += 1;
    moves.push({ kind: 'pass-glass', playerId, targetId: action.targetId, count: 1 });
  }
  if (useTopSecret) asker.topSecretTokens -= 1;

  addLog(next, {
    kind: 'question',
    askerId: playerId,
    targetId: action.targetId,
    question: question!,
    answer,
    topSecret: useTopSecret,
    redacted: false,
    ...(slot ? { hiddenSlot: slot } : {}),
  });

  const targetName = nameOf(next, action.targetId);
  next.lastEvent = useTopSecret
    ? `${asker.name} ถาม ${targetName} แบบลับสุดยอด`
    : `${asker.name} ถาม ${targetName}: ${thirteenCluesQuestionLabelTh(question!)} → ${answer}`;

  endAction(next, playerId, moves);
  pushMotion(next, moves);
  return next;
}

function handleConsult(
  state: ThirteenCluesState,
  playerId: string,
  letter: ThirteenCluesInformantLetter,
): ThirteenCluesState {
  assertCanAct(state, playerId);
  if (state.informants.length === 0) reject('เกม 6 คนไม่มีผู้ให้ข้อมูลลับ');
  const informantIdx = state.informants.findIndex((i) => i.letter === letter);
  if (informantIdx < 0) reject('ไม่พบผู้ให้ข้อมูลลับนี้');
  const twoPlayer = isTwoPlayer(state);
  if (!twoPlayer && state.players[playerId]!.magnifyingGlasses < 1) reject('ไม่มีแว่นขยายเหลือ');

  const next = cloneState(state);
  const seat = next.players[playerId]!;
  const moves: ThirteenCluesMotionMove[] = [{ kind: 'consult', playerId, letter }];

  if (!twoPlayer) {
    spendGlass(next, playerId);
    passSpentGlass(next, playerId, moves);
  }

  const informant = next.informants[informantIdx]!;
  if (!informant.consultedBy.includes(playerId)) informant.consultedBy.push(playerId);
  if (!seat.consultedInformants.includes(letter)) seat.consultedInformants.push(letter);

  addLog(next, { kind: 'informant', playerId, letter });
  next.lastEvent = `${seat.name} ดูผู้ให้ข้อมูลลับ ${letter}`;

  endAction(next, playerId, moves);
  pushMotion(next, moves);
  return next;
}

function handleAccuse(
  state: ThirteenCluesState,
  playerId: string,
  action: Extract<ThirteenCluesAction, { type: 'accuse' }>,
): ThirteenCluesState {
  assertCanAct(state, playerId);
  const picks: Array<[unknown, 'person' | 'location' | 'weapon']> = [
    [action.personId, 'person'],
    [action.locationId, 'location'],
    [action.weaponId, 'weapon'],
  ];
  for (const [id, type] of picks) {
    if (typeof id !== 'string' || !state.activeCardIds.includes(id)) {
      reject('การ์ดที่กล่าวหาไม่อยู่ในเกมนี้');
    }
    if (getThirteenCluesCard(id as string).type !== type) {
      reject('ต้องกล่าวหาผู้ต้องสงสัย 1 + สถานที่ 1 + อาวุธ 1');
    }
  }

  const visible = new Set(thirteenCluesVisibleCardIds(state, playerId));
  if ([action.personId, action.locationId, action.weaponId].some((id) => visible.has(id))) {
    reject('กล่าวหาด้วยการ์ดที่คุณเห็นอยู่แล้วไม่ได้');
  }

  const twoPlayer = isTwoPlayer(state);
  if (!twoPlayer && state.players[playerId]!.magnifyingGlasses < 1) reject('ไม่มีแว่นขยายเหลือ');

  const next = cloneState(state);
  const seat = next.players[playerId]!;
  const accused = [action.personId, action.locationId, action.weaponId];
  const moves: ThirteenCluesMotionMove[] = [{ kind: 'accuse', playerId }];

  if (!twoPlayer) {
    spendGlass(next, playerId);
    passSpentGlass(next, playerId, moves);
  }

  const mystery = seat.outwardMystery!;
  const correct = accused.every((id) => mystery.includes(id));

  if (correct) {
    addLog(next, {
      kind: 'accusation_correct',
      playerId,
      personId: action.personId,
      locationId: action.locationId,
      weaponId: action.weaponId,
    });
    finishGame(next, playerId);
    pushMotion(next, moves);
    return next;
  }

  addLog(next, { kind: 'accusation_wrong', playerId });
  next.lastEvent = `${seat.name} กล่าวหาผิด`;
  if (!twoPlayer && seat.magnifyingGlasses > 0) {
    const discarded = seat.magnifyingGlasses;
    next.magnifyingGlassSupply += discarded;
    seat.magnifyingGlasses = 0;
    moves.push({ kind: 'pass-glass', playerId, count: discarded });
  }
  advanceTurn(next, moves);
  pushMotion(next, moves);
  return next;
}

function finishGame(state: ThirteenCluesState, winnerId: string): void {
  const winnerName = nameOf(state, winnerId);
  const reason = `${winnerName} ไขคดีสำเร็จ!`;
  const seats: ThirteenCluesRevealSeat[] = state.playerOrder.map((id) => {
    const s = state.players[id]!;
    return {
      playerId: id,
      name: s.name,
      outwardMystery: [...s.outwardMystery!] as [string, string, string],
      hiddenCards: [...s.hiddenCards!] as [string, string],
      isWinner: id === winnerId,
    };
  });
  state.reveal = {
    seats,
    informants: state.informants.map((i) => ({ letter: i.letter, cardId: i.cardId })),
  };
  state.phase = 'game_over';
  state.turnStep = null;
  state.result = { winners: [winnerId], reason };
  state.lastEvent = `เกมจบ — ${reason}`;
}

function onAction(
  state: ThirteenCluesState,
  playerId: string,
  action: ThirteenCluesAction,
): ThirteenCluesState {
  if (state.phase === 'game_over') reject('เกมจบแล้ว');
  if (!state.players[playerId]) reject('ไม่พบผู้เล่น');

  switch (action.type) {
    case 'select-mystery':
      return handleSelectMystery(state, playerId, action.cardIds);
    case 'steal-glass':
      return handleStealGlass(state, playerId, action.fromPlayerId);
    case 'question-witness':
      return handleQuestion(state, playerId, action);
    case 'consult-informant':
      return handleConsult(state, playerId, action.letter);
    case 'accuse':
      return handleAccuse(state, playerId, action);
    default: {
      const _exhaustive: never = action;
      void _exhaustive;
      return reject('action ไม่รู้จัก');
    }
  }
}

// ============================================================
// Player view
// ============================================================

function sanitizeLog(
  entries: readonly ThirteenCluesLogEntry[],
  viewerId: string,
): ThirteenCluesLogEntry[] {
  return entries.map((entry) => {
    if (entry.kind !== 'question') return { ...entry };
    const involved = entry.askerId === viewerId || entry.targetId === viewerId;
    if (entry.topSecret && !involved) {
      return {
        id: entry.id,
        kind: 'question',
        askerId: entry.askerId,
        targetId: entry.targetId,
        topSecret: true,
        redacted: true,
      };
    }
    return { ...entry, redacted: false };
  });
}

function toPublicPlayer(
  state: ThirteenCluesState,
  seat: ThirteenCluesPlayerSeat,
  viewerId: string,
): ThirteenCluesPublicPlayer {
  const showOutward = seat.id !== viewerId && seat.outwardMystery;
  return {
    id: seat.id,
    name: seat.name,
    magnifyingGlasses: seat.magnifyingGlasses,
    topSecretTokens: seat.topSecretTokens,
    outwardMystery: showOutward
      ? (cardDefsFromIds(seat.outwardMystery!) as [
          ThirteenCluesCardDef,
          ThirteenCluesCardDef,
          ThirteenCluesCardDef,
        ])
      : null,
    mysterySubmitted:
      state.phase !== 'mystery_selection' || seat.mysterySelection !== null,
    hiddenCount: seat.hiddenCards ? 2 : 0,
    consultedInformantLetters: [...seat.consultedInformants],
  };
}

function canActNow(state: ThirteenCluesState, playerId: string): boolean {
  const seat = state.players[playerId];
  if (!seat) return false;
  switch (state.phase) {
    case 'mystery_selection':
      return seat.mysterySelection === null;
    case 'playing':
      return state.currentPlayerId === playerId;
    default:
      return false;
  }
}

function getPlayerView(state: ThirteenCluesState, playerId: string): ThirteenCluesPlayerView {
  const mySeat = state.players[playerId];
  const canAct = canActNow(state, playerId);

  const informants: ThirteenCluesInformantView[] = state.informants.map((inf) => ({
    letter: inf.letter,
    card: inf.consultedBy.includes(playerId) ? getThirteenCluesCard(inf.cardId) : null,
    consultedBy: [...inf.consultedBy],
  }));

  const you: ThirteenCluesYouView = {
    dealtCards:
      state.phase === 'mystery_selection' && mySeat ? cardDefsFromIds(mySeat.dealtCards) : null,
    hiddenCards: mySeat?.hiddenCards
      ? {
          left: getThirteenCluesCard(mySeat.hiddenCards[0]),
          right: getThirteenCluesCard(mySeat.hiddenCards[1]),
        }
      : null,
    consultedInformantLetters: mySeat ? [...mySeat.consultedInformants] : [],
    magnifyingGlasses: mySeat?.magnifyingGlasses ?? 0,
    topSecretTokens: mySeat?.topSecretTokens ?? 0,
    canAct,
    visibleCardIds: thirteenCluesVisibleCardIds(state, playerId),
  };

  return {
    phase: state.phase,
    topSecretVariant: state.topSecretVariant,
    playerCount: state.playerCount,
    removedSuits: [...state.removedSuits],
    activeCardIds: [...state.activeCardIds],
    playerOrder: [...state.playerOrder],
    players: state.playerOrder.map((id) => toPublicPlayer(state, state.players[id]!, playerId)),
    informants,
    magnifyingGlassSupply: state.magnifyingGlassSupply,
    currentPlayerId: state.currentPlayerId,
    turnStep: state.turnStep,
    myId: playerId,
    canAct,
    you,
    log: sanitizeLog(state.log, playerId),
    lastEvent: state.lastEvent,
    result: state.result,
    motion: state.motion,
    reveal: state.reveal,
    isTwoPlayer: isTwoPlayer(state),
  };
}

function getAwaitingPlayerIds(state: ThirteenCluesState): string[] {
  switch (state.phase) {
    case 'mystery_selection':
      return state.playerOrder.filter((id) => state.players[id]!.mysterySelection === null);
    case 'playing':
      return state.currentPlayerId ? [state.currentPlayerId] : [];
    default:
      return [];
  }
}

function isGameOver(state: ThirteenCluesState): GameResult | null {
  return state.phase === 'game_over' ? state.result : null;
}

export const thirteenCluesGame: GameDefinition<ThirteenCluesState, ThirteenCluesAction> = {
  id: THIRTEEN_CLUES_ID,
  name: THIRTEEN_CLUES_TITLE,
  description:
    'ไขคดีลอนดอนยุควิกตอเรีย — ถามพยานด้วยแว่นขยาย ปรึกษาผู้ให้ข้อมูลลับ แล้วกล่าวหาผู้ต้องสงสัย สถานที่ และอาวุธของคุณให้ถูกก่อนใคร',
  minPlayers: THIRTEEN_CLUES_MIN_PLAYERS,
  maxPlayers: THIRTEEN_CLUES_MAX_PLAYERS,
  thumbnail:
    GAME_THUMBNAIL_BY_ID[THIRTEEN_CLUES_ID] ??
    `https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v${THIRTEEN_CLUES_COVER_VERSION}/board-game-cafe/13-clues/cover`,
  setup,
  onAction,
  getPlayerView,
  getAwaitingPlayerIds,
  isGameOver,
};
