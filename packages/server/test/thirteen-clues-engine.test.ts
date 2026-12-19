import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  THIRTEEN_CLUES_CATEGORIES,
  THIRTEEN_CLUES_MAGNIFYING_GLASS_TOTAL,
  countMatchingCards,
  getThirteenCluesCard,
  leftNeighborId,
  orderMysteryCards,
  thirteenCluesActiveCards,
  thirteenCluesInformantCount,
  thirteenCluesRemovedSuits,
  thirteenCluesUnknownClueCount,
  thirteenCluesVisibleCardIds,
  thirteenCluesWitnessVisibleCards,
  type Player,
  type ThirteenCluesAction,
  type ThirteenCluesLogEntry,
  type ThirteenCluesPlayerView,
  type ThirteenCluesQuestionKind,
  type ThirteenCluesState,
} from 'shared';
import { GameActionRejectedError } from '../src/game-action-rejected.js';
import { thirteenCluesGame } from '../src/games/13-clues/engine.js';

// ---------------------------------------------------------------- helpers

function players(n: number): Player[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `p${i + 1}`,
    name: `P${i + 1}`,
  })) as Player[];
}

function act(state: ThirteenCluesState, pid: string, action: ThirteenCluesAction) {
  return thirteenCluesGame.onAction(state, pid, action) as ThirteenCluesState;
}

function view(state: ThirteenCluesState, pid: string) {
  return thirteenCluesGame.getPlayerView(state, pid) as ThirteenCluesPlayerView;
}

function expectReject(fn: () => unknown, messageIncludes?: string) {
  assert.throws(fn, (err: unknown) => {
    assert.ok(err instanceof GameActionRejectedError, `expected rejection, got ${String(err)}`);
    if (messageIncludes) assert.match(err.message, new RegExp(messageIncludes));
    return true;
  });
}

function setup(n: number, options?: unknown): ThirteenCluesState {
  return thirteenCluesGame.setup(players(n), options) as ThirteenCluesState;
}

/** First dealt card of each type — always a legal mystery. */
function pickMystery(state: ThirteenCluesState, pid: string): [string, string, string] {
  const dealt = state.players[pid]!.dealtCards;
  const byType = (t: string) => dealt.find((id) => getThirteenCluesCard(id).type === t)!;
  return [byType('person'), byType('location'), byType('weapon')];
}

function submitAll(state: ThirteenCluesState): ThirteenCluesState {
  let s = state;
  for (const id of state.playerOrder) {
    s = act(s, id, { type: 'select-mystery', cardIds: pickMystery(state, id) });
  }
  return s;
}

function startPlaying(n: number, options?: unknown): ThirteenCluesState {
  return submitAll(setup(n, options));
}

function totalGlasses(state: ThirteenCluesState): number {
  return (
    state.magnifyingGlassSupply +
    state.playerOrder.reduce((sum, id) => sum + state.players[id]!.magnifyingGlasses, 0)
  );
}

type Tuple3 = [string, string, string];
type Tuple2 = [string, string];

/**
 * Hand-built 3-player playing state (order p1,p2,p3; p1 to act) so rules can be checked
 * against exact cards. 3p active suits: purple pink red green yellow blue orange.
 *
 *  p1 mystery: purple P/L/W      p1 hidden: person-pink, location-pink
 *  p2 mystery: red P/L/W         p2 hidden: weapon-pink, person-green
 *  p3 mystery: yellow P/L/W      p3 hidden: location-green, weapon-green
 *  informants A..F: blue P/L/W, orange P/L/W
 */
function craft3p(options?: { topSecret?: boolean }): ThirteenCluesState {
  const s = setup(3, { topSecretVariant: options?.topSecret === true });
  s.playerOrder = ['p1', 'p2', 'p3'];
  const seat = (id: string, outward: Tuple3, hidden: Tuple2) => {
    const p = s.players[id]!;
    p.dealtCards = [];
    p.mysterySelection = null;
    p.outwardMystery = outward;
    p.hiddenCards = hidden;
    p.magnifyingGlasses = 1;
    p.topSecretTokens = options?.topSecret ? 1 : 0;
    p.consultedInformants = [];
  };
  seat(
    'p1',
    ['person-purple', 'location-purple', 'weapon-purple'],
    ['person-pink', 'location-pink'],
  );
  seat('p2', ['person-red', 'location-red', 'weapon-red'], ['weapon-pink', 'person-green']);
  seat(
    'p3',
    ['person-yellow', 'location-yellow', 'weapon-yellow'],
    ['location-green', 'weapon-green'],
  );
  const infCards = [
    'person-blue',
    'location-blue',
    'weapon-blue',
    'person-orange',
    'location-orange',
    'weapon-orange',
  ];
  s.informants.forEach((inf, i) => {
    inf.cardId = infCards[i]!;
    inf.consultedBy = [];
  });
  s.magnifyingGlassSupply = 5;
  s.phase = 'playing';
  s.currentPlayerId = 'p1';
  s.turnStep = 'act';
  return s;
}

/** Hand-built 2-player playing state (order p1,p2; p1 to act). Suits: purple pink red green yellow blue. */
function craft2p(): ThirteenCluesState {
  const s = setup(2);
  s.playerOrder = ['p1', 'p2'];
  const seat = (id: string, outward: Tuple3, hidden: Tuple2) => {
    const p = s.players[id]!;
    p.dealtCards = [];
    p.mysterySelection = null;
    p.outwardMystery = outward;
    p.hiddenCards = hidden;
    p.magnifyingGlasses = 0;
    p.topSecretTokens = 0;
  };
  // p1's outward mystery was chosen by p2, so p1 never sees it; p2 sees it.
  seat('p1', ['person-purple', 'location-purple', 'weapon-red'], ['person-pink', 'weapon-pink']);
  seat('p2', ['person-green', 'location-green', 'weapon-green'], ['person-red', 'weapon-purple']);
  const infCards = [
    'location-pink',
    'location-red',
    'person-yellow',
    'location-yellow',
    'weapon-yellow',
    'person-blue',
    'location-blue',
    'weapon-blue',
  ];
  s.informants.forEach((inf, i) => {
    inf.cardId = infCards[i]!;
    inf.consultedBy = [];
  });
  s.phase = 'playing';
  s.currentPlayerId = 'p1';
  s.turnStep = 'act';
  return s;
}

function setGlasses(
  state: ThirteenCluesState,
  glasses: Record<string, number>,
  supply: number,
  current?: string,
): ThirteenCluesState {
  const s = structuredClone(state);
  for (const [id, n] of Object.entries(glasses)) s.players[id]!.magnifyingGlasses = n;
  s.magnifyingGlassSupply = supply;
  if (current) s.currentPlayerId = current;
  s.turnStep = 'act';
  assert.equal(totalGlasses(s), THIRTEEN_CLUES_MAGNIFYING_GLASS_TOTAL);
  return s;
}

function lastLog(state: ThirteenCluesState): ThirteenCluesLogEntry {
  return state.log[state.log.length - 1]!;
}

function allCardIds(state: ThirteenCluesState): string[] {
  const ids: string[] = [];
  for (const p of Object.values(state.players)) {
    ids.push(...p.dealtCards);
    if (p.outwardMystery) ids.push(...p.outwardMystery);
    if (p.hiddenCards) ids.push(...p.hiddenCards);
  }
  ids.push(...state.informants.map((i) => i.cardId));
  return ids;
}

/** JSON of a view without the public `activeCardIds` list (which names every card). */
function viewJsonWithoutDeckList(v: ThirteenCluesPlayerView): string {
  const copy: Partial<ThirteenCluesPlayerView> = { ...v };
  delete copy.activeCardIds;
  return JSON.stringify(copy);
}

// ---------------------------------------------------------------- setup

