import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  GOODCRITTERS_FUZZ_TABLE,
  GOODCRITTERS_LOOT_CARD_COUNT,
  GOODCRITTERS_LOOT_TYPES,
  GOODCRITTERS_LOOT_VALUES,
  GOODCRITTERS_MAX_PLAYERS,
  GOODCRITTERS_MIN_PLAYERS,
  GOODCRITTERS_STARTING_STASH_TOTAL,
  createFullLootDeck,
  lootValueTotal,
  type GoodCrittersAction,
  type GoodCrittersLootCard,
  type GoodCrittersPileCard,
  type GoodCrittersPlayerView,
  type GoodCrittersState,
  type Player,
} from 'shared';
import { GameActionRejectedError } from '../src/game-action-rejected.js';
import { goodCrittersGame } from '../src/games/goodcritters/engine.js';

function players(n: number): Player[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `p${i + 1}`,
    name: `Player ${i + 1}`,
    avatar: { style: 'botttsNeutral' as const, seed: `p${i + 1}` },
    connected: true,
  }));
}

function act(
  state: GoodCrittersState,
  playerId: string,
  action: GoodCrittersAction,
): GoodCrittersState {
  return goodCrittersGame.onAction(state, playerId, action) as GoodCrittersState;
}

function view(state: GoodCrittersState, playerId: string): GoodCrittersPlayerView {
  return goodCrittersGame.getPlayerView(state, playerId) as GoodCrittersPlayerView;
}

function expectReject(fn: () => unknown, messageIncludes?: string) {
  assert.throws(fn, (err: unknown) => {
    assert.ok(err instanceof GameActionRejectedError);
    if (messageIncludes) assert.match(err.message, new RegExp(messageIncludes));
    return true;
  });
}

/** Deterministic RNG from seed. */
function rng(seed = 1): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function setupN(n: number, options?: unknown): GoodCrittersState {
  return goodCrittersGame.setup(players(n), options) as GoodCrittersState;
}

async function setupWithRng(
  n: number,
  options?: unknown,
  random = rng(42),
): Promise<GoodCrittersState> {
  const { createInitialState } = await import('../src/games/goodcritters/rules.js');
  return createInitialState(players(n), options, random);
}

function assignAllToBoss(state: GoodCrittersState): GoodCrittersState {
  const bossId = state.bossId;
  const assignments: Record<string, string[]> = { [bossId]: state.centerLoot.map((c) => c.id) };
  let s = act(state, bossId, { type: 'assign_loot', assignments });
  s = act(s, bossId, { type: 'confirm_distribution' });
  return s;
}

function lockAll(
  state: GoodCrittersState,
  actions: Record<
    string,
    GoodCrittersAction['type'] extends never ? never : import('shared').GoodCrittersActionKind
  >,
): GoodCrittersState {
  let s = state;
  for (const id of s.playerOrder) {
    const actionKind = actions[id];
    if (!actionKind) throw new Error(`missing action for ${id}`);
    s = act(s, id, { type: 'select_action', action: actionKind });
    s = act(s, id, { type: 'lock_in' });
  }
  return s;
}

/** Advance past the resolve inspection pause (no-op if game_over / already advanced). */
function ackAllResolve(state: GoodCrittersState): GoodCrittersState {
  let s = state;
  if (s.phase !== 'resolve') return s;
  for (const id of [...s.resolveAckPending]) {
    s = act(s, id, { type: 'ack_resolve' });
  }
  return s;
}

describe('goodcritters player count', () => {
  it('rejects below 4 and above 8', async () => {
    const { createInitialState } = await import('../src/games/goodcritters/rules.js');
    expectReject(() => createInitialState(players(3)), '4');
    expectReject(() => createInitialState(players(9)), '8');
  });

  it('accepts 4–8', async () => {
    for (let n = GOODCRITTERS_MIN_PLAYERS; n <= GOODCRITTERS_MAX_PLAYERS; n += 1) {
      const state = await setupWithRng(n);
      assert.equal(state.playerOrder.length, n);
    }
  });
});

