import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  UP_OR_DOWN_COLORS,
  UP_OR_DOWN_DISPLAY_SIZE,
  UP_OR_DOWN_HAND_SIZE,
  canAppendToColumn,
  createUpOrDownDeck,
  displayNeighborIndices,
  insertIntoDisplay,
  scoreUpOrDownSeat,
  upOrDownColorOf,
  upOrDownDeckMax,
  type Player,
  type UpOrDownState,
} from 'shared';
import { GameActionRejectedError } from '../src/game-action-rejected.js';
import { upOrDownGame } from '../src/games/up-or-down/engine.js';

function players(n: number): Player[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `p${i + 1}`,
    name: `Player ${i + 1}`,
  }));
}

function act(
  state: UpOrDownState,
  playerId: string,
  action: Parameters<typeof upOrDownGame.onAction>[2],
) {
  return upOrDownGame.onAction(state, playerId, action) as UpOrDownState;
}

function expectReject(fn: () => unknown, messageIncludes?: string) {
  assert.throws(fn, (err: unknown) => {
    assert.ok(err instanceof GameActionRejectedError);
    if (messageIncludes) assert.match(err.message, new RegExp(messageIncludes));
    return true;
  });
}

describe('up-or-down deck ranges', () => {
  const cases: Array<{
    length: 'full' | 'short';
    players: number;
    max: number;
  }> = [
    { length: 'full', players: 2, max: 54 },
    { length: 'full', players: 3, max: 78 },
    { length: 'full', players: 4, max: 102 },
    { length: 'full', players: 5, max: 126 },
    { length: 'full', players: 6, max: 126 },
    { length: 'short', players: 2, max: 42 },
    { length: 'short', players: 3, max: 60 },
    { length: 'short', players: 4, max: 78 },
    { length: 'short', players: 5, max: 96 },
    { length: 'short', players: 6, max: 96 },
  ];

  for (const c of cases) {
    it(`${c.length} · ${c.players}p → 1..${c.max}, equal colors, (total-6)%players===0`, () => {
      assert.equal(upOrDownDeckMax(c.players, c.length), c.max);
      const deck = createUpOrDownDeck(c.max);
      assert.equal(deck.length, c.max);
      assert.equal(deck[0], 1);
      assert.equal(deck[deck.length - 1], c.max);
      assert.equal(c.max % 6, 0, 'max must be multiple of 6');

      const colorCounts = Object.fromEntries(UP_OR_DOWN_COLORS.map((color) => [color, 0]));
      for (const n of deck) colorCounts[upOrDownColorOf(n)] += 1;
      const expectedPerColor = c.max / 6;
      for (const color of UP_OR_DOWN_COLORS) {
        assert.equal(colorCounts[color], expectedPerColor, `${color} count`);
      }

      const afterDealAndDisplay =
        c.max - c.players * UP_OR_DOWN_HAND_SIZE - UP_OR_DOWN_DISPLAY_SIZE;
      // Deal 3 each + 6 display leaves a pile that splits across players when redrawing.
      assert.equal((c.max - 6) % c.players, 0);
      assert.ok(afterDealAndDisplay >= 0);
    });
  }

  it('setup deals 3 each, 6 display, and splits remaining piles', () => {
    const state = upOrDownGame.setup(players(4), { gameLength: 'full' }) as UpOrDownState;
    assert.equal(state.deckMax, 102);
    assert.equal(state.display.length, 6);
    for (const id of state.playerOrder) {
      assert.equal(state.players[id]!.hand.length, 3);
    }
    const dealt = 4 * 3 + 6;
    assert.equal(state.faceDownPile.length + state.faceUpPile.length, 102 - dealt);
    // Display starts sorted ascending
    for (let i = 1; i < state.display.length; i += 1) {
      assert.ok(state.display[i]! > state.display[i - 1]!);
    }
  });
});

describe('up-or-down display neighbors (circular)', () => {
  it('wraps index 0 → neighbors 6 and 1 on a 7-card ring', () => {
    assert.deepEqual(displayNeighborIndices(0, 7), [6, 1]);
  });

  it('wraps index 6 → neighbors 5 and 0 on a 7-card ring', () => {
    assert.deepEqual(displayNeighborIndices(6, 7), [5, 0]);
  });

  it('insertIntoDisplay keeps ascending order and reports index', () => {
    const { display, index } = insertIntoDisplay([10, 20, 30, 40, 50, 60], 5);
    assert.deepEqual(display, [5, 10, 20, 30, 40, 50, 60]);
    assert.equal(index, 0);
    assert.deepEqual(displayNeighborIndices(index, display.length), [6, 1]);
  });

  it('engine take-neighbor only allows circular neighbors of just-played card', () => {
    let state = upOrDownGame.setup(players(2), { gameLength: 'short' }) as UpOrDownState;
    const current = state.currentPlayerId;
    const other = state.playerOrder.find((id) => id !== current)!;
    // Force a known hand + display
    state = structuredClone(state);
    state.players[current]!.hand = [5, 25, 35];
    state.display = [10, 20, 30, 40, 50, 60];
    state.turnStep = 'play';

    state = act(state, current, { type: 'play-card', card: 5 });
    assert.equal(state.turnStep, 'take');
    assert.equal(state.justPlayedIndex, 0);
    assert.deepEqual(state.display, [5, 10, 20, 30, 40, 50, 60]);
    assert.deepEqual(displayNeighborIndices(0, 7), [6, 1]);

    expectReject(() => act(state, current, { type: 'take-neighbor', displayIndex: 3 }));
    expectReject(() => act(state, other, { type: 'take-neighbor', displayIndex: 1 }));

    state = act(state, current, { type: 'take-neighbor', displayIndex: 6 });
    assert.equal(state.pendingCard, 60);
    assert.equal(state.turnStep, 'place');
    assert.equal(state.display.length, 6);
  });
});

