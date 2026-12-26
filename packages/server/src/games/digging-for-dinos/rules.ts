import {
  DFD_PALEO_COLORS,
  DFD_SPECIES_DEFS,
  DIGGING_FOR_DINOS_DINO_TRIGGER,
  DIGGING_FOR_DINOS_MAX_PLAYERS,
  DIGGING_FOR_DINOS_MIN_PLAYERS,
  assertDfdCatalogIntegrity,
  dfdAddTileToMuseum,
  dfdBoardSizeForPlayers,
  dfdBuildPlayerScore,
  dfdCompletedCount,
  dfdEffectiveLegalMoves,
  dfdEraTilePrototypes,
  dfdFlipFace,
  dfdIsCellOpen,
  dfdLiveScore,
  dfdOpenCells,
  dfdPieceKey,
  dfdRankWinners,
  type DfdCoord,
  type DfdEra,
  type DfdFossilTile,
  type DfdMotionMove,
  type DfdPaleontologist,
  type DfdPaleoFace,
  type DiggingForDinosAction,
  type DiggingForDinosState,
  type Player,
} from 'shared';
import { GameActionRejectedError } from '../../game-action-rejected.js';

function reject(message: string): never {
  throw new GameActionRejectedError(message);
}

function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j]!, next[i]!];
  }
  return next;
}

function nextSkeletonId(state: DiggingForDinosState): string {
  state.nextSkeletonSeq += 1;
  return `sk-${state.nextSkeletonSeq}`;
}

function pushMotion(state: DiggingForDinosState, message: string, moves: DfdMotionMove[]): void {
  state.motionSeq += 1;
  state.motion = { seq: state.motionSeq, moves, message };
  state.lastEvent = message;
}

function buildEraStack(
  era: DfdEra,
  random: () => number,
  nextTileId: (era: DfdEra) => string,
): DfdFossilTile[] {
  const prototypes = dfdEraTilePrototypes();
  const tiles: DfdFossilTile[] = prototypes.map((p) => ({
    id: nextTileId(era),
    era,
    species: p.species,
    pieceRow: p.pieceRow,
    pieceCol: p.pieceCol,
    incompleteValue: p.incompleteValue,
    artKey: p.artKey,
  }));
  return shuffle(tiles, random);
}

function paleosOf(state: DiggingForDinosState, playerId: string): DfdPaleontologist[] {
  return state.paleontologists.filter((p) => p.playerId === playerId);
}

/**
 * Pass 1 (orthogonal): last player → first, counter-clockwise.
 * Pass 2 (diagonal): first → last, clockwise.
 */
export function dfdSetupOrder(playerOrder: readonly string[], pass: 1 | 2): string[] {
  if (pass === 1) {
    return [...playerOrder].reverse();
  }
  return [...playerOrder];
}

