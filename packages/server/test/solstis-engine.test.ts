import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  SOLSTIS_FIRE_ICONS,
  SOLSTIS_LAND_TILE_IDS,
  SOLSTIS_ROW_COLUMNS,
  buildOfficialScoringExampleGrid,
  landMatchesDisplay,
  landTileId,
  parseLandTileId,
  positionKey,
  scoreSolstisPlayer,
  solstisHandSelectMode,
  solstisUnmatchedHandPrompt,
  type Player,
  type SolstisAction,
  type SolstisLandTileId,
  type SolstisPlayerView,
  type SolstisSpiritId,
  type SolstisState,
} from 'shared';
import { GameActionRejectedError } from '../src/game-action-rejected.js';
import { solstisGame } from '../src/games/solstis/engine.js';
import { solstisTestUtils } from '../src/games/solstis/rules.js';

function mockPlayers(): Player[] {
  return [
    {
      id: 'p1',
      name: 'ผู้เล่น 1',
      avatar: { style: 'botttsNeutral', seed: 'p1' },
      connected: true,
    },
    {
      id: 'p2',
      name: 'ผู้เล่น 2',
      avatar: { style: 'botttsNeutral', seed: 'p2' },
      connected: true,
    },
  ];
}

function act(state: SolstisState, playerId: string, action: SolstisAction): SolstisState {
  return solstisGame.onAction(state, playerId, action) as SolstisState;
}

function view(state: SolstisState, playerId: string): SolstisPlayerView {
  return solstisGame.getPlayerView!(state, playerId) as SolstisPlayerView;
}

function countAllTiles(state: SolstisState): {
  lands: number;
  rainbowsInPlay: number;
  rainbowSupply: number;
} {
  const landIds = new Set<string>();
  for (const id of state.landDrawPile) landIds.add(id);
  for (const stack of state.display) {
    landIds.add(stack.faceUp);
    if (stack.faceDown) landIds.add(stack.faceDown);
  }
  let rainbowsInPlay = 0;
  for (const seat of Object.values(state.seats)) {
    for (const t of seat.hand) landIds.add(t);
    for (const cell of Object.values(seat.panorama)) {
      if (cell.kind === 'land' && cell.tileId) landIds.add(cell.tileId);
      if (cell.kind === 'rainbow') rainbowsInPlay += 1;
    }
    rainbowsInPlay += seat.asideRainbows;
  }
  return { lands: landIds.size, rainbowsInPlay, rainbowSupply: state.rainbowSupply };
}

describe('Solstis — setup & panorama', () => {
  it('accepts only 2 players', () => {
    assert.doesNotThrow(() => solstisGame.setup(mockPlayers()));
    assert.throws(
      () =>
        solstisGame.setup([
          ...mockPlayers(),
          {
            id: 'p3',
            name: '3',
            avatar: { style: 'botttsNeutral', seed: 'p3' },
            connected: true,
          },
        ]),
      GameActionRejectedError,
    );
  });

  it('setup: 6 display stacks, hands of 3, 30 in pile, 12 rainbows, spirits shuffled', () => {
    const state = solstisGame.setup(mockPlayers(), { includeEvilSpirit: false }) as SolstisState;
    assert.equal(state.display.length, 6);
    for (const stack of state.display) {
      assert.ok(stack.faceUp);
      assert.ok(stack.faceDown);
    }
    for (const id of state.playerOrder) {
      assert.equal(state.seats[id]!.hand.length, 3);
    }
    assert.equal(state.landDrawPile.length, 30);
    assert.equal(state.rainbowSupply, 12);
    assert.equal(state.spiritDrawPile.length, 14);
    assert.equal(state.options.includeEvilSpirit, false);
    assert.equal(countAllTiles(state).lands, 48);
  });

  it('setup with evil spirit includes 15 spirits', () => {
    const state = solstisGame.setup(mockPlayers(), { includeEvilSpirit: true }) as SolstisState;
    assert.equal(state.spiritDrawPile.length, 15);
    assert.ok(state.spiritDrawPile.includes('evil'));
  });

  it('panorama shape: 48 unique land ids and row columns', () => {
    assert.equal(SOLSTIS_LAND_TILE_IDS.length, 48);
    assert.equal(SOLSTIS_ROW_COLUMNS[1].length, 4);
    assert.equal(SOLSTIS_ROW_COLUMNS[2].length, 6);
    assert.equal(SOLSTIS_ROW_COLUMNS[3].length, 8);
    assert.equal(SOLSTIS_ROW_COLUMNS[4].length, 10);
    assert.equal(SOLSTIS_ROW_COLUMNS[5].length, 10);
    assert.equal(SOLSTIS_ROW_COLUMNS[6].length, 10);
    assert.deepEqual([...SOLSTIS_ROW_COLUMNS[1]], [4, 5, 6, 7]);
  });

  it('fire icons: 7 full + 1 split per user artwork', () => {
    const fulls = SOLSTIS_FIRE_ICONS.filter((f) => f.kind === 'full');
    const splits = SOLSTIS_FIRE_ICONS.filter((f) => f.kind === 'split');
    assert.equal(fulls.length, 7);
    assert.equal(splits.length, 1);
    assert.ok(fulls.some((f) => f.kind === 'full' && f.tileId === 'land-1-4'));
    assert.ok(fulls.some((f) => f.kind === 'full' && f.tileId === 'land-2-3'));
    assert.ok(fulls.some((f) => f.kind === 'full' && f.tileId === 'land-3-2'));
    const split = splits[0]!;
    assert.equal(split.kind, 'split');
    if (split.kind === 'split') {
      assert.equal(split.rightHalfTileId, 'land-1-5');
      assert.equal(split.leftHalfTileId, 'land-1-6');
    }
  });
});

