import {
  GAME_THUMBNAIL_BY_ID,
  KINGDOMINO_ASSET_URLS,
  KINGDOMINO_COLORS,
  KINGDOMINO_DOMINOES,
  KINGDOMINO_ID,
  KINGDOMINO_LINE_SIZE,
  assertKingdominoDominoTotals,
  emptyKingdom,
  getKingdominoDomino,
  listLegalPlacements,
  parseKingdominoLobbyOptions,
  placeDominoOnKingdom,
  resolveKingdominoWinners,
  scoreKingdom,
  type GameDefinition,
  type GameResult,
  type KingdominoAction,
  type KingdominoColor,
  type KingdominoKing,
  type KingdominoLineSlot,
  type KingdominoMotionMove,
  type KingdominoPlayerView,
  type KingdominoScoreBreakdown,
  type KingdominoState,
  type Player,
} from 'shared';
import { GameActionRejectedError } from '../../game-action-rejected.js';

assertKingdominoDominoTotals();

function reject(message: string): never {
  throw new GameActionRejectedError(message);
}

function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

function cloneState(state: KingdominoState): KingdominoState {
  return structuredClone(state);
}

function pushMotion(state: KingdominoState, moves: KingdominoMotionMove[]): void {
  state.motionSeq += 1;
  state.motion = { seq: state.motionSeq, moves };
}

function drawLine(pile: number[]): KingdominoLineSlot[] {
  if (pile.length < KINGDOMINO_LINE_SIZE) {
    reject('ไพ่ในกองไม่พอสำหรับแถวใหม่');
  }
  const drawn: number[] = [];
  for (let i = 0; i < KINGDOMINO_LINE_SIZE; i += 1) {
    drawn.push(pile.shift()!);
  }
  drawn.sort((a, b) => a - b);
  return drawn.map((dominoNumber) => ({ dominoNumber, kingId: null }));
}

function activeKing(state: KingdominoState): KingdominoKing | null {
  const id = state.turnKingOrder[state.turnKingIndex];
  if (!id) return null;
  return state.kings.find((k) => k.id === id) ?? null;
}

function pendingDominoForKing(state: KingdominoState, kingId: string): number | null {
  const slot = state.currentLine.find((s) => s.kingId === kingId);
  return slot?.dominoNumber ?? null;
}

function liveScore(state: KingdominoState, playerId: string): KingdominoScoreBreakdown {
  const seat = state.players[playerId]!;
  return scoreKingdom(seat.id, seat.name, seat.color, seat.kingdom, state.gridSize, {
    middleKingdom: state.middleKingdom,
    harmony: state.harmony,
  });
}

function finishGame(state: KingdominoState, reasonPrefix?: string): void {
  const scores = state.playerOrder.map((id) => liveScore(state, id));
  scores.sort((a, b) => b.total - a.total);
  const { winners, reason } = resolveKingdominoWinners(scores);
  state.scores = scores;
  state.phase = 'game_over';
  state.result = {
    winners,
    reason: reasonPrefix ? `${reasonPrefix} — ${reason}` : reason,
  };
  state.lastEvent = state.result.reason;
  state.turnKingOrder = [];
  state.turnKingIndex = 0;
}

function beginPlacePhase(state: KingdominoState): void {
  // Place order = king positions on currentLine, lowest number first (already sorted).
  const order = state.currentLine.filter((s) => s.kingId != null).map((s) => s.kingId!);
  state.phase = 'place';
  state.firstRoundPick = false;
  state.duelSetup = null;
  state.turnKingOrder = order;
  state.turnKingIndex = 0;
  const king = activeKing(state);
  const name = king ? state.players[king.playerId]!.name : '…';
  const domino = king ? pendingDominoForKing(state, king.id) : null;
  state.lastEvent = domino != null ? `${name} วางโดมิโน #${domino}` : `${name} วางโดมิโน`;
}

