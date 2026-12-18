import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  SABOTEUR_BASE_PATH_IDS,
  SABOTEUR_PATH_GEOMETRY,
  SABOTEUR_S2_PATH_DECK_IDS,
  applyBaseRoundScoring,
  assertSaboteurBasePathCounts,
  baseHandSize,
  baseRoleCounts,
  canPlacePath,
  cellKey,
  createDrawDeck,
  finishBaseGoldPick,
  geometryForArt,
  rotateGeometry,
  saboteurPayout,
  s2BasePayout,
  totalGold,
  validateSaboteurPlayerCount,
  type Player,
  type SaboteurAction,
  type SaboteurBoardTile,
  type SaboteurState,
} from 'shared';
import { saboteur } from '../src/games/saboteur/engine.js';

function players(n: number): Player[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `p${i + 1}`,
    name: `ผู้เล่น${i + 1}`,
  }));
}

function setup(n: number, edition: 'base' | 'saboteur2' = 'base'): SaboteurState {
  return saboteur.setup(players(n), { edition });
}

function act(state: SaboteurState, playerId: string, action: SaboteurAction): SaboteurState {
  return saboteur.onAction(state, playerId, action);
}

describe('saboteur catalog', () => {
  it('matches official base path counts (31 connected + 9 dead-end)', () => {
    assertSaboteurBasePathCounts();
    assert.equal(SABOTEUR_BASE_PATH_IDS.length, 40);
    assert.equal(SABOTEUR_S2_PATH_DECK_IDS.length, 30);
  });

  it('180° rotation flips N↔S and E↔W', () => {
    const geo = SABOTEUR_PATH_GEOMETRY['card-034']!; // NES vertical T
    const rot = rotateGeometry(geo, 180);
    assert.deepEqual([...rot.edges].sort(), ['N', 'S', 'W']);
  });

  it('bridge paths do not intersect', () => {
    const geo = geometryForArt('card-077', 0)!;
    assert.equal(geo.connections.length, 2);
    assert.ok(geo.connections.some((g) => g.includes('N') && g.includes('S')));
    assert.ok(geo.connections.some((g) => g.includes('E') && g.includes('W')));
  });

  it('double-bend paths do not intersect', () => {
    const geo = geometryForArt('card-080', 0)!;
    assert.equal(geo.connections.length, 2);
  });
});

describe('saboteur base setup', () => {
  for (const n of [3, 4, 5, 6, 7, 8, 9, 10]) {
    it(`sets up ${n}p base`, () => {
      const state = setup(n, 'base');
      assert.equal(state.edition, 'base');
      assert.equal(state.playerOrder.length, n);
      assert.ok(state.board[cellKey(0, 0)]);
      assert.ok(state.board[cellKey(8, -2)]);
      assert.ok(state.board[cellKey(8, 0)]);
      assert.ok(state.board[cellKey(8, 2)]);
      const hand = baseHandSize(n);
      for (const id of state.playerOrder) {
        assert.equal(state.players[id]!.hand.length, hand);
      }
      const roles = Object.values(state.players).map((p) => p.role);
      const { saboteurs, miners } = baseRoleCounts(n);
      assert.equal(
        roles.filter((r) => r === 'saboteur').length +
          state.unusedRoles.filter((r) => r === 'saboteur').length,
        saboteurs,
      );
      assert.equal(
        roles.filter((r) => r === 'miner').length +
          state.unusedRoles.filter((r) => r === 'miner').length,
        miners,
      );
      // deck = 67 - hands
      assert.equal(state.drawPile.length + n * hand, 67);
    });
  }

  it('rejects base with 2 players', () => {
    assert.equal(validateSaboteurPlayerCount('base', 2).ok, false);
    assert.throws(() => setup(2, 'base'));
  });

  it('role table allows 0 saboteurs in play for 3–4p', () => {
    // unused absorbs 1 role — possible 0 saboteurs dealt
    const counts = baseRoleCounts(3);
    assert.equal(counts.saboteurs + counts.miners, 4); // players+1
  });
});