describe('up-or-down column direction, validation, discard', () => {
  it('locks ascending/descending on 2nd card and validates 3rd+', () => {
    assert.deepEqual(canAppendToColumn({ cards: [10], direction: null }, 20), {
      ok: true,
      nextDirection: 'ascending',
    });
    assert.deepEqual(canAppendToColumn({ cards: [10], direction: null }, 4), {
      ok: true,
      nextDirection: 'descending',
    });
    assert.equal(canAppendToColumn({ cards: [10], direction: null }, 10).ok, false);

    assert.equal(canAppendToColumn({ cards: [10, 20], direction: 'ascending' }, 25).ok, true);
    assert.equal(canAppendToColumn({ cards: [10, 20], direction: 'ascending' }, 15).ok, false);
    assert.equal(canAppendToColumn({ cards: [20, 10], direction: 'descending' }, 5).ok, true);
    assert.equal(canAppendToColumn({ cards: [20, 10], direction: 'descending' }, 15).ok, false);
  });

  it('engine places with direction lock and scores discard at +1/card', () => {
    let state = upOrDownGame.setup(players(2), { gameLength: 'short' }) as UpOrDownState;
    const current = state.currentPlayerId;
    state = structuredClone(state);
    state.players[current]!.hand = [15, 25, 35];
    state.players[current]!.columns = [
      { cards: [10], direction: null },
      { cards: [40, 30], direction: 'descending' },
      { cards: [50], direction: null },
    ];
    state.players[current]!.discard = [];
    state.display = [5, 20, 45, 55, 65, 70];
    state.turnStep = 'play';
    state.faceDownPile = [80, 81];
    state.faceUpPile = [90];

    // Play + take neighbor 20, place onto first column → lock ascending
    state = act(state, current, { type: 'play-card', card: 15 });
    // 15 inserts between 5 and 20
    assert.equal(state.justPlayedIndex, 1);
    state = act(state, current, { type: 'take-neighbor', displayIndex: 2 }); // 20
    assert.equal(state.pendingCard, 20);
    state = act(state, current, { type: 'place-column', columnIndex: 0 });
    assert.deepEqual(state.players[current]!.columns[0], {
      cards: [10, 20],
      direction: 'ascending',
    });
    assert.equal(state.turnStep, 'draw');

    // Next turn: force discard of a full 3-column board that cannot accept pending
    state.currentPlayerId = current;
    state.turnStep = 'place';
    state.pendingCard = 99;
    state.players[current]!.columns = [
      { cards: [1, 2], direction: 'ascending' },
      { cards: [10, 9], direction: 'descending' },
      { cards: [20, 21], direction: 'ascending' },
    ];
    const beforeDiscardLen = state.players[current]!.columns[1]!.cards.length;
    state = act(state, current, { type: 'discard-column', columnIndex: 1 });
    assert.equal(state.players[current]!.discard.length, beforeDiscardLen);
    assert.equal(state.players[current]!.columns.length, 3);
    assert.deepEqual(state.players[current]!.columns[2], {
      cards: [99],
      direction: null,
    });
    const scored = scoreUpOrDownSeat(
      state.players[current]!.columns,
      state.players[current]!.discard.length,
    );
    assert.equal(scored.discardScore, beforeDiscardLen);
  });

  it('rejects illegal 3rd+ append via place-column', () => {
    let state = upOrDownGame.setup(players(2), { gameLength: 'short' }) as UpOrDownState;
    const current = state.currentPlayerId;
    state = structuredClone(state);
    state.currentPlayerId = current;
    state.turnStep = 'place';
    state.pendingCard = 5;
    state.players[current]!.columns = [{ cards: [10, 20], direction: 'ascending' }];
    expectReject(() => act(state, current, { type: 'place-column', columnIndex: 0 }), 'สูงกว่า');
  });
});

