import {
  GAME_THUMBNAIL_BY_ID,
  TTD_CAMEL_COLOURS,
  TTD_OASIS_PALMS,
  TTD_OASIS_POINTS,
  TTD_RIDER_COLOURS,
  TTD_WATER_BAG_SIZE,
  TTD_WATER_SPOTS_FULL_MAP,
  TTD_WATER_SPOTS_SMALL_MAP,
  TTD_WATER_TOKEN_VALUES,
  TTD_WATER_TOKENS_PER_VALUE,
  THROUGH_THE_DESERT_ID,
  ttdAdjacentOasisIds,
  ttdAllCaravanSizes,
  ttdAreaPointsForPlayer,
  ttdCamelsForTurnIndex,
  ttdComputeScoreBreakdown,
  ttdDetectEnclosures,
  ttdHexesForSide,
  ttdIsInPlay,
  ttdLeadersRemaining,
  ttdLegalCamelHexIds,
  ttdLegalLeaderColours,
  ttdLegalLeaderHexIds,
  ttdOasisPoolHexes,
  parseTtdLobbyOptions,
  ttdPlayerHasAnyLegalCamel,
  ttdSmallMapAvailable,
  ttdSupplyForPlayerCount,
  ttdWaterholeHexes,
  ttdWinnersFromBreakdown,
  type GameDefinition,
  type GameResult,
  type Player,
  type TtdAction,
  type TtdBoardSide,
  type TtdCamelColour,
  type TtdHexState,
  type TtdPlayerSeat,
  type TtdPlayerView,
  type TtdPublicHex,
  type TtdPublicPlayer,
  type TtdState,
  type TtdWaterValue,
} from 'shared';
import { GameActionRejectedError } from '../../game-action-rejected.js';

const reject = (message: string): never => {
  throw new GameActionRejectedError(message);
};

function shuffle<T>(items: readonly T[]): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j]!, next[i]!];
  }
  return next;
}

function cloneState(state: TtdState): TtdState {
  return structuredClone(state);
}

function emptySupply(n: number): Record<TtdCamelColour, number> {
  const per = ttdSupplyForPlayerCount(n);
  return Object.fromEntries(TTD_CAMEL_COLOURS.map((c) => [c, per])) as Record<
    TtdCamelColour,
    number
  >;
}

/** Exactly 45 tokens: 15×1, 15×2, 15×3 (Allplay 2024). */
function buildWaterBag(): TtdWaterValue[] {
  const bag: TtdWaterValue[] = [];
  for (const v of TTD_WATER_TOKEN_VALUES) {
    for (let i = 0; i < TTD_WATER_TOKENS_PER_VALUE; i += 1) bag.push(v);
  }
  return shuffle(bag);
}

/**
 * Mountain (day) setup:
 * - Pick TTD_OASIS_PALMS (5) of the in-play oasis_pool cells for palms.
 * - Remaining in-play oasis_pool cells get a water token (become empty once taken).
 * - Shuffle the 45-token bag; place one token per water spot; unused bag tokens stay out
 *   (full map: 45 spots; 2–3p: {@link TTD_WATER_SPOTS_SMALL_MAP} spots).
 */
function initHexes(boardSide: TtdBoardSide, smallMap: boolean): TtdHexState[] {
  const opts = { smallMap, side: boardSide } as const;
  const hexes = ttdHexesForSide(boardSide);
  const oasisPools = shuffle(ttdOasisPoolHexes(boardSide, smallMap));
  const palmCount = Math.min(TTD_OASIS_PALMS, oasisPools.length);
  const palmIds = new Set(oasisPools.slice(0, palmCount).map((h) => h.id));
  const palmLessPools = oasisPools.slice(palmCount);

  const waterSpots = shuffle([...ttdWaterholeHexes(boardSide, smallMap), ...palmLessPools]);
  // Allplay totals: full 45 / small 33 — place min(spots, bag); leftover bag tokens unused.
  const documentedSpots = smallMap ? TTD_WATER_SPOTS_SMALL_MAP : TTD_WATER_SPOTS_FULL_MAP;
  const bag = buildWaterBag();
  if (bag.length !== TTD_WATER_BAG_SIZE) {
    throw new Error(`Water bag must be ${TTD_WATER_BAG_SIZE} tokens`);
  }
  const tokenByHex = new Map<number, TtdWaterValue>();
  const placeCount = Math.min(waterSpots.length, bag.length, documentedSpots);
  for (let i = 0; i < placeCount; i += 1) {
    tokenByHex.set(waterSpots[i]!.id, bag[i]!);
  }

  return hexes.map((meta) => {
    const inPlay = ttdIsInPlay(meta, opts);
    const hasOasis = inPlay && palmIds.has(meta.id);
    return {
      id: meta.id,
      waterToken: inPlay && !hasOasis ? (tokenByHex.get(meta.id) ?? null) : null,
      hasOasis,
      enclosed: false,
      piece: null,
    };
  });
}