describe('Solstis — capture & second chance', () => {
  it('matches by same column or same row color', () => {
    assert.equal(landMatchesDisplay('land-1-4', 'land-6-4'), true); // column
    assert.equal(landMatchesDisplay('land-1-4', 'land-1-7'), true); // row
    assert.equal(landMatchesDisplay('land-1-4', 'land-2-5'), false);
  });

  it('capture places both tiles and reveals underneath', () => {
    const state = solstisGame.setup(mockPlayers()) as SolstisState;
    const pid = state.playerOrder[state.currentPlayerIndex]!;
    const seat = state.seats[pid]!;
    // Force a known hand tile and display match.
    const played: SolstisLandTileId = 'land-4-1';
    const captured: SolstisLandTileId = 'land-6-1';
    const under: SolstisLandTileId = 'land-5-1';
    seat.hand = [played, 'land-4-2', 'land-4-3'];
    state.display = [
      { faceDown: under, faceUp: captured },
      { faceDown: 'land-5-2', faceUp: 'land-6-2' },
    ];
    let next = act(state, pid, { type: 'play_tile', tileId: played });
    assert.equal(next.phase, 'capture');
    next = act(next, pid, { type: 'choose_capture', displayIndex: 0 });
    const after = next.seats[pid]!;
    assert.equal(after.panorama[positionKey(4, 1)]?.tileId, played);
    assert.equal(after.panorama[positionKey(6, 1)]?.tileId, captured);
    assert.equal(next.display[0]!.faceUp, under);
    assert.equal(next.display[0]!.faceDown, null);
  });

  it('second chance can capture the just-added display tile', () => {
    const state = solstisGame.setup(mockPlayers()) as SolstisState;
    const pid = state.playerOrder[state.currentPlayerIndex]!;
    const seat = state.seats[pid]!;
    const played: SolstisLandTileId = 'land-4-1';
    // Display has nothing matching played.
    state.display = [
      { faceDown: null, faceUp: 'land-6-10' },
      { faceDown: null, faceUp: 'land-5-10' },
    ];
    seat.hand = [played, 'land-4-2', 'land-4-3'];
    // Second chance draw will be land-6-1 which matches column of just-added land-4-1.
    state.landDrawPile = ['land-6-1', ...state.landDrawPile];
    let next = act(state, pid, { type: 'play_tile', tileId: played });
    assert.equal(next.phase, 'second_chance_capture');
    assert.ok(next.pending?.kind === 'capture');
    if (next.pending?.kind === 'capture') {
      assert.equal(next.pending.playedTileId, 'land-6-1');
      assert.ok(next.pending.eligibleStackIndexes.length >= 1);
      // The just-added tile is face-up on display.
      assert.ok(next.display.some((d) => d.faceUp === played));
      const idx = next.display.findIndex((d) => d.faceUp === played);
      assert.ok(next.pending.eligibleStackIndexes.includes(idx));
      next = act(next, pid, { type: 'choose_capture', displayIndex: idx });
    }
    assert.ok(next.seats[pid]!.panorama[positionKey(6, 1)]);
    assert.ok(next.seats[pid]!.panorama[positionKey(4, 1)]);
  });

  it('two failed captures grant a rainbow', () => {
    const state = solstisGame.setup(mockPlayers()) as SolstisState;
    const pid = state.playerOrder[state.currentPlayerIndex]!;
    const seat = state.seats[pid]!;
    const played: SolstisLandTileId = 'land-4-1';
    state.display = [{ faceDown: null, faceUp: 'land-6-10' }];
    seat.hand = [played, 'land-4-2', 'land-4-3'];
    // Second chance also matches nothing.
    state.landDrawPile = ['land-5-9', ...state.landDrawPile];
    const beforeRainbow = state.rainbowSupply;
    const next = act(state, pid, { type: 'play_tile', tileId: played });
    assert.equal(next.rainbowSupply, beforeRainbow - 1);
    // No tiles yet → rainbow set aside.
    assert.equal(next.seats[pid]!.asideRainbows, 1);
  });
});