export function createDiggingForDinosState(
  players: Player[],
  random: () => number = Math.random,
): DiggingForDinosState {
  assertDfdCatalogIntegrity();
  const n = players.length;
  if (n < DIGGING_FOR_DINOS_MIN_PLAYERS || n > DIGGING_FOR_DINOS_MAX_PLAYERS) {
    reject(
      `Digging for Dinos รองรับ ${DIGGING_FOR_DINOS_MIN_PLAYERS}–${DIGGING_FOR_DINOS_MAX_PLAYERS} คน`,
    );
  }

  // Tile ids only exist for this setup pass — keep the counter local so
  // concurrent rooms never reset a shared module global.
  let tileSeq = 0;
  const nextTileId = (era: DfdEra): string => {
    tileSeq += 1;
    return `t${era}-${tileSeq}`;
  };

  const shuffled = shuffle(players, random);
  const playerOrder = shuffled.map((p) => p.id);
  const boardSize = dfdBoardSizeForPlayers(n);
  const dealCount = boardSize * boardSize;

  const era1 = buildEraStack(1, random, nextTileId);
  const era2 = buildEraStack(2, random, nextTileId);
  const era3 = buildEraStack(3, random, nextTileId);

  const board: (DfdFossilTile | null)[][] = Array.from({ length: boardSize }, () =>
    Array.from({ length: boardSize }, () => null),
  );
  for (let i = 0; i < dealCount; i += 1) {
    const tile = era1.shift();
    if (!tile) reject('Era 1 stack empty during setup');
    const row = Math.floor(i / boardSize);
    const col = i % boardSize;
    board[row]![col] = tile;
  }

  const seats: DiggingForDinosState['seats'] = {};
  const paleontologists: DfdPaleontologist[] = [];
  shuffled.forEach((p, idx) => {
    const color = DFD_PALEO_COLORS[idx]!;
    seats[p.id] = {
      id: p.id,
      name: p.name,
      color,
      museum: [],
    };
    paleontologists.push({
      id: `${p.id}-0`,
      playerId: p.id,
      index: 0,
      color,
      face: 'orthogonal',
      row: null,
      col: null,
    });
    paleontologists.push({
      id: `${p.id}-1`,
      playerId: p.id,
      index: 1,
      color,
      face: 'diagonal',
      row: null,
      col: null,
    });
  });

  const setupOrder = dfdSetupOrder(playerOrder, 1);
  const firstPlayerId = playerOrder[0]!;

  const state: DiggingForDinosState = {
    phase: 'setup_place',
    playerOrder,
    firstPlayerId,
    seats,
    boardSize,
    board,
    paleontologists,
    eraStacks: { 1: era1, 2: era2, 3: era3 },
    setupPass: 1,
    setupPlayerId: setupOrder[0]!,
    currentPlayerId: null,
    finalRound: false,
    finalTrigger: null,
    finalRoundRemainingIds: [],
    lastEvent: `วางนักขุดซากฟอสซิล (แนวฉาก +) — เริ่มจาก ${seats[setupOrder[0]!]!.name}`,
    motion: null,
    motionSeq: 0,
    nextSkeletonSeq: 0,
    result: null,
    scores: null,
    optionalFlipPlayerId: null,
    lastMovedPaleontologistId: null,
  };
  return state;
}

/** Draw top tile from the current non-empty Era stack (1 → 2 → 3). */
function drawFromEraStacks(
  state: DiggingForDinosState,
): { tile: DfdFossilTile; emptiedEra3: boolean } | null {
  for (const era of [1, 2, 3] as const) {
    const stack = state.eraStacks[era];
    if (stack.length > 0) {
      const tile = stack.shift()!;
      const emptiedEra3 = era === 3 && stack.length === 0;
      return { tile, emptiedEra3 };
    }
  }
  return null;
}

function triggerFinalRound(
  state: DiggingForDinosState,
  reason: 'era3_empty' | 'fourth_dino',
): void {
  if (state.finalRound) return;
  state.finalRound = true;
  state.finalTrigger = reason;
  const order = state.playerOrder;
  const currentId = state.currentPlayerId;
  if (!currentId) {
    state.finalRoundRemainingIds = [];
    return;
  }
  const idx = order.indexOf(currentId);
  // Remaining players after current through Pn-1 (exclusive of current — they just acted).
  state.finalRoundRemainingIds = order.slice(idx + 1);
}

function collectFinalPickup(state: DiggingForDinosState): void {
  for (const playerId of state.playerOrder) {
    const seat = state.seats[playerId]!;
    for (const paleo of paleosOf(state, playerId)) {
      if (paleo.row == null || paleo.col == null) continue;
      const tile = state.board[paleo.row]![paleo.col];
      if (!tile) continue;
      state.board[paleo.row]![paleo.col] = null;
      dfdAddTileToMuseum(seat.museum, tile, () => nextSkeletonId(state));
    }
  }
}

function endGame(state: DiggingForDinosState, reason: string): DiggingForDinosState {
  collectFinalPickup(state);
  const scores = state.playerOrder.map((id) => {
    const seat = state.seats[id]!;
    return dfdBuildPlayerScore(id, seat.name, seat.museum);
  });
  const winners = dfdRankWinners(scores);
  state.phase = 'game_over';
  state.scores = scores;
  state.result = { winners, reason };
  state.currentPlayerId = null;
  state.setupPlayerId = null;
  state.optionalFlipPlayerId = null;
  pushMotion(state, reason, [{ kind: 'score' }]);
  return state;
}

