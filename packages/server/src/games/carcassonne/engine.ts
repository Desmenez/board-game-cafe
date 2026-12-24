import {
  CARCASSONNE_COLORS,
  CARCASSONNE_ID,
  CARCASSONNE_MAX_PLAYERS,
  CARCASSONNE_MEEPLES_PER_PLAYER,
  CARCASSONNE_MIN_PLAYERS,
  CARCASSONNE_START_ART_KEY,
  CARCASSONNE_START_LETTER,
  CARCASSONNE_TITLE,
  GAME_THUMBNAIL_BY_ID,
  assertCarcassonneArtEdgeIntegrity,
  assertCarcassonneTileTotals,
  buildBoardView,
  buildCarcassonneDrawPile,
  carcassonneCellKey,
  featureOccupied,
  getCarcassonneTileArt,
  getTileDef,
  listLegalMeepleSlots,
  listLegalTilePlacements,
  scoreCompletedFeatures,
  scoreEndGame,
  tileHasAnyLegalPlacement,
  type CarcassonneAction,
  type CarcassonneMotionMove,
  type CarcassonnePlayerView,
  type CarcassonneState,
  type GameDefinition,
  type GameResult,
  type Player,
} from 'shared';
import { GameActionRejectedError } from '../../game-action-rejected.js';

assertCarcassonneTileTotals();
assertCarcassonneArtEdgeIntegrity();

const reject = (message: string): never => {
  throw new GameActionRejectedError(message);
};

function cloneState(state: CarcassonneState): CarcassonneState {
  return structuredClone(state);
}

function pushMotion(state: CarcassonneState, moves: CarcassonneMotionMove[]): void {
  state.motionSeq += 1;
  state.motion = { seq: state.motionSeq, moves };
}

function currentPlayerId(state: CarcassonneState): string {
  return state.playerOrder[state.currentPlayerIndex]!;
}

function nextScoreId(state: CarcassonneState): string {
  state.scoreSeq += 1;
  return `score-${state.scoreSeq}`;
}

function nextTileId(state: CarcassonneState): string {
  state.tileSeq += 1;
  return `tile-${state.tileSeq}`;
}

function nextMeepleId(state: CarcassonneState): string {
  state.meepleSeq += 1;
  return `meeple-${state.meepleSeq}`;
}

/**
 * Draw until a placeable tile is found (discarding unplaceable ones),
 * or until the pile is empty.
 */
function drawPlaceableTile(state: CarcassonneState): void {
  state.drawnTile = null;
  const discardedLetters: string[] = [];
  while (state.drawPile.length > 0) {
    const artKey = state.drawPile.shift()!;
    const letter = getCarcassonneTileArt(artKey).letter;
    if (tileHasAnyLegalPlacement(state, letter)) {
      state.drawnTile = { id: nextTileId(state), letter, artKey };
      if (discardedLetters.length > 0) {
        pushMotion(state, [
          {
            kind: 'discard',
            playerId: currentPlayerId(state),
            count: discardedLetters.length,
          },
        ]);
      }
      return;
    }
    state.discardedCount += 1;
    discardedLetters.push(letter);
  }
}

function beginTurn(state: CarcassonneState): void {
  state.phase = 'placing_tile';
  state.lastPlacedTileId = null;
  state.returnedMeepleIdsThisTurn = [];
  // Keep lastScoreEvents until the next scoring pass overwrites them.
  drawPlaceableTile(state);
  const pid = currentPlayerId(state);
  const name = state.players[pid]!.name;
  if (!state.drawnTile) {
    // No placeable tiles left — end game (score remaining features).
    finishGame(state, 'ไม่มีไทล์ที่วางได้เหลือแล้ว');
    return;
  }
  state.lastEvent = `${name} จั่วไทล์แล้ว — วางไทล์บนกระดาน`;
  pushMotion(state, [{ kind: 'draw', playerId: pid, letter: state.drawnTile.letter }]);
}

function advanceToNextPlayer(state: CarcassonneState): void {
  if (state.drawPile.length === 0 && !state.drawnTile) {
    // Final tile already resolved — end after scoring.
    finishGame(state);
    return;
  }
  state.currentPlayerIndex = (state.currentPlayerIndex + 1) % state.playerOrder.length;
  beginTurn(state);
}