function discardUnpickedLeftover(state: KingdominoState, line: KingdominoLineSlot[]): void {
  state.lastDiscardedDomino = null;
  if (state.playerOrder.length !== 3) return;
  const leftover = line.find((s) => s.kingId == null);
  if (leftover) {
    state.lastDiscardedDomino = leftover.dominoNumber;
  }
}

function afterPickComplete(state: KingdominoState): void {
  if (state.firstRoundPick) {
    discardUnpickedLeftover(state, state.currentLine);
    // Drop unpicked leftover from the place line.
    state.currentLine = state.currentLine.filter((s) => s.kingId != null);
    state.nextLine = drawLine(state.drawPile);
    state.round = 1;
    beginPlacePhase(state);
    return;
  }

  // Promote nextLine → currentLine (3p leftover discarded).
  const source = state.nextLine ?? [];
  discardUnpickedLeftover(state, source);
  state.currentLine = source.filter((s) => s.kingId != null);
  state.nextLine = null;

  const isLastPlaceCycle = state.drawPile.length < KINGDOMINO_LINE_SIZE;
  if (!isLastPlaceCycle) {
    state.nextLine = drawLine(state.drawPile);
  }
  state.round += 1;
  beginPlacePhase(state);
}

function afterPlaceStep(state: KingdominoState, king: KingdominoKing): void {
  // Remove king from currentLine slot (tile consumed).
  const slot = state.currentLine.find((s) => s.kingId === king.id);
  if (slot) slot.kingId = null;

  const isLastRound = state.nextLine == null;
  if (isLastRound) {
    // Place only — advance to next king or finish.
    state.turnKingIndex += 1;
    if (state.turnKingIndex >= state.turnKingOrder.length) {
      finishGame(state, 'ครบทุกตา');
      return;
    }
    const next = activeKing(state);
    if (next) {
      const name = state.players[next.playerId]!.name;
      const domino = pendingDominoForKing(state, next.id);
      state.lastEvent = domino != null ? `${name} วางโดมิโน #${domino}` : `${name} วางโดมิโน`;
    }
    return;
  }

  // Switch to pick on nextLine for this same king, then continue.
  state.phase = 'pick';
  state.lastEvent = `${state.players[king.playerId]!.name} เลือกโดมิโนในแถวถัดไป`;
}

function advanceAfterPick(state: KingdominoState): void {
  // Mighty Duel opening: A picks 1, B picks 2, remaining auto to A.
  if (state.duelSetup) {
    state.turnKingIndex += 1;
    const line = state.currentLine;
    const free = line.filter((s) => s.kingId == null);
    const { pickerOrder, pickCount } = state.duelSetup;
    if (pickCount >= 3 && free.length === 1) {
      const aId = pickerOrder[0]!;
      const aKing = state.kings.find(
        (k) => k.playerId === aId && !line.some((s) => s.kingId === k.id),
      );
      if (aKing && free[0]) {
        free[0].kingId = aKing.id;
        pushMotion(state, [
          {
            kind: 'pick',
            playerId: aId,
            kingId: aKing.id,
            dominoNumber: free[0].dominoNumber,
            count: 1,
          },
        ]);
        state.lastEvent = `${state.players[aId]!.name} ได้โดมิโนที่เหลือ #${free[0].dominoNumber}`;
      }
      state.duelSetup = null;
      afterPickComplete(state);
      return;
    }
    if (state.turnKingIndex >= state.turnKingOrder.length) {
      afterPickComplete(state);
      return;
    }
    const king = activeKing(state);
    if (king) {
      state.lastEvent = `${state.players[king.playerId]!.name} เลือกโดมิโน`;
    }
    return;
  }

  if (state.firstRoundPick) {
    state.turnKingIndex += 1;
    if (state.turnKingIndex >= state.turnKingOrder.length) {
      afterPickComplete(state);
      return;
    }
    const king = activeKing(state);
    if (king) {
      state.lastEvent = `${state.players[king.playerId]!.name} เลือกโดมิโน`;
    }
    return;
  }

  // Mid-game: this king just finished place→pick. Next king must place.
  state.turnKingIndex += 1;
  if (state.turnKingIndex >= state.turnKingOrder.length) {
    afterPickComplete(state);
    return;
  }
  state.phase = 'place';
  const next = activeKing(state);
  if (next) {
    const name = state.players[next.playerId]!.name;
    const domino = pendingDominoForKing(state, next.id);
    state.lastEvent = domino != null ? `${name} วางโดมิโน #${domino}` : `${name} วางโดมิโน`;
  }
}