function seatList(state: TtdState): TtdPlayerSeat[] {
  return state.playerOrder.map((id) => state.players[id]!);
}

function finishGame(state: TtdState): void {
  state.phase = 'game_over';
  state.camelsLeftThisTurn = 0;
  const breakdown = ttdComputeScoreBreakdown(state);
  state.scoreBreakdown = breakdown;
  state.result = ttdWinnersFromBreakdown(breakdown);
  state.lastEvent = state.result.reason;
}

function beginCamelPhase(state: TtdState): void {
  state.phase = 'place_camels';
  state.activePlayerId = state.playerOrder[0]!;
  state.camelTurnIndex = 0;
  state.camelsLeftThisTurn = ttdCamelsForTurnIndex(state.playerCount, 0);
  state.endAfterTurn = false;
  state.lastEvent = 'เริ่มวางอูฐ — ขยายคาราวานของคุณ';
}

function advanceAfterLeader(state: TtdState): void {
  const still = seatList(state).some((s) => ttdLeadersRemaining(s, state.hexes) > 0);
  if (!still) {
    beginCamelPhase(state);
    return;
  }
  const start = state.playerOrder.indexOf(state.activePlayerId);
  const n = state.playerOrder.length;
  for (let step = 1; step <= n; step += 1) {
    const id = state.playerOrder[(start + step) % n]!;
    if (ttdLeadersRemaining(state.players[id]!, state.hexes) > 0) {
      state.activePlayerId = id;
      return;
    }
  }
  beginCamelPhase(state);
}

function advanceAfterCamelTurn(state: TtdState): void {
  if (state.endAfterTurn) {
    finishGame(state);
    return;
  }

  const start = state.playerOrder.indexOf(state.activePlayerId);
  const n = state.playerOrder.length;
  for (let step = 1; step <= n; step += 1) {
    const id = state.playerOrder[(start + step) % n]!;
    if (!ttdPlayerHasAnyLegalCamel(state, id)) {
      state.lastEvent = `${state.players[id]!.name} วางต่อไม่ได้ — จบเกม`;
      finishGame(state);
      return;
    }
    state.activePlayerId = id;
    state.camelTurnIndex += 1;
    state.camelsLeftThisTurn = ttdCamelsForTurnIndex(state.playerCount, state.camelTurnIndex);
    return;
  }
  finishGame(state);
}

function claimWater(state: TtdState, seat: TtdPlayerSeat, hex: TtdHexState): void {
  if (hex.waterToken == null) return;
  seat.waterTokens.push(hex.waterToken);
  hex.waterToken = null;
}

function scoreOasisLinks(
  state: TtdState,
  seat: TtdPlayerSeat,
  colour: TtdCamelColour,
  hexId: number,
): void {
  const scored = new Set(seat.oasisScored[colour] ?? []);
  for (const oasisId of ttdAdjacentOasisIds(state.boardSide, hexId, state.hexes)) {
    if (scored.has(oasisId)) continue;
    scored.add(oasisId);
    seat.oasisPoints += TTD_OASIS_POINTS;
  }
  seat.oasisScored[colour] = [...scored];
}