function finishGame(state: CarcassonneState, reasonPrefix?: string): void {
  const endEvents = scoreEndGame(state, () => nextScoreId(state));
  state.lastScoreEvents = endEvents;
  state.phase = 'game_over';
  state.drawnTile = null;
  state.lastPlacedTileId = null;

  const ranked = [...state.playerOrder].sort(
    (a, b) => state.players[b]!.score - state.players[a]!.score,
  );
  const top = state.players[ranked[0]!]!.score;
  const winners = ranked.filter((id) => state.players[id]!.score === top);
  const names = winners.map((id) => state.players[id]!.name).join(', ');
  const reason =
    winners.length > 1
      ? `เสมอที่ ${top} แต้ม — ${names} ชนะร่วมกัน`
      : `${names} ชนะด้วย ${top} แต้ม`;
  state.result = {
    winners,
    reason: reasonPrefix ? `${reasonPrefix} — ${reason}` : reason,
  };
  state.lastEvent = state.result.reason;
}

function afterMeeplePhase(state: CarcassonneState): void {
  const placedId = state.lastPlacedTileId;
  if (!placedId) return reject('ยังไม่ได้วางไทล์');
  const placed = Object.values(state.board).find((t) => t.id === placedId);
  if (!placed) return reject('ไม่พบไทล์ที่วาง');

  const events = scoreCompletedFeatures(state, placed, () => nextScoreId(state));
  state.lastScoreEvents = events;
  if (events.length) {
    pushMotion(state, [
      {
        kind: 'score',
        playerId: currentPlayerId(state),
        count: events.reduce((n, e) => n + e.points, 0),
      },
    ]);
  }

  const wasFinalTile = state.drawPile.length === 0;
  state.drawnTile = null;
  state.lastPlacedTileId = null;

  if (wasFinalTile) {
    finishGame(state);
    return;
  }
  advanceToNextPlayer(state);
}

function setup(players: Player[]): CarcassonneState {
  if (players.length < CARCASSONNE_MIN_PLAYERS || players.length > CARCASSONNE_MAX_PLAYERS) {
    return reject(`Carcassonne รองรับ ${CARCASSONNE_MIN_PLAYERS}–${CARCASSONNE_MAX_PLAYERS} คน`);
  }
  const playerOrder = players.map((p) => p.id);
  const seats: CarcassonneState['players'] = {};
  players.forEach((p, i) => {
    seats[p.id] = {
      id: p.id,
      name: p.name,
      color: CARCASSONNE_COLORS[i]!,
      score: 0,
      meeplesInSupply: CARCASSONNE_MEEPLES_PER_PLAYER,
    };
  });

  const startId = 'tile-1';
  const state: CarcassonneState = {
    phase: 'placing_tile',
    playerOrder,
    players: seats,
    currentPlayerIndex: 0,
    board: {
      [carcassonneCellKey(0, 0)]: {
        id: startId,
        letter: CARCASSONNE_START_LETTER,
        artKey: CARCASSONNE_START_ART_KEY,
        x: 0,
        y: 0,
        rotation: 0,
      },
    },
    meeples: [],
    drawPile: buildCarcassonneDrawPile(),
    discardedCount: 0,
    drawnTile: null,
    lastPlacedTileId: null,
    returnedMeepleIdsThisTurn: [],
    tileSeq: 1,
    meepleSeq: 0,
    scoreSeq: 0,
    lastScoreEvents: [],
    lastEvent: 'วางไทล์เริ่มต้นแล้ว — เริ่มเทิร์นแรก',
    result: null,
    motionSeq: 0,
  };

  beginTurn(state);
  return state;
}

