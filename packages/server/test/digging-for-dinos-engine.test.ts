import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DIGGING_FOR_DINOS_TILES_PER_ERA,
  DIGGING_FOR_DINOS_TOTAL_TILES,
  assertDfdCatalogIntegrity,
  dfdAddTileToMuseum,
  dfdBoardSizeForPlayers,
  dfdBuildPlayerScore,
  dfdCompareCompletedVpLists,
  dfdEffectiveLegalMoves,
  dfdEraTilePrototypes,
  dfdInitialDealCount,
  dfdLegalDestinationsForPaleo,
  dfdLiveScore,
  dfdRankWinners,
  dfdSpeciesDef,
  type DiggingForDinosAction,
  type DiggingForDinosPlayerView,
  type DiggingForDinosState,
  type DfdFossilTile,
  type DfdSpecies,
  type Player,
} from 'shared';
import { GameActionRejectedError } from '../src/game-action-rejected.js';
import { diggingForDinosGame, dfdSetupOrder } from '../src/games/digging-for-dinos/engine.js';
import { createDiggingForDinosState } from '../src/games/digging-for-dinos/rules.js';

function mockPlayers(n: number): Player[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `p${i}`,
    name: `ผู้เล่น ${i + 1}`,
    avatar: { style: 'botttsNeutral' as const, seed: `p${i}` },
    connected: true,
  }));
}

/** Deterministic shuffle RNG. */
function seqRandom(seed = 1): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s % 10000) / 10000;
  };
}

function act(
  state: DiggingForDinosState,
  playerId: string,
  action: DiggingForDinosAction,
): DiggingForDinosState {
  return diggingForDinosGame.onAction(state, playerId, action) as DiggingForDinosState;
}

function view(state: DiggingForDinosState, playerId: string): DiggingForDinosPlayerView {
  return diggingForDinosGame.getPlayerView!(state, playerId) as DiggingForDinosPlayerView;
}

function expectReject(fn: () => unknown, messageIncludes?: string) {
  assert.throws(fn, (err: unknown) => {
    assert.ok(err instanceof GameActionRejectedError);
    if (messageIncludes) assert.match(err.message, new RegExp(messageIncludes));
    return true;
  });
}

function makeTile(
  partial: Partial<DfdFossilTile> & Pick<DfdFossilTile, 'species' | 'pieceRow' | 'pieceCol'>,
): DfdFossilTile {
  const def = dfdSpeciesDef(partial.species);
  const piece = def.pieces.find((p) => p.row === partial.pieceRow && p.col === partial.pieceCol)!;
  return {
    id:
      partial.id ??
      `tile-${partial.species}-${partial.pieceRow}-${partial.pieceCol}-${Math.random()}`,
    era: partial.era ?? 1,
    species: partial.species,
    pieceRow: partial.pieceRow,
    pieceCol: partial.pieceCol,
    incompleteValue: partial.incompleteValue ?? piece.incompleteValue,
    artKey: partial.artKey ?? piece.artKey,
  };
}

describe('Digging for Dinos — catalog', () => {
  it('99-tile catalog invariant (3×33, 8 species, values, VPs)', () => {
    assert.doesNotThrow(() => assertDfdCatalogIntegrity());
    const prototypes = dfdEraTilePrototypes();
    assert.equal(prototypes.length, DIGGING_FOR_DINOS_TILES_PER_ERA);
    assert.equal(DIGGING_FOR_DINOS_TOTAL_TILES, 99);

    const counts: Record<string, number> = {};
    for (const p of prototypes) {
      counts[p.species] = (counts[p.species] ?? 0) + 1;
    }
    assert.equal(counts.velociraptor, 2);
    assert.equal(counts.deinosuchus, 2);
    assert.equal(counts.spinosaurus, 4);
    assert.equal(counts.pterodactyl, 4);
    assert.equal(counts.tyrannosaurus, 5);
    assert.equal(counts.brontosaurus, 5);
    assert.equal(counts.stegosaurus, 5);
    assert.equal(counts.triceratops, 6);

    assert.equal(dfdSpeciesDef('velociraptor').completedVp, 5);
    assert.equal(dfdSpeciesDef('spinosaurus').completedVp, 13);
    assert.equal(dfdSpeciesDef('tyrannosaurus').completedVp, 17);
    assert.equal(dfdSpeciesDef('triceratops').completedVp, 22);
  });
});