describe('13-clues setup', () => {
  const expected = [
    { n: 2, removed: ['grey', 'brown', 'white', 'orange'], active: 18, informants: 8 },
    { n: 3, removed: ['grey', 'brown', 'white'], active: 21, informants: 6 },
    { n: 4, removed: ['grey', 'brown'], active: 24, informants: 4 },
    { n: 5, removed: ['grey'], active: 27, informants: 2 },
    { n: 6, removed: [], active: 30, informants: 0 },
  ];

  for (const { n, removed, active, informants } of expected) {
    it(`${n}p: removed suits, active cards, informants, glasses, deal`, () => {
      for (let rep = 0; rep < 10; rep += 1) {
        const s = setup(n);
        assert.deepEqual(s.removedSuits, removed);
        assert.deepEqual([...thirteenCluesRemovedSuits(n)], removed);
        assert.equal(s.activeCardIds.length, active);
        assert.equal(thirteenCluesActiveCards(n).length, active);
        for (const id of s.activeCardIds) {
          assert.ok(!removed.includes(getThirteenCluesCard(id).color));
        }
        assert.equal(s.informants.length, informants);
        assert.equal(thirteenCluesInformantCount(n), informants);
        assert.deepEqual(
          s.informants.map((i) => i.letter),
          'ABCDEFGH'.split('').slice(0, informants),
        );
        assert.equal(thirteenCluesUnknownClueCount(n), 13);

        assert.equal(s.phase, 'mystery_selection');
        assert.equal(s.playerCount, n);
        assert.equal(s.currentPlayerId, null);
        assert.equal(s.turnStep, null);
        assert.equal(s.result, null);
        assert.equal(s.reveal, null);
        assert.equal(s.eventSeq, 0);
        assert.equal(s.nextLogId, 1);
        assert.deepEqual(s.log, []);
        assert.deepEqual(
          [...s.playerOrder].sort(),
          players(n)
            .map((p) => p.id)
            .sort(),
        );

        for (const id of s.playerOrder) {
          const p = s.players[id]!;
          assert.equal(p.dealtCards.length, 5);
          assert.equal(p.mysterySelection, null);
          assert.equal(p.outwardMystery, null);
          assert.equal(p.hiddenCards, null);
          assert.deepEqual(p.consultedInformants, []);
          const types = p.dealtCards.map((c) => getThirteenCluesCard(c).type);
          for (const t of ['person', 'location', 'weapon']) assert.ok(types.includes(t as never));
        }

        const all = allCardIds(s);
        assert.equal(new Set(all).size, active);
        assert.deepEqual([...all].sort(), [...s.activeCardIds].sort());

        if (n === 2) {
          assert.equal(s.magnifyingGlassSupply, 0);
          for (const id of s.playerOrder) assert.equal(s.players[id]!.magnifyingGlasses, 0);
        } else {
          for (const id of s.playerOrder) assert.equal(s.players[id]!.magnifyingGlasses, 1);
          assert.equal(s.magnifyingGlassSupply, THIRTEEN_CLUES_MAGNIFYING_GLASS_TOTAL - n);
          assert.equal(totalGlasses(s), THIRTEEN_CLUES_MAGNIFYING_GLASS_TOTAL);
        }
      }
    });
  }

  it('every player sees exactly 13 unknown clues after selection', () => {
    for (let n = 2; n <= 6; n += 1) {
      const s = startPlaying(n);
      for (const id of s.playerOrder) {
        const known = new Set(thirteenCluesVisibleCardIds(s, id));
        const unknown = s.activeCardIds.filter((c) => !known.has(c));
        assert.equal(unknown.length, 13);
        assert.equal(thirteenCluesUnknownClueCount(n), 13);
      }
    }
  });

  it('rejects unsupported player counts with a Thai message', () => {
    assert.throws(() => thirteenCluesGame.setup(players(1)), /2–6/);
    assert.throws(() => thirteenCluesGame.setup(players(7)), /2–6/);
  });

  it('opens with the Thai selection prompt', () => {
    assert.match(setup(3).lastEvent, /เลือกปริศนา/);
  });

  it('Top Secret variant: tokens for 3–6p, forced off for 2p', () => {
    for (let n = 3; n <= 6; n += 1) {
      const on = setup(n, { topSecretVariant: true });
      assert.equal(on.topSecretVariant, true);
      for (const id of on.playerOrder) assert.equal(on.players[id]!.topSecretTokens, 1);
      const off = setup(n, { topSecretVariant: false });
      assert.equal(off.topSecretVariant, false);
      for (const id of off.playerOrder) assert.equal(off.players[id]!.topSecretTokens, 0);
    }
    const two = setup(2, { topSecretVariant: true });
    assert.equal(two.topSecretVariant, false);
    for (const id of two.playerOrder) assert.equal(two.players[id]!.topSecretTokens, 0);
  });

  it('defaults and garbage lobby options disable Top Secret', () => {
    assert.equal(setup(4).topSecretVariant, false);
    assert.equal(setup(4, 'nope').topSecretVariant, false);
    assert.equal(setup(4, { topSecretVariant: 'yes' }).topSecretVariant, false);
  });

  it('exposes plugin metadata', () => {
    assert.equal(thirteenCluesGame.id, '13-clues');
    assert.equal(thirteenCluesGame.minPlayers, 2);
    assert.equal(thirteenCluesGame.maxPlayers, 6);
    assert.ok(thirteenCluesGame.thumbnail.includes('13-clues'));
  });
});

// ---------------------------------------------------------------- mystery selection

describe('13-clues mystery selection', () => {
  it('rejects wrong card types, wrong counts, duplicates and cards not in hand', () => {
    const s = setup(3);
    s.players.p1!.dealtCards = [
      'person-purple',
      'person-red',
      'location-purple',
      'weapon-purple',
      'weapon-red',
    ];
    expectReject(
      () =>
        act(s, 'p1', {
          type: 'select-mystery',
          cardIds: ['person-purple', 'person-red', 'location-purple'],
        }),
      'ผู้ต้องสงสัย',
    );
    expectReject(() =>
      act(s, 'p1', {
        type: 'select-mystery',
        cardIds: ['weapon-purple', 'weapon-red', 'person-purple'],
      }),
    );
    expectReject(() =>
      act(s, 'p1', {
        type: 'select-mystery',
        cardIds: ['person-purple', 'person-purple', 'location-purple'],
      }),
    );
    expectReject(() =>
      act(s, 'p1', {
        type: 'select-mystery',
        cardIds: ['person-purple', 'location-purple'] as unknown as Tuple3,
      }),
    );
    expectReject(() =>
      act(s, 'p1', {
        type: 'select-mystery',
        cardIds: ['person-purple', 'location-purple', 'weapon-blue'],
      }),
    );
    expectReject(() =>
      act(s, 'p1', {
        type: 'select-mystery',
        cardIds: ['person-blue', 'location-blue', 'weapon-blue'],
      }),
    );
    expectReject(() =>
      act(s, 'p1', {
        type: 'select-mystery',
        cardIds: ['nope', 'location-purple', 'weapon-purple'] as unknown as Tuple3,
      }),
    );
    // Valid selection works and is stored in person/location/weapon order
    const ok = act(s, 'p1', {
      type: 'select-mystery',
      cardIds: ['weapon-red', 'person-red', 'location-purple'],
    });
    assert.deepEqual(ok.players.p1!.mysterySelection, [
      'person-red',
      'location-purple',
      'weapon-red',
    ]);
  });

  it('rejects double submit, unknown players, and non-selection actions', () => {
    const s = setup(4);
    const first = s.playerOrder[0]!;
    const sel = pickMystery(s, first);
    const s1 = act(s, first, { type: 'select-mystery', cardIds: sel });
    expectReject(() => act(s1, first, { type: 'select-mystery', cardIds: sel }), 'เลือกปริศนาแล้ว');
    expectReject(() => act(s1, 'ghost', { type: 'select-mystery', cardIds: sel }));
    expectReject(() =>
      act(s, first, { type: 'accuse', personId: 'a', locationId: 'b', weaponId: 'c' }),
    );
    expectReject(() =>
      act(s, first, {
        type: 'question-witness',
        targetId: s.playerOrder[1]!,
        question: { kind: 'color', color: 'red' },
      }),
    );
    expectReject(() => act(s, first, { type: 'consult-informant', letter: 'A' }));
    expectReject(() => act(s, first, { type: 'steal-glass', fromPlayerId: s.playerOrder[1]! }));
  });

  it('partial submissions keep waiting, do not mutate input, and track awaiting players', () => {
    const s = setup(4);
    const [a, b, c, d] = s.playerOrder as [string, string, string, string];
    const before = structuredClone(s);
    const s1 = act(s, a, { type: 'select-mystery', cardIds: pickMystery(s, a) });
    assert.deepEqual(s, before, 'input state must not be mutated');
    assert.equal(s1.phase, 'mystery_selection');
    assert.deepEqual(thirteenCluesGame.getAwaitingPlayerIds(s1), [b, c, d]);
    assert.equal(view(s1, b).players.find((p) => p.id === a)!.mysterySubmitted, true);
    assert.equal(view(s1, b).players.find((p) => p.id === c)!.mysterySubmitted, false);
    assert.equal(view(s1, a).canAct, false);
    assert.equal(view(s1, b).canAct, true);
    assert.equal(s1.currentPlayerId, null);
  });

  for (const n of [2, 3, 4, 5, 6]) {
    it(`${n}p: completing selection hands each mystery to the LEFT neighbour`, () => {
      const s = setup(n);
      const dealt = Object.fromEntries(
        s.playerOrder.map((id) => [id, [...s.players[id]!.dealtCards]]),
      );
      const chosen = Object.fromEntries(
        s.playerOrder.map((id) => [id, orderMysteryCards(pickMystery(s, id))]),
      );
      const done = submitAll(s);

      assert.equal(done.phase, 'playing');
      assert.ok(done.currentPlayerId && done.playerOrder.includes(done.currentPlayerId));
      assert.equal(done.turnStep, 'act');
      assert.equal(done.eventSeq, 1);
      assert.ok(done.motion?.moves.some((m) => m.kind === 'mystery-assign'));
      assert.match(done.lastEvent, new RegExp(done.players[done.currentPlayerId!]!.name));

      for (const id of done.playerOrder) {
        const left = leftNeighborId(done.playerOrder, id);
        assert.deepEqual(done.players[left]!.outwardMystery, chosen[id], `${id} -> ${left}`);
        const p = done.players[id]!;
        const remaining = dealt[id]!.filter((c) => !chosen[id]!.includes(c));
        assert.equal(remaining.length, 2);
        assert.deepEqual(p.hiddenCards, remaining);
        assert.deepEqual(p.dealtCards, []);
        assert.equal(p.mysterySelection, null);
        // Nobody keeps their own chosen mystery as outward
        assert.notDeepEqual(p.outwardMystery, chosen[id]);
      }
      assert.deepEqual(thirteenCluesGame.getAwaitingPlayerIds(done), [done.currentPlayerId]);
    });
  }

  it('cannot select again once playing', () => {
    const s = startPlaying(3);
    expectReject(() =>
      act(s, 'p1', {
        type: 'select-mystery',
        cardIds: ['person-red', 'location-red', 'weapon-red'],
      }),
    );
  });

  it('starting player varies across games', () => {
    const starters = new Set<string>();
    for (let i = 0; i < 60; i += 1) starters.add(startPlaying(4).currentPlayerId!);
    assert.ok(starters.size > 1);
  });
});