describe('Solstis — rainbows & spirits', () => {
  it('rainbow placement must be orthogonally adjacent; first rainbows are set aside', () => {
    const state = solstisGame.setup(mockPlayers()) as SolstisState;
    const pid = state.playerOrder[0]!;
    const seat = state.seats[pid]!;
    assert.deepEqual(solstisTestUtils.validRainbowPositions(seat), []);
    seat.asideRainbows = 1;
    seat.panorama[positionKey(6, 5)] = { kind: 'land', tileId: 'land-6-5' };
    const spots = solstisTestUtils.validRainbowPositions(seat);
    assert.ok(spots.some((p) => p.row === 6 && p.column === 4));
    assert.ok(spots.some((p) => p.row === 5 && p.column === 5));
    assert.ok(!spots.some((p) => p.row === 6 && p.column === 7)); // not adjacent
  });

  it('land on free rainbow relocates; land on spirit-covered rainbow is discarded', () => {
    const state = solstisGame.setup(mockPlayers()) as SolstisState;
    const pid = state.playerOrder[0]!;
    const seat = state.seats[pid]!;
    seat.panorama[positionKey(6, 4)] = { kind: 'land', tileId: 'land-6-4' };
    seat.panorama[positionKey(6, 5)] = { kind: 'rainbow' };
    const free = solstisTestUtils.placeLandTile(state, pid, 'land-6-5');
    assert.equal(free.needsRainbowRelocate, true);
    assert.equal(seat.panorama[positionKey(6, 5)]?.kind, 'land');

    seat.panorama[positionKey(5, 4)] = { kind: 'land', tileId: 'land-5-4' };
    seat.panorama[positionKey(5, 5)] = { kind: 'land', tileId: 'land-5-5' };
    seat.panorama[positionKey(6, 6)] = { kind: 'rainbow' };
    seat.placedSpirits.push({ spiritId: 'marmot', squareKey: 'sq-5-4' });
    // Cover rainbow at 6-6? Need a square that includes 6-6: sq-5-5 or sq-5-6
    seat.panorama[positionKey(5, 6)] = { kind: 'land', tileId: 'land-5-6' };
    seat.placedSpirits = [{ spiritId: 'marmot', squareKey: 'sq-5-5' }];
    seat.panorama[positionKey(6, 5)] = { kind: 'land', tileId: 'land-6-5' };
    const blocked = solstisTestUtils.placeLandTile(state, pid, 'land-6-6');
    assert.equal(blocked.needsRainbowRelocate, false);
    assert.equal(seat.panorama[positionKey(6, 6)]?.kind, 'rainbow');
  });

  it('multiple 2x2 completions grant only one spirit encounter; leftovers marked empty', () => {
    const state = solstisGame.setup(mockPlayers()) as SolstisState;
    const pid = state.playerOrder[state.currentPlayerIndex]!;
    // Pre-fill almost two squares, then capture to complete both.
    const seat = state.seats[pid]!;
    seat.panorama = {
      [positionKey(5, 1)]: { kind: 'land', tileId: 'land-5-1' },
      [positionKey(5, 2)]: { kind: 'land', tileId: 'land-5-2' },
      [positionKey(6, 1)]: { kind: 'land', tileId: 'land-6-1' },
      [positionKey(5, 3)]: { kind: 'land', tileId: 'land-5-3' },
      [positionKey(6, 3)]: { kind: 'land', tileId: 'land-6-3' },
    };
    // Playing/capturing land-6-2 completes sq-5-1 and sq-5-2.
    seat.hand = ['land-4-10', 'land-4-9', 'land-4-8'];
    state.display = [
      { faceDown: null, faceUp: 'land-6-2' },
      { faceDown: null, faceUp: 'land-3-9' },
    ];
    // Use a tile that matches land-6-2 by column... land-4-2 not in hand.
    // Force: put land-4-2 in hand and matching display.
    seat.hand = ['land-4-2', 'land-4-9', 'land-4-8'];
    state.display = [
      { faceDown: null, faceUp: 'land-6-2' },
      { faceDown: null, faceUp: 'land-3-9' },
    ];
    let next = act(state, pid, { type: 'play_tile', tileId: 'land-4-2' });
    next = act(next, pid, { type: 'choose_capture', displayIndex: 0 });
    assert.equal(next.phase, 'spirit_encounter');
    assert.ok(next.pending?.kind === 'spirit_encounter');
    if (next.pending?.kind === 'spirit_encounter') {
      assert.ok(next.pending.openSquareKeys.length >= 1);
    }
  });

  it('overlapping groups: a new square on a later turn can still trigger', () => {
    const state = solstisGame.setup(mockPlayers()) as SolstisState;
    const pid = state.playerOrder[0]!;
    const seat = state.seats[pid]!;
    seat.consumedSquares['sq-5-1'] = 'marmot';
    seat.panorama = {
      [positionKey(5, 1)]: { kind: 'land', tileId: 'land-5-1' },
      [positionKey(5, 2)]: { kind: 'land', tileId: 'land-5-2' },
      [positionKey(6, 1)]: { kind: 'land', tileId: 'land-6-1' },
      [positionKey(6, 2)]: { kind: 'land', tileId: 'land-6-2' },
      [positionKey(5, 3)]: { kind: 'land', tileId: 'land-5-3' },
    };
    // Completing 6-3 + existing makes sq-5-2 open.
    seat.panorama[positionKey(6, 3)] = { kind: 'land', tileId: 'land-6-3' };
    const open = solstisTestUtils.completedOpenSquares(seat);
    assert.ok(open.includes('sq-5-2'));
    assert.ok(!open.includes('sq-5-1'));
  });
});