describe('Digging for Dinos — setup board sizes', () => {
  it('2P uses 4×4 with 17 left in Era 1', () => {
    assert.equal(dfdBoardSizeForPlayers(2), 4);
    assert.equal(dfdInitialDealCount(2), 16);
    const state = createDiggingForDinosState(mockPlayers(2), seqRandom(42));
    assert.equal(state.boardSize, 4);
    assert.equal(state.eraStacks[1].length, 17);
    assert.equal(state.eraStacks[2].length, 33);
    assert.equal(state.eraStacks[3].length, 33);
    let tiles = 0;
    for (const row of state.board) for (const cell of row) if (cell) tiles += 1;
    assert.equal(tiles, 16);
  });

  it('3P and 4P use 5×5 with 8 left in Era 1', () => {
    for (const n of [3, 4]) {
      assert.equal(dfdBoardSizeForPlayers(n), 5);
      const state = createDiggingForDinosState(mockPlayers(n), seqRandom(n * 11));
      assert.equal(state.boardSize, 5);
      assert.equal(state.eraStacks[1].length, 8);
      let tiles = 0;
      for (const row of state.board) for (const cell of row) if (cell) tiles += 1;
      assert.equal(tiles, 25);
    }
  });

  it('rejects invalid player counts', () => {
    expectReject(() => createDiggingForDinosState(mockPlayers(1)));
    expectReject(() => createDiggingForDinosState(mockPlayers(5)));
  });
});

describe('Digging for Dinos — reverse-snake setup', () => {
  it('Pass 1 CCW orthogonal from last, Pass 2 CW diagonal from first, then P0 starts', () => {
    const state = createDiggingForDinosState(mockPlayers(4), seqRandom(7));
    const order = state.playerOrder;
    assert.equal(dfdSetupOrder(order, 1).join(','), [...order].reverse().join(','));
    assert.equal(dfdSetupOrder(order, 2).join(','), order.join(','));

    assert.equal(state.phase, 'setup_place');
    assert.equal(state.setupPass, 1);
    assert.equal(state.setupPlayerId, order[order.length - 1]);

    // Place pass 1 for all (CCW)
    let s = state;
    for (const pid of dfdSetupOrder(order, 1)) {
      assert.equal(s.setupPlayerId, pid);
      assert.equal(s.setupPass, 1);
      const v = view(s, pid);
      assert.equal(v.setupFace, 'orthogonal');
      const cell = v.legalPlaceCells[0]!;
      s = act(s, pid, { type: 'place_paleontologist', row: cell.row, col: cell.col });
      const paleo = s.paleontologists.find((p) => p.playerId === pid && p.index === 0)!;
      assert.equal(paleo.face, 'orthogonal');
      assert.equal(paleo.row, cell.row);
    }

    assert.equal(s.setupPass, 2);
    assert.equal(s.setupPlayerId, order[0]);

    for (const pid of dfdSetupOrder(order, 2)) {
      assert.equal(s.setupPlayerId, pid);
      assert.equal(s.setupPass, 2);
      const v = view(s, pid);
      assert.equal(v.setupFace, 'diagonal');
      const cell = v.legalPlaceCells[0]!;
      s = act(s, pid, { type: 'place_paleontologist', row: cell.row, col: cell.col });
      const paleo = s.paleontologists.find((p) => p.playerId === pid && p.index === 1)!;
      assert.equal(paleo.face, 'diagonal');
    }

    assert.equal(s.phase, 'turn_move');
    assert.equal(s.currentPlayerId, s.firstPlayerId);
    assert.equal(s.firstPlayerId, order[0]);
  });
});