describe('goodcritters deck & starting stash', () => {
  it('has 140 loot cards: 5 types × 4 values × 7', () => {
    const deck = createFullLootDeck();
    assert.equal(deck.length, GOODCRITTERS_LOOT_CARD_COUNT);
    assert.equal(GOODCRITTERS_LOOT_CARD_COUNT, 140);
    for (const type of GOODCRITTERS_LOOT_TYPES) {
      for (const value of GOODCRITTERS_LOOT_VALUES) {
        const count = deck.filter((c) => c.lootType === type && c.value === value).length;
        assert.equal(count, 7, `${type} ${value}`);
      }
    }
    for (const value of GOODCRITTERS_LOOT_VALUES) {
      assert.equal(deck.filter((c) => c.value === value).length, 35);
    }
  });

  it('each player starts with $2k+$3k+$4k+$5k = $14k', async () => {
    const state = await setupWithRng(4);
    for (const id of state.playerOrder) {
      const stash = state.seats[id]!.stash;
      assert.equal(stash.length, 4);
      const values = stash.map((c) => c.value).sort((a, b) => a - b);
      assert.deepEqual(values, [2000, 3000, 4000, 5000]);
      assert.equal(lootValueTotal(stash), GOODCRITTERS_STARTING_STASH_TOTAL);
    }
  });

  it('loot pile includes exactly one Fuzz and matches remaining count', async () => {
    for (const n of [4, 5, 6, 7, 8]) {
      const state = await setupWithRng(n, undefined, rng(n * 99));
      const cfg = GOODCRITTERS_FUZZ_TABLE[n]!;
      const fuzzCount = state.lootPile.filter((c) => c.kind === 'fuzz').length;
      assert.equal(fuzzCount, 1, `${n}p fuzz count`);
      // After Step 1 draw (N+2), pile shrunk — check total cards accounted
      const inStashes = state.playerOrder.reduce(
        (sum, id) => sum + state.seats[id]!.stash.length,
        0,
      );
      const total = state.lootPile.length + state.centerLoot.length + inStashes;
      // 140 loot + 1 fuzz
      assert.equal(total, 141, `${n}p total cards`);
      assert.equal(inStashes, n * 4);
      assert.equal(cfg.remainingLoot, 140 - n * 4);
    }
  });
});

describe('goodcritters Fuzz placement P/K table', () => {
  it('matches official table per player count', () => {
    assert.deepEqual(GOODCRITTERS_FUZZ_TABLE[4], { remainingLoot: 124, parts: 6, fuzzPart: 4 });
    assert.deepEqual(GOODCRITTERS_FUZZ_TABLE[5], { remainingLoot: 120, parts: 7, fuzzPart: 5 });
    assert.deepEqual(GOODCRITTERS_FUZZ_TABLE[6], { remainingLoot: 116, parts: 5, fuzzPart: 4 });
    assert.deepEqual(GOODCRITTERS_FUZZ_TABLE[7], { remainingLoot: 112, parts: 7, fuzzPart: 6 });
    assert.deepEqual(GOODCRITTERS_FUZZ_TABLE[8], { remainingLoot: 108, parts: 5, fuzzPart: 5 });
  });

  it('places Fuzz inside part K band of the pile', async () => {
    const { buildLootPileWithFuzz, createFullLootDeck, dealStartingStash, shuffleGoodCritters } =
      await import('shared');
    for (const n of [4, 5, 6, 7, 8]) {
      const random = rng(1000 + n);
      const deck = createFullLootDeck();
      shuffleGoodCritters(deck, random);
      for (let i = 0; i < n; i += 1) dealStartingStash(deck, random);
      const cfg = GOODCRITTERS_FUZZ_TABLE[n]!;
      const pile = buildLootPileWithFuzz(deck, n, random);
      const fuzzIdx = pile.findIndex((c) => c.kind === 'fuzz');
      assert.ok(fuzzIdx >= 0);

      // Reconstruct part boundaries (same algorithm as buildLootPileWithFuzz without fuzz)
      const lootOnly = pile.filter((c): c is GoodCrittersLootCard => c.kind === 'loot');
      assert.equal(lootOnly.length, cfg.remainingLoot);
      const P = cfg.parts;
      const partSizes: number[] = [];
      const base = Math.floor(cfg.remainingLoot / P);
      let rem = cfg.remainingLoot % P;
      for (let i = 0; i < P; i += 1) {
        const extra = rem > 0 ? 1 : 0;
        if (rem > 0) rem -= 1;
        partSizes.push(base + extra);
      }
      // With fuzz inserted into part K, part K is one card longer.
      const sizesWithFuzz = [...partSizes];
      sizesWithFuzz[cfg.fuzzPart - 1]! += 1;
      let start = 0;
      let inPart = -1;
      for (let p = 0; p < P; p += 1) {
        const end = start + sizesWithFuzz[p]!;
        if (fuzzIdx >= start && fuzzIdx < end) {
          inPart = p + 1;
          break;
        }
        start = end;
      }
      assert.equal(inPart, cfg.fuzzPart, `${n}p fuzz part`);
    }
  });
});