function advanceAfterTurn(state: DiggingForDinosState): DiggingForDinosState {
  if (state.finalRound) {
    if (state.finalRoundRemainingIds.length === 0) {
      return endGame(
        state,
        state.finalTrigger === 'fourth_dino'
          ? 'จบเกม — มีผู้เล่นครบ 4 ไดโนเสาร์ (เก็บชิ้นสุดท้ายใต้ตัวแล้ว)'
          : 'จบเกม — กองยุค 3 หมด (เก็บชิ้นสุดท้ายใต้ตัวแล้ว)',
      );
    }
    const nextId = state.finalRoundRemainingIds.shift()!;
    state.currentPlayerId = nextId;
    state.phase = 'turn_move';
    state.optionalFlipPlayerId = null;
    state.lastEvent = `รอบสุดท้าย · ตาของ ${state.seats[nextId]!.name}`;
    return state;
  }

  const order = state.playerOrder;
  const idx = order.indexOf(state.currentPlayerId!);
  const nextId = order[(idx + 1) % order.length]!;
  state.currentPlayerId = nextId;
  state.phase = 'turn_move';
  state.optionalFlipPlayerId = null;
  state.lastEvent = `ตาของ ${state.seats[nextId]!.name}`;
  return state;
}

function applyCollectAndRefill(
  state: DiggingForDinosState,
  playerId: string,
  fromRow: number,
  fromCol: number,
): { completedOptionalFlip: boolean } {
  const seat = state.seats[playerId]!;
  const vacated = state.board[fromRow]![fromCol];
  let completedOptionalFlip = false;

  if (vacated) {
    state.board[fromRow]![fromCol] = null;
    const { completedSkeleton } = dfdAddTileToMuseum(seat.museum, vacated, () =>
      nextSkeletonId(state),
    );
    if (completedSkeleton) {
      const def = DFD_SPECIES_DEFS[completedSkeleton.species];
      if (def.optionalFlip) {
        completedOptionalFlip = true;
      }
      if (dfdCompletedCount(seat.museum) >= DIGGING_FOR_DINOS_DINO_TRIGGER) {
        triggerFinalRound(state, 'fourth_dino');
      }
    }
  }

  const drawn = drawFromEraStacks(state);
  if (drawn) {
    state.board[fromRow]![fromCol] = drawn.tile;
    if (drawn.emptiedEra3) {
      triggerFinalRound(state, 'era3_empty');
    }
  }

  return { completedOptionalFlip };
}

function handlePlace(
  state: DiggingForDinosState,
  playerId: string,
  row: number,
  col: number,
): DiggingForDinosState {
  if (state.phase !== 'setup_place') reject('ยังไม่ใช่ช่วงวางนักขุด');
  if (state.setupPlayerId !== playerId) reject('ยังไม่ถึงตาคุณวาง');
  if (!dfdIsCellOpen(state, row, col)) reject('ช่องนี้วางไม่ได้');

  const face: DfdPaleoFace = state.setupPass === 1 ? 'orthogonal' : 'diagonal';
  const index: 0 | 1 = state.setupPass === 1 ? 0 : 1;
  const paleo = paleosOf(state, playerId).find((p) => p.index === index);
  if (!paleo) reject('ไม่พบนักขุด');
  if (paleo.row != null) reject('วางนักขุดนี้แล้ว');

  paleo.row = row;
  paleo.col = col;
  paleo.face = face;

  pushMotion(
    state,
    `${state.seats[playerId]!.name} วางนักขุด (${face === 'orthogonal' ? '+' : '×'})`,
    [{ kind: 'place', playerId, paleontologistId: paleo.id, to: { row, col } }],
  );

  const order = dfdSetupOrder(state.playerOrder, state.setupPass);
  const pos = order.indexOf(playerId);
  if (pos < order.length - 1) {
    state.setupPlayerId = order[pos + 1]!;
    return state;
  }

  // End of this pass
  if (state.setupPass === 1) {
    state.setupPass = 2;
    const nextOrder = dfdSetupOrder(state.playerOrder, 2);
    state.setupPlayerId = nextOrder[0]!;
    state.lastEvent = `วางนักขุดซากฟอสซิล (แนวทแยง ×) — เริ่มจาก ${state.seats[nextOrder[0]!]!.name}`;
    return state;
  }

  // Setup complete — P0 starts
  state.phase = 'turn_move';
  state.setupPlayerId = null;
  state.currentPlayerId = state.firstPlayerId;
  state.lastEvent = `เริ่มเกม — ตาของ ${state.seats[state.firstPlayerId]!.name}`;
  return state;
}

