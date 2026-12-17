import {
  GAME_THUMBNAIL_BY_ID,
  QUORIDOR_COLORS,
  QUORIDOR_ID,
  quoridorHasReachedGoal,
  quoridorIsLegalMove,
  quoridorIsLegalWallPlacement,
  quoridorLegalMoves,
  quoridorSeatSetup,
  quoridorSeatsForPlayerCount,
  quoridorStartPlayerError,
  quoridorWallsPerPlayer,
  type GameDefinition,
  type GameResult,
  type Player,
  type QuoridorAction,
  type QuoridorPlayer,
  type QuoridorPlayerView,
  type QuoridorState,
  type QuoridorWall,
} from 'shared';
import { GameActionRejectedError } from '../../game-action-rejected.js';

const reject = (message: string): never => {
  throw new GameActionRejectedError(message);
};

function cloneState(state: QuoridorState): QuoridorState {
  return structuredClone(state);
}

function nextPlayerId(state: QuoridorState, playerId: string): string {
  const idx = state.players.findIndex((p) => p.id === playerId);
  if (idx < 0) return playerId;
  return state.players[(idx + 1) % state.players.length]!.id;
}

function setup(players: Player[]): QuoridorState {
  const countError = quoridorStartPlayerError(players.length);
  if (countError) throw new Error(countError);
  const seats = quoridorSeatsForPlayerCount(players.length);
  if (seats.length === 0) {
    throw new Error('ควอริดอร์เล่นได้เฉพาะ 2 หรือ 4 คน');
  }

  const wallsEach = quoridorWallsPerPlayer(players.length);
  const seatsPlayers: QuoridorPlayer[] = seats.map((seat, i) => {
    const player = players[i]!;
    const { start } = quoridorSeatSetup(seat);
    return {
      id: player.id,
      name: player.name,
      color: QUORIDOR_COLORS[i]!,
      seat,
      wallsLeft: wallsEach,
      position: { ...start },
    };
  });

  return {
    phase: 'playing',
    players: seatsPlayers,
    walls: [],
    currentPlayerId: seatsPlayers[0]!.id,
    lastMove: null,
    result: null,
  };
}

function handleMove(
  state: QuoridorState,
  playerId: string,
  to: { r: number; c: number },
): QuoridorState {
  const me = state.players.find((p) => p.id === playerId);
  if (!me) return reject('ไม่พบผู้เล่น');

  if (!quoridorIsLegalMove(state.walls, state.players, me.position, to)) {
    return reject('เดินไปช่องนั้นไม่ได้');
  }

  const next = cloneState(state);
  const nextMe = next.players.find((p) => p.id === playerId)!;
  const from = { ...nextMe.position };
  nextMe.position = { r: to.r, c: to.c };
  next.lastMove = { kind: 'move', playerId, from, to: { r: to.r, c: to.c } };

  if (quoridorHasReachedGoal(nextMe.seat, nextMe.position)) {
    next.phase = 'game_over';
    next.result = {
      winners: [playerId],
      reason: `${nextMe.name} ถึงฝั่งตรงข้ามแล้ว`,
    };
    return next;
  }

  next.currentPlayerId = nextPlayerId(next, playerId);
  return next;
}

function handlePlaceWall(
  state: QuoridorState,
  playerId: string,
  wall: QuoridorWall,
): QuoridorState {
  const me = state.players.find((p) => p.id === playerId);
  if (!me) return reject('ไม่พบผู้เล่น');
  if (me.wallsLeft <= 0) return reject('คุณไม่มีกำแพงเหลือแล้ว');

  if (!quoridorIsLegalWallPlacement(state.walls, state.players, wall)) {
    return reject('วางกำแพงตรงนี้ไม่ได้');
  }

  const next = cloneState(state);
  const nextMe = next.players.find((p) => p.id === playerId)!;
  nextMe.wallsLeft -= 1;
  next.walls.push({ r: wall.r, c: wall.c, orientation: wall.orientation });
  next.lastMove = {
    kind: 'wall',
    playerId,
    wall: { r: wall.r, c: wall.c, orientation: wall.orientation },
  };
  next.currentPlayerId = nextPlayerId(next, playerId);
  return next;
}

function onAction(state: QuoridorState, playerId: string, action: QuoridorAction): QuoridorState {
  if (state.phase === 'game_over') return reject('เกมจบแล้ว');
  if (state.currentPlayerId !== playerId) return reject('ยังไม่ถึงตาคุณ');

  if (action.type === 'move') {
    const to = action.to;
    if (!to || !Number.isInteger(to.r) || !Number.isInteger(to.c)) {
      return reject('ตำแหน่งไม่ถูกต้อง');
    }
    return handleMove(state, playerId, to);
  }

  if (action.type === 'place-wall') {
    const wall = action.wall;
    if (!wall) return reject('กำแพงไม่ถูกต้อง');
    return handlePlaceWall(state, playerId, wall);
  }

  return reject('คำสั่งไม่ถูกต้อง');
}

function getPlayerView(state: QuoridorState, playerId: string): QuoridorPlayerView {
  const me = state.players.find((p) => p.id === playerId);
  const canAct = state.phase === 'playing' && state.currentPlayerId === playerId;
  const legalMoves =
    canAct && me ? quoridorLegalMoves(state.walls, state.players, me.position) : [];

  return {
    phase: state.phase,
    players: state.players,
    walls: state.walls,
    currentPlayerId: state.currentPlayerId,
    canAct,
    myId: playerId,
    mySeat: me?.seat ?? 'bottom',
    wallsLeft: me?.wallsLeft ?? 0,
    legalMoves,
    lastMove: state.lastMove,
    result: state.result,
  };
}

export const quoridor: GameDefinition<QuoridorState, QuoridorAction> = {
  id: QUORIDOR_ID,
  name: 'Quoridor',
  description: 'เดินหมากหรือวางกำแพง — ใครถึงฝั่งตรงข้ามก่อนชนะ',
  minPlayers: 2,
  maxPlayers: 4,
  thumbnail: GAME_THUMBNAIL_BY_ID[QUORIDOR_ID] ?? '',
  setup,
  onAction,
  getPlayerView,
  isGameOver: (state): GameResult | null => state.result,
};