function onAction(
  state: CarcassonneState,
  playerId: string,
  action: CarcassonneAction,
): CarcassonneState {
  const next = cloneState(state);
  if (next.phase === 'game_over') return reject('เกมจบแล้ว');
  if (playerId !== currentPlayerId(next)) return reject('ยังไม่ถึงเทิร์นของคุณ');

  if (action.type === 'place_tile') {
    if (next.phase !== 'placing_tile') return reject('ตอนนี้ไม่ใช่ขั้นวางไทล์');
    const drawn = next.drawnTile;
    if (!drawn) return reject('ไม่มีไทล์ในมือ');
    const { x, y, rotation } = action;
    if (rotation !== 0 && rotation !== 1 && rotation !== 2 && rotation !== 3) {
      return reject('มุมหมุนไม่ถูกต้อง');
    }
    const legal = listLegalTilePlacements(next, drawn.letter);
    const ok = legal.some((p) => p.x === x && p.y === y && p.rotation === rotation);
    if (!ok) return reject('วางไทล์ตรงนี้ไม่ได้ — ขอบไม่ตรงกันหรือไม่ติดไทล์อื่น');

    const placed = {
      id: drawn.id,
      letter: drawn.letter,
      artKey: drawn.artKey,
      x,
      y,
      rotation,
    };
    next.board[carcassonneCellKey(x, y)] = placed;
    next.lastPlacedTileId = placed.id;
    next.phase = 'placing_meeple';
    const name = next.players[playerId]!.name;
    next.lastEvent = `${name} วางไทล์ ${getTileDef(placed.letter).labelTh} — จะวางมีเปิลหรือข้าม?`;
    pushMotion(next, [{ kind: 'place_tile', playerId, tileId: placed.id, letter: placed.letter }]);

    const seat = next.players[playerId]!;
    if (seat.meeplesInSupply <= 0) {
      afterMeeplePhase(next);
    }
    return next;
  }

  if (action.type === 'place_meeple') {
    if (next.phase !== 'placing_meeple') return reject('ตอนนี้ไม่ใช่ขั้นวางมีเปิล');
    const placedTileId = next.lastPlacedTileId;
    if (!placedTileId) return reject('ยังไม่ได้วางไทล์');
    const seat = next.players[playerId]!;
    if (seat.meeplesInSupply <= 0) return reject('มีเปิลในกองไม่พอ');

    const { kind, featureIndex } = action;
    const slots = listLegalMeepleSlots(next, placedTileId);
    const slot = slots.find((s) => s.kind === kind && s.featureIndex === featureIndex);
    if (!slot) {
      if (featureOccupied(next, kind, placedTileId, featureIndex)) {
        return reject('ส่วนนี้มีมีเปิลอยู่แล้ว');
      }
      return reject('วางมีเปิลตรงนี้ไม่ได้');
    }

    const meepleId = nextMeepleId(next);
    next.meeples.push({
      id: meepleId,
      playerId,
      tileId: placedTileId,
      kind,
      featureIndex,
      farmer: slot.farmer,
    });
    seat.meeplesInSupply -= 1;
    pushMotion(next, [{ kind: 'place_meeple', playerId, tileId: placedTileId }]);
    afterMeeplePhase(next);
    return next;
  }

  if (action.type === 'skip_meeple') {
    if (next.phase !== 'placing_meeple') return reject('ตอนนี้ไม่ใช่ขั้นวางมีเปิล');
    afterMeeplePhase(next);
    return next;
  }

  return reject('แอ็กชันไม่รู้จัก');
}

function getPlayerView(state: CarcassonneState, playerId: string): CarcassonnePlayerView {
  const current = currentPlayerId(state);
  const isMe = playerId === current;
  const legalTilePlacements =
    isMe && state.phase === 'placing_tile' && state.drawnTile
      ? listLegalTilePlacements(state, state.drawnTile.letter)
      : [];
  const legalMeepleSlots =
    isMe && state.phase === 'placing_meeple' && state.lastPlacedTileId
      ? state.players[playerId]!.meeplesInSupply > 0
        ? listLegalMeepleSlots(state, state.lastPlacedTileId)
        : []
      : [];

  return {
    phase: state.phase,
    playerOrder: state.playerOrder,
    players: state.playerOrder.map((id) => {
      const p = state.players[id]!;
      return {
        id: p.id,
        name: p.name,
        color: p.color,
        score: p.score,
        meeplesInSupply: p.meeplesInSupply,
        meeplesOnBoard: state.meeples.filter((m) => m.playerId === id).length,
      };
    }),
    currentPlayerId: current,
    isAwaitingMe: isMe && state.phase !== 'game_over',
    board: buildBoardView(state),
    drawPileCount: state.drawPile.length,
    discardedCount: state.discardedCount,
    drawnTile: state.drawnTile,
    lastPlacedTileId: state.lastPlacedTileId,
    legalTilePlacements,
    legalMeepleSlots,
    lastScoreEvents: state.lastScoreEvents,
    lastEvent: state.lastEvent,
    result: state.result,
    motion: state.motion,
  };
}

function getAwaitingPlayerIds(state: CarcassonneState): string[] {
  if (state.phase === 'game_over') return [];
  return [currentPlayerId(state)];
}

function isGameOver(state: CarcassonneState): GameResult | null {
  return state.phase === 'game_over' ? state.result : null;
}

export const carcassonneGame: GameDefinition<CarcassonneState, CarcassonneAction> = {
  id: CARCASSONNE_ID,
  name: CARCASSONNE_TITLE,
  description: 'สร้างเมือง ถนน และทุ่งนา — วางไทล์และมีเปิล เก็บคะแนนเมื่อส่วนเสร็จ (รวมชาวนา)',
  minPlayers: CARCASSONNE_MIN_PLAYERS,
  maxPlayers: CARCASSONNE_MAX_PLAYERS,
  thumbnail: GAME_THUMBNAIL_BY_ID[CARCASSONNE_ID] ?? '',
  setup,
  onAction,
  getPlayerView,
  getAwaitingPlayerIds,
  isGameOver,
};