function applyEnclosureRewards(
  state: TtdState,
  seat: TtdPlayerSeat,
  colour: TtdCamelColour,
  enclosureHexIds: number[],
): void {
  const scored = new Set(seat.oasisScored[colour] ?? []);
  for (const id of enclosureHexIds) {
    const hex = state.hexes[id]!;
    hex.enclosed = true;
    claimWater(state, seat, hex);
    if (hex.hasOasis && !scored.has(id)) {
      scored.add(id);
      seat.oasisPoints += TTD_OASIS_POINTS;
    }
  }
  seat.oasisScored[colour] = [...scored];
}

function setup(players: Player[], options?: unknown): TtdState {
  const n = players.length;
  if (n < 2 || n > 5) throw new Error('Through the Desert ต้องมีผู้เล่น 2–5 คน');

  // Standard map is board-day; night kept for a future lobby variant.
  const { boardSide } = parseTtdLobbyOptions(options);
  // 2–3p small zone when Assets has shipped `smallMapExcluded` ids; else full board.
  const smallMap = n <= 3 && ttdSmallMapAvailable(boardSide);
  const playerOrder = shuffle(players.map((p) => p.id));
  const riders = shuffle([...TTD_RIDER_COLOURS]).slice(0, n);
  const seats: Record<string, TtdPlayerSeat> = {};

  playerOrder.forEach((id, i) => {
    const p = players.find((x) => x.id === id)!;
    seats[id] = {
      id,
      name: p.name,
      riderColour: riders[i]!,
      colours: [...TTD_CAMEL_COLOURS],
      waterTokens: [],
      oasisPoints: 0,
      oasisScored: {},
      enclosureIds: [],
    };
  });

  const state: TtdState = {
    phase: 'place_leaders',
    playerCount: n,
    smallMap,
    boardSide,
    playerOrder,
    activePlayerId: playerOrder[0]!,
    players: seats,
    hexes: initHexes(boardSide, smallMap),
    supply: emptySupply(n),
    enclosures: [],
    camelsLeftThisTurn: 0,
    camelTurnIndex: 0,
    endAfterTurn: false,
    pendingColourBans: n === 5 ? [...playerOrder] : [],
    bannedColours: [],
    firstLeaderColours: {},
    lastEvent:
      n === 5
        ? 'ผู้เล่น 5 คน — แต่ละคนเลือกสีคาราวานที่จะไม่ใช้ (คนละสี)'
        : 'วางลีดเดอร์ทีละตัว — ห้ามชิดโอเอซิสหรือลีดเดอร์อื่น',
    result: null,
    scoreBreakdown: null,
  };

  return state;
}

function handleBanColour(state: TtdState, playerId: string, colour: TtdCamelColour): TtdState {
  if (state.playerCount !== 5) return reject('เลือกแบนสีได้เฉพาะเกม 5 คน');
  if (state.pendingColourBans[0] !== playerId) return reject('ยังไม่ถึงตาคุณเลือกสี');
  if (!TTD_CAMEL_COLOURS.includes(colour)) return reject('สีคาราวานไม่ถูกต้อง');
  if (state.bannedColours.includes(colour)) return reject('สีนี้มีคนเลือกไปแล้ว');

  const seat = state.players[playerId]!;
  seat.colours = seat.colours.filter((c) => c !== colour);
  state.bannedColours.push(colour);
  state.pendingColourBans = state.pendingColourBans.slice(1);
  state.lastEvent = `${seat.name} ไม่ใช้คาราวานสี ${colour}`;

  if (state.pendingColourBans.length === 0) {
    state.activePlayerId = state.playerOrder[0]!;
    state.lastEvent = 'วางลีดเดอร์ทีละตัว — ห้ามชิดโอเอซิสหรือลีดเดอร์อื่น';
  } else {
    state.activePlayerId = state.pendingColourBans[0]!;
  }
  return state;
}