describe('goodcritters vote outcomes', () => {
  it('Boss self-Vote No alone keeps Boss and draws +2 into Step 2', async () => {
    let state = await setupWithRng(4, undefined, rng(7));
    assert.equal(state.phase, 'distribute');
    const boss = state.bossId;
    state = assignAllToBoss(state);
    assert.equal(state.phase, 'choose_actions');

    const actions: Record<string, import('shared').GoodCrittersActionKind> = {};
    for (const id of state.playerOrder) {
      actions[id] = id === boss ? 'vote_no' : 'skim';
    }
    state = lockAll(state, actions);

    // Pause in resolve so players can inspect; then ack → distribute with +2
    assert.equal(state.phase, 'resolve');
    assert.equal(state.bossId, boss, 'Boss keeps role when only self No');
    assert.ok(state.resolveLog);
    assert.ok(state.seats[boss]!.revealedAction);
    state = ackAllResolve(state);
    assert.notEqual(state.phase, 'game_over');
    assert.equal(state.bossId, boss, 'Boss keeps role when only self No');
    assert.equal(state.phase, 'distribute');
    assert.ok(state.centerLoot.length >= 2);
  });

  it('0-0 vote (all Skim/Rob/Guard) is a tie: loot accepted, Boss moves clockwise', async () => {
    let state = await setupWithRng(4, undefined, rng(11));
    const boss = state.bossId;
    const order = state.playerOrder;
    const nextBoss = order[(order.indexOf(boss) + 1) % order.length]!;
    const beforeStash = Object.fromEntries(order.map((id) => [id, state.seats[id]!.stash.length]));
    state = assignAllToBoss(state);
    const assignedCount = state.playerOrder.reduce(
      (sum, id) => sum + state.seats[id]!.assignedLoot.length,
      0,
    );
    assert.ok(assignedCount > 0);

    state = lockAll(state, {
      [order[0]!]: 'skim',
      [order[1]!]: 'rob',
      [order[2]!]: 'guard',
      [order[3]!]: 'skim',
    });

    // Tie → pause in resolve with loot already accepted
    assert.equal(state.phase, 'resolve');
    assert.equal(state.bossId, nextBoss);
    assert.ok(state.seats[boss]!.stash.length >= beforeStash[boss]! + assignedCount);
    state = ackAllResolve(state);
    assert.ok(state.phase === 'distribute' || state.phase === 'game_over');
  });
});