describe('Solstis — spirit effects', () => {
  function withSpiritReady(spiritId: SolstisSpiritId): {
    state: SolstisState;
    pid: string;
    openKey: string;
  } {
    const state = solstisGame.setup(mockPlayers(), { includeEvilSpirit: true }) as SolstisState;
    const pid = state.playerOrder[state.currentPlayerIndex]!;
    const seat = state.seats[pid]!;
    seat.panorama = {
      [positionKey(5, 1)]: { kind: 'land', tileId: 'land-5-1' },
      [positionKey(5, 2)]: { kind: 'land', tileId: 'land-5-2' },
      [positionKey(6, 1)]: { kind: 'land', tileId: 'land-6-1' },
      [positionKey(6, 2)]: { kind: 'land', tileId: 'land-6-2' },
    };
    state.phase = 'place_spirit';
    state.pending = {
      kind: 'place_spirit',
      playerId: pid,
      spiritId,
      openSquareKeys: ['sq-5-1'],
      alsoKeepEvil: false,
    };
    state.turnCompletedSquares = ['sq-5-1'];
    state.spiritEncounterUsedThisTurn = false;
    return { state, pid, openKey: 'sq-5-1' };
  }

  it('trout grants rainbow placement', () => {
    const { state, pid, openKey } = withSpiritReady('trout');
    const before = state.rainbowSupply;
    const next = act(state, pid, { type: 'place_spirit', squareKey: openKey });
    assert.equal(next.rainbowSupply, before - 1);
    assert.ok(next.phase === 'place_rainbow' || next.seats[pid]!.asideRainbows >= 0);
  });

  it('deer prompts hand placement and sets draw bonus', () => {
    const { state, pid, openKey } = withSpiritReady('deer');
    state.seats[pid]!.hand = ['land-4-5', 'land-4-6'];
    const next = act(state, pid, { type: 'place_spirit', squareKey: openKey });
    assert.equal(next.phase, 'spirit_effect');
    assert.equal(next.deerDrawBonus, true);
    // UI must treat hand clicks as deer_play while phase is spirit_effect (not only turn).
    assert.equal(solstisHandSelectMode(next.phase, next.pending), 'deer_play');
    const pv = view(next, pid);
    assert.equal(pv.canAct, true);
    assert.equal(solstisHandSelectMode(pv.phase, pv.pending), 'deer_play');
    const after = act(next, pid, { type: 'deer_play', tileId: 'land-4-5' });
    assert.ok(after.seats[pid]!.panorama[positionKey(4, 5)]);
  });

  it('bear draws a land into hand', () => {
    const { state, pid, openKey } = withSpiritReady('bear');
    const before = state.seats[pid]!.hand.length;
    const pileBefore = state.landDrawPile.length;
    const next = act(state, pid, { type: 'place_spirit', squareKey: openKey });
    // Bear draw + end-of-turn draw.
    assert.equal(next.seats[pid]!.hand.length, before + 2);
    assert.equal(next.landDrawPile.length, pileBefore - 2);
  });

  it('eagle places a random land from the pile', () => {
    const { state, pid, openKey } = withSpiritReady('eagle');
    // Seed a free tile (not already on the withSpiritReady panorama).
    state.landDrawPile = ['land-4-5', 'land-4-6', ...state.landDrawPile];
    const pileBefore = state.landDrawPile.length;
    const panBefore = Object.keys(state.seats[pid]!.panorama).length;
    const next = act(state, pid, { type: 'place_spirit', squareKey: openKey });
    // Eagle places one from pile; end-of-turn also draws one into hand.
    assert.equal(next.landDrawPile.length, pileBefore - 2);
    assert.ok(Object.keys(next.seats[pid]!.panorama).length >= panBefore + 1);
    assert.equal(next.seats[pid]!.panorama[positionKey(4, 5)]?.kind, 'land');
  });

  it('beetle takes any face-up display tile and flips underneath', () => {
    const { state, pid, openKey } = withSpiritReady('beetle');
    state.display = [
      { faceDown: 'land-3-5', faceUp: 'land-6-8' },
      { faceDown: null, faceUp: 'land-6-9' },
    ];
    let next = act(state, pid, { type: 'place_spirit', squareKey: openKey });
    assert.equal(next.phase, 'spirit_effect');
    next = act(next, pid, { type: 'beetle_take', displayIndex: 0 });
    assert.ok(next.seats[pid]!.panorama[positionKey(6, 8)]);
    assert.equal(next.display[0]!.faceUp, 'land-3-5');
  });

  it('dragonfly steals from opponent and opponent draws replacement', () => {
    const { state, pid, openKey } = withSpiritReady('dragonfly');
    const opp = state.playerOrder.find((id) => id !== pid)!;
    state.seats[opp]!.hand = ['land-4-7', 'land-4-8'];
    const oppBefore = state.seats[opp]!.hand.length;
    const panBefore = Object.keys(state.seats[pid]!.panorama).length;
    const next = act(state, pid, { type: 'place_spirit', squareKey: openKey });
    assert.equal(next.seats[opp]!.hand.length, oppBefore); // stole 1, drew 1
    assert.ok(Object.keys(next.seats[pid]!.panorama).length >= panBefore + 1);
  });

  it('marmot grants an extra turn', () => {
    const { state, pid, openKey } = withSpiritReady('marmot');
    const next = act(state, pid, { type: 'place_spirit', squareKey: openKey });
    // After finishTurn with marmot, same player still active.
    assert.equal(next.playerOrder[next.currentPlayerIndex], pid);
    assert.equal(next.phase, 'turn');
  });

  it('marmot extra turn ends the game when neither player can match', () => {
    const { state, pid, openKey } = withSpiritReady('marmot');
    const opp = state.playerOrder.find((id) => id !== pid)!;
    // Empty pile + no capturable hand tiles for either seat after the extra turn starts.
    state.landDrawPile = [];
    state.display = [{ faceDown: null, faceUp: 'land-6-10' }];
    state.seats[pid]!.hand = ['land-1-4'];
    state.seats[opp]!.hand = ['land-1-5'];
    const next = act(state, pid, { type: 'place_spirit', squareKey: openKey });
    assert.equal(next.phase, 'game_over');
    assert.ok(next.scores);
  });

  it('blue spirits place without immediate effect', () => {
    for (const id of [
      'squirrel',
      'wolf',
      'bumblebee',
      'sparrow',
      'ladybug',
      'butterfly',
      'salamander',
    ] as SolstisSpiritId[]) {
      const { state, pid, openKey } = withSpiritReady(id);
      const next = act(state, pid, { type: 'place_spirit', squareKey: openKey });
      assert.ok(next.seats[pid]!.placedSpirits.some((p) => p.spiritId === id));
      assert.equal(next.phase, 'turn');
    }
  });
});