describe('Digging for Dinos — step & jump', () => {
  function boardStateWithPaleos(
    placements: Array<{ id: string; row: number; col: number; face: 'orthogonal' | 'diagonal' }>,
  ): DiggingForDinosState {
    const state = createDiggingForDinosState(mockPlayers(2), seqRandom(99));
    // Force past setup into turn_move with custom paleo positions.
    state.phase = 'turn_move';
    state.setupPlayerId = null;
    state.currentPlayerId = state.playerOrder[0]!;
    for (const paleo of state.paleontologists) {
      paleo.row = null;
      paleo.col = null;
    }
    for (const p of placements) {
      const paleo = state.paleontologists.find((x) => x.id === p.id)!;
      paleo.row = p.row;
      paleo.col = p.col;
      paleo.face = p.face;
    }
    // Ensure all board cells have tiles
    for (let r = 0; r < state.boardSize; r += 1) {
      for (let c = 0; c < state.boardSize; c += 1) {
        if (!state.board[r]![c]) {
          state.board[r]![c] = makeTile({
            species: 'velociraptor',
            pieceRow: 0,
            pieceCol: 0,
            id: `fill-${r}-${c}`,
          });
        }
      }
    }
    return state;
  }

  it('lands on adjacent open tile; jumps consecutive occupied to first open', () => {
    const state = boardStateWithPaleos([
      { id: 'p0-0', row: 0, col: 0, face: 'orthogonal' },
      { id: 'p0-1', row: 3, col: 3, face: 'diagonal' },
      { id: 'p1-0', row: 0, col: 1, face: 'orthogonal' },
      { id: 'p1-1', row: 0, col: 2, face: 'orthogonal' },
    ]);
    const mover = state.paleontologists.find((p) => p.id === 'p0-0')!;
    const dests = dfdLegalDestinationsForPaleo(state, mover);
    // Right: jump over (0,1) and (0,2) → land (0,3)
    assert.ok(dests.some((d) => d.row === 0 && d.col === 3));
    // Down: adjacent open (1,0)
    assert.ok(dests.some((d) => d.row === 1 && d.col === 0));
    // Cannot stop on occupied
    assert.ok(!dests.some((d) => d.row === 0 && d.col === 1));
    assert.ok(!dests.some((d) => d.row === 0 && d.col === 2));
  });

  it('cannot jump past an open tile or wrap / empty space', () => {
    const state = boardStateWithPaleos([
      { id: 'p0-0', row: 1, col: 1, face: 'orthogonal' },
      { id: 'p0-1', row: 3, col: 3, face: 'diagonal' },
      { id: 'p1-0', row: 2, col: 2, face: 'orthogonal' },
      { id: 'p1-1', row: 3, col: 0, face: 'orthogonal' },
    ]);
    // Clear a cell to create empty impassable space down from (1,1)
    state.board[2]![1] = null;
    const mover = state.paleontologists.find((p) => p.id === 'p0-0')!;
    const dests = dfdLegalDestinationsForPaleo(state, mover);
    // Down blocked by empty — no destination down
    assert.ok(!dests.some((d) => d.col === 1 && d.row > 1));
    // Right: adjacent open (1,2) — must land there, not jump further past it
    assert.ok(dests.some((d) => d.row === 1 && d.col === 2));
    assert.ok(!dests.some((d) => d.row === 1 && d.col === 3));
  });
});

describe('Digging for Dinos — stuck fallback', () => {
  it('only when neither pawn has a legal directional move', () => {
    const state = createDiggingForDinosState(mockPlayers(2), seqRandom(3));
    state.phase = 'turn_move';
    state.setupPlayerId = null;
    state.currentPlayerId = state.playerOrder[0]!;
    const p0 = state.playerOrder[0]!;
    // Place both of p0's paleos with no open cells in any direction (fill board with enemies
    // on every adjacent/diagonal ray destination — simpler: clear board edges).
    // Easier approach: put paleos in corners with empty neighbors so no open tile exists
    // along rays, but leave some open cells elsewhere for stuck fallback.
    for (const paleo of state.paleontologists) {
      paleo.row = null;
      paleo.col = null;
    }
    // Isolate p0-0 at (0,0) with empty board except (0,0) and (3,3)
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 4; c += 1) {
        state.board[r]![c] = null;
      }
    }
    state.board[0]![0] = makeTile({
      species: 'velociraptor',
      pieceRow: 0,
      pieceCol: 0,
      id: 'a',
    });
    state.board[3]![3] = makeTile({
      species: 'velociraptor',
      pieceRow: 1,
      pieceCol: 0,
      id: 'b',
    });
    state.board[1]![1] = makeTile({
      species: 'deinosuchus',
      pieceRow: 0,
      pieceCol: 0,
      id: 'c',
    });
    const p0_0 = state.paleontologists.find((p) => p.id === `${p0}-0`)!;
    const p0_1 = state.paleontologists.find((p) => p.id === `${p0}-1`)!;
    p0_0.row = 0;
    p0_0.col = 0;
    p0_0.face = 'orthogonal';
    p0_1.row = 3;
    p0_1.col = 3;
    p0_1.face = 'orthogonal';

    const eff = dfdEffectiveLegalMoves(state, p0);
    assert.equal(eff.stuckFallback, true);
    assert.ok(eff.moves[p0_0.id]?.some((c) => c.row === 1 && c.col === 1));
  });
});