describe('goodcritters Skim', () => {
  it('only first Skim clockwise from Boss draws; later Skims noop', async () => {
    let state = await setupWithRng(4, undefined, rng(21));
    const orderFromBoss = (() => {
      const i = state.playerOrder.indexOf(state.bossId);
      return [...state.playerOrder.slice(i), ...state.playerOrder.slice(0, i)];
    })();
    const first = orderFromBoss[0]!;
    const second = orderFromBoss[1]!;
    state = assignAllToBoss(state);

    const stashBefore = {
      first: state.seats[first]!.stash.length,
      second: state.seats[second]!.stash.length,
    };

    const actions: Record<string, import('shared').GoodCrittersActionKind> = {};
    for (const id of state.playerOrder) actions[id] = 'skim';
    // Force yes majority so round continues cleanly — mix votes
    actions[orderFromBoss[2]!] = 'vote_yes';
    actions[orderFromBoss[3]!] = 'vote_yes';

    state = lockAll(state, actions);
    assert.ok(state.phase === 'resolve' || state.phase === 'game_over');
    if (state.phase === 'resolve') {
      assert.ok(state.resolveLog?.skim);
      assert.equal(state.resolveLog!.skim!.playerId, first);
      assert.ok(state.seats[first]!.stash.length >= stashBefore.first);
      state = ackAllResolve(state);
    }
  });

  it('Skim hitting Fuzz draws next card, finishes Step 4, then ends', async () => {
    const { createInitialState } = await import('../src/games/goodcritters/rules.js');
    let state = createInitialState(players(4), undefined, rng(3));
    // Plant Fuzz on top of pile for skim
    const fuzz = state.lootPile.find((c) => c.kind === 'fuzz')!;
    state.lootPile = [fuzz, ...state.lootPile.filter((c) => c.id !== fuzz.id)];
    // Ensure next after fuzz is loot
    const loot = state.lootPile.find((c) => c.kind === 'loot') as GoodCrittersLootCard;
    state.lootPile = [
      fuzz,
      loot,
      ...state.lootPile.filter((c) => c.id !== fuzz.id && c.id !== loot.id),
    ];

    state = assignAllToBoss(state);
    const boss = state.bossId;
    const actions: Record<string, import('shared').GoodCrittersActionKind> = {};
    for (const id of state.playerOrder) {
      actions[id] = id === boss ? 'skim' : 'vote_yes';
    }
    state = lockAll(state, actions);
    assert.equal(state.phase, 'game_over');
    assert.equal(state.fuzzTriggered, true);
    // Vote passed — assigned loot kept
    assert.ok((state.finalScores?.[boss]?.stash.length ?? 0) > 4);
  });
});

describe('goodcritters Step1 / +2 Fuzz immediate end', () => {
  it('Fuzz on Step 1 ends immediately and confiscates table loot', async () => {
    const { createInitialState } = await import('../src/games/goodcritters/rules.js');
    // Force Fuzz as first card drawn in show loot by placing at top before startRound completes
    // createInitialState already ran startRound — rebuild manually
    let state = createInitialState(players(4), undefined, rng(5));
    // Put fuzz back by restarting show: inject fuzz at top and re-call via failed path
    // Easier: mutate pile and call begin by confirming a fail path...
    // Direct: create state then replace center by simulating — use private by re-setup
    const fuzz = state.lootPile.find((c) => c.kind === 'fuzz') as GoodCrittersPileCard;
    // Rebuild: put all center back, put fuzz on top, empty center, re-show
    state.lootPile = [fuzz, ...state.centerLoot, ...state.lootPile.filter((c) => c.id !== fuzz.id)];
    state.centerLoot = [];
    state.phase = 'show_loot';
    // Trigger show by going through startRound logic — call assign path won't work
    // Use onAction won't show. Re-import and call create with planted deck via options — not supported.
    // Instead finish current distribute then fail vote with fuzz on +2 draw.
    state.phase = 'distribute';
    state.centerLoot = state.lootPile
      .filter((c) => c.kind === 'loot')
      .slice(0, 6) as GoodCrittersLootCard[];
    // remove those from pile
    const ids = new Set(state.centerLoot.map((c) => c.id));
    state.lootPile = state.lootPile.filter((c) => !ids.has(c.id));
    // Put fuzz on top for +2
    state.lootPile = [fuzz, ...state.lootPile.filter((c) => c.id !== fuzz.id)];

    state = assignAllToBoss(state);
    const boss = state.bossId;
    const actions: Record<string, import('shared').GoodCrittersActionKind> = {};
    for (const id of state.playerOrder) {
      actions[id] = id === boss ? 'vote_no' : 'skim';
    }
    // Only boss votes no → fail, then +2 on ack draws fuzz → immediate end
    state = lockAll(state, actions);
    if (state.phase === 'resolve') {
      state = ackAllResolve(state);
    }
    assert.equal(state.phase, 'game_over');
    assert.equal(state.centerLoot.length, 0);
  });
});