// ---------------------------------------------------------------- 3–6p glasses & turns

describe('13-clues glass economy (3–6p)', () => {
  it('starting player always has a glass; total glasses stay 8', () => {
    for (let n = 3; n <= 6; n += 1) {
      const s = startPlaying(n);
      assert.equal(s.turnStep, 'act');
      assert.equal(s.players[s.currentPlayerId!]!.magnifyingGlasses, 1);
      assert.equal(totalGlasses(s), 8);
    }
  });

  it('a player with 0 glasses takes one from the supply at turn start', () => {
    // p1 spends its only glass asking p3; next is p2 who has 0 -> supply
    const base = setGlasses(craft3p(), { p1: 1, p2: 0, p3: 1 }, 6);
    const s = act(base, 'p1', {
      type: 'question-witness',
      targetId: 'p3',
      question: { kind: 'color', color: 'red' },
    });
    assert.equal(s.currentPlayerId, 'p2');
    assert.equal(s.turnStep, 'act');
    assert.equal(s.players.p2!.magnifyingGlasses, 1);
    assert.equal(s.magnifyingGlassSupply, 5);
    assert.equal(s.players.p3!.magnifyingGlasses, 2);
    assert.equal(s.players.p1!.magnifyingGlasses, 0);
    assert.ok(s.log.some((e) => e.kind === 'take_glass_supply' && e.playerId === 'p2'));
    assert.ok(s.motion!.moves.some((m) => m.kind === 'take-glass' && m.playerId === 'p2'));
    assert.equal(totalGlasses(s), 8);
  });

  it('must steal a glass when 0 glasses and supply is empty', () => {
    const base = setGlasses(craft3p(), { p1: 1, p2: 0, p3: 7 }, 0);
    const s = act(base, 'p1', {
      type: 'question-witness',
      targetId: 'p3',
      question: { kind: 'category', category: 'man' },
    });
    assert.equal(s.currentPlayerId, 'p2');
    assert.equal(s.turnStep, 'steal_glass');
    assert.equal(s.players.p2!.magnifyingGlasses, 0);
    assert.deepEqual(thirteenCluesGame.getAwaitingPlayerIds(s), ['p2']);
    assert.equal(view(s, 'p2').canAct, true);
    assert.equal(view(s, 'p3').canAct, false);

    // Cannot do anything else first
    expectReject(
      () =>
        act(s, 'p2', {
          type: 'question-witness',
          targetId: 'p1',
          question: { kind: 'color', color: 'red' },
        }),
      'ขโมย',
    );
    expectReject(() => act(s, 'p2', { type: 'consult-informant', letter: 'A' }), 'ขโมย');
    expectReject(() =>
      act(s, 'p2', {
        type: 'accuse',
        personId: 'person-blue',
        locationId: 'location-blue',
        weaponId: 'weapon-blue',
      }),
    );
    // Cannot steal from someone without glasses, from self, or out of turn
    expectReject(() => act(s, 'p2', { type: 'steal-glass', fromPlayerId: 'p1' }), 'ไม่มีแว่น');
    expectReject(() => act(s, 'p2', { type: 'steal-glass', fromPlayerId: 'p2' }));
    expectReject(() => act(s, 'p2', { type: 'steal-glass', fromPlayerId: 'ghost' }));
    expectReject(() => act(s, 'p3', { type: 'steal-glass', fromPlayerId: 'p1' }), 'ตา');

    const stolen = act(s, 'p2', { type: 'steal-glass', fromPlayerId: 'p3' });
    assert.equal(stolen.turnStep, 'act');
    assert.equal(stolen.currentPlayerId, 'p2');
    assert.equal(stolen.players.p2!.magnifyingGlasses, 1);
    assert.equal(stolen.players.p3!.magnifyingGlasses, 7 + 1 - 1);
    assert.equal(lastLog(stolen).kind, 'steal_glass');
    assert.equal(stolen.motion!.moves[0]!.kind, 'steal-glass');
    assert.equal(totalGlasses(stolen), 8);
  });

  it('steal-glass is rejected when not in steal step', () => {
    const s = craft3p();
    expectReject(() => act(s, 'p1', { type: 'steal-glass', fromPlayerId: 'p2' }));
  });

  it('multiple actions in one turn while glasses remain', () => {
    const base = setGlasses(craft3p(), { p1: 3, p2: 1, p3: 1 }, 3);
    const s1 = act(base, 'p1', {
      type: 'question-witness',
      targetId: 'p2',
      question: { kind: 'color', color: 'red' },
    });
    assert.equal(s1.currentPlayerId, 'p1');
    assert.equal(s1.turnStep, 'act');
    assert.equal(s1.players.p1!.magnifyingGlasses, 2);
    assert.equal(s1.players.p2!.magnifyingGlasses, 2);
  });

  it('rejects actions out of turn and when finished', () => {
    const s = craft3p();
    expectReject(
      () =>
        act(s, 'p2', {
          type: 'question-witness',
          targetId: 'p1',
          question: { kind: 'color', color: 'red' },
        }),
      'ตา',
    );
    const noGlass = setGlasses(s, { p1: 0, p2: 4, p3: 4 }, 0);
    expectReject(
      () =>
        act(noGlass, 'p1', {
          type: 'question-witness',
          targetId: 'p2',
          question: { kind: 'color', color: 'red' },
        }),
      'แว่น',
    );
  });
});

// ---------------------------------------------------------------- Question a Witness