describe('saboteur2 setup', () => {
  for (const n of [2, 6, 12]) {
    it(`sets up ${n}p saboteur2`, () => {
      const state = setup(n, 'saboteur2');
      assert.equal(state.edition, 'saboteur2');
      assert.equal(state.removedPile.length, 10);
      for (const id of state.playerOrder) {
        assert.equal(state.players[id]!.hand.length, 6);
      }
      // 118 - 10 removed - 6*n dealt
      assert.equal(state.drawPile.length, 118 - 10 - 6 * n);
      assert.equal(state.unusedRoles.length, 15 - n);
    });
  }

  it('draw deck size is 118 before remove', () => {
    const deck = createDrawDeck('saboteur2');
    assert.equal(deck.length, 118);
  });
});

describe('saboteur path placement', () => {
  it('matches edges and requires start connectivity', () => {
    const board: Record<string, SaboteurBoardTile> = {
      [cellKey(0, 0)]: {
        cardId: 'start',
        artId: 'card-001',
        x: 0,
        y: 0,
        rotation: 0,
        tileKind: 'start',
        faceUp: true,
        hasLadder: true,
      },
    };
    // Horizontal straight east of start
    const ok = canPlacePath(board, 1, 0, 'card-047', 0);
    assert.equal(ok.ok, true);
    const bad = canPlacePath(board, 1, 1, 'card-047', 0);
    assert.equal(bad.ok, false);
  });

  it('rejects 90° conceptually — only 0/180 in actions', () => {
    const state = setup(3, 'base');
    const pid = state.currentPlayerId;
    const path = state.players[pid]!.hand.find((c) => c.kind === 'path');
    if (!path) return;
    assert.throws(() =>
      act(state, pid, {
        type: 'play-path',
        cardId: path.id,
        x: 1,
        y: 0,
        rotation: 90 as never,
      }),
    );
  });
});