function handlePlaceLeader(
  state: TtdState,
  playerId: string,
  colour: TtdCamelColour,
  hexId: number,
): TtdState {
  if (state.phase !== 'place_leaders') return reject('ตอนนี้ไม่ใช่ช่วงวางลีดเดอร์');
  if (state.pendingColourBans.length > 0) return reject('ยังต้องเลือกสีที่จะไม่ใช้ก่อน');
  if (state.activePlayerId !== playerId) return reject('ยังไม่ถึงตาคุณ');
  const seat = state.players[playerId];
  if (!seat) return reject('ไม่พบผู้เล่น');

  const legalColours = ttdLegalLeaderColours(state, playerId);
  if (!legalColours.includes(colour)) return reject('เลือกสีลีดเดอร์นี้ไม่ได้');
  const legalHex = ttdLegalLeaderHexIds(state);
  if (!legalHex.includes(hexId)) return reject('วางลีดเดอร์ที่ช่องนี้ไม่ได้');

  const hex = state.hexes[hexId]!;
  hex.piece = { playerId, colour, isLeader: true };

  if (!state.firstLeaderColours[playerId]) {
    state.firstLeaderColours[playerId] = colour;
  }

  state.lastEvent = `${seat.name} วางลีดเดอร์สี ${colour}`;
  advanceAfterLeader(state);
  return state;
}

function handlePlaceCamel(
  state: TtdState,
  playerId: string,
  colour: TtdCamelColour,
  hexId: number,
): TtdState {
  if (state.phase !== 'place_camels') return reject('ตอนนี้ไม่ใช่ช่วงวางอูฐ');
  if (state.activePlayerId !== playerId) return reject('ยังไม่ถึงตาคุณ');
  if (state.camelsLeftThisTurn <= 0) return reject('วางครบในตาแล้ว');
  const seat = state.players[playerId];
  if (!seat) return reject('ไม่พบผู้เล่น');
  if (!seat.colours.includes(colour)) return reject('คุณไม่มีคาราวานสีนี้');
  if ((state.supply[colour] ?? 0) <= 0) return reject('กองอูฐสีนี้หมดแล้ว');

  const legal = ttdLegalCamelHexIds(state, playerId, colour);
  if (!legal.includes(hexId)) return reject('วางอูฐที่ช่องนี้ไม่ได้');

  const hex = state.hexes[hexId]!;
  state.supply[colour] -= 1;
  hex.piece = { playerId, colour, isLeader: false };

  claimWater(state, seat, hex);
  scoreOasisLinks(state, seat, colour, hexId);

  const newEnclosures = ttdDetectEnclosures(state, playerId, colour, hexId);
  for (const enc of newEnclosures) {
    state.enclosures.push(enc);
    seat.enclosureIds.push(enc.id);
    applyEnclosureRewards(state, seat, colour, enc.hexIds);
    state.lastEvent = `${seat.name} ล้อมพื้นที่ (${enc.scoringHexCount} ช่อง)`;
  }

  if (state.supply[colour] <= 0) {
    state.endAfterTurn = true;
  }

  state.camelsLeftThisTurn -= 1;
  if (!newEnclosures.length) {
    state.lastEvent = `${seat.name} วางอูฐสี ${colour}`;
  }

  if (state.camelsLeftThisTurn <= 0) {
    advanceAfterCamelTurn(state);
  } else if (!ttdPlayerHasAnyLegalCamel(state, playerId)) {
    // Cannot place second camel — end game per team rules
    state.lastEvent = `${seat.name} วางต่อไม่ได้ — จบเกม`;
    finishGame(state);
  }

  return state;
}

function onAction(state: TtdState, playerId: string, action: TtdAction): TtdState {
  const next = cloneState(state);
  switch (action.type) {
    case 'ban-colour':
      return handleBanColour(next, playerId, action.colour);
    case 'place-leader':
      return handlePlaceLeader(next, playerId, action.colour, action.hexId);
    case 'place-camel':
      return handlePlaceCamel(next, playerId, action.colour, action.hexId);
    default:
      return reject('แอ็กชันไม่รู้จัก');
  }
}

function toPublicHex(hex: TtdHexState): TtdPublicHex {
  // Board water markers are face-up; only claimed tokens in a seat are private.
  return {
    id: hex.id,
    waterPresent: hex.waterToken != null,
    waterToken: hex.waterToken,
    hasOasis: hex.hasOasis,
    enclosed: hex.enclosed,
    piece: hex.piece ? { ...hex.piece } : null,
  };
}