function setup(players: Player[], options?: unknown): KingdominoState {
  const n = players.length;
  if (n < 2 || n > 4) throw new Error('Kingdomino ต้องมีผู้เล่น 2–4 คน');

  const lobby = parseKingdominoLobbyOptions(options);
  const mighty = n === 2 && lobby.twoPlayerMode === 'mighty-duel';
  const gridSize: 5 | 7 = mighty ? 7 : 5;
  const roundsTotal = n === 2 && !mighty ? 6 : 12;

  const playerOrder = shuffle(players.map((p) => p.id));
  const colors = shuffle([...KINGDOMINO_COLORS]).slice(0, n) as KingdominoColor[];

  const seats: KingdominoState['players'] = {};
  playerOrder.forEach((id, i) => {
    const p = players.find((x) => x.id === id)!;
    seats[id] = {
      id,
      name: p.name,
      color: colors[i]!,
      kingdom: emptyKingdom(),
    };
  });

  const kings: KingdominoKing[] = [];
  if (n === 2) {
    playerOrder.forEach((id, i) => {
      const color = colors[i]!;
      kings.push(
        { id: `${id}-k0`, playerId: id, color, seatIndex: 0 },
        { id: `${id}-k1`, playerId: id, color, seatIndex: 1 },
      );
    });
  } else {
    playerOrder.forEach((id, i) => {
      kings.push({
        id: `${id}-k0`,
        playerId: id,
        color: colors[i]!,
        seatIndex: 0,
      });
    });
  }

  let pile = shuffle(KINGDOMINO_DOMINOES.map((d) => d.number));
  if (n === 2 && !mighty) {
    // Remove 24 at random unseen.
    pile = pile.slice(24);
  }

  const currentLine = drawLine(pile);
  const firstKingOrder = shuffle(kings.map((k) => k.id));

  let duelSetup: KingdominoState['duelSetup'] = null;
  let turnKingOrder = firstKingOrder;

  if (mighty) {
    // A = first in shuffled playerOrder, B = second.
    const a = playerOrder[0]!;
    const b = playerOrder[1]!;
    // Pick order: A king0, B king0, B king1 — then remaining auto to A king1.
    const aKings = kings.filter((k) => k.playerId === a);
    const bKings = kings.filter((k) => k.playerId === b);
    turnKingOrder = [aKings[0]!.id, bKings[0]!.id, bKings[1]!.id];
    duelSetup = { pickerOrder: [a, b], pickCount: 0 };
  }

  const state: KingdominoState = {
    phase: 'pick',
    playerOrder,
    players: seats,
    kings,
    drawPile: pile,
    gridSize,
    roundsTotal,
    round: 1,
    twoPlayerMode: lobby.twoPlayerMode,
    middleKingdom: lobby.middleKingdom,
    harmony: lobby.harmony,
    currentLine,
    nextLine: null,
    turnKingOrder,
    turnKingIndex: 0,
    firstRoundPick: true,
    duelSetup,
    lastDiscardedDomino: null,
    lastEvent: 'เกมเริ่ม — สุ่มลำดับราชา เลือกโดมิโนแถวแรก',
    result: null,
    scores: null,
    motionSeq: 0,
  };

  return state;
}