describe('13-clues Question a Witness (3–6p)', () => {
  // Craft state: target p2 sees p2.hidden + p1.outward + p3.outward
  //   person-green, weapon-pink | person-purple, location-purple, weapon-purple
  //   | person-yellow, location-yellow, weapon-yellow
  it('answers colour and all 6 categories with exact counts', () => {
    const base = setGlasses(craft3p(), { p1: 6, p2: 1, p3: 1 }, 0);
    const visible = [
      'person-green',
      'weapon-pink',
      'person-purple',
      'location-purple',
      'weapon-purple',
      'person-yellow',
      'location-yellow',
      'weapon-yellow',
    ];
    assert.deepEqual([...thirteenCluesWitnessVisibleCards(base, 'p2')].sort(), [...visible].sort());

    const cases: Array<[ThirteenCluesQuestionKind, number]> = [
      [{ kind: 'color', color: 'purple' }, 3],
      [{ kind: 'color', color: 'yellow' }, 3],
      [{ kind: 'color', color: 'green' }, 1],
      [{ kind: 'color', color: 'pink' }, 1],
      [{ kind: 'color', color: 'red' }, 0], // p2's own outward mystery is invisible to p2
      [{ kind: 'category', category: 'man' }, 1], // person-purple
      [{ kind: 'category', category: 'woman' }, 2], // person-green, person-yellow
      [{ kind: 'category', category: 'indoor' }, 2], // location-purple, location-yellow
      [{ kind: 'category', category: 'outdoor' }, 0],
      [{ kind: 'category', category: 'melee' }, 1], // weapon-purple
      [{ kind: 'category', category: 'ranged' }, 2], // weapon-pink, weapon-yellow
    ];
    // Independent expectation straight from the card table
    const manual = (q: ThirteenCluesQuestionKind) =>
      visible.filter((id) => {
        const c = getThirteenCluesCard(id);
        return q.kind === 'color' ? c.color === q.color : c.subtype === q.category;
      }).length;

    assert.deepEqual(
      cases.map(([q]) => manual(q)),
      cases.map(([, n]) => n),
      'hand-checked table matches card data',
    );
    for (const cat of THIRTEEN_CLUES_CATEGORIES) {
      assert.ok(
        cases.some(([q]) => q.kind === 'category' && q.category === cat),
        cat,
      );
    }

    for (const [question, expected] of cases) {
      const s = act(base, 'p1', { type: 'question-witness', targetId: 'p2', question });
      const entry = lastLog(s);
      assert.equal(entry.kind, 'question');
      if (entry.kind !== 'question') continue;
      assert.equal(entry.answer, expected, JSON.stringify(question));
      assert.deepEqual(entry.question, question);
      assert.equal(entry.askerId, 'p1');
      assert.equal(entry.targetId, 'p2');
      assert.equal(entry.topSecret, false);
      assert.equal(entry.redacted, false);
      assert.equal(countMatchingCards(visible, question), expected);
    }
  });

  it('answer depends on the target (target cannot see its own mystery)', () => {
    const base = setGlasses(craft3p(), { p1: 6, p2: 1, p3: 1 }, 0);
    // p3 sees p3.hidden (location-green, weapon-green) + p1 outward (purple x3) + p2 outward (red x3)
    const s = act(base, 'p1', {
      type: 'question-witness',
      targetId: 'p3',
      question: { kind: 'color', color: 'red' },
    });
    const e = lastLog(s);
    assert.ok(e.kind === 'question' && e.answer === 3);
    const s2 = act(base, 'p1', {
      type: 'question-witness',
      targetId: 'p3',
      question: { kind: 'color', color: 'yellow' },
    });
    const e2 = lastLog(s2);
    assert.ok(e2.kind === 'question' && e2.answer === 0);
  });

  for (const n of [3, 4, 5, 6]) {
    it(`${n}p random deal: logged answer equals witness-visible count`, () => {
      for (let rep = 0; rep < 5; rep += 1) {
        const s = startPlaying(n);
        const asker = s.currentPlayerId!;
        const target = s.playerOrder.find((id) => id !== asker)!;
        const questions: ThirteenCluesQuestionKind[] = [
          { kind: 'color', color: 'purple' },
          ...THIRTEEN_CLUES_CATEGORIES.map(
            (category): ThirteenCluesQuestionKind => ({ kind: 'category', category }),
          ),
        ];
        for (const q of questions) {
          const fresh = setGlasses(
            s,
            Object.fromEntries(s.playerOrder.map((id) => [id, id === asker ? 2 : 1])),
            8 - 2 - (n - 1),
            asker,
          );
          const after = act(fresh, asker, {
            type: 'question-witness',
            targetId: target,
            question: q,
          });
          const seat = s.players[target]!;
          const ids = [
            ...seat.hiddenCards!,
            ...s.playerOrder
              .filter((id) => id !== target)
              .flatMap((id) => s.players[id]!.outwardMystery!),
          ];
          const manual = ids.filter((id) => {
            const c = getThirteenCluesCard(id);
            return q.kind === 'color' ? c.color === q.color : c.subtype === q.category;
          }).length;
          const e = lastLog(after);
          assert.ok(e.kind === 'question');
          if (e.kind === 'question') assert.equal(e.answer, manual);
        }
      }
    });
  }

  it('rejects invalid questions and targets', () => {
    const s = craft3p();
    const ask = (action: Partial<Extract<ThirteenCluesAction, { type: 'question-witness' }>>) =>
      act(s, 'p1', {
        type: 'question-witness',
        targetId: 'p2',
        question: { kind: 'color', color: 'red' },
        ...action,
      });
    expectReject(() => ask({ question: { kind: 'type', type: 'person' } as never }), 'คำถาม');
    expectReject(() => ask({ question: { kind: 'category', category: 'person' } as never }));
    expectReject(() => ask({ question: { kind: 'color', color: 'magenta' } as never }));
    expectReject(() => ask({ question: undefined as never }));
    expectReject(() => ask({ question: null as never }));
    expectReject(() => ask({ targetId: 'p1' }), 'ตัวเอง');
    expectReject(() => ask({ targetId: 'ghost' }));
  });

  it('passes the spent glass to the target (not to supply / closest zero)', () => {
    const base = setGlasses(craft3p(), { p1: 2, p2: 3, p3: 0 }, 3);
    const s = act(base, 'p1', {
      type: 'question-witness',
      targetId: 'p2',
      question: { kind: 'color', color: 'purple' },
    });
    assert.equal(s.players.p1!.magnifyingGlasses, 1);
    assert.equal(s.players.p2!.magnifyingGlasses, 4);
    assert.equal(s.players.p3!.magnifyingGlasses, 0);
    assert.equal(s.magnifyingGlassSupply, 3);
    assert.equal(s.currentPlayerId, 'p1');
    assert.ok(s.motion!.moves.some((m) => m.kind === 'question' && m.targetId === 'p2'));
    assert.ok(s.motion!.moves.some((m) => m.kind === 'pass-glass' && m.targetId === 'p2'));
    assert.equal(s.eventSeq, base.eventSeq + 1);
    assert.match(s.lastEvent, /P1/);
    assert.equal(totalGlasses(s), 8);
  });

  it('public Q&A is visible to every viewer in full', () => {
    const base = setGlasses(craft3p(), { p1: 2, p2: 1, p3: 1 }, 4);
    const s = act(base, 'p1', {
      type: 'question-witness',
      targetId: 'p2',
      question: { kind: 'color', color: 'purple' },
    });
    for (const viewer of ['p1', 'p2', 'p3']) {
      const e = view(s, viewer).log.at(-1)!;
      assert.ok(e.kind === 'question');
      if (e.kind === 'question') {
        assert.equal(e.answer, 3);
        assert.equal(e.redacted, false);
        assert.deepEqual(e.question, { kind: 'color', color: 'purple' });
      }
    }
  });
});

// ---------------------------------------------------------------- Informants