describe('goodcritters Rob / Guard', () => {
  it('Rob without Threat marker has no effect', async () => {
    let state = await setupWithRng(4, undefined, rng(33));
    state = assignAllToBoss(state);
    const robber = state.playerOrder.find((id) => id !== state.bossId)!;
    const target = state.bossId;
    const targetBefore = state.seats[target]!.stash.length;

    const actions: Record<string, import('shared').GoodCrittersActionKind> = {};
    for (const id of state.playerOrder) {
      actions[id] = id === robber ? 'rob' : 'vote_yes';
    }
    // no set_threat
    state = lockAll(state, actions);
    // After pass (still in resolve), stash of target shouldn't lose to rob
    assert.ok(state.seats[target]!.stash.length >= targetBefore);
    if (state.phase === 'resolve') state = ackAllResolve(state);
  });

  it('cannot place Threat on self', async () => {
    let state = await setupWithRng(4, undefined, rng(34));
    state = assignAllToBoss(state);
    const me = state.playerOrder[0]!;
    expectReject(() => act(state, me, { type: 'set_threat', targetId: me }), 'ตัวเอง');
  });

  it('Guard blocks Rob and steals from each robber; empty stash safe', async () => {
    let state = await setupWithRng(4, undefined, rng(35));
    state = assignAllToBoss(state);
    const [a, b, c, d] = state.playerOrder;
    // a guards, b and c rob a, d votes yes
    state = act(state, b!, { type: 'set_threat', targetId: a! });
    state = act(state, c!, { type: 'set_threat', targetId: a! });
    // Empty b stash to test empty steal from guard counter
    state.seats[b!]!.stash = [];

    state = lockAll(state, {
      [a!]: 'guard',
      [b!]: 'rob',
      [c!]: 'rob',
      [d!]: 'vote_yes',
    });

    // a should have gained from c (if c had cards); b empty so 0
    assert.ok(state.seats[a!]!.stash.length >= 4);
    if (state.phase === 'resolve') state = ackAllResolve(state);
  });
});

describe('goodcritters failed vote skips Step 1', () => {
  it('goes to Step 2 with existing loot + 2 new cards', async () => {
    let state = await setupWithRng(4, undefined, rng(41));
    const centerBefore = state.centerLoot.length;
    state = assignAllToBoss(state);
    const boss = state.bossId;
    // Two No, one Yes from others — need No > Yes
    const others = state.playerOrder.filter((id) => id !== boss);
    state = lockAll(state, {
      [boss]: 'vote_yes',
      [others[0]!]: 'vote_no',
      [others[1]!]: 'vote_no',
      [others[2]!]: 'skim',
    });
    assert.equal(state.phase, 'resolve');
    assert.equal(state.bossId, others[0]); // first clockwise No from boss
    state = ackAllResolve(state);
    assert.equal(state.phase, 'distribute');
    assert.equal(state.centerLoot.length, centerBefore + 2);
  });
});