describe('Digging for Dinos — museum / optional flip / end game', () => {
  it('duplicate species pieces start a new skeleton', () => {
    let seq = 0;
    const museum: import('shared').DfdSkeleton[] = [];
    const t1 = makeTile({ species: 'velociraptor', pieceRow: 0, pieceCol: 0, id: 'v1' });
    const t2 = makeTile({ species: 'velociraptor', pieceRow: 0, pieceCol: 0, id: 'v2' });
    dfdAddTileToMuseum(museum, t1, () => `sk-${++seq}`);
    dfdAddTileToMuseum(museum, t2, () => `sk-${++seq}`);
    assert.equal(museum.length, 2);
    assert.equal(museum[0]!.pieces.length, 1);
    assert.equal(museum[1]!.pieces.length, 1);
  });

  it('completing velociraptor enters optional flip; can flip moved, other, or skip', () => {
    const state = createDiggingForDinosState(mockPlayers(2), seqRandom(5));
    // Finish setup quickly
    let s = state;
    while (s.phase === 'setup_place') {
      const pid = s.setupPlayerId!;
      const cell = view(s, pid).legalPlaceCells[0]!;
      s = act(s, pid, { type: 'place_paleontologist', row: cell.row, col: cell.col });
    }

    const pid = s.currentPlayerId!;
    // Force museum almost complete + vacated tile completes velo
    const seat = s.seats[pid]!;
    seat.museum = [
      {
        id: 'sk-force',
        species: 'velociraptor',
        completed: false,
        pieces: [makeTile({ species: 'velociraptor', pieceRow: 0, pieceCol: 0, id: 'have' })],
      },
    ];

    const { moves } = dfdEffectiveLegalMoves(s, pid);
    const paleoId = Object.keys(moves)[0]!;
    const dest = moves[paleoId]![0]!;
    const paleo = s.paleontologists.find((p) => p.id === paleoId)!;
    const fromRow = paleo.row!;
    const fromCol = paleo.col!;
    // Put the missing velo piece under the paleo
    s.board[fromRow]![fromCol] = makeTile({
      species: 'velociraptor',
      pieceRow: 1,
      pieceCol: 0,
      id: 'need',
    });
    const faceBefore = paleo.face;
    s = act(s, pid, { type: 'move', paleontologistId: paleoId, row: dest.row, col: dest.col });
    assert.equal(s.phase, 'optional_flip');
    assert.equal(s.optionalFlipPlayerId, pid);
    const faceAfterMove = s.paleontologists.find((p) => p.id === paleoId)!.face;
    assert.notEqual(faceAfterMove, faceBefore); // flipped after move

    // Flip the moved pawn back
    s = act(s, pid, { type: 'optional_flip', paleontologistId: paleoId });
    assert.equal(s.paleontologists.find((p) => p.id === paleoId)!.face, faceBefore);
    assert.equal(s.phase, 'turn_move');
  });

  it('optional flip skip advances turn', () => {
    const state = createDiggingForDinosState(mockPlayers(2), seqRandom(8));
    let s = state;
    while (s.phase === 'setup_place') {
      const pid = s.setupPlayerId!;
      const cell = view(s, pid).legalPlaceCells[0]!;
      s = act(s, pid, { type: 'place_paleontologist', row: cell.row, col: cell.col });
    }
    const pid = s.currentPlayerId!;
    s.seats[pid]!.museum = [
      {
        id: 'sk-force',
        species: 'deinosuchus',
        completed: false,
        pieces: [makeTile({ species: 'deinosuchus', pieceRow: 0, pieceCol: 0, id: 'd0' })],
      },
    ];
    const { moves } = dfdEffectiveLegalMoves(s, pid);
    const paleoId = Object.keys(moves)[0]!;
    const dest = moves[paleoId]![0]!;
    const paleo = s.paleontologists.find((p) => p.id === paleoId)!;
    s.board[paleo.row!]![paleo.col!] = makeTile({
      species: 'deinosuchus',
      pieceRow: 0,
      pieceCol: 1,
      id: 'd1',
    });
    s = act(s, pid, { type: 'move', paleontologistId: paleoId, row: dest.row, col: dest.col });
    assert.equal(s.phase, 'optional_flip');
    s = act(s, pid, { type: 'optional_flip_skip' });
    assert.equal(s.phase, 'turn_move');
    assert.notEqual(s.currentPlayerId, pid);
  });

  it('4 completed dinos (incl. duplicates) trigger final round; equal turns; final pickup; scoring/tiebreak', () => {
    const state = createDiggingForDinosState(mockPlayers(3), seqRandom(12));
    let s = state;
    while (s.phase === 'setup_place') {
      const pid = s.setupPlayerId!;
      const cell = view(s, pid).legalPlaceCells[0]!;
      s = act(s, pid, { type: 'place_paleontologist', row: cell.row, col: cell.col });
    }

    const order = s.playerOrder;
    // Give p0 three completed dinos already; completing a 4th on their turn triggers final
    const p0 = order[0]!;
    const makeComplete = (species: DfdSpecies, id: string) => {
      const def = dfdSpeciesDef(species);
      return {
        id,
        species,
        completed: true as const,
        pieces: def.pieces.map((pc, i) =>
          makeTile({
            species,
            pieceRow: pc.row,
            pieceCol: pc.col,
            id: `${id}-${i}`,
          }),
        ),
      };
    };
    s.seats[p0]!.museum = [
      makeComplete('velociraptor', 'c1'),
      makeComplete('velociraptor', 'c2'),
      makeComplete('deinosuchus', 'c3'),
      {
        id: 'c4-partial',
        species: 'deinosuchus',
        completed: false,
        pieces: [makeTile({ species: 'deinosuchus', pieceRow: 0, pieceCol: 0, id: 'need-pair' })],
      },
    ];
    assert.equal(s.currentPlayerId, p0);
    const { moves } = dfdEffectiveLegalMoves(s, p0);
    const paleoId = Object.keys(moves)[0]!;
    const dest = moves[paleoId]![0]!;
    const paleo = s.paleontologists.find((p) => p.id === paleoId)!;
    s.board[paleo.row!]![paleo.col!] = makeTile({
      species: 'deinosuchus',
      pieceRow: 0,
      pieceCol: 1,
      id: 'complete-4th',
    });
    s = act(s, p0, { type: 'move', paleontologistId: paleoId, row: dest.row, col: dest.col });
    // Optional flip from deinosuchus
    if (s.phase === 'optional_flip') {
      s = act(s, p0, { type: 'optional_flip_skip' });
    }
    assert.equal(s.finalRound, true);
    assert.equal(s.finalTrigger, 'fourth_dino');
    // Remaining: p1 and p2 (indices after p0)
    assert.ok(s.finalRoundRemainingIds.length >= 1);

    // Play remaining final-round turns with stuck/any legal moves until game over
    let guard = 50;
    while (s.phase !== 'game_over' && guard > 0) {
      guard -= 1;
      if (s.phase === 'optional_flip') {
        s = act(s, s.optionalFlipPlayerId!, { type: 'optional_flip_skip' });
        continue;
      }
      if (s.phase === 'turn_move' && s.currentPlayerId) {
        const pid = s.currentPlayerId;
        const v = view(s, pid);
        const ids = Object.keys(v.legalMoves);
        if (ids.length === 0) break;
        const id = ids[0]!;
        const d = v.legalMoves[id]![0]!;
        s = act(s, pid, { type: 'move', paleontologistId: id, row: d.row, col: d.col });
        continue;
      }
      break;
    }
    assert.equal(s.phase, 'game_over');
    assert.ok(s.scores);
    assert.ok(s.result);

    // Tiebreaker helpers
    const a = dfdBuildPlayerScore('a', 'A', [
      makeComplete('triceratops', 't1'),
      makeComplete('velociraptor', 'v1'),
    ]);
    const b = dfdBuildPlayerScore('b', 'B', [
      makeComplete('triceratops', 't2'),
      makeComplete('deinosuchus', 'd1'),
    ]);
    // Same totals (22+5), same completed list [22,5] → tie
    assert.equal(a.total, b.total);
    assert.equal(dfdCompareCompletedVpLists(a.completedVpList, b.completedVpList), 0);
    assert.deepEqual(dfdRankWinners([a, b]).sort(), ['a', 'b']);

    const c = dfdBuildPlayerScore('c', 'C', [makeComplete('triceratops', 't3')]);
    // c has lower total
    assert.ok(a.total > c.total);
    assert.deepEqual(dfdRankWinners([a, c]), ['a']);
  });
});