describe('saboteur actions', () => {
  it('broken tool / repair / dual repair / rockfall / map / pass', () => {
    let state = setup(3, 'base');
    // Force cards into hand for testing by mutating
    const pid = state.currentPlayerId;
    const seat = state.players[pid]!;
    seat.hand = [
      {
        id: 'brk1',
        artId: 'card-007',
        kind: 'action',
        actionType: 'broken_tool',
        tools: ['pickaxe'],
        edition: 'base',
      },
      {
        id: 'rep1',
        artId: 'card-014',
        kind: 'action',
        actionType: 'repair',
        tools: ['pickaxe'],
        edition: 'base',
      },
      {
        id: 'dual1',
        artId: 'card-004',
        kind: 'action',
        actionType: 'dual_repair',
        tools: ['pickaxe', 'lantern'],
        edition: 'base',
      },
      {
        id: 'rock1',
        artId: 'card-013',
        kind: 'action',
        actionType: 'rockfall',
        edition: 'base',
      },
      {
        id: 'map1',
        artId: 'card-011',
        kind: 'action',
        actionType: 'map',
        edition: 'base',
      },
      {
        id: 'path1',
        artId: 'card-047',
        kind: 'path',
        edition: 'base',
      },
    ];

    state = act(state, pid, {
      type: 'play-broken-tool',
      cardId: 'brk1',
      targetId: pid,
      tool: 'pickaxe',
    });
    assert.ok(state.players[pid]!.status.brokenTools.includes('pickaxe'));

    // next player — find current and inject repair
    const p2 = state.currentPlayerId;
    state.players[p2]!.hand = [
      {
        id: 'rep2',
        artId: 'card-014',
        kind: 'action',
        actionType: 'repair',
        tools: ['pickaxe'],
        edition: 'base',
      },
    ];
    state = act(state, p2, {
      type: 'play-repair',
      cardId: 'rep2',
      targetId: pid,
      tool: 'pickaxe',
    });
    assert.ok(!state.players[pid]!.status.brokenTools.includes('pickaxe'));

    // place a path then rockfall it
    const placer = state.currentPlayerId;
    state.players[placer]!.hand = [
      { id: 'px', artId: 'card-047', kind: 'path', edition: 'base' },
      { id: 'rk', artId: 'card-013', kind: 'action', actionType: 'rockfall', edition: 'base' },
    ];
    state.players[placer]!.status.brokenTools = [];
    state = act(state, placer, {
      type: 'play-path',
      cardId: 'px',
      x: 1,
      y: 0,
      rotation: 0,
    });
    assert.ok(state.board[cellKey(1, 0)]);

    const rocker = state.currentPlayerId;
    state.players[rocker]!.hand = [
      { id: 'rk2', artId: 'card-013', kind: 'action', actionType: 'rockfall', edition: 'base' },
    ];
    state = act(state, rocker, { type: 'play-rockfall', cardId: 'rk2', x: 1, y: 0 });
    assert.equal(state.board[cellKey(1, 0)], undefined);

    const mapper = state.currentPlayerId;
    state.players[mapper]!.hand = [
      { id: 'mp', artId: 'card-011', kind: 'action', actionType: 'map', edition: 'base' },
    ];
    state = act(state, mapper, { type: 'play-map', cardId: 'mp', x: 8, y: 0 });
    assert.ok(state.players[mapper]!.mapPeeks['8,0']);

    const passer = state.currentPlayerId;
    state.players[passer]!.hand = [
      { id: 'passcard', artId: 'card-035', kind: 'path', edition: 'base' },
    ];
    state = act(state, passer, { type: 'pass', cardIds: ['passcard'] });
    assert.ok(state.currentPlayerId !== passer || state.phase !== 'playing');
  });

  it('saboteur payout table', () => {
    assert.equal(saboteurPayout(0), 0);
    assert.equal(saboteurPayout(1), 4);
    assert.equal(saboteurPayout(2), 3);
    assert.equal(saboteurPayout(4), 2);
  });

  it('s2 payout table', () => {
    assert.equal(s2BasePayout(1), 5);
    assert.equal(s2BasePayout(5), 1);
  });

  it('base saboteur win gold persists into finishGame scores and hasGold', () => {
    let state = setup(3, 'base');
    const sabId = state.playerOrder[0]!;
    state.players[sabId]!.role = 'saboteur';
    for (const id of state.playerOrder.slice(1)) {
      state.players[id]!.role = 'miner';
    }

    applyBaseRoundScoring(state, false, null);
    assert.equal(state.players[sabId]!.goldNuggets, 4);
    assert.equal(state.players[sabId]!.goldCards.length, 0);
    assert.equal(totalGold(state.players[sabId]!, 'base'), 4);

    const otherView = saboteur.getPlayerView(state, state.playerOrder[1]!);
    assert.equal(otherView.players.find((p) => p.id === sabId)?.hasGold, true);

    // Miner gold pick also lands on goldNuggets once (no double-count via goldCards).
    const minerId = state.playerOrder[1]!;
    state.phase = 'gold_draft';
    state.goldDraftCurrentId = minerId;
    state.goldDraftMinerOrder = [minerId];
    state.goldDraftPile = [
      {
        id: 'g1',
        artId: 'card-024',
        kind: 'gold',
        edition: 'base',
        goldValue: 3,
      },
    ];
    finishBaseGoldPick(state, minerId, 'g1');
    assert.equal(state.players[minerId]!.goldCards.length, 1);
    assert.equal(state.players[minerId]!.goldNuggets, 3);
    assert.equal(totalGold(state.players[minerId]!, 'base'), 3);

    state.roundNumber = 3;
    state.phase = 'round_end';
    state.roundAcks = [];
    for (const id of state.playerOrder) {
      state = act(state, id, { type: 'ack-round' });
    }
    assert.equal(state.phase, 'game_over');
    assert.ok(state.result?.winners.includes(sabId));
    assert.equal(totalGold(state.players[sabId]!, 'base'), 4);
    const endView = saboteur.getPlayerView(state, minerId);
    assert.equal(endView.players.find((p) => p.id === sabId)?.goldNuggets, 4);
    assert.equal(endView.players.find((p) => p.id === sabId)?.hasGold, true);
  });

  it('base gold draft reveals faces privately to the active picker only', () => {
    const state = setup(3, 'base');
    for (const id of state.playerOrder) {
      state.players[id]!.role = 'miner';
    }
    applyBaseRoundScoring(state, true, state.playerOrder[0]!);
    assert.equal(state.phase, 'gold_draft');
    assert.ok(state.goldDraftCurrentId);
    assert.ok(state.goldDraftPile.length >= 1);

    const picker = state.goldDraftCurrentId!;
    const other = state.playerOrder.find((id) => id !== picker)!;

    const pickerView = saboteur.getPlayerView(state, picker);
    assert.equal(pickerView.goldDraftCards.length, state.goldDraftPile.length);
    for (const c of pickerView.goldDraftCards) {
      assert.equal(typeof c.goldValue, 'number');
      assert.ok(c.artId);
      assert.ok((c.goldValue ?? 0) >= 1);
    }

    const otherView = saboteur.getPlayerView(state, other);
    assert.deepEqual(otherView.goldDraftCards, []);
    assert.equal(otherView.goldDraftPileCount, state.goldDraftPile.length);
  });
});