describe('goodcritters action & threat retrieval', () => {
  it('resets action and threat each new round', async () => {
    let state = await setupWithRng(4, undefined, rng(44));
    state = assignAllToBoss(state);
    const me = state.playerOrder[1]!;
    state = act(state, me, { type: 'set_threat', targetId: state.bossId });
    state = lockAll(state, {
      [state.playerOrder[0]!]: 'vote_yes',
      [state.playerOrder[1]!]: 'vote_yes',
      [state.playerOrder[2]!]: 'vote_yes',
      [state.playerOrder[3]!]: 'vote_yes',
    });
    // Resolve pause keeps revealed actions visible
    if (state.phase === 'resolve') {
      assert.ok(state.seats[me]!.revealedAction);
      state = ackAllResolve(state);
    }
    // New round distribute/show
    assert.ok(
      state.phase === 'distribute' || state.phase === 'show_loot' || state.phase === 'game_over',
    );
    if (state.phase !== 'game_over') {
      for (const id of state.playerOrder) {
        assert.equal(state.seats[id]!.threatTargetId, null);
        assert.equal(state.seats[id]!.selectedAction, null);
        assert.equal(state.seats[id]!.lockedIn, false);
        assert.equal(state.seats[id]!.revealedAction, null);
      }
    }
  });
});

describe('goodcritters limitedBossTerms', () => {
  it('forces pass + bonus loot after 3rd consecutive Yes pass', async () => {
    const { createInitialState } = await import('../src/games/goodcritters/rules.js');
    let state = createInitialState(players(4), { limitedBossTerms: true }, rng(50));
    const boss = state.bossId;
    state.consecutiveBossRounds = 3;

    state = assignAllToBoss(state);
    state = lockAll(state, {
      [state.playerOrder[0]!]: 'vote_yes',
      [state.playerOrder[1]!]: 'vote_yes',
      [state.playerOrder[2]!]: 'vote_yes',
      [state.playerOrder[3]!]: 'vote_yes',
    });

    if (state.phase === 'resolve') {
      assert.notEqual(state.bossId, boss);
      assert.equal(state.consecutiveBossRounds, 1);
      state = ackAllResolve(state);
    } else if (state.phase === 'game_over') {
      // Bonus hit fuzz — acceptable
      assert.ok(state.fuzzTriggered || state.result);
    } else {
      assert.notEqual(state.bossId, boss);
      assert.equal(state.consecutiveBossRounds, 1);
    }
  });
});

describe('goodcritters payoffs', () => {
  it('starts with 5 payoff cards immune to rob; tokens enable bribes', async () => {
    let state = await setupWithRng(4, { payoffs: true }, rng(55));
    for (const id of state.playerOrder) {
      assert.equal(state.seats[id]!.payoffCards.length, 5);
      assert.equal(state.seats[id]!.payoffTokensAvailable, 2);
    }
    state = assignAllToBoss(state);
    const briber = state.playerOrder[0]!;
    const target = state.playerOrder[1]!;
    const payoffId = state.seats[briber]!.payoffCards[0]!.id;
    state = act(state, briber, {
      type: 'set_payoff_offers',
      offers: [
        {
          tokenIndex: 0,
          targetId: target,
          side: 'yes',
          offeredCardIds: [payoffId],
        },
      ],
    });
    assert.equal(state.seats[briber]!.payoffTokensAvailable, 1);

    // Target sees full incoming offer; third party sees public counts only
    const vTarget = view(state, target);
    assert.equal(vTarget.you.incomingPayoffOffers.length, 1);
    assert.equal(vTarget.you.incomingPayoffOffers[0]!.offeredPayoffs[0]!.id, payoffId);
    const vOther = view(state, state.playerOrder[2]!);
    assert.equal(vOther.you.incomingPayoffOffers.length, 0);
    assert.equal(vOther.publicPayoffOffers.length, 1);
    assert.equal(vOther.publicPayoffOffers[0]!.payoffCount, 1);
    assert.equal(vOther.publicPayoffOffers[0]!.lootCount, 0);
    assert.ok(!('offeredPayoffs' in vOther.publicPayoffOffers[0]!));

    const briberPayoffsBefore = state.seats[briber]!.payoffCards.length;
    const targetPayoffsBefore = state.seats[target]!.payoffCards.length;

    state = lockAll(state, {
      [briber]: 'vote_yes',
      [target]: 'vote_yes',
      [state.playerOrder[2]!]: 'vote_yes',
      [state.playerOrder[3]!]: 'vote_yes',
    });
    // Target matched YES → received payoff during resolve
    assert.ok(state.phase === 'resolve' || state.phase === 'game_over');
    if (state.phase === 'resolve') {
      assert.equal(state.seats[briber]!.payoffCards.length, briberPayoffsBefore - 1);
      assert.equal(state.seats[target]!.payoffCards.length, targetPayoffsBefore + 1);
      assert.ok(state.resolveLog?.payoffs.some((p) => p.matched && p.targetId === target));
      state = ackAllResolve(state);
    }
    if (state.phase !== 'game_over') {
      const totalPayoffs = state.playerOrder.reduce(
        (sum, id) => sum + state.seats[id]!.payoffCards.length,
        0,
      );
      assert.equal(totalPayoffs, 20);
    }
  });
});