function handleMove(
  state: DiggingForDinosState,
  playerId: string,
  paleontologistId: string,
  row: number,
  col: number,
): DiggingForDinosState {
  if (state.phase !== 'turn_move') reject('ยังไม่ใช่ช่วงเดิน');
  if (state.currentPlayerId !== playerId) reject('ยังไม่ถึงตาคุณ');

  const paleo = state.paleontologists.find((p) => p.id === paleontologistId);
  if (!paleo || paleo.playerId !== playerId) reject('นักขุดไม่ถูกต้อง');
  if (paleo.row == null || paleo.col == null) reject('นักขุดยังไม่อยู่บนกระดาน');

  const { moves } = dfdEffectiveLegalMoves(state, playerId);
  const legal = moves[paleontologistId] ?? [];
  if (!legal.some((c) => c.row === row && c.col === col)) {
    reject('เดินไปช่องนี้ไม่ได้');
  }

  const fromRow = paleo.row;
  const fromCol = paleo.col;
  paleo.row = row;
  paleo.col = col;
  paleo.face = dfdFlipFace(paleo.face);
  state.lastMovedPaleontologistId = paleo.id;

  const movesLog: DfdMotionMove[] = [
    {
      kind: 'move',
      playerId,
      paleontologistId: paleo.id,
      from: { row: fromRow, col: fromCol },
      to: { row, col },
    },
    { kind: 'flip', playerId, paleontologistId: paleo.id },
  ];

  const { completedOptionalFlip } = applyCollectAndRefill(state, playerId, fromRow, fromCol);
  movesLog.push({ kind: 'collect', playerId, from: { row: fromRow, col: fromCol } });
  movesLog.push({ kind: 'refill', to: { row: fromRow, col: fromCol } });

  const seat = state.seats[playerId]!;
  pushMotion(
    state,
    `${seat.name} เดินนักขุด · คะแนน ${dfdLiveScore(seat.museum)} · ไดโน ${dfdCompletedCount(seat.museum)}/4`,
    movesLog,
  );

  if (completedOptionalFlip) {
    state.phase = 'optional_flip';
    state.optionalFlipPlayerId = playerId;
    state.lastEvent = `${seat.name} ประกอบไดโนเสาร์เล็กครบ — เลือกพลิกนักขุดหรือข้าม`;
    return state;
  }

  return advanceAfterTurn(state);
}

function handleOptionalFlip(
  state: DiggingForDinosState,
  playerId: string,
  paleontologistId: string | null,
): DiggingForDinosState {
  if (state.phase !== 'optional_flip') reject('ยังไม่ใช่ช่วงพลิกพิเศษ');
  if (state.optionalFlipPlayerId !== playerId) reject('ยังไม่ถึงตาคุณพลิก');

  if (paleontologistId != null) {
    const paleo = state.paleontologists.find((p) => p.id === paleontologistId);
    if (!paleo || paleo.playerId !== playerId) reject('นักขุดไม่ถูกต้อง');
    paleo.face = dfdFlipFace(paleo.face);
    pushMotion(state, `${state.seats[playerId]!.name} พลิกนักขุดพิเศษ`, [
      { kind: 'flip', playerId, paleontologistId: paleo.id },
    ]);
  } else {
    state.lastEvent = `${state.seats[playerId]!.name} ข้ามการพลิกพิเศษ`;
  }

  state.optionalFlipPlayerId = null;
  return advanceAfterTurn(state);
}