describe('13-clues Consult an Informant', () => {
  it('passes the glass to the closest clockwise player with 0 glasses', () => {
    const base = setGlasses(craft3p(), { p1: 2, p2: 1, p3: 0 }, 5);
    const s = act(base, 'p1', { type: 'consult-informant', letter: 'A' });
    assert.equal(s.players.p3!.magnifyingGlasses, 1);
    assert.equal(s.players.p1!.magnifyingGlasses, 1);
    assert.equal(s.magnifyingGlassSupply, 5);
    assert.equal(s.currentPlayerId, 'p1');
    assert.ok(s.motion!.moves.some((m) => m.kind === 'pass-glass' && m.targetId === 'p3'));
    assert.ok(s.motion!.moves.some((m) => m.kind === 'consult' && m.letter === 'A'));
    assert.equal(totalGlasses(s), 8);
  });

  it('picks the nearest zero clockwise (skipping non-zero holders)', () => {
    // order p1,p2,p3 — from p2: p3 first, then p1
    const base = setGlasses(craft3p(), { p1: 0, p2: 2, p3: 1 }, 5, 'p2');
    const s = act(base, 'p2', { type: 'consult-informant', letter: 'B' });
    assert.equal(s.players.p1!.magnifyingGlasses, 1);
    assert.equal(s.players.p3!.magnifyingGlasses, 1);
    assert.equal(s.magnifyingGlassSupply, 5);
  });

  it('passes to supply when nobody else has 0 glasses', () => {
    const base = setGlasses(craft3p(), { p1: 2, p2: 1, p3: 1 }, 4);
    const s = act(base, 'p1', { type: 'consult-informant', letter: 'C' });
    assert.equal(s.magnifyingGlassSupply, 5);
    assert.equal(s.players.p1!.magnifyingGlasses, 1);
    assert.equal(s.players.p2!.magnifyingGlasses, 1);
    assert.equal(s.players.p3!.magnifyingGlasses, 1);
    assert.equal(totalGlasses(s), 8);
  });

  it('last glass spent ends the turn and the next player starts normally', () => {
    const base = setGlasses(craft3p(), { p1: 1, p2: 1, p3: 1 }, 5);
    const s = act(base, 'p1', { type: 'consult-informant', letter: 'A' });
    assert.equal(s.players.p1!.magnifyingGlasses, 0);
    assert.equal(s.currentPlayerId, 'p2');
    assert.equal(s.turnStep, 'act');
    assert.equal(s.magnifyingGlassSupply, 6);
  });

  it('records the peek privately: only the consulter sees the card', () => {
    const base = setGlasses(craft3p(), { p1: 3, p2: 1, p3: 1 }, 3);
    const s = act(base, 'p1', { type: 'consult-informant', letter: 'D' });
    assert.deepEqual(s.players.p1!.consultedInformants, ['D']);
    assert.deepEqual(s.informants[3]!.consultedBy, ['p1']);
    assert.deepEqual(lastLog(s), {
      id: lastLog(s).id,
      kind: 'informant',
      playerId: 'p1',
      letter: 'D',
    });

    const mine = view(s, 'p1');
    assert.equal(mine.informants[3]!.card!.id, 'person-orange');
    assert.equal(mine.informants[0]!.card, null);
    assert.ok(mine.you.visibleCardIds.includes('person-orange'));
    const other = view(s, 'p2');
    assert.equal(other.informants[3]!.card, null);
    assert.deepEqual(other.informants[3]!.consultedBy, ['p1']);
    assert.ok(!other.you.visibleCardIds.includes('person-orange'));
    assert.ok(!viewJsonWithoutDeckList(other).includes('person-orange'));
    assert.deepEqual(other.players.find((p) => p.id === 'p1')!.consultedInformantLetters, ['D']);
  });

  it('allows re-consulting (spends a glass again) without duplicating records', () => {
    const base = setGlasses(craft3p(), { p1: 4, p2: 1, p3: 1 }, 2);
    const s1 = act(base, 'p1', { type: 'consult-informant', letter: 'A' });
    const s2 = act(s1, 'p1', { type: 'consult-informant', letter: 'A' });
    assert.equal(s2.players.p1!.magnifyingGlasses, 2);
    assert.deepEqual(s2.informants[0]!.consultedBy, ['p1']);
    assert.deepEqual(s2.players.p1!.consultedInformants, ['A']);
    assert.equal(s2.log.filter((e) => e.kind === 'informant').length, 2);
  });

  it('rejects unknown letters, missing glasses, and 6p games', () => {
    const s = craft3p();
    expectReject(() => act(s, 'p1', { type: 'consult-informant', letter: 'G' }), 'ผู้ให้ข้อมูล');
    expectReject(() => act(s, 'p1', { type: 'consult-informant', letter: 'Z' as never }));
    const none = setGlasses(s, { p1: 0, p2: 4, p3: 4 }, 0);
    expectReject(() => act(none, 'p1', { type: 'consult-informant', letter: 'A' }), 'แว่น');

    const six = startPlaying(6);
    assert.equal(six.informants.length, 0);
    expectReject(
      () => act(six, six.currentPlayerId!, { type: 'consult-informant', letter: 'A' }),
      'ไม่มีผู้ให้ข้อมูล',
    );
  });

  it('informant availability follows the player count', () => {
    for (const [n, count] of [
      [3, 6],
      [4, 4],
      [5, 2],
    ] as const) {
      const s = startPlaying(n);
      const letters = 'ABCDEFGH'.split('');
      const cur = s.currentPlayerId!;
      const letter = letters[count - 1]! as never;
      const ok = act(s, cur, { type: 'consult-informant', letter });
      assert.ok(ok.informants[count - 1]!.consultedBy.includes(cur));
      expectReject(() =>
        act(s, cur, { type: 'consult-informant', letter: letters[count]! as never }),
      );
    }
  });
});

// ---------------------------------------------------------------- Accusation