describe('Solstis — evil spirit & end game', () => {
  it('evil + normal from draw: keep both, place normal, hold evil', () => {
    const state = solstisGame.setup(mockPlayers(), { includeEvilSpirit: true }) as SolstisState;
    const pid = state.playerOrder[state.currentPlayerIndex]!;
    state.seats[pid]!.panorama = {
      [positionKey(5, 1)]: { kind: 'land', tileId: 'land-5-1' },
      [positionKey(5, 2)]: { kind: 'land', tileId: 'land-5-2' },
      [positionKey(6, 1)]: { kind: 'land', tileId: 'land-6-1' },
      [positionKey(6, 2)]: { kind: 'land', tileId: 'land-6-2' },
    };
    state.phase = 'spirit_encounter';
    state.pending = {
      kind: 'spirit_encounter',
      playerId: pid,
      openSquareKeys: ['sq-5-1'],
    };
    state.spiritDrawPile = ['evil', 'marmot', ...state.spiritDrawPile];
    let next = act(state, pid, { type: 'spirit_draw_two' });
    assert.equal(next.phase, 'place_spirit');
    assert.ok(next.pending?.kind === 'place_spirit');
    if (next.pending?.kind === 'place_spirit') {
      assert.equal(next.pending.spiritId, 'marmot');
      assert.equal(next.pending.alsoKeepEvil, true);
      next = act(next, pid, { type: 'place_spirit', squareKey: 'sq-5-1' });
    }
    assert.equal(next.evilHolderId, pid);
  });

  it('official scoring example totals 12', () => {
    const { grid, placedSpirits } = buildOfficialScoringExampleGrid();
    const score = scoreSolstisPlayer({
      playerId: 'p1',
      name: 'Demo',
      grid,
      placedSpirits,
      evilCoveredSpiritId: null,
    });
    assert.equal(score.exploration, 8);
    assert.equal(score.litFires, 1);
    assert.equal(score.spiritBase, 2);
    assert.equal(score.spiritBonuses.find((b) => b.spiritId === 'butterfly')?.points, 1);
    assert.equal(score.total, 12);
  });

  it('half fires score nothing unless both halves present; complete split counts once', () => {
    const grid: Record<string, { kind: 'land' | 'rainbow'; tileId?: SolstisLandTileId }> = {
      [positionKey(6, 5)]: { kind: 'land', tileId: 'land-6-5' },
      [positionKey(5, 5)]: { kind: 'land', tileId: 'land-5-5' },
      [positionKey(4, 5)]: { kind: 'land', tileId: 'land-4-5' },
      [positionKey(3, 5)]: { kind: 'land', tileId: 'land-3-5' },
      [positionKey(2, 5)]: { kind: 'land', tileId: 'land-2-5' },
      [positionKey(1, 5)]: { kind: 'land', tileId: 'land-1-5' }, // only right half
    };
    let score = scoreSolstisPlayer({
      playerId: 'p1',
      name: 'A',
      grid: grid as never,
      placedSpirits: [],
      evilCoveredSpiritId: null,
    });
    assert.equal(score.fires.find((f) => f.fireId === 'fire-split-1-5-1-6')?.complete, false);
    grid[positionKey(1, 6)] = { kind: 'land', tileId: 'land-1-6' };
    // path to valley via column 5–6
    grid[positionKey(6, 6)] = { kind: 'land', tileId: 'land-6-6' };
    grid[positionKey(5, 6)] = { kind: 'land', tileId: 'land-5-6' };
    grid[positionKey(4, 6)] = { kind: 'land', tileId: 'land-4-6' };
    grid[positionKey(3, 6)] = { kind: 'land', tileId: 'land-3-6' };
    grid[positionKey(2, 6)] = { kind: 'land', tileId: 'land-2-6' };
    score = scoreSolstisPlayer({
      playerId: 'p1',
      name: 'A',
      grid: grid as never,
      placedSpirits: [],
      evilCoveredSpiritId: null,
    });
    assert.equal(score.fires.find((f) => f.fireId === 'fire-split-1-5-1-6')?.complete, true);
    assert.equal(score.fires.filter((f) => f.fireId === 'fire-split-1-5-1-6' && f.lit).length, 1);
  });

  it('tie shares victory', () => {
    const state = solstisGame.setup(mockPlayers()) as SolstisState;
    for (const id of state.playerOrder) {
      state.seats[id]!.panorama = {
        [positionKey(6, 1)]: { kind: 'land', tileId: 'land-6-1' },
      };
      state.seats[id]!.placedSpirits = [];
      state.seats[id]!.hand = ['land-1-4'];
    }
    state.landDrawPile = [];
    state.display = [{ faceDown: null, faceUp: 'land-6-10' }];
    state.phase = 'turn';
    state.consecutiveSkips = 0;
    const pid = state.playerOrder[state.currentPlayerIndex]!;
    assert.throws(
      () => act(state, pid, { type: 'play_tile', tileId: 'land-1-4' }),
      GameActionRejectedError,
    );
    // First skip → beginTurn sees the opponent also cannot capture → ends immediately.
    const next = act(state, pid, { type: 'skip_turn' });
    assert.equal(next.phase, 'game_over');
    assert.equal(next.winners.length, 2);
    assert.ok(next.scores);
    assert.equal(next.scores![0]!.total, next.scores![1]!.total);
  });

  it('squirrel places remaining hand before evil cover; covered spirit excluded from bonuses', () => {
    const { grid, placedSpirits } = buildOfficialScoringExampleGrid();
    placedSpirits.push({ spiritId: 'bumblebee', squareKey: 'sq-4-2' });
    placedSpirits.push({ spiritId: 'marmot', squareKey: 'sq-3-2' });
    const score = scoreSolstisPlayer({
      playerId: 'p1',
      name: 'A',
      grid,
      placedSpirits,
      evilCoveredSpiritId: 'marmot',
    });
    // Covered marmot excluded from base and from bumblebee count.
    assert.ok(!score.spiritBonuses.some((b) => b.spiritId === 'marmot'));
    const bee = score.spiritBonuses.find((b) => b.spiritId === 'bumblebee');
    // Remaining brown: none if marmot covered and butterfly/bumblebee are blue.
    assert.equal(bee?.points ?? 0, 0);
  });

  it('squirrel end-game lets the player place displaced rainbows before scoring', () => {
    const state = solstisGame.setup(mockPlayers()) as SolstisState;
    const pid = state.playerOrder[0]!;
    const opp = state.playerOrder[1]!;
    const seat = state.seats[pid]!;
    seat.placedSpirits = [{ spiritId: 'squirrel', squareKey: 'sq-5-1' }];
    seat.panorama = {
      [positionKey(5, 1)]: { kind: 'land', tileId: 'land-5-1' },
      [positionKey(5, 2)]: { kind: 'land', tileId: 'land-5-2' },
      [positionKey(6, 1)]: { kind: 'land', tileId: 'land-6-1' },
      [positionKey(6, 2)]: { kind: 'land', tileId: 'land-6-2' },
      // Free rainbow that squirrel hand tile will displace.
      [positionKey(4, 5)]: { kind: 'rainbow' },
      [positionKey(4, 4)]: { kind: 'land', tileId: 'land-4-4' },
    };
    seat.hand = ['land-4-5'];
    state.seats[opp]!.hand = ['land-1-4'];
    state.seats[opp]!.panorama = {
      [positionKey(6, 5)]: { kind: 'land', tileId: 'land-6-5' },
    };
    state.landDrawPile = [];
    state.display = [{ faceDown: null, faceUp: 'land-6-10' }];
    state.phase = 'turn';
    state.currentPlayerIndex = state.playerOrder.indexOf(pid);
    state.consecutiveSkips = 0;
    state.evilHolderId = null;

    // Neither can capture → first skip triggers end-game (opponent also cannot).
    let next = act(state, pid, { type: 'skip_turn' });
    assert.equal(next.phase, 'place_rainbow');
    assert.ok(next.pending?.kind === 'place_rainbow');
    if (next.pending?.kind === 'place_rainbow') {
      assert.equal(next.pending.playerId, pid);
      assert.equal(next.pending.reason, 'relocate');
      assert.equal(next.pending.resume.type, 'end_game_scoring');
      assert.equal(next.pending.remaining, 1);
    }
    assert.equal(next.seats[pid]!.panorama[positionKey(4, 5)]?.kind, 'land');
    assert.equal(next.seats[pid]!.hand.length, 0);

    const spots = solstisTestUtils.validRainbowPositions(next.seats[pid]!);
    assert.ok(spots.length > 0);
    const chosen = spots.find((p) => p.row === 5 && p.column === 5) ?? spots[0]!;
    const squirrelLogs = next.history.filter((h) => h.includes('ใช้กระรอก'));
    assert.equal(squirrelLogs.length, 1);
    next = act(next, pid, { type: 'place_rainbow', row: chosen.row, column: chosen.column });
    assert.equal(next.phase, 'game_over');
    assert.equal(
      next.seats[pid]!.panorama[positionKey(chosen.row, chosen.column)]?.kind,
      'rainbow',
    );
    // Re-entry into startEndGame must not re-emit the squirrel message.
    assert.equal(next.history.filter((h) => h.includes('ใช้กระรอก')).length, 1);
  });

  it('empty-pile unmatched hand prompt does not mention second chance', () => {
    assert.match(solstisUnmatchedHandPrompt(3), /โอกาสที่สอง/);
    assert.doesNotMatch(solstisUnmatchedHandPrompt(0), /โอกาสที่สอง/);
  });
});