export function applyDiggingForDinosAction(
  state: DiggingForDinosState,
  playerId: string,
  action: DiggingForDinosAction,
): DiggingForDinosState {
  const next = structuredClone(state);
  switch (action.type) {
    case 'place_paleontologist':
      return handlePlace(next, playerId, action.row, action.col);
    case 'move':
      return handleMove(next, playerId, action.paleontologistId, action.row, action.col);
    case 'optional_flip':
      return handleOptionalFlip(next, playerId, action.paleontologistId);
    case 'optional_flip_skip':
      return handleOptionalFlip(next, playerId, null);
    default:
      reject('แอ็กชันไม่รู้จัก');
  }
}

export function awaitingDiggingForDinosPlayerIds(state: DiggingForDinosState): string[] {
  if (state.phase === 'game_over') return [];
  if (state.phase === 'setup_place' && state.setupPlayerId) return [state.setupPlayerId];
  if (state.phase === 'optional_flip' && state.optionalFlipPlayerId) {
    return [state.optionalFlipPlayerId];
  }
  if (state.phase === 'turn_move' && state.currentPlayerId) return [state.currentPlayerId];
  return [];
}

export function toDiggingForDinosPlayerView(
  state: DiggingForDinosState,
  playerId: string,
): import('shared').DiggingForDinosPlayerView {
  const awaiting = awaitingDiggingForDinosPlayerIds(state);
  const canAct = awaiting.includes(playerId);

  let legalMoves: Record<string, DfdCoord[]> = {};
  let stuckFallback = false;
  let legalPlaceCells: DfdCoord[] = [];

  if (canAct && state.phase === 'turn_move') {
    const eff = dfdEffectiveLegalMoves(state, playerId);
    legalMoves = eff.moves;
    stuckFallback = eff.stuckFallback;
  } else if (canAct && state.phase === 'setup_place') {
    legalPlaceCells = dfdOpenCells(state);
  }

  const setupFace =
    state.phase === 'setup_place'
      ? state.setupPass === 1
        ? ('orthogonal' as const)
        : ('diagonal' as const)
      : null;

  return {
    phase: state.phase,
    playerOrder: [...state.playerOrder],
    firstPlayerId: state.firstPlayerId,
    boardSize: state.boardSize,
    board: state.board.map((row) => row.map((cell) => (cell ? { ...cell } : null))),
    paleontologists: state.paleontologists.map((p) => ({ ...p })),
    seats: state.playerOrder.map((id) => {
      const seat = state.seats[id]!;
      return {
        id: seat.id,
        name: seat.name,
        color: seat.color,
        museum: seat.museum.map((s) => ({
          ...s,
          pieces: s.pieces.map((p) => ({ ...p })),
        })),
        completedCount: dfdCompletedCount(seat.museum),
        liveScore: dfdLiveScore(seat.museum),
      };
    }),
    eraCounts: {
      1: state.eraStacks[1].length,
      2: state.eraStacks[2].length,
      3: state.eraStacks[3].length,
    },
    setupPass: state.setupPass,
    setupPlayerId: state.setupPlayerId,
    setupFace,
    currentPlayerId: state.currentPlayerId,
    finalRound: state.finalRound,
    finalTrigger: state.finalTrigger,
    lastEvent: state.lastEvent,
    motion: state.motion ? structuredClone(state.motion) : null,
    result: state.result,
    scores: state.scores,
    optionalFlipPlayerId: state.optionalFlipPlayerId,
    lastMovedPaleontologistId: state.lastMovedPaleontologistId,
    myPlayerId: playerId,
    awaitingPlayerIds: awaiting,
    legalMoves,
    stuckFallback,
    legalPlaceCells,
    canAct,
  };
}

/** Test helper: force a deterministic board / stack layout. */
export function createDiggingForDinosStateForTest(
  players: Player[],
  random: () => number = Math.random,
): DiggingForDinosState {
  return createDiggingForDinosState(players, random);
}

export { dfdPieceKey };