function toPublicPlayer(
  state: TtdState,
  seat: TtdPlayerSeat,
  revealWater: boolean,
): TtdPublicPlayer {
  const waterSum = seat.waterTokens.reduce((a, b) => a + b, 0);
  const area = ttdAreaPointsForPlayer(state, seat.id);
  return {
    id: seat.id,
    name: seat.name,
    riderColour: seat.riderColour,
    colours: [...seat.colours],
    waterTokenCount: seat.waterTokens.length,
    waterPoints: revealWater ? waterSum : null,
    oasisPoints: seat.oasisPoints,
    areaPointsPreview: area,
    enclosureCount: seat.enclosureIds.length,
    visibleScore: seat.oasisPoints + area + (revealWater ? waterSum : 0),
    caravanSizes: ttdAllCaravanSizes(state.hexes, seat.id),
  };
}

function getPlayerView(state: TtdState, playerId: string): TtdPlayerView {
  const revealWater = state.phase === 'game_over';
  const isActive = state.activePlayerId === playerId;
  const banning = state.pendingColourBans[0] === playerId;
  const canAct =
    state.phase !== 'game_over' &&
    ((state.pendingColourBans.length > 0 && banning) ||
      (state.pendingColourBans.length === 0 && isActive));

  const legalLeaderColours =
    canAct && state.phase === 'place_leaders' && state.pendingColourBans.length === 0
      ? ttdLegalLeaderColours(state, playerId)
      : [];
  const legalLeaderHexIds = legalLeaderColours.length > 0 ? ttdLegalLeaderHexIds(state) : [];

  const legalCamelHexIdsByColour: TtdPlayerView['legalCamelHexIdsByColour'] = {};
  if (canAct && state.phase === 'place_camels') {
    const seat = state.players[playerId];
    if (seat) {
      for (const c of seat.colours) {
        const ids = ttdLegalCamelHexIds(state, playerId, c);
        if (ids.length) legalCamelHexIdsByColour[c] = ids;
      }
    }
  }

  const me = state.players[playerId];

  return {
    phase: state.phase,
    playerCount: state.playerCount,
    smallMap: state.smallMap,
    boardSide: state.boardSide,
    playerOrder: [...state.playerOrder],
    activePlayerId: state.activePlayerId,
    myId: playerId,
    canAct,
    players: seatList(state).map((s) => toPublicPlayer(state, s, revealWater)),
    hexes: state.hexes.map((h) => toPublicHex(h)),
    supply: { ...state.supply },
    enclosures: state.enclosures.map((e) => ({ ...e, hexIds: [...e.hexIds] })),
    camelsLeftThisTurn: state.camelsLeftThisTurn,
    endAfterTurn: state.endAfterTurn,
    pendingColourBans: [...state.pendingColourBans],
    bannedColours: [...state.bannedColours],
    legalLeaderColours,
    legalLeaderHexIds,
    legalCamelHexIdsByColour,
    privateWaterTokens: me ? [...me.waterTokens] : [],
    lastEvent: state.lastEvent,
    result: state.result,
    scoreBreakdown: state.scoreBreakdown,
  };
}

function isGameOver(state: TtdState): GameResult | null {
  return state.phase === 'game_over' ? state.result : null;
}

export const throughTheDesertGame: GameDefinition<TtdState, TtdAction> = {
  id: THROUGH_THE_DESERT_ID,
  name: 'Through the Desert',
  description: 'วางอูฐสร้างคาราวาน เชื่อมโอเอซิส เก็บน้ำ และล้อมทะเลทราย — Reiner Knizia',
  minPlayers: 2,
  maxPlayers: 5,
  thumbnail:
    GAME_THUMBNAIL_BY_ID[THROUGH_THE_DESERT_ID] ?? '/games/through-the-desert/thumbnail.jpg',
  setup,
  onAction,
  getPlayerView,
  isGameOver,
};