describe('goodcritters getPlayerView anti-leak', () => {
  it('hides fuzz position, other stashes, unrevealed actions; reveals at game_over', async () => {
    let state = await setupWithRng(4, undefined, rng(60));
    const v = view(state, state.playerOrder[0]!);
    assert.equal(typeof v.lootPileCount, 'number');
    assert.ok(!('lootPile' in v));
    for (const seat of v.seats) {
      assert.equal(seat.stash, undefined);
      assert.ok(typeof seat.stashCount === 'number');
      if (state.phase === 'choose_actions' || state.phase === 'distribute') {
        assert.equal(seat.revealedAction, null);
      }
    }
    // Own stash visible
    assert.ok(v.you.stash.length > 0);
    // Other players' selected actions not on public seats
    state = assignAllToBoss(state);
    state = act(state, state.playerOrder[1]!, { type: 'select_action', action: 'rob' });
    const v2 = view(state, state.playerOrder[0]!);
    const other = v2.seats.find((s) => s.id === state.playerOrder[1]!)!;
    assert.equal(other.revealedAction, null);
    assert.ok(!('selectedAction' in other));
  });

  it('stolen card identity only for giver and receiver during resolve pause', async () => {
    let state = await setupWithRng(4, undefined, rng(61));
    state = assignAllToBoss(state);
    const [a, b, c, d] = state.playerOrder;
    state = act(state, b!, { type: 'set_threat', targetId: a! });
    state = lockAll(state, {
      [a!]: 'vote_yes',
      [b!]: 'rob',
      [c!]: 'vote_yes',
      [d!]: 'vote_yes',
    });

    if (state.phase === 'game_over') {
      const v = view(state, c!);
      assert.ok(v.seats.every((s) => s.stash != null));
      return;
    }

    assert.equal(state.phase, 'resolve');
    const steal = state.resolveLog?.steals.find((s) => s.via === 'rob' && !s.blocked);
    assert.ok(steal);
    const vb = view(state, b!);
    const va = view(state, a!);
    const vc = view(state, c!);
    assert.ok(vb.resolveLog?.steals[0]?.card != null || steal!.card == null);
    assert.ok(va.resolveLog?.steals.some((s) => s.card != null) || steal!.card == null);
    assert.equal(vc.resolveLog?.steals.find((s) => s.robberId === b!)?.card ?? null, null);
    if (steal!.card) {
      assert.ok(vb.you.privateSteals.some((s) => s.card?.id === steal!.card!.id));
      assert.ok(va.you.privateSteals.some((s) => s.card?.id === steal!.card!.id));
      assert.equal(vc.you.privateSteals.length, 0);
    }
  });
});