describe('13-clues Accusation', () => {
  const wrong = {
    type: 'accuse',
    personId: 'person-blue',
    locationId: 'location-blue',
    weaponId: 'weapon-blue',
  } as const;

  it('a correct accusation wins immediately and reveals everything', () => {
    const base = setGlasses(craft3p(), { p1: 2, p2: 1, p3: 1 }, 4);
    const s = act(base, 'p1', {
      type: 'accuse',
      personId: 'person-purple',
      locationId: 'location-purple',
      weaponId: 'weapon-purple',
    });
    assert.equal(s.phase, 'game_over');
    assert.deepEqual(s.result!.winners, ['p1']);
    assert.deepEqual(thirteenCluesGame.isGameOver(s), s.result);
    assert.deepEqual(thirteenCluesGame.getAwaitingPlayerIds(s), []);
    assert.equal(s.turnStep, null);
    assert.equal(lastLog(s).kind, 'accusation_correct');
    assert.match(s.lastEvent, /เกมจบ/);
    assert.ok(s.motion!.moves.some((m) => m.kind === 'accuse'));
    assert.equal(s.reveal!.seats.length, 3);
    assert.equal(s.reveal!.informants.length, 6);
    assert.deepEqual(
      s.reveal!.seats.find((r) => r.playerId === 'p1'),
      {
        playerId: 'p1',
        name: 'P1',
        outwardMystery: ['person-purple', 'location-purple', 'weapon-purple'],
        hiddenCards: ['person-pink', 'location-pink'],
        isWinner: true,
      },
    );
    assert.equal(s.reveal!.seats.filter((r) => r.isWinner).length, 1);
    expectReject(() => act(s, 'p2', { type: 'consult-informant', letter: 'A' }), 'เกมจบ');
    expectReject(() => act(s, 'p1', wrong), 'เกมจบ');

    // Views after the game: reveal for everybody, nobody can act
    for (const id of ['p1', 'p2', 'p3']) {
      const v = view(s, id);
      assert.ok(v.reveal);
      assert.equal(v.canAct, false);
      assert.equal(v.you.canAct, false);
      assert.deepEqual(v.result, s.result);
    }
    // Own outward mystery still not in the players[] array for self
    assert.equal(view(s, 'p1').players.find((p) => p.id === 'p1')!.outwardMystery, null);
  });

  it('a wrong accusation ends the turn, discards remaining glasses, reveals nothing', () => {
    const base = setGlasses(craft3p(), { p1: 3, p2: 0, p3: 1 }, 4);
    const s = act(base, 'p1', wrong);
    assert.equal(s.phase, 'playing');
    assert.equal(lastLog(s).kind, 'accusation_wrong');
    // Spent glass -> closest clockwise 0 (p2); remaining 2 discarded to supply
    assert.equal(s.players.p1!.magnifyingGlasses, 0);
    assert.equal(s.players.p2!.magnifyingGlasses, 1);
    assert.equal(s.players.p3!.magnifyingGlasses, 1);
    assert.equal(s.magnifyingGlassSupply, 6);
    assert.equal(totalGlasses(s), 8);
    assert.equal(s.currentPlayerId, 'p2');
    assert.equal(s.turnStep, 'act');

    // No hint about how many matched; log has no cards
    const entry = lastLog(s);
    assert.deepEqual(Object.keys(entry).sort(), ['id', 'kind', 'playerId']);
    assert.ok(!s.lastEvent.includes('person-blue'));
    for (const id of ['p1', 'p2', 'p3']) {
      assert.ok(!viewJsonWithoutDeckList(view(s, id)).includes('weapon-blue'));
    }
  });

  it('a wrong accusation with partially correct cards is still just wrong', () => {
    const base = setGlasses(craft3p(), { p1: 2, p2: 1, p3: 1 }, 4);
    const s = act(base, 'p1', {
      type: 'accuse',
      personId: 'person-purple',
      locationId: 'location-purple',
      weaponId: 'weapon-blue',
    });
    assert.equal(s.phase, 'playing');
    assert.equal(lastLog(s).kind, 'accusation_wrong');
    assert.equal(s.currentPlayerId, 'p2');
    // spent glass -> supply (nobody had 0), remaining 1 discarded too
    assert.equal(s.players.p1!.magnifyingGlasses, 0);
    assert.equal(s.magnifyingGlassSupply, 6);
    assert.equal(totalGlasses(s), 8);
  });

  it('wrong accusation by the last-glass holder still passes turn; empty-handed next player draws from supply', () => {
    const base = setGlasses(craft3p(), { p1: 1, p2: 0, p3: 7 }, 0);
    const s = act(base, 'p1', wrong);
    // spent glass -> p2 (zero); p2 now has 1 so acts normally
    assert.equal(s.players.p2!.magnifyingGlasses, 1);
    assert.equal(s.currentPlayerId, 'p2');
    assert.equal(s.turnStep, 'act');
  });

  it('after a wrong accusation the accuser takes a supply glass on their next turn', () => {
    const base = setGlasses(craft3p(), { p1: 2, p2: 1, p3: 1 }, 4);
    let s = act(base, 'p1', wrong); // supply 6, p1 0
    s = act(s, 'p2', {
      type: 'question-witness',
      targetId: 'p1',
      question: { kind: 'color', color: 'red' },
    });
    // p2 spent its only glass to p1; p3 next (1 glass) -> act
    assert.equal(s.currentPlayerId, 'p3');
    assert.equal(s.players.p1!.magnifyingGlasses, 1);
  });

  it('rejects an accusation that uses any card the accuser can see', () => {
    const base = setGlasses(craft3p(), { p1: 2, p2: 1, p3: 1 }, 4);
    // p1 sees person-pink / location-pink (own hidden), red & yellow outward, no informants yet
    const visible = new Set(thirteenCluesVisibleCardIds(base, 'p1'));
    assert.ok(
      visible.has('person-pink') && visible.has('weapon-red') && visible.has('location-yellow'),
    );
    expectReject(() => act(base, 'p1', { ...wrong, personId: 'person-pink' }), 'เห็น');
    expectReject(() => act(base, 'p1', { ...wrong, locationId: 'location-pink' }), 'เห็น');
    expectReject(() => act(base, 'p1', { ...wrong, weaponId: 'weapon-red' }), 'เห็น');
    // Illegal also when the other two are fine
    expectReject(() => act(base, 'p1', { ...wrong, locationId: 'location-yellow' }), 'เห็น');
    // Rejection costs nothing
    assert.equal(base.players.p1!.magnifyingGlasses, 2);

    // Consulted informants become visible -> illegal; others' informants stay legal
    const peeked = act(base, 'p1', { type: 'consult-informant', letter: 'A' }); // person-blue
    expectReject(() => act(peeked, 'p1', wrong), 'เห็น');
    const s = act(peeked, 'p1', { ...wrong, personId: 'person-orange' });
    assert.equal(lastLog(s).kind, 'accusation_wrong');
    // p2 has not peeked at person-blue so can accuse with it
    const p2turn = setGlasses(peeked, { p1: 1, p2: 3, p3: 1 }, 3, 'p2');
    assert.equal(
      lastLog(act(p2turn, 'p2', { ...wrong, personId: 'person-blue' })).kind,
      'accusation_wrong',
    );
  });

  it('rejects cards with wrong types or cards outside the active deck', () => {
    const base = setGlasses(craft3p(), { p1: 2, p2: 1, p3: 1 }, 4);
    expectReject(() => act(base, 'p1', { ...wrong, personId: 'location-blue' }), 'ผู้ต้องสงสัย');
    expectReject(() => act(base, 'p1', { ...wrong, locationId: 'weapon-blue' }));
    expectReject(() => act(base, 'p1', { ...wrong, weaponId: 'person-blue' }));
    expectReject(() => act(base, 'p1', { ...wrong, personId: 'person-grey' }), 'ไม่อยู่ในเกม');
    expectReject(() => act(base, 'p1', { ...wrong, personId: 'bogus' }));
    expectReject(() => act(base, 'p1', { ...wrong, weaponId: undefined as never }));
  });

  it('requires a glass (3–6p)', () => {
    const none = setGlasses(craft3p(), { p1: 0, p2: 4, p3: 4 }, 0);
    expectReject(() => act(none, 'p1', wrong), 'แว่น');
  });

  it('accusation glass pass goes to supply when nobody has 0', () => {
    const base = setGlasses(craft3p(), { p1: 1, p2: 1, p3: 1 }, 5);
    const s = act(base, 'p1', wrong);
    assert.equal(s.magnifyingGlassSupply, 6);
    assert.equal(s.currentPlayerId, 'p2');
  });

  it('wins in random games with the exact mystery from server state', () => {
    for (let n = 2; n <= 6; n += 1) {
      for (let rep = 0; rep < 5; rep += 1) {
        const s = startPlaying(n);
        const me = s.currentPlayerId!;
        const mystery = s.players[me]!.outwardMystery!;
        const [personId, locationId, weaponId] = mystery;
        const won = act(s, me, { type: 'accuse', personId, locationId, weaponId });
        assert.equal(won.phase, 'game_over');
        assert.deepEqual(won.result!.winners, [me]);
        assert.equal(won.reveal!.seats.length, n);
      }
    }
  });
});

// ---------------------------------------------------------------- 2 players

describe('13-clues two-player mode', () => {
  it('no glasses are used or required', () => {
    const s = startPlaying(2);
    assert.equal(s.turnStep, 'act');
    assert.equal(s.magnifyingGlassSupply, 0);
    for (const id of s.playerOrder) assert.equal(s.players[id]!.magnifyingGlasses, 0);
    assert.equal(view(s, s.currentPlayerId!).isTwoPlayer, true);
  });

  it('question requires left/right and counts asker outward + chosen hidden card only', () => {
    const base = craft2p();
    // p2 hidden: left person-red, right weapon-purple; p1 outward: person-purple, location-purple, weapon-red
    const ask = (question: ThirteenCluesQuestionKind, hiddenSlot?: 'left' | 'right') =>
      act(base, 'p1', { type: 'question-witness', targetId: 'p2', question, hiddenSlot });

    expectReject(() => ask({ kind: 'color', color: 'purple' }), 'ซ้าย');
    expectReject(() => ask({ kind: 'color', color: 'purple' }, 'middle' as never));

    const answer = (s: ThirteenCluesState) => {
      const e = lastLog(s);
      assert.ok(e.kind === 'question');
      return e.kind === 'question' ? e.answer : -1;
    };
    // purple: person-purple + location-purple (+ weapon-purple only on right)
    assert.equal(answer(ask({ kind: 'color', color: 'purple' }, 'left')), 2);
    assert.equal(answer(ask({ kind: 'color', color: 'purple' }, 'right')), 3);
    // red: weapon-red (+ person-red on left)
    assert.equal(answer(ask({ kind: 'color', color: 'red' }, 'left')), 2);
    assert.equal(answer(ask({ kind: 'color', color: 'red' }, 'right')), 1);
    // p2's own outward mystery (green) and p1 hidden (pink) never count
    assert.equal(answer(ask({ kind: 'color', color: 'green' }, 'left')), 0);
    assert.equal(answer(ask({ kind: 'color', color: 'pink' }, 'right')), 0);
    // categories: p1 outward = man, indoor, melee; left=man(person-red); right=melee(weapon-purple)
    assert.equal(answer(ask({ kind: 'category', category: 'man' }, 'left')), 2);
    assert.equal(answer(ask({ kind: 'category', category: 'man' }, 'right')), 1);
    assert.equal(answer(ask({ kind: 'category', category: 'melee' }, 'right')), 2);
    assert.equal(answer(ask({ kind: 'category', category: 'melee' }, 'left')), 1);
    assert.equal(answer(ask({ kind: 'category', category: 'indoor' }, 'left')), 1);
    assert.equal(answer(ask({ kind: 'category', category: 'woman' }, 'left')), 0);
    assert.equal(answer(ask({ kind: 'category', category: 'outdoor' }, 'right')), 0);
    assert.equal(answer(ask({ kind: 'category', category: 'ranged' }, 'right')), 0);
    const logged = lastLog(ask({ kind: 'color', color: 'red' }, 'right'));
    assert.ok(logged.kind === 'question' && logged.hiddenSlot === 'right');
  });

  it('one action per turn: every action passes the turn; no glass movement', () => {
    const base = craft2p();
    const q = act(base, 'p1', {
      type: 'question-witness',
      targetId: 'p2',
      question: { kind: 'color', color: 'red' },
      hiddenSlot: 'left',
    });
    assert.equal(q.currentPlayerId, 'p2');
    assert.equal(q.turnStep, 'act');
    assert.ok(q.motion!.moves.every((m) => m.kind !== 'pass-glass'));
    assert.equal(totalGlasses(q), 0);

    const c = act(q, 'p2', { type: 'consult-informant', letter: 'H' });
    assert.equal(c.currentPlayerId, 'p1');
    assert.deepEqual(c.informants[7]!.consultedBy, ['p2']);
    assert.equal(totalGlasses(c), 0);

    // p1 wrong accusation -> p2 turn; nothing else changes
    const a = act(c, 'p1', {
      type: 'accuse',
      personId: 'person-yellow',
      locationId: 'location-yellow',
      weaponId: 'weapon-yellow',
    });
    assert.equal(lastLog(a).kind, 'accusation_wrong');
    assert.equal(a.currentPlayerId, 'p2');
    assert.equal(totalGlasses(a), 0);
    // Out of turn
    expectReject(() =>
      act(q, 'p1', {
        type: 'question-witness',
        targetId: 'p2',
        question: { kind: 'color', color: 'red' },
        hiddenSlot: 'left',
      }),
    );
  });

  it('2p question target must be the opponent; steal and Top Secret are not available', () => {
    const base = craft2p();
    expectReject(() =>
      act(base, 'p1', {
        type: 'question-witness',
        targetId: 'p1',
        question: { kind: 'color', color: 'red' },
        hiddenSlot: 'left',
      }),
    );
    expectReject(() => act(base, 'p1', { type: 'steal-glass', fromPlayerId: 'p2' }));
    expectReject(
      () =>
        act(base, 'p1', {
          type: 'question-witness',
          targetId: 'p2',
          question: { kind: 'color', color: 'red' },
          hiddenSlot: 'left',
          useTopSecret: true,
        }),
      'Top Secret',
    );
  });

  it('2p accusation: visible cards are illegal, exact mystery wins', () => {
    const base = craft2p();
    // p1 sees own hidden (person-pink, weapon-pink) and p2's outward (green)
    expectReject(
      () =>
        act(base, 'p1', {
          type: 'accuse',
          personId: 'person-pink',
          locationId: 'location-yellow',
          weaponId: 'weapon-yellow',
        }),
      'เห็น',
    );
    expectReject(() =>
      act(base, 'p1', {
        type: 'accuse',
        personId: 'person-yellow',
        locationId: 'location-green',
        weaponId: 'weapon-yellow',
      }),
    );
    const won = act(base, 'p1', {
      type: 'accuse',
      personId: 'person-purple',
      locationId: 'location-purple',
      weaponId: 'weapon-red',
    });
    assert.equal(won.phase, 'game_over');
    assert.deepEqual(won.result!.winners, ['p1']);
    assert.equal(won.reveal!.seats.length, 2);
    assert.equal(won.reveal!.informants.length, 8);
  });

  it('2p informant availability: all 8 letters, no glass needed', () => {
    for (const letter of 'ABCDEFGH'.split('')) {
      const s = act(craft2p(), 'p1', { type: 'consult-informant', letter: letter as never });
      assert.ok(s.informants.find((i) => i.letter === letter)!.consultedBy.includes('p1'));
    }
  });
});