describe('up-or-down end game, scoring, shared victory', () => {
  it('scores cardsInColumn × maxColorCount + discardCount', () => {
    // Colors cycle every 6: 1 gold, 7 gold, 13 gold → 3 gold in a 4-card column
    const columns = [
      { cards: [1, 7, 13, 20], direction: 'ascending' as const }, // gold×3, ruby×1 → 4×3=12
    ];
    const scored = scoreUpOrDownSeat(columns, 3);
    assert.equal(scored.columnScores[0], 12);
    assert.equal(scored.discardScore, 3);
    assert.equal(scored.total, 15);
  });

  it('both piles empty → play until hands empty, display stays at 6, ties share victory', () => {
    let state = upOrDownGame.setup(players(2), { gameLength: 'short' }) as UpOrDownState;
    const [a, b] = state.playerOrder;
    state = structuredClone(state);
    state.faceDownPile = [];
    state.faceUpPile = [];
    state.display = [10, 20, 30, 40, 50, 60];
    state.players[a!]!.hand = [15];
    state.players[b!]!.hand = [25];
    state.players[a!]!.columns = [{ cards: [1, 7], direction: 'ascending' }]; // 2×2 gold = 4
    state.players[b!]!.columns = [{ cards: [2, 8], direction: 'ascending' }]; // 2×2 ruby = 4
    state.players[a!]!.discard = [100, 101]; // +2 → total 6
    state.players[b!]!.discard = [102, 103]; // +2 → total 6
    state.currentPlayerId = a!;
    state.turnStep = 'play';

    // A plays 15, takes neighbor, places as new column (still has room), piles empty → skip draw
    state = act(state, a!, { type: 'play-card', card: 15 });
    assert.equal(state.display.length, 7);
    const playedIdx = state.justPlayedIndex!;
    const [n0] = displayNeighborIndices(playedIdx, state.display.length);
    state = act(state, a!, { type: 'take-neighbor', displayIndex: n0 });
    state = act(state, a!, { type: 'start-column' });
    assert.equal(state.faceDownPile.length, 0);
    assert.equal(state.faceUpPile.length, 0);
    assert.equal(state.display.length, 6);
    assert.equal(state.players[a!]!.hand.length, 0);
    // Turn advances to B (who still has a card)
    assert.equal(state.currentPlayerId, b!);
    assert.equal(state.turnStep, 'play');
    assert.equal(state.phase, 'playing');

    state = act(state, b!, { type: 'play-card', card: 25 });
    const playedB = state.justPlayedIndex!;
    const [bn] = displayNeighborIndices(playedB, state.display.length);
    state = act(state, b!, { type: 'take-neighbor', displayIndex: bn });
    state = act(state, b!, { type: 'start-column' });

    assert.equal(state.phase, 'game_over');
    assert.equal(state.display.length, 6);
    assert.ok(state.result);
    assert.deepEqual([...state.result!.winners].sort(), [a!, b!].sort());
    assert.ok(state.finalScores);
    assert.equal(
      state.finalScores!.find((s) => s.playerId === a!)!.total,
      state.finalScores!.find((s) => s.playerId === b!)!.total,
    );
  });
});

describe('up-or-down getPlayerView hidden info', () => {
  it('hides other hands, face-down cards, face-up below top, and discard contents', () => {
    let state = upOrDownGame.setup(players(3), { gameLength: 'full' }) as UpOrDownState;
    const [a, b, c] = state.playerOrder;
    state = structuredClone(state);
    state.players[a!]!.hand = [1, 2, 3];
    state.players[b!]!.hand = [4, 5, 6];
    state.players[c!]!.hand = [7, 8, 9];
    state.players[b!]!.discard = [100, 101, 102];
    state.faceDownPile = [50, 51, 52];
    state.faceUpPile = [60, 61, 62]; // top = 62
    state.display = [10, 20, 30, 40, 41, 42];

    const viewA = upOrDownGame.getPlayerView(state, a!) as ReturnType<
      typeof upOrDownGame.getPlayerView
    >;

    assert.deepEqual(viewA.myHand, [1, 2, 3]);
    const pubB = viewA.players.find((p) => p.id === b!);
    assert.ok(pubB);
    assert.equal(pubB!.handCount, 3);
    assert.equal(pubB!.discardCount, 3);
    // No hand cards / discard contents on public seats
    assert.equal('hand' in pubB!, false);
    assert.equal('discard' in pubB!, false);

    assert.equal(viewA.faceDownCount, 3);
    assert.equal(viewA.faceUpCount, 3);
    assert.equal(viewA.faceUpTopCard, 62);
    assert.equal('faceDownPile' in viewA, false);
    assert.equal('faceUpPile' in viewA, false);

    // Stringify guard: hidden piles / foreign hands must not leak as arrays
    const json = JSON.stringify(viewA);
    assert.equal(json.includes('"faceDownPile"'), false);
    assert.equal(json.includes('"faceUpPile"'), false);
    assert.ok(!json.includes('"hand":[4,5,6]'));
    assert.ok(!json.includes('"discard":[100,101,102]'));
    assert.ok(json.includes('"faceUpTopCard":62'));
    assert.ok(!/"faceUpTopCard":60/.test(json));
    assert.ok(!/"faceUpTopCard":61/.test(json));
  });
});