describe('saboteur2 actions', () => {
  it('theft / trapped / freedom / hands-off / inspection / change-hats / swap / discard-fix / pass 1-3', () => {
    let state = setup(4, 'saboteur2');
    const pid = state.currentPlayerId;
    const other = state.playerOrder.find((id) => id !== pid)!;

    state.players[pid]!.hand = [
      {
        id: 'th',
        artId: 'card-101',
        kind: 'action',
        actionType: 'theft',
        edition: 's2',
      },
    ];
    state = act(state, pid, { type: 'play-theft', cardId: 'th' });
    assert.equal(state.players[pid]!.status.hasTheft, true);

    // trapped
    let cur = state.currentPlayerId;
    const trapTarget = state.playerOrder.find((id) => id !== cur)!;
    state.players[cur]!.hand = [
      {
        id: 'tr',
        artId: 'card-107',
        kind: 'action',
        actionType: 'trapped',
        edition: 's2',
      },
    ];
    state = act(state, cur, { type: 'play-trapped', cardId: 'tr', targetId: trapTarget });
    assert.equal(state.players[trapTarget]!.status.trapped, true);

    cur = state.currentPlayerId;
    state.players[cur]!.hand = [
      {
        id: 'fr',
        artId: 'card-100',
        kind: 'action',
        actionType: 'freedom',
        edition: 's2',
      },
    ];
    state = act(state, cur, { type: 'play-freedom', cardId: 'fr', targetId: trapTarget });
    assert.equal(state.players[trapTarget]!.status.trapped, false);

    cur = state.currentPlayerId;
    // ensure someone has theft
    state.players[pid]!.status.hasTheft = true;
    state.players[cur]!.hand = [
      {
        id: 'ho',
        artId: 'card-096',
        kind: 'action',
        actionType: 'hands_off',
        edition: 's2',
      },
    ];
    state = act(state, cur, { type: 'play-hands-off', cardId: 'ho', targetId: pid });
    assert.equal(state.players[pid]!.status.hasTheft, false);

    cur = state.currentPlayerId;
    const inspector = cur;
    state.players[cur]!.hand = [
      {
        id: 'ins',
        artId: 'card-105',
        kind: 'action',
        actionType: 'inspection',
        edition: 's2',
      },
    ];
    state = act(state, cur, { type: 'play-inspection', cardId: 'ins', targetId: other });
    assert.ok(state.players[inspector]!.inspectedRoles[other]);
    const inspectedRole = state.players[inspector]!.inspectedRoles[other]!;
    assert.equal(
      saboteur.getPlayerView(state, inspector).players.find((p) => p.id === other)?.role,
      inspectedRole,
    );

    cur = state.currentPlayerId;
    const oldRole = state.players[other]!.role;
    state.unusedRoles = ['boss', ...state.unusedRoles.filter((r) => r !== 'boss' && r !== oldRole)];
    state.players[cur]!.hand = [
      {
        id: 'ch',
        artId: 'card-104',
        kind: 'action',
        actionType: 'change_hats',
        edition: 's2',
      },
    ];
    state = act(state, cur, { type: 'play-change-hats', cardId: 'ch', targetId: other });
    assert.equal(state.players[other]!.role, 'boss');
    assert.notEqual(state.players[other]!.role, oldRole);
    assert.equal(state.players[inspector]!.inspectedRoles[other], undefined);
    const afterHatsView = saboteur.getPlayerView(state, inspector);
    assert.equal(afterHatsView.players.find((p) => p.id === other)?.role, null);

    cur = state.currentPlayerId;
    state.players[cur]!.hand = [
      {
        id: 'sw',
        artId: 'card-097',
        kind: 'action',
        actionType: 'swap_hands',
        edition: 's2',
      },
      { id: 'a', artId: 'card-034', kind: 'path', edition: 'base' },
    ];
    state.players[other]!.hand = [{ id: 'b', artId: 'card-035', kind: 'path', edition: 'base' }];
    state = act(state, cur, { type: 'play-swap-hands', cardId: 'sw', targetId: other });
    assert.ok(state.players[cur]!.hand.some((c) => c.id === 'b'));

    cur = state.currentPlayerId;
    state.players[cur]!.status.brokenTools = ['lantern'];
    state.players[cur]!.hand = [
      { id: 'd1', artId: 'card-034', kind: 'path', edition: 'base' },
      { id: 'd2', artId: 'card-035', kind: 'path', edition: 'base' },
      { id: 'd3', artId: 'card-037', kind: 'path', edition: 'base' },
    ];
    state = act(state, cur, {
      type: 'discard-fix-status',
      cardIds: ['d1', 'd2'],
      status: 'lantern',
    });
    assert.ok(!state.players[cur]!.status.brokenTools.includes('lantern'));

    cur = state.currentPlayerId;
    state.players[cur]!.hand = [
      { id: 'p1', artId: 'card-034', kind: 'path', edition: 'base' },
      { id: 'p2', artId: 'card-035', kind: 'path', edition: 'base' },
      { id: 'p3', artId: 'card-037', kind: 'path', edition: 'base' },
    ];
    const before = state.players[cur]!.hand.length;
    state = act(state, cur, { type: 'pass', cardIds: ['p1', 'p2', 'p3'] });
    // drew up to 3
    assert.ok(state.players[cur]!.hand.length <= before);
  });
});

