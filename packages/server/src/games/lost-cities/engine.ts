import {
  GAME_THUMBNAIL_BY_ID,
  LOST_CITIES_COLOUR_SHORT,
  LOST_CITIES_COLOURS,
  LOST_CITIES_HAND_SIZE,
  LOST_CITIES_ID,
  LOST_CITIES_MAX_PLAYERS,
  LOST_CITIES_MIN_PLAYERS,
  LOST_CITIES_TITLE,
  canPlayOnExpedition,
  createLostCitiesDeck,
  emptyDiscardPiles,
  emptyExpeditions,
  isLostCitiesColour,
  nextLostCitiesRoundStarter,
  parseLostCitiesLobbyOptions,
  scoreLostCitiesExpeditions,
  shuffleLostCitiesDeck,
  sortLostCitiesHand,
  sumExpeditionScores,
  topOfDiscard,
  type GameDefinition,
  type GameResult,
  type LostCitiesAction,
  type LostCitiesCard,
  type LostCitiesColourBreakdown,
  type LostCitiesPlayerRoundScore,
  type LostCitiesPlayerSeat,
  type LostCitiesPlayerView,
  type LostCitiesPublicPlayer,
  type LostCitiesRoundScore,
  type LostCitiesState,
  type Player,
} from 'shared';
import { GameActionRejectedError } from '../../game-action-rejected.js';

const reject = (message: string): never => {
  throw new GameActionRejectedError(message);
};

function cloneState(state: LostCitiesState): LostCitiesState {
  return structuredClone(state);
}