function handlePick(state: KingdominoState, playerId: string, lineIndex: number): KingdominoState {
  if (state.phase !== 'pick') reject('ยังไม่ถึงขั้นเลือกโดมิโน');
  const king = activeKing(state);
  if (!king || king.playerId !== playerId) reject('ยังไม่ถึงตาคุณ');

  const line = state.firstRoundPick ? state.currentLine : state.nextLine;
  if (!line) reject('ไม่มีแถวให้เลือก');
  if (lineIndex < 0 || lineIndex >= line.length) reject('ตำแหน่งโดมิโนไม่ถูกต้อง');
  const slot = line[lineIndex]!;
  if (slot.kingId != null) reject('โดมิโนนี้มีราชาอยู่แล้ว');

  // 3p leftover is still free until end of pick — picking it is allowed;
  // the unpicked one is discarded after.
  slot.kingId = king.id;
  pushMotion(state, [
    {
      kind: 'pick',
      playerId,
      kingId: king.id,
      dominoNumber: slot.dominoNumber,
      count: 1,
    },
  ]);
  state.lastEvent = `${state.players[playerId]!.name} จองโดมิโน #${slot.dominoNumber}`;

  if (state.duelSetup) {
    state.duelSetup = {
      ...state.duelSetup,
      pickCount: state.duelSetup.pickCount + 1,
    };
  }

  advanceAfterPick(state);
  return state;
}

function handlePlace(
  state: KingdominoState,
  playerId: string,
  action: Extract<KingdominoAction, { type: 'place-domino' }>,
): KingdominoState {
  if (state.phase !== 'place') reject('ยังไม่ถึงขั้นวางโดมิโน');
  const king = activeKing(state);
  if (!king || king.playerId !== playerId) reject('ยังไม่ถึงตาคุณ');

  const dominoNumber = pendingDominoForKing(state, king.id);
  if (dominoNumber == null) reject('ไม่มีโดมิโนที่ต้องวาง');

  const seat = state.players[playerId]!;
  const legal = listLegalPlacements(seat.kingdom, dominoNumber, state.gridSize);
  if (legal.length === 0) reject('วางไม่ได้ — ต้องทิ้งโดมิโน');

  const ok = legal.some(
    (p) => p.x === action.x && p.y === action.y && p.orientation === action.orientation,
  );
  if (!ok) reject('ตำแหน่งหรือทิศทางไม่ถูกต้อง');

  seat.kingdom = placeDominoOnKingdom(
    seat.kingdom,
    dominoNumber,
    action.x,
    action.y,
    action.orientation,
  );
  // Drop the claimed slot's domino from currentLine (keep row for order until all done).
  const slot = state.currentLine.find((s) => s.kingId === king.id);
  if (slot) {
    // Mark placed by clearing king after afterPlaceStep; keep number for history
  }

  pushMotion(state, [
    {
      kind: 'place',
      playerId,
      kingId: king.id,
      dominoNumber,
      count: 1,
    },
  ]);
  state.lastEvent = `${seat.name} วางโดมิโน #${dominoNumber}`;
  afterPlaceStep(state, king);
  return state;
}

function handleDiscard(state: KingdominoState, playerId: string): KingdominoState {
  if (state.phase !== 'place') reject('ยังไม่ถึงขั้นวางโดมิโน');
  const king = activeKing(state);
  if (!king || king.playerId !== playerId) reject('ยังไม่ถึงตาคุณ');

  const dominoNumber = pendingDominoForKing(state, king.id);
  if (dominoNumber == null) reject('ไม่มีโดมิโนที่ต้องทิ้ง');

  const seat = state.players[playerId]!;
  const legal = listLegalPlacements(seat.kingdom, dominoNumber, state.gridSize);
  if (legal.length > 0) reject('ยังมีที่วางได้ — ห้ามทิ้ง');

  seat.kingdom = {
    ...seat.kingdom,
    discardedCount: seat.kingdom.discardedCount + 1,
  };
  pushMotion(state, [
    {
      kind: 'discard',
      playerId,
      kingId: king.id,
      dominoNumber,
      count: 1,
    },
  ]);
  state.lastEvent = `${seat.name} ทิ้งโดมิโน #${dominoNumber} (วางไม่ได้)`;
  afterPlaceStep(state, king);
  return state;
}