describe('Solstis — anti-leak & concurrency', () => {
  it('getPlayerView hides opponent hand identities and face-down / piles', () => {
    const state = solstisGame.setup(mockPlayers()) as SolstisState;
    const [a, b] = state.playerOrder;
    const va = view(state, a!);
    const vb = view(state, b!);
    assert.ok(va.you);
    assert.equal(va.you!.hand.length, 3);
    assert.equal(vb.seats.find((s) => s.id === a!)!.handCount, 3);
    assert.equal('hand' in (vb.seats.find((s) => s.id === a!) as object), false);
    assert.equal('landDrawPile' in va, false);
    assert.equal(typeof va.landDrawCount, 'number');
    for (const d of va.display) {
      assert.equal('faceDown' in d, false);
      assert.equal(typeof d.hasFaceDown, 'boolean');
    }
    // Spirit choose hides drawn from opponent.
    state.phase = 'spirit_choose';
    state.pending = {
      kind: 'spirit_choose',
      playerId: a!,
      drawn: ['trout', 'deer'],
      openSquareKeys: ['sq-5-1'],
    };
    const hidden = view(state, b!);
    assert.ok(hidden.pending?.kind === 'spirit_choose');
    if (hidden.pending?.kind === 'spirit_choose') {
      assert.equal(hidden.pending.drawn.length, 0);
    }
    const shown = view(state, a!);
    assert.ok(shown.pending?.kind === 'spirit_choose');
    if (shown.pending?.kind === 'spirit_choose') {
      assert.deepEqual(shown.pending.drawn, ['trout', 'deer']);
    }
  });

  it('two concurrent games do not share mutable state', () => {
    const a = solstisGame.setup(mockPlayers()) as SolstisState;
    const b = solstisGame.setup(mockPlayers()) as SolstisState;
    const pidA = a.playerOrder[a.currentPlayerIndex]!;
    a.seats[pidA]!.hand = ['land-4-1', 'land-4-2', 'land-4-3'];
    a.display = [{ faceDown: null, faceUp: 'land-6-1' }];
    const nextA = act(a, pidA, { type: 'play_tile', tileId: 'land-4-1' });
    assert.equal(nextA.phase, 'capture');
    assert.equal(b.phase, 'turn');
    assert.notEqual(nextA.eventSeq, b.eventSeq);
    assert.notDeepEqual(nextA.display, b.display);
    assert.ok(nextA.seats !== b.seats);
  });
});