describe('Digging for Dinos — anti-leak + simulations', () => {
  it('getPlayerView never leaks stack order', () => {
    const state = createDiggingForDinosState(mockPlayers(3), seqRandom(21));
    const v = view(state, state.playerOrder[0]!);
    const json = JSON.stringify(v);
    assert.ok(!('eraStacks' in v));
    assert.ok(!('nextSkeletonSeq' in v));
    assert.ok(!('motionSeq' in v));
    assert.ok(!json.includes('"nextSkeletonSeq"'));
    assert.ok(!json.includes('"motionSeq"'));
    assert.equal(typeof v.eraCounts[1], 'number');
    assert.equal(typeof v.eraCounts[2], 'number');
    assert.equal(typeof v.eraCounts[3], 'number');
    // No tile ids from face-down stacks should appear beyond board + museums
    const boardIds = new Set<string>();
    for (const row of v.board) {
      for (const cell of row) if (cell) boardIds.add(cell.id);
    }
    for (const seat of v.seats) {
      for (const sk of seat.museum) for (const p of sk.pieces) boardIds.add(p.id);
    }
    assert.ok(!json.includes('"eraStacks"'));
    // Face-down stack tile ids must not appear in the player view payload
    for (const era of [1, 2, 3] as const) {
      for (const tile of state.eraStacks[era]) {
        assert.ok(!json.includes(`"${tile.id}"`), `leaked stack tile ${tile.id}`);
        assert.ok(!boardIds.has(tile.id));
      }
    }
  });

  it('concurrent rooms keep independent skeleton ids and non-regressing motionSeq', () => {
    // Room A starts and advances far enough to allocate skeletons + motion.
    let roomA = createDiggingForDinosState(mockPlayers(2), seqRandom(201));
    while (roomA.phase === 'setup_place') {
      const pid = roomA.setupPlayerId!;
      const cell = view(roomA, pid).legalPlaceCells[0]!;
      roomA = act(roomA, pid, { type: 'place_paleontologist', row: cell.row, col: cell.col });
    }
    const aPid = roomA.currentPlayerId!;
    const aMoves = view(roomA, aPid).legalMoves;
    const aPaleoId = Object.keys(aMoves)[0]!;
    const aDest = aMoves[aPaleoId]![0]!;
    roomA = act(roomA, aPid, {
      type: 'move',
      paleontologistId: aPaleoId,
      row: aDest.row,
      col: aDest.col,
    });
    if (roomA.phase === 'optional_flip') {
      roomA = act(roomA, aPid, { type: 'optional_flip_skip' });
    }

    const roomASkeletonIdsBefore = Object.values(roomA.seats).flatMap((seat) =>
      seat.museum.map((sk) => sk.id),
    );
    const roomAMotionSeq = roomA.motionSeq;
    const roomANextSk = roomA.nextSkeletonSeq;
    assert.ok(
      roomASkeletonIdsBefore.length >= 1,
      'room A should have collected at least one skeleton',
    );
    assert.ok(roomAMotionSeq > 0, 'room A motionSeq should have advanced');
    assert.ok(roomANextSk >= 1);
    assert.equal(new Set(roomASkeletonIdsBefore).size, roomASkeletonIdsBefore.length);

    // Room B created afterward must not reset shared globals that would regress room A.
    const roomB = createDiggingForDinosState(mockPlayers(3), seqRandom(202));
    assert.equal(roomB.motionSeq, 0);
    assert.equal(roomB.nextSkeletonSeq, 0);
    assert.equal(
      roomA.motionSeq,
      roomAMotionSeq,
      'creating room B must not regress room A motionSeq',
    );
    assert.equal(roomA.nextSkeletonSeq, roomANextSk);

    // Continue room A: next skeleton id must continue from room A's counter (not restart at 1
    // and collide with an existing sk-1 after another room's setup reset a module global).
    if (roomA.phase === 'optional_flip') {
      roomA = act(roomA, roomA.optionalFlipPlayerId!, { type: 'optional_flip_skip' });
    }
    assert.equal(roomA.phase, 'turn_move');
    const pid2 = roomA.currentPlayerId!;
    const moves2 = view(roomA, pid2).legalMoves;
    const paleo2 = Object.keys(moves2)[0]!;
    const dest2 = moves2[paleo2]![0]!;
    const motionBefore = roomA.motionSeq;
    roomA = act(roomA, pid2, {
      type: 'move',
      paleontologistId: paleo2,
      row: dest2.row,
      col: dest2.col,
    });
    if (roomA.phase === 'optional_flip') {
      roomA = act(roomA, pid2, { type: 'optional_flip_skip' });
    }
    assert.ok(roomA.motionSeq > motionBefore, 'room A motionSeq must keep increasing');

    const roomASkeletonIdsAfter = Object.values(roomA.seats).flatMap((seat) =>
      seat.museum.map((sk) => sk.id),
    );
    assert.equal(new Set(roomASkeletonIdsAfter).size, roomASkeletonIdsAfter.length);
    assert.ok(roomASkeletonIdsAfter.length >= roomASkeletonIdsBefore.length);
    for (const id of roomASkeletonIdsBefore) {
      assert.ok(roomASkeletonIdsAfter.includes(id), `prior skeleton ${id} must remain unique`);
    }
  });

  it('randomized full-game simulations for 2, 3, and 4 players', () => {
    for (const n of [2, 3, 4]) {
      let s = createDiggingForDinosState(mockPlayers(n), seqRandom(100 + n));
      let guard = 5000;
      while (s.phase !== 'game_over' && guard > 0) {
        guard -= 1;
        if (s.phase === 'setup_place') {
          const pid = s.setupPlayerId!;
          const cells = view(s, pid).legalPlaceCells;
          assert.ok(cells.length > 0);
          const cell = cells[guard % cells.length]!;
          s = act(s, pid, { type: 'place_paleontologist', row: cell.row, col: cell.col });
          continue;
        }
        if (s.phase === 'optional_flip') {
          const pid = s.optionalFlipPlayerId!;
          if (guard % 3 === 0) {
            s = act(s, pid, { type: 'optional_flip_skip' });
          } else {
            const paleo = s.paleontologists.find((p) => p.playerId === pid)!;
            s = act(s, pid, { type: 'optional_flip', paleontologistId: paleo.id });
          }
          continue;
        }
        if (s.phase === 'turn_move') {
          const pid = s.currentPlayerId!;
          const v = view(s, pid);
          const ids = Object.keys(v.legalMoves);
          assert.ok(ids.length > 0, `no moves for ${pid} at n=${n}`);
          const id = ids[guard % ids.length]!;
          const dests = v.legalMoves[id]!;
          const d = dests[guard % dests.length]!;
          s = act(s, pid, { type: 'move', paleontologistId: id, row: d.row, col: d.col });
          continue;
        }
        break;
      }
      assert.equal(s.phase, 'game_over', `game should end for ${n}p (guard=${guard})`);
      assert.ok(s.scores);
      assert.ok(s.result?.winners.length);
      // Live score helper still works
      for (const seat of Object.values(s.seats)) {
        assert.equal(typeof dfdLiveScore(seat.museum), 'number');
      }
    }
  });
});