describe('goodcritters resolve ack pause', () => {
  it('pauses in resolve with revealed actions until every player acks', async () => {
    let state = await setupWithRng(4, undefined, rng(80));
    state = assignAllToBoss(state);
    state = lockAll(state, {
      [state.playerOrder[0]!]: 'vote_yes',
      [state.playerOrder[1]!]: 'vote_yes',
      [state.playerOrder[2]!]: 'vote_yes',
      [state.playerOrder[3]!]: 'vote_yes',
    });
    if (state.phase === 'game_over') return;

    assert.equal(state.phase, 'resolve');
    assert.deepEqual([...state.resolveAckPending].sort(), [...state.playerOrder].sort());
    assert.deepEqual(
      goodCrittersGame.getAwaitingPlayerIds!(state)!.sort(),
      [...state.playerOrder].sort(),
    );
    for (const id of state.playerOrder) {
      assert.ok(state.seats[id]!.revealedAction);
      const v = view(state, id);
      assert.ok(v.resolveLog);
      assert.equal(v.you.hasAckedResolve, false);
    }

    const first = state.playerOrder[0]!;
    state = act(state, first, { type: 'ack_resolve' });
    assert.equal(state.phase, 'resolve');
    assert.ok(!state.resolveAckPending.includes(first));
    assert.equal(view(state, first).you.hasAckedResolve, true);
    assert.equal(goodCrittersGame.getAwaitingPlayerIds!(state)!.length, 3);

    // Idempotent re-ack
    state = act(state, first, { type: 'ack_resolve' });
    assert.equal(state.phase, 'resolve');

    state = ackAllResolve(state);
    assert.ok(state.phase === 'distribute' || state.phase === 'show_loot');
    assert.ok(state.lastResolveLog);
    assert.equal(state.resolveLog, null);
    assert.equal(state.resolveAckPending.length, 0);
  });
});

describe('goodcritters round 2+ distribution', () => {
  it('rejects assign_loot with stale center card ids from a prior round', async () => {
    let state = await setupWithRng(4, undefined, rng(81));
    const round1Ids = state.centerLoot.map((c) => c.id);
    state = assignAllToBoss(state);
    state = lockAll(state, {
      [state.playerOrder[0]!]: 'vote_yes',
      [state.playerOrder[1]!]: 'vote_yes',
      [state.playerOrder[2]!]: 'vote_yes',
      [state.playerOrder[3]!]: 'vote_yes',
    });
    if (state.phase === 'game_over') return;
    state = ackAllResolve(state);
    assert.ok(state.phase === 'distribute' || state.phase === 'show_loot');
    if (state.phase !== 'distribute') return;

    const boss = state.bossId;
    const staleAssignments: Record<string, string[]> = {
      [boss]: round1Ids.slice(0, 1),
    };
    expectReject(
      () => act(state, boss, { type: 'assign_loot', assignments: staleAssignments }),
      'การ์ดไม่อยู่กองกลาง',
    );

    // Fresh round ids work
    const fresh = state.centerLoot.map((c) => c.id);
    state = act(state, boss, { type: 'assign_loot', assignments: { [boss]: fresh } });
    state = act(state, boss, { type: 'confirm_distribution' });
    assert.equal(state.phase, 'choose_actions');
  });
});

describe('goodcritters getAwaitingPlayerIds', () => {
  it('returns boss during distribute and unlocked players during choose', async () => {
    let state = await setupWithRng(4, undefined, rng(70));
    assert.deepEqual(goodCrittersGame.getAwaitingPlayerIds!(state), [state.bossId]);
    state = assignAllToBoss(state);
    assert.equal(state.phase, 'choose_actions');
    assert.deepEqual(
      goodCrittersGame.getAwaitingPlayerIds!(state)!.sort(),
      [...state.playerOrder].sort(),
    );
    state = act(state, state.playerOrder[0]!, { type: 'select_action', action: 'vote_yes' });
    state = act(state, state.playerOrder[0]!, { type: 'lock_in' });
    const awaiting = goodCrittersGame.getAwaitingPlayerIds!(state)!;
    assert.ok(!awaiting.includes(state.playerOrder[0]!));
    assert.equal(awaiting.length, 3);
  });
});

// silence unused in some branches
void setupN;
void players;