function shufflePlayerOrder(ids: readonly string[]): string[] {
  const a = [...ids];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

function colourLabel(colour: string): string {
  return LOST_CITIES_COLOUR_SHORT[colour] ?? colour;
}

function dealRound(state: LostCitiesState, starterId: string): void {
  const colours = state.colours;
  state.deck = shuffleLostCitiesDeck(createLostCitiesDeck(colours));
  state.discards = emptyDiscardPiles(colours);
  state.justDiscardedColour = null;
  state.turnStep = 'play';
  state.roundStarterId = starterId;
  state.currentPlayerId = starterId;
  state.roundAcks = [];
  state.phase = 'playing';

  for (const id of state.playerOrder) {
    const seat = state.players[id]!;
    seat.hand = sortLostCitiesHand(state.deck.splice(0, LOST_CITIES_HAND_SIZE));
    seat.expeditions = emptyExpeditions(colours);
  }

  const starter = state.players[starterId]!;
  state.lastEvent = `รอบ ${state.roundNumber}/${state.totalRounds} — ${starter.name} เริ่มก่อน`;
  state.eventSeq += 1;
}

function setup(players: Player[], options?: unknown): LostCitiesState {
  if (players.length !== LOST_CITIES_MIN_PLAYERS) {
    throw new Error('Lost Cities เล่นได้เฉพาะ 2 คน');
  }

  const lobby = parseLostCitiesLobbyOptions(options);
  const colours = [...LOST_CITIES_COLOURS];
  const playerOrder = shufflePlayerOrder(players.map((p) => p.id));
  const seats: Record<string, LostCitiesPlayerSeat> = {};
  for (const p of players) {
    seats[p.id] = {
      id: p.id,
      name: p.name,
      hand: [],
      expeditions: emptyExpeditions(colours),
      totalScore: 0,
    };
  }

  const starterId = playerOrder[0]!;
  const state: LostCitiesState = {
    phase: 'playing',
    colours,
    totalRounds: lobby.totalRounds,
    roundNumber: 1,
    playerOrder,
    players: seats,
    currentPlayerId: starterId,
    roundStarterId: starterId,
    turnStep: 'play',
    deck: [],
    discards: emptyDiscardPiles(colours),
    justDiscardedColour: null,
    roundScores: [],
    roundAcks: [],
    lastEvent: '',
    result: null,
    eventSeq: 0,
  };

  dealRound(state, starterId);
  return state;
}

function takeFromHand(seat: LostCitiesPlayerSeat, cardId: string): LostCitiesCard {
  const idx = seat.hand.findIndex((c) => c.id === cardId);
  if (idx < 0) reject('ไม่พบการ์ดในมือ');
  const [card] = seat.hand.splice(idx, 1);
  return card!;
}

function otherPlayerId(state: LostCitiesState, playerId: string): string {
  return state.playerOrder.find((id) => id !== playerId) ?? playerId;
}

function advanceTurn(state: LostCitiesState): void {
  state.currentPlayerId = otherPlayerId(state, state.currentPlayerId);
  state.turnStep = 'play';
  state.justDiscardedColour = null;
}

function buildRoundScore(state: LostCitiesState): LostCitiesRoundScore {
  const players: LostCitiesPlayerRoundScore[] = state.playerOrder.map((id) => {
    const seat = state.players[id]!;
    const byColourScores = scoreLostCitiesExpeditions(seat.expeditions, state.colours);
    const byColour: LostCitiesColourBreakdown[] = state.colours.map((colour) => ({
      colour,
      score: byColourScores[colour] ?? 0,
      cardCount: seat.expeditions[colour]?.length ?? 0,
    }));
    const roundTotal = sumExpeditionScores(byColourScores);
    return {
      playerId: id,
      name: seat.name,
      byColour,
      roundTotal,
      cumulativeTotal: seat.totalScore + roundTotal,
    };
  });
  return { roundNumber: state.roundNumber, players };
}

function finishMatch(state: LostCitiesState): void {
  state.phase = 'game_over';
  const a = state.players[state.playerOrder[0]!]!;
  const b = state.players[state.playerOrder[1]!]!;
  let winners: string[];
  let reason: string;
  if (a.totalScore > b.totalScore) {
    winners = [a.id];
    reason = `${a.name} ชนะด้วย ${a.totalScore} แต้ม`;
  } else if (b.totalScore > a.totalScore) {
    winners = [b.id];
    reason = `${b.name} ชนะด้วย ${b.totalScore} แต้ม`;
  } else {
    winners = [a.id, b.id];
    reason = `เสมอกันที่ ${a.totalScore} แต้ม`;
  }
  state.result = { winners, reason };
  state.lastEvent = `เกมจบ — ${reason}`;
  state.eventSeq += 1;
}

function finishRound(state: LostCitiesState): void {
  const score = buildRoundScore(state);
  for (const entry of score.players) {
    const seat = state.players[entry.playerId]!;
    seat.totalScore = entry.cumulativeTotal;
    seat.hand = [];
  }
  state.roundScores = [...state.roundScores, score];
  state.deck = [];
  state.justDiscardedColour = null;
  state.roundAcks = [];

  if (state.roundNumber >= state.totalRounds) {
    finishMatch(state);
    return;
  }

  state.phase = 'round_end';
  const lines = score.players
    .map((p) => `${p.name} ${p.roundTotal >= 0 ? '+' : ''}${p.roundTotal}`)
    .join(' · ');
  state.lastEvent = `จบรอบ ${state.roundNumber} — ${lines}`;
  state.eventSeq += 1;
}

function startNextRound(state: LostCitiesState): void {
  state.roundNumber += 1;
  const starter = nextLostCitiesRoundStarter(
    state.playerOrder,
    state.players,
    state.roundStarterId,
  );
  dealRound(state, starter);
}

function afterDraw(state: LostCitiesState, drawerName: string, source: string): void {
  // Round ends when the last deck card is drawn (deck already emptied by caller when applicable).
  if (state.deck.length === 0 && source === 'deck') {
    state.lastEvent = `${drawerName} จั่วใบสุดท้าย — จบรอบ`;
    state.eventSeq += 1;
    finishRound(state);
    return;
  }
  advanceTurn(state);
}

function handlePlay(state: LostCitiesState, playerId: string, cardId: string): LostCitiesState {
  if (state.phase !== 'playing') reject('ยังไม่ถึงขั้นเล่นการ์ด');
  if (state.currentPlayerId !== playerId) reject('ยังไม่ถึงตาคุณ');
  if (state.turnStep !== 'play') reject('ต้องจั่วการ์ดก่อน');

  const next = cloneState(state);
  const seat = next.players[playerId]!;
  const card = takeFromHand(seat, cardId);
  const expedition = seat.expeditions[card.colour] ?? [];
  const check = canPlayOnExpedition(expedition, card);
  if (!check.ok) reject(check.reason);

  expedition.push(card);
  seat.expeditions[card.colour] = expedition;
  next.turnStep = 'draw';
  next.justDiscardedColour = null;
  next.lastEvent =
    card.kind === 'wager'
      ? `${seat.name} ลงทุนเส้นทาง${colourLabel(card.colour)}`
      : `${seat.name} เล่น ${card.value} ลงเส้นทาง${colourLabel(card.colour)}`;
  next.eventSeq += 1;
  return next;
}

function handleDiscard(state: LostCitiesState, playerId: string, cardId: string): LostCitiesState {
  if (state.phase !== 'playing') reject('ยังไม่ถึงขั้นทิ้งการ์ด');
  if (state.currentPlayerId !== playerId) reject('ยังไม่ถึงตาคุณ');
  if (state.turnStep !== 'play') reject('ต้องจั่วการ์ดก่อน');

  const next = cloneState(state);
  const seat = next.players[playerId]!;
  const card = takeFromHand(seat, cardId);
  const pile = next.discards[card.colour] ?? [];
  pile.push(card);
  next.discards[card.colour] = pile;
  next.turnStep = 'draw';
  next.justDiscardedColour = card.colour;
  next.lastEvent = `${seat.name} ทิ้งการ์ดลงกอง${colourLabel(card.colour)}`;
  next.eventSeq += 1;
  return next;
}

function handleDrawDeck(state: LostCitiesState, playerId: string): LostCitiesState {
  if (state.phase !== 'playing') reject('ยังไม่ถึงขั้นจั่ว');
  if (state.currentPlayerId !== playerId) reject('ยังไม่ถึงตาคุณ');
  if (state.turnStep !== 'draw') reject('ต้องเล่นหรือทิ้งการ์ดก่อน');
  if (state.deck.length === 0) reject('กองจั่วหมดแล้ว');

  const next = cloneState(state);
  const seat = next.players[playerId]!;
  const card = next.deck.shift()!;
  seat.hand = sortLostCitiesHand([...seat.hand, card]);
  next.lastEvent = `${seat.name} จั่วจากกอง`;
  next.eventSeq += 1;
  afterDraw(next, seat.name, 'deck');
  return next;
}

function handleDrawDiscard(
  state: LostCitiesState,
  playerId: string,
  colour: string,
): LostCitiesState {
  if (state.phase !== 'playing') reject('ยังไม่ถึงขั้นจั่ว');
  if (state.currentPlayerId !== playerId) reject('ยังไม่ถึงตาคุณ');
  if (state.turnStep !== 'draw') reject('ต้องเล่นหรือทิ้งการ์ดก่อน');
  if (!isLostCitiesColour(colour) || !state.colours.includes(colour)) {
    reject('สีกองทิ้งไม่ถูกต้อง');
  }
  if (state.justDiscardedColour === colour) {
    reject('จั่วการ์ดที่เพิ่งทิ้งในตานี้ไม่ได้');
  }
  const top = topOfDiscard(state.discards, colour);
  if (!top) reject('กองทิ้งสีนี้ว่าง');

  const next = cloneState(state);
  const seat = next.players[playerId]!;
  const pile = next.discards[colour]!;
  const card = pile.pop()!;
  seat.hand = sortLostCitiesHand([...seat.hand, card]);
  next.lastEvent = `${seat.name} จั่วจากกองทิ้ง${colourLabel(colour)}`;
  next.eventSeq += 1;
  afterDraw(next, seat.name, 'discard');
  return next;
}

function handleAckRound(state: LostCitiesState, playerId: string): LostCitiesState {
  if (state.phase !== 'round_end') reject('ยังไม่จบรอบ');
  if (!state.players[playerId]) reject('ไม่พบผู้เล่น');
  if (state.roundAcks.includes(playerId)) reject('ยืนยันไปแล้ว');

  const next = cloneState(state);
  next.roundAcks = [...next.roundAcks, playerId];
  next.lastEvent = `${next.players[playerId]!.name} พร้อมรอบถัดไป`;
  next.eventSeq += 1;

  if (next.roundAcks.length >= next.playerOrder.length) {
    startNextRound(next);
  }
  return next;
}

function onAction(
  state: LostCitiesState,
  playerId: string,
  action: LostCitiesAction,
): LostCitiesState {
  if (state.phase === 'game_over') reject('เกมจบแล้ว');

  switch (action.type) {
    case 'play':
      return handlePlay(state, playerId, action.cardId);
    case 'discard':
      return handleDiscard(state, playerId, action.cardId);
    case 'draw-deck':
      return handleDrawDeck(state, playerId);
    case 'draw-discard':
      return handleDrawDiscard(state, playerId, action.colour);
    case 'ack-round':
      return handleAckRound(state, playerId);
    default: {
      const _exhaustive: never = action;
      void _exhaustive;
      return reject('action ไม่รู้จัก');
    }
  }
}

function toPublicPlayer(seat: LostCitiesPlayerSeat, colours: string[]): LostCitiesPublicPlayer {
  const projectedByColour = scoreLostCitiesExpeditions(seat.expeditions, colours);
  return {
    id: seat.id,
    name: seat.name,
    handCount: seat.hand.length,
    expeditions: seat.expeditions,
    totalScore: seat.totalScore,
    projectedRoundScore: sumExpeditionScores(projectedByColour),
    projectedByColour,
  };
}

function getPlayerView(state: LostCitiesState, playerId: string): LostCitiesPlayerView {
  const mySeat = state.players[playerId];
  const canAct =
    (state.phase === 'playing' && state.currentPlayerId === playerId) ||
    (state.phase === 'round_end' && !state.roundAcks.includes(playerId));

  const discardTops: Record<string, LostCitiesCard | null> = {};
  const discardCounts: Record<string, number> = {};
  for (const colour of state.colours) {
    discardTops[colour] = topOfDiscard(state.discards, colour);
    discardCounts[colour] = state.discards[colour]?.length ?? 0;
  }

  const legalDiscardDraws: string[] = [];
  if (
    state.phase === 'playing' &&
    state.currentPlayerId === playerId &&
    state.turnStep === 'draw'
  ) {
    for (const colour of state.colours) {
      if (colour === state.justDiscardedColour) continue;
      if ((state.discards[colour]?.length ?? 0) > 0) legalDiscardDraws.push(colour);
    }
  }

  const latestRoundScore =
    state.roundScores.length > 0 ? (state.roundScores[state.roundScores.length - 1] ?? null) : null;

  return {
    phase: state.phase,
    colours: state.colours,
    totalRounds: state.totalRounds,
    roundNumber: state.roundNumber,
    playerOrder: state.playerOrder,
    players: state.playerOrder.map((id) => toPublicPlayer(state.players[id]!, state.colours)),
    currentPlayerId: state.currentPlayerId,
    roundStarterId: state.roundStarterId,
    turnStep: state.turnStep,
    myId: playerId,
    canAct,
    myHand: mySeat ? sortLostCitiesHand(mySeat.hand) : [],
    deckCount: state.deck.length,
    discardTops,
    discardCounts,
    justDiscardedColour: state.justDiscardedColour,
    legalDiscardDraws,
    roundScores: state.roundScores,
    roundAcks: state.roundAcks,
    lastEvent: state.lastEvent,
    result: state.result,
    latestRoundScore,
  };
}

function isGameOver(state: LostCitiesState): GameResult | null {
  return state.phase === 'game_over' ? state.result : null;
}

export const lostCitiesGame: GameDefinition<LostCitiesState, LostCitiesAction> = {
  id: LOST_CITIES_ID,
  name: LOST_CITIES_TITLE,
  description: 'เกมสำรวจเส้นทาง 2 คน — ลงทุนและเรียงเลขลง 5 สี ให้แต้มสูงสุดในหลายรอบ',
  minPlayers: LOST_CITIES_MIN_PLAYERS,
  maxPlayers: LOST_CITIES_MAX_PLAYERS,
  thumbnail:
    GAME_THUMBNAIL_BY_ID[LOST_CITIES_ID] ??
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1797517047/board-game-cafe/lost-cities/cover',
  setup,
  onAction,
  getPlayerView,
  isGameOver,
};