// ---------------------------------------------------------------- Top Secret

describe('13-clues Top Secret variant', () => {
  const secretAsk = {
    type: 'question-witness',
    targetId: 'p2',
    question: { kind: 'color', color: 'purple' },
    useTopSecret: true,
  } as const;

  it('spends the token and stores the full Q&A server-side', () => {
    const base = setGlasses(craft3p({ topSecret: true }), { p1: 2, p2: 1, p3: 1 }, 4);
    assert.equal(base.players.p1!.topSecretTokens, 1);
    const s = act(base, 'p1', secretAsk);
    assert.equal(s.players.p1!.topSecretTokens, 0);
    assert.equal(s.players.p2!.topSecretTokens, 1);
    const e = lastLog(s);
    assert.ok(e.kind === 'question');
    if (e.kind === 'question') {
      assert.equal(e.topSecret, true);
      assert.equal(e.answer, 3);
      assert.deepEqual(e.question, { kind: 'color', color: 'purple' });
    }
    // Glass still moves publicly
    assert.equal(s.players.p2!.magnifyingGlasses, 2);
    // Public event text does not leak the question or answer
    assert.ok(!s.lastEvent.includes('ม่วง'));
    assert.ok(!s.lastEvent.includes('→'));
    assert.equal(view(s, 'p3').players.find((p) => p.id === 'p1')!.topSecretTokens, 0);
    assert.equal(view(s, 'p1').you.topSecretTokens, 0);
  });

  it('third parties see a redacted entry; asker and target see everything', () => {
    const base = setGlasses(craft3p({ topSecret: true }), { p1: 2, p2: 1, p3: 1 }, 4);
    const s = act(base, 'p1', secretAsk);

    const third = view(s, 'p3').log.at(-1)!;
    assert.ok(third.kind === 'question');
    if (third.kind === 'question') {
      assert.equal(third.redacted, true);
      assert.equal(third.topSecret, true);
      assert.equal(third.askerId, 'p1');
      assert.equal(third.targetId, 'p2');
      assert.equal(third.question, undefined);
      assert.equal(third.answer, undefined);
    }
    assert.ok(!JSON.stringify(view(s, 'p3').log).includes('purple'));

    for (const viewer of ['p1', 'p2']) {
      const e = view(s, viewer).log.at(-1)!;
      assert.ok(e.kind === 'question');
      if (e.kind === 'question') {
        assert.equal(e.redacted, false);
        assert.equal(e.topSecret, true);
        assert.equal(e.answer, 3);
        assert.deepEqual(e.question, { kind: 'color', color: 'purple' });
      }
    }
    // Server state is not mutated by viewing
    const stored = lastLog(s);
    assert.ok(stored.kind === 'question' && stored.answer === 3 && stored.redacted === false);
  });

  it('a public question in the variant is not redacted for anyone', () => {
    const base = setGlasses(craft3p({ topSecret: true }), { p1: 2, p2: 1, p3: 1 }, 4);
    const s = act(base, 'p1', { ...secretAsk, useTopSecret: false });
    assert.equal(s.players.p1!.topSecretTokens, 1);
    const e = view(s, 'p3').log.at(-1)!;
    assert.ok(e.kind === 'question' && e.answer === 3 && e.redacted === false && !e.topSecret);
  });

  it('the token is single-use; each player has their own', () => {
    const base = setGlasses(craft3p({ topSecret: true }), { p1: 3, p2: 1, p3: 1 }, 3);
    const s = act(base, 'p1', secretAsk);
    expectReject(() => act(s, 'p1', secretAsk), 'โทเคน');
    // p1 can still ask publicly; p2 still has a token
    const publicAsk = act(s, 'p1', { ...secretAsk, useTopSecret: false });
    assert.equal(lastLog(publicAsk).kind, 'question');
    const p2 = setGlasses(s, { p1: 1, p2: 3, p3: 1 }, 3, 'p2');
    const p2secret = act(p2, 'p2', { ...secretAsk, targetId: 'p3' });
    assert.equal(p2secret.players.p2!.topSecretTokens, 0);
  });

  it('is rejected when the variant is off', () => {
    const base = setGlasses(craft3p(), { p1: 2, p2: 1, p3: 1 }, 4);
    expectReject(() => act(base, 'p1', secretAsk), 'Top Secret');
  });

  it('is on for 3–6p setups and tokens are shown publicly', () => {
    for (let n = 3; n <= 6; n += 1) {
      const s = startPlaying(n, { topSecretVariant: true });
      const v = view(s, s.playerOrder[0]!);
      assert.equal(v.topSecretVariant, true);
      assert.ok(v.players.every((p) => p.topSecretTokens === 1));
    }
  });

  it('works in random 4p games with consistent answers', () => {
    const s = startPlaying(4, { topSecretVariant: true });
    const asker = s.currentPlayerId!;
    const target = s.playerOrder.find((id) => id !== asker)!;
    const next = act(s, asker, {
      type: 'question-witness',
      targetId: target,
      question: { kind: 'category', category: 'man' },
      useTopSecret: true,
    });
    const bystander = s.playerOrder.find((id) => id !== asker && id !== target)!;
    const bv = view(next, bystander).log.at(-1)!;
    assert.ok(bv.kind === 'question' && bv.redacted);
    const tv = view(next, target).log.at(-1)!;
    assert.ok(tv.kind === 'question' && !tv.redacted);
    if (tv.kind === 'question') {
      assert.equal(
        tv.answer,
        countMatchingCards(thirteenCluesWitnessVisibleCards(s, target), {
          kind: 'category',
          category: 'man',
        }),
      );
    }
  });
});

// ---------------------------------------------------------------- Views / secrecy