describe('saboteur view sanitization', () => {
  it('hides opponent hands, roles, gold, and face-down goals', () => {
    const state = setup(4, 'saboteur2');
    const me = state.playerOrder[0]!;
    const view = saboteur.getPlayerView(state, me);
    assert.equal(view.myHand.length, state.players[me]!.hand.length);
    for (const p of view.players) {
      if (p.id === me) {
        assert.equal(p.role, state.players[me]!.role);
      } else {
        assert.equal(p.role, null);
        assert.equal(p.goldNuggets, null);
      }
      assert.equal(typeof p.handCount, 'number');
      assert.equal(typeof p.hasGold, 'boolean');
    }
    for (const t of view.board) {
      if (t.tileKind === 'goal' && !t.faceUp) {
        assert.equal(t.artId, 'goal-back');
      }
    }
  });

  it('Change Hats invalidates prior Inspection so viewer cannot see the new role', () => {
    let state = setup(4, 'saboteur2');
    const inspector = state.currentPlayerId;
    const target = state.playerOrder.find((id) => id !== inspector)!;

    state.players[inspector]!.hand = [
      {
        id: 'ins2',
        artId: 'card-105',
        kind: 'action',
        actionType: 'inspection',
        edition: 's2',
      },
    ];
    state = act(state, inspector, { type: 'play-inspection', cardId: 'ins2', targetId: target });
    const snap = state.players[inspector]!.inspectedRoles[target];
    assert.ok(snap);
    assert.equal(
      saboteur.getPlayerView(state, inspector).players.find((p) => p.id === target)?.role,
      snap,
    );

    // Snapshot stays even if live role were mutated without Change Hats.
    const original = state.players[target]!.role!;
    state.players[target]!.role = original === 'boss' ? 'profiteer' : 'boss';
    assert.equal(
      saboteur.getPlayerView(state, inspector).players.find((p) => p.id === target)?.role,
      snap,
    );
    state.players[target]!.role = original;

    const hatter = state.currentPlayerId;
    // Force a different top unused role so the swap is observable.
    const nextRole = original === 'saboteur' ? 'boss' : 'saboteur';
    state.unusedRoles = [nextRole, ...state.unusedRoles.filter((r) => r !== nextRole)];
    state.players[hatter]!.hand = [
      {
        id: 'ch2',
        artId: 'card-104',
        kind: 'action',
        actionType: 'change_hats',
        edition: 's2',
      },
    ];
    state = act(state, hatter, { type: 'play-change-hats', cardId: 'ch2', targetId: target });
    assert.equal(state.players[target]!.role, nextRole);
    assert.notEqual(state.players[target]!.role, original);
    assert.equal(state.players[inspector]!.inspectedRoles[target], undefined);
    const view = saboteur.getPlayerView(state, inspector);
    assert.equal(view.players.find((p) => p.id === target)?.role, null);
  });
});

describe('saboteur awaiting', () => {
  it('getAwaitingPlayerIds returns current player while playing', () => {
    const state = setup(3, 'base');
    const awaiting = saboteur.getAwaitingPlayerIds?.(state) ?? [];
    assert.deepEqual(awaiting, [state.currentPlayerId]);
  });
});