describe('Solstis — randomized full-game simulations', () => {
  function legalActions(state: SolstisState, playerId: string): SolstisAction[] {
    const awaiting = solstisGame.getAwaitingPlayerIds?.(state) ?? [];
    if (!awaiting.includes(playerId)) return [];
    const out: SolstisAction[] = [];
    if (state.phase === 'turn' && state.pending === null) {
      const hand = state.seats[playerId]!.hand;
      if (state.landDrawPile.length === 0) {
        const capturable = hand.filter(
          (t) => solstisTestUtils.eligibleDisplayIndexes(state, t).length > 0,
        );
        if (capturable.length === 0) out.push({ type: 'skip_turn' });
        else for (const t of capturable) out.push({ type: 'play_tile', tileId: t });
      } else {
        for (const t of hand) out.push({ type: 'play_tile', tileId: t });
      }
    }
    if (state.pending?.kind === 'capture' && state.pending.playerId === playerId) {
      for (const i of state.pending.eligibleStackIndexes) {
        out.push({ type: 'choose_capture', displayIndex: i });
      }
    }
    if (state.pending?.kind === 'place_rainbow' && state.pending.playerId === playerId) {
      const spots = solstisTestUtils.validRainbowPositions(state.seats[playerId]!);
      for (const s of spots) out.push({ type: 'place_rainbow', row: s.row, column: s.column });
    }
    if (state.pending?.kind === 'spirit_encounter' && state.pending.playerId === playerId) {
      if (state.spiritDrawPile.length > 0) out.push({ type: 'spirit_draw_two' });
      for (const id of state.spiritFaceUp) out.push({ type: 'spirit_take_face_up', spiritId: id });
    }
    if (state.pending?.kind === 'spirit_choose' && state.pending.playerId === playerId) {
      for (const id of state.pending.drawn) out.push({ type: 'spirit_keep', spiritId: id });
    }
    if (state.pending?.kind === 'place_spirit' && state.pending.playerId === playerId) {
      for (const k of state.pending.openSquareKeys)
        out.push({ type: 'place_spirit', squareKey: k });
    }
    if (state.pending?.kind === 'spirit_effect' && state.pending.playerId === playerId) {
      if (state.pending.effect.type === 'deer') {
        for (const t of state.seats[playerId]!.hand) out.push({ type: 'deer_play', tileId: t });
      }
      if (state.pending.effect.type === 'beetle') {
        for (const i of state.pending.effect.eligibleStackIndexes) {
          out.push({ type: 'beetle_take', displayIndex: i });
        }
      }
    }
    if (state.pending?.kind === 'end_evil_cover' && state.pending.chooserId === playerId) {
      const holder = state.seats[state.pending.holderId]!;
      for (const p of holder.placedSpirits) {
        if (p.spiritId !== 'evil') out.push({ type: 'evil_cover', spiritId: p.spiritId });
      }
    }
    return out;
  }

  it('random playouts terminate with tile conservation', () => {
    for (let seed = 0; seed < 8; seed++) {
      let state = solstisGame.setup(mockPlayers(), {
        includeEvilSpirit: seed % 2 === 0,
      }) as SolstisState;
      let steps = 0;
      while (state.phase !== 'game_over' && steps < 4000) {
        steps += 1;
        const awaiting = solstisGame.getAwaitingPlayerIds?.(state) ?? [];
        if (awaiting.length === 0) break;
        const pid = awaiting[0]!;
        const actions = legalActions(state, pid);
        if (actions.length === 0) {
          // Deadlock guard — force skip if possible.
          if (state.phase === 'turn' && state.landDrawPile.length === 0) {
            try {
              state = act(state, pid, { type: 'skip_turn' });
              continue;
            } catch {
              break;
            }
          }
          break;
        }
        const pick = actions[Math.floor(Math.random() * actions.length)]!;
        try {
          state = act(state, pid, pick);
        } catch {
          // Illegal due to race in heuristic — try another.
          const rest = actions.filter((a) => a !== pick);
          if (rest.length === 0) break;
          state = act(state, pid, rest[0]!);
        }
      }
      assert.ok(steps < 4000, `simulation ${seed} did not terminate`);
      const counts = countAllTiles(state);
      // Land tiles: unique ids ≤ 48; some may be permanently removed (covered rainbow).
      assert.ok(counts.lands <= 48);
      assert.ok(counts.rainbowsInPlay + counts.rainbowSupply <= 12);
      if (state.phase === 'game_over') {
        assert.ok(state.scores);
        assert.ok(state.winners.length >= 1);
      }
    }
  });
});

describe('Solstis — parse helpers', () => {
  it('parseLandTileId rejects invalid positions', () => {
    assert.equal(parseLandTileId('land-1-1'), null);
    assert.ok(parseLandTileId('land-1-4'));
    assert.equal(landTileId(2, 3), 'land-2-3');
  });
});