describe('13-clues player view sanitization', () => {
  it('selection phase: only your own dealt cards, nobody else’s', () => {
    for (let n = 2; n <= 6; n += 1) {
      const s = setup(n);
      for (const id of s.playerOrder) {
        const v = view(s, id);
        assert.equal(v.phase, 'mystery_selection');
        assert.deepEqual(
          v.you.dealtCards!.map((c) => c.id).sort(),
          [...s.players[id]!.dealtCards].sort(),
        );
        assert.equal(v.you.hiddenCards, null);
        assert.equal(v.you.canAct, true);
        for (const p of v.players) {
          assert.equal(p.outwardMystery, null);
          assert.equal(p.hiddenCount, 0);
        }
        const json = viewJsonWithoutDeckList(v);
        for (const other of s.playerOrder) {
          if (other === id) continue;
          for (const card of s.players[other]!.dealtCards) {
            assert.ok(!json.includes(`"${card}"`), `${id} must not see ${other}'s ${card}`);
          }
        }
        for (const inf of s.informants) assert.ok(!json.includes(`"${inf.cardId}"`));
        assert.deepEqual(v.you.visibleCardIds, []);
      }
    }
  });

  it('selection phase: submitting flips canAct and keeps cards private', () => {
    const s = setup(3);
    const a = s.playerOrder[0]!;
    const s1 = act(s, a, { type: 'select-mystery', cardIds: pickMystery(s, a) });
    assert.equal(view(s1, a).canAct, false);
    assert.equal(view(s1, a).you.canAct, false);
    assert.equal(view(s1, a).players.find((p) => p.id === a)!.mysterySubmitted, true);
    // chosen mystery is not leaked to others
    const chosen = pickMystery(s, a);
    for (const other of s.playerOrder.filter((id) => id !== a)) {
      const json = viewJsonWithoutDeckList(view(s1, other));
      for (const c of chosen) assert.ok(!json.includes(`"${c}"`));
    }
  });

  for (const n of [2, 3, 4, 5, 6]) {
    it(`${n}p playing: own outward mystery never sent; own hidden only to self; informants face-down`, () => {
      for (let rep = 0; rep < 5; rep += 1) {
        const s = startPlaying(n);
        for (const id of s.playerOrder) {
          const v = view(s, id);
          const me = s.players[id]!;
          const json = viewJsonWithoutDeckList(v);

          // Own outward mystery: null in players[], and card ids appear nowhere in view
          assert.equal(v.players.find((p) => p.id === id)!.outwardMystery, null);
          for (const c of me.outwardMystery!)
            assert.ok(!json.includes(`"${c}"`), `own mystery ${c}`);
          assert.ok(!v.you.visibleCardIds.some((c) => me.outwardMystery!.includes(c)));

          // Own hidden cards visible via `you`, left/right ordering preserved
          assert.equal(v.you.hiddenCards!.left.id, me.hiddenCards![0]);
          assert.equal(v.you.hiddenCards!.right.id, me.hiddenCards![1]);
          assert.equal(v.you.dealtCards, null);

          // Other seats: outward face-up, hidden count only
          for (const other of v.players.filter((p) => p.id !== id)) {
            assert.deepEqual(
              other.outwardMystery!.map((c) => c.id),
              s.players[other.id]!.outwardMystery,
            );
            assert.equal(other.hiddenCount, 2);
            for (const c of s.players[other.id]!.hiddenCards!) {
              assert.ok(!json.includes(`"${c}"`), `${id} must not see ${other.id}'s hidden ${c}`);
            }
          }

          // Informants stay face-down
          for (const inf of v.informants) assert.equal(inf.card, null);
          for (const inf of s.informants) assert.ok(!json.includes(`"${inf.cardId}"`));
          assert.equal(v.reveal, null);

          // visibleCardIds = own hidden + others' outward
          assert.deepEqual(
            [...v.you.visibleCardIds].sort(),
            [...thirteenCluesVisibleCardIds(s, id)].sort(),
          );
          assert.equal(v.you.visibleCardIds.length, 2 + 3 * (n - 1));
        }
      }
    });
  }

  it('canAct follows the active player and steal step', () => {
    const s = craft3p();
    assert.equal(view(s, 'p1').canAct, true);
    assert.equal(view(s, 'p1').you.canAct, true);
    assert.equal(view(s, 'p2').canAct, false);
    assert.equal(view(s, 'p1').turnStep, 'act');
    assert.equal(view(s, 'p1').currentPlayerId, 'p1');
    const steal = { ...s, turnStep: 'steal_glass' as const };
    assert.equal(view(steal, 'p1').canAct, true);
    assert.equal(view(steal, 'p2').canAct, false);
  });

  it('exposes glasses, supply, motion, last event and log without secrets', () => {
    const base = setGlasses(craft3p(), { p1: 2, p2: 1, p3: 1 }, 4);
    const s = act(base, 'p1', { type: 'consult-informant', letter: 'A' });
    const v = view(s, 'p2');
    assert.equal(v.magnifyingGlassSupply, 5);
    assert.equal(v.motion!.seq, s.eventSeq);
    assert.equal(v.lastEvent, s.lastEvent);
    assert.equal(v.players.find((p) => p.id === 'p1')!.magnifyingGlasses, 1);
    assert.equal(v.you.magnifyingGlasses, 1);
    assert.equal(v.playerCount, 3);
    assert.deepEqual(v.removedSuits, ['grey', 'brown', 'white']);
    assert.equal(v.activeCardIds.length, 21);
    assert.equal(v.isTwoPlayer, false);
    // Log is a copy, not live state
    v.log.pop();
    assert.equal(s.log.length, 1);
  });

  it('spectator / unknown viewer gets a safe view', () => {
    const s = craft3p();
    const v = view(s, 'ghost');
    assert.equal(v.canAct, false);
    assert.equal(v.you.hiddenCards, null);
    assert.equal(v.you.dealtCards, null);
    assert.deepEqual(v.you.visibleCardIds, []);
    // Spectator still must not see anyone's hidden or any informant cards
    const json = viewJsonWithoutDeckList(v);
    for (const id of ['p1', 'p2', 'p3']) {
      for (const c of s.players[id]!.hiddenCards!) assert.ok(!json.includes(`"${c}"`));
    }
    for (const inf of s.informants) assert.ok(!json.includes(`"${inf.cardId}"`));
    const sel = setup(3);
    assert.equal(view(sel, 'ghost').you.dealtCards, null);
    assert.equal(view(sel, 'ghost').canAct, false);
  });

  it('game over reveals all seats and informants to everyone', () => {
    const s = startPlaying(4);
    const me = s.currentPlayerId!;
    const [personId, locationId, weaponId] = s.players[me]!.outwardMystery!;
    const won = act(s, me, { type: 'accuse', personId, locationId, weaponId });
    for (const id of won.playerOrder) {
      const v = view(won, id);
      assert.equal(v.reveal!.seats.length, 4);
      assert.equal(v.reveal!.informants.length, 4);
      assert.equal(v.phase, 'game_over');
      assert.equal(v.result!.winners[0], me);
    }
  });

  it('game-over helpers on live games', () => {
    const s = startPlaying(3);
    assert.equal(thirteenCluesGame.isGameOver(s), null);
    assert.equal(thirteenCluesGame.isGameOver(setup(3)), null);
  });
});

describe('13-clues end-to-end turn rotation', () => {
  it('plays through several turns keeping glasses conserved', () => {
    let s = startPlaying(5);
    for (let i = 0; i < 25 && s.phase === 'playing'; i += 1) {
      const me = s.currentPlayerId!;
      if (s.turnStep === 'steal_glass') {
        const victim = s.playerOrder.find((id) => s.players[id]!.magnifyingGlasses > 0)!;
        s = act(s, me, { type: 'steal-glass', fromPlayerId: victim });
        assert.equal(s.turnStep, 'act');
      }
      const target = s.playerOrder.find((id) => id !== me)!;
      s = act(s, me, {
        type: 'question-witness',
        targetId: target,
        question: { kind: 'category', category: 'melee' },
      });
      assert.equal(totalGlasses(s), 8);
      assert.deepEqual(thirteenCluesGame.getAwaitingPlayerIds(s), [s.currentPlayerId]);
    }
    assert.equal(s.phase, 'playing');
    assert.ok(s.log.length >= 25);
    const ids = s.log.map((e) => e.id);
    assert.deepEqual(
      ids,
      [...ids].sort((a, b) => a - b),
    );
    assert.equal(new Set(ids).size, ids.length);
  });
});