function onAction(
  state: KingdominoState,
  playerId: string,
  action: KingdominoAction,
): KingdominoState {
  if (state.phase === 'game_over') reject('เกมจบแล้ว');
  const next = cloneState(state);

  switch (action.type) {
    case 'pick-domino':
      return handlePick(next, playerId, action.lineIndex);
    case 'place-domino':
      return handlePlace(next, playerId, action);
    case 'discard-domino':
      return handleDiscard(next, playerId);
    default: {
      const _exhaustive: never = action;
      void _exhaustive;
      reject('action ไม่รู้จัก');
    }
  }
}

function getAwaitingPlayerIds(state: KingdominoState): string[] {
  if (state.phase === 'game_over') return [];
  const king = activeKing(state);
  return king ? [king.playerId] : [];
}

function getPlayerView(state: KingdominoState, playerId: string): KingdominoPlayerView {
  const king = activeKing(state);
  const activePlayerId = king?.playerId ?? null;
  const canAct = Boolean(king && king.playerId === playerId && state.phase !== 'game_over');

  let pendingDominoNumber: number | null = null;
  let legalPlacements: KingdominoPlayerView['legalPlacements'] = [];
  let mustDiscard = false;

  if (canAct && state.phase === 'place' && king) {
    pendingDominoNumber = pendingDominoForKing(state, king.id);
    if (pendingDominoNumber != null) {
      const seat = state.players[playerId]!;
      legalPlacements = listLegalPlacements(seat.kingdom, pendingDominoNumber, state.gridSize);
      mustDiscard = legalPlacements.length === 0;
    }
  }

  return {
    phase: state.phase,
    playerOrder: state.playerOrder,
    players: state.playerOrder.map((id) => {
      const seat = state.players[id]!;
      const scoreLive = liveScore(state, id);
      return {
        id: seat.id,
        name: seat.name,
        color: seat.color,
        kingdom: seat.kingdom,
        scoreLive,
        discardedCount: seat.kingdom.discardedCount,
      };
    }),
    kings: state.kings,
    gridSize: state.gridSize,
    roundsTotal: state.roundsTotal,
    round: state.round,
    twoPlayerMode: state.twoPlayerMode,
    middleKingdom: state.middleKingdom,
    harmony: state.harmony,
    currentLine: state.currentLine,
    nextLine: state.nextLine,
    drawPileCount: state.drawPile.length,
    turnKingOrder: state.turnKingOrder,
    turnKingIndex: state.turnKingIndex,
    activeKingId: king?.id ?? null,
    activePlayerId,
    firstRoundPick: state.firstRoundPick,
    duelSetup: state.duelSetup,
    lastDiscardedDomino: state.lastDiscardedDomino,
    lastEvent: state.lastEvent,
    result: state.result,
    scores: state.scores,
    motion: state.motion,
    canAct,
    isAwaitingMe: canAct,
    pendingDominoNumber,
    legalPlacements,
    mustDiscard,
  };
}

export const kingdomino: GameDefinition<KingdominoState, KingdominoAction> = {
  id: KINGDOMINO_ID,
  name: 'Kingdomino',
  description: 'สร้างอาณาจักรโดมิโน เก็บมงกุฎให้ได้มากที่สุด',
  minPlayers: 2,
  maxPlayers: 4,
  thumbnail: GAME_THUMBNAIL_BY_ID[KINGDOMINO_ID] ?? KINGDOMINO_ASSET_URLS.cover,
  setup,
  onAction,
  getPlayerView,
  getAwaitingPlayerIds,
  isGameOver: (state): GameResult | null => state.result,
};

// Touch helper so unused import of getKingdominoDomino stays available for debugging.
void getKingdominoDomino;
