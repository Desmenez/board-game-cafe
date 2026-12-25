import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  SIX_NIMMT_FULL_DECK_MAX,
  SIX_NIMMT_HAND_SIZE,
  SIX_NIMMT_TOTAL_BULLHEADS,
  bullheadsForCard,
  createSixNimmtDeck,
  findSixNimmtTargetRow,
  sixNimmtDeckMax,
  type Player,
  type SixNimmtPlayerView,
  type SixNimmtState,
} from 'shared';
import { GameActionRejectedError } from '../src/game-action-rejected.js';
import { setupSixNimmtForTest, sixNimmtGame } from '../src/games/6-nimmt/engine.js';

function players(n: number): Player[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `p${i + 1}`,
    name: `Player ${i + 1}`,
  }));
}

function act(
  state: SixNimmtState,
  playerId: string,
  action: Parameters<typeof sixNimmtGame.onAction>[2],
) {
  return sixNimmtGame.onAction(state, playerId, action) as SixNimmtState;
}

function view(state: SixNimmtState, playerId: string): SixNimmtPlayerView {
  return sixNimmtGame.getPlayerView(state, playerId) as SixNimmtPlayerView;
}

function expectReject(fn: () => unknown, messageIncludes?: string) {
  assert.throws(fn, (err: unknown) => {
    assert.ok(err instanceof GameActionRejectedError);
    if (messageIncludes) assert.match(err.message, new RegExp(messageIncludes));
    return true;
  });
}

/** Fixed RNG that shuffles predictably enough for invariant tests. */
function sequentialRandom(): () => number {
  let i = 0;
  return () => {
    i += 1;
    return (i % 997) / 997;
  };
}

describe('6-nimmt bullheadsForCard', () => {
  it('maps all 104 cards with official tiers and totals 171', () => {
    assert.equal(bullheadsForCard(55), 7);
    for (const n of [11, 22, 33, 44, 66, 77, 88, 99]) {
      assert.equal(bullheadsForCard(n), 5, String(n));
    }
    for (let n = 10; n <= 100; n += 10) {
      if (n % 11 === 0) continue; // 11,22,... already 5; 55 is 7
      assert.equal(bullheadsForCard(n), 3, String(n));
    }
    for (let n = 5; n <= 95; n += 10) {
      if (n === 55) continue; // legendary 7
      assert.equal(bullheadsForCard(n), 2, String(n));
    }
    assert.equal(bullheadsForCard(1), 1);
    assert.equal(bullheadsForCard(104), 1);

    let total = 0;
    for (let n = 1; n <= 104; n += 1) total += bullheadsForCard(n);
    assert.equal(total, SIX_NIMMT_TOTAL_BULLHEADS);
  });
});

describe('6-nimmt setup & deck modes', () => {
  for (const n of [2, 4, 10]) {
    it(`standard · ${n}p deals 10 each + 4 rows from 1..104`, () => {
      const state = setupSixNimmtForTest(players(n), { deckMode: 'standard', targetScore: 66 });
      assert.equal(state.deckMax, SIX_NIMMT_FULL_DECK_MAX);
      assert.equal(state.rows.length, 4);
      for (const row of state.rows) assert.equal(row.length, 1);
      // rows sorted ascending top→bottom
      for (let i = 1; i < 4; i += 1) {
        assert.ok(state.rows[i]![0]! > state.rows[i - 1]![0]!);
      }
      for (const id of state.playerOrder) {
        assert.equal(state.players[id]!.hand.length, SIX_NIMMT_HAND_SIZE);
        const hand = state.players[id]!.hand;
        for (let i = 1; i < hand.length; i += 1) assert.ok(hand[i]! >= hand[i - 1]!);
        assert.equal(state.players[id]!.roundPenalty, 0);
        assert.equal(state.players[id]!.totalPenalty, 0);
        assert.deepEqual(state.players[id]!.roundBullPile, []);
      }
      const used = n * SIX_NIMMT_HAND_SIZE + 4 + state.leftoverDeck.length;
      assert.equal(used, 104);
      assert.equal(state.phase, 'select_card');
      assert.equal(state.turnNo, 1);
      assert.equal(state.roundNo, 1);
    });

    it(`tactics · ${n}p deck is 1..(10*N+4) with 0 leftover`, () => {
      const max = sixNimmtDeckMax(n, 'tactics');
      assert.equal(max, 10 * n + 4);
      const state = setupSixNimmtForTest(
        players(n),
        { deckMode: 'tactics', targetScore: 66 },
        sequentialRandom(),
      );
      assert.equal(state.deckMax, max);
      assert.equal(state.leftoverDeck.length, 0);
      const allCards = [
        ...state.rows.flat(),
        ...state.playerOrder.flatMap((id) => state.players[id]!.hand),
      ].sort((a, b) => a - b);
      assert.deepEqual(allCards, createSixNimmtDeck(max));
    });
  }

  it('findSixNimmtTargetRow picks lowest difference', () => {
    const rows = [[10], [20], [30], [40]];
    assert.equal(findSixNimmtTargetRow(rows, 25), 1); // 20
    assert.equal(findSixNimmtTargetRow(rows, 35), 2); // 30
    assert.equal(findSixNimmtTargetRow(rows, 5), null);
  });
});

describe('6-nimmt hidden simultaneous selection', () => {
  it('never leaks opponents hand or selectedCard; awaiting updates', () => {
    let state = setupSixNimmtForTest(players(3), { deckMode: 'standard', targetScore: 66 });
    const [a, b, c] = state.playerOrder;
    assert.deepEqual(sixNimmtGame.getAwaitingPlayerIds!(state), [a, b, c]);

    const cardA = state.players[a!]!.hand[0]!;
    state = act(state, a!, { type: 'select_card', card: cardA });
    assert.deepEqual(sixNimmtGame.getAwaitingPlayerIds!(state), [b, c]);

    const viewB = view(state, b!);
    assert.equal(viewB.hand.length, 10);
    assert.ok(!('selectedCard' in (viewB.players.find((p) => p.id === a) as object)));
    const pubA = viewB.players.find((p) => p.id === a)!;
    assert.equal(pubA.hasSelected, true);
    assert.equal(pubA.handCount, 10);
    // Must not expose opponent's secret card
    assert.equal(
      (viewB as unknown as { players: Array<{ selectedCard?: number }> }).players.find(
        (p) => p.id === a,
      )?.selectedCard,
      undefined,
    );
    assert.equal(view(state, a!).mySelectedCard, cardA);
    assert.equal(view(state, b!).mySelectedCard, null);

    // Change selection before everyone locks
    const cardA2 = state.players[a!]!.hand[1]!;
    state = act(state, a!, { type: 'select_card', card: cardA2 });
    assert.equal(state.players[a!]!.selectedCard, cardA2);
    assert.equal(view(state, a!).mySelectedCard, cardA2);
  });
});

describe('6-nimmt resolution rules', () => {
  function forceBoard(
    state: SixNimmtState,
    rows: number[][],
    hands: Record<string, number[]>,
  ): SixNimmtState {
    const next = structuredClone(state);
    next.rows = rows.map((r) => [...r]);
    for (const id of next.playerOrder) {
      next.players[id]!.hand = [...(hands[id] ?? next.players[id]!.hand)];
      next.players[id]!.selectedCard = null;
      next.players[id]!.roundPenalty = 0;
      next.players[id]!.roundBullPile = [];
      // keep totalPenalty
    }
    next.phase = 'select_card';
    next.pendingQueue = [];
    next.revealedPlays = null;
    next.choosingPlayerId = null;
    next.choosingCard = null;
    next.lastTurnResolution = [];
    return next;
  }

  it('places ascending by lowest difference', () => {
    let state = setupSixNimmtForTest(players(2), { deckMode: 'standard', targetScore: 66 });
    const [a, b] = state.playerOrder;
    state = forceBoard(state, [[10], [20], [30], [40]], {
      [a!]: [25, 50, 60, 70, 80, 90, 91, 92, 93, 94],
      [b!]: [35, 51, 61, 71, 81, 95, 96, 97, 98, 99],
    });
    state = act(state, a!, { type: 'select_card', card: 25 });
    state = act(state, b!, { type: 'select_card', card: 35 });
    assert.equal(state.phase, 'select_card');
    assert.equal(state.turnNo, 2);
    assert.deepEqual(state.rows[1], [20, 25]);
    assert.deepEqual(state.rows[2], [30, 35]);
    assert.equal(state.lastTurnResolution.length, 2);
    assert.equal(state.lastTurnResolution[0]!.card, 25);
    assert.equal(state.lastTurnResolution[1]!.card, 35);
  });

  it('6th card eats 5 into roundBullPile (not hand) and chains in same turn', () => {
    let state = setupSixNimmtForTest(players(3), { deckMode: 'standard', targetScore: 66 });
    const [a, b, c] = state.playerOrder;
    // Row 0 has 5 cards ending at 50; cards 51,52,53 place: 51 safe→6th? wait row has 5 so 51 takes
    // After take, row=[51]. Then 52 appends → [51,52]. Then 53 appends → [51,52,53]
    state = forceBoard(state, [[10, 20, 30, 40, 50], [60], [70], [80]], {
      [a!]: [51, 1, 2, 3, 4, 5, 6, 7, 8, 9],
      [b!]: [52, 11, 12, 13, 14, 15, 16, 17, 18, 19],
      [c!]: [53, 21, 22, 23, 24, 25, 26, 27, 28, 29],
    });
    // Also need a 4th card? only 3 players. Play 51,52,53.
    // Put a safe card on another row so we only test chain on row 0 — already done.
    state = act(state, a!, { type: 'select_card', card: 51 });
    state = act(state, b!, { type: 'select_card', card: 52 });
    state = act(state, c!, { type: 'select_card', card: 53 });

    assert.deepEqual(state.rows[0], [51, 52, 53]);
    assert.deepEqual(state.players[a!]!.roundBullPile, [10, 20, 30, 40, 50]);
    assert.ok(!state.players[a!]!.hand.includes(10));
    assert.equal(
      state.players[a!]!.roundPenalty,
      bullheadsForCard(10) +
        bullheadsForCard(20) +
        bullheadsForCard(30) +
        bullheadsForCard(40) +
        bullheadsForCard(50),
    );
    assert.equal(state.players[b!]!.roundBullPile.length, 0);
    assert.equal(state.players[c!]!.roundBullPile.length, 0);
    assert.equal(state.lastTurnResolution[0]!.tookRow, true);
    assert.equal(state.lastTurnResolution[1]!.tookRow, false);
    assert.equal(state.lastTurnResolution[2]!.tookRow, false);
  });

  it('low card pauses choose_row; second low card auto-places after first replaces a row', () => {
    let state = setupSixNimmtForTest(players(2), { deckMode: 'standard', targetScore: 66 });
    const [a, b] = state.playerOrder;
    state = forceBoard(state, [[20], [30], [40], [50]], {
      [a!]: [5, 60, 61, 62, 63, 64, 65, 66, 67, 68],
      [b!]: [8, 70, 71, 72, 73, 74, 75, 76, 77, 78],
    });
    state = act(state, a!, { type: 'select_card', card: 5 });
    state = act(state, b!, { type: 'select_card', card: 8 });

    assert.equal(state.phase, 'choose_row');
    assert.equal(state.choosingPlayerId, a);
    assert.equal(state.choosingCard, 5);
    assert.deepEqual(sixNimmtGame.getAwaitingPlayerIds!(state), [a]);
    // 8 still in queue
    assert.equal(state.pendingQueue.length, 1);
    assert.equal(state.pendingQueue[0]!.card, 8);

    // a chooses row 0 (had 20)
    state = act(state, a!, { type: 'choose_row', rowIndex: 0 });
    // After replace with 5, card 8 should place on row 0 without another pause
    assert.equal(state.phase, 'select_card');
    assert.equal(state.choosingPlayerId, null);
    assert.deepEqual(state.rows[0], [5, 8]);
    assert.deepEqual(state.players[a!]!.roundBullPile, [20]);
    assert.equal(state.players[a!]!.roundPenalty, bullheadsForCard(20));
    assert.equal(state.lastTurnResolution.length, 2);
    assert.equal(state.lastTurnResolution[0]!.wasLowCardChoice, true);
    assert.equal(state.lastTurnResolution[1]!.wasLowCardChoice, false);
    assert.equal(state.lastTurnResolution[1]!.targetRow, 0);
  });
});

describe('6-nimmt end of round / game', () => {
  function forceBoard(
    state: SixNimmtState,
    rows: number[][],
    hands: Record<string, number[]>,
  ): SixNimmtState {
    const next = structuredClone(state);
    next.rows = rows.map((r) => [...r]);
    for (const id of next.playerOrder) {
      next.players[id]!.hand = [...(hands[id] ?? [])];
      next.players[id]!.selectedCard = null;
    }
    next.phase = 'select_card';
    next.pendingQueue = [];
    next.revealedPlays = null;
    next.choosingPlayerId = null;
    next.choosingCard = null;
    next.lastTurnResolution = [];
    return next;
  }

  function playSafeTurn(state: SixNimmtState): SixNimmtState {
    let s = state;
    // Each player plays their lowest hand card that can place (or any)
    const selections: { id: string; card: number }[] = [];
    for (const id of s.playerOrder) {
      const hand = s.players[id]!.hand;
      assert.ok(hand.length > 0);
      selections.push({ id, card: hand[hand.length - 1]! }); // play highest to reduce low-card chance
    }
    for (const sel of selections) {
      s = act(s, sel.id, { type: 'select_card', card: sel.card });
      if (s.phase === 'choose_row' && s.choosingPlayerId) {
        // pick row with fewest bullheads
        let best = 0;
        let bestBull = Infinity;
        for (let i = 0; i < 4; i += 1) {
          const bulls = s.rows[i]!.reduce((sum, c) => sum + bullheadsForCard(c), 0);
          if (bulls < bestBull) {
            bestBull = bulls;
            best = i;
          }
        }
        s = act(s, s.choosingPlayerId, {
          type: 'choose_row',
          rowIndex: best as 0 | 1 | 2 | 3,
        });
      }
    }
    return s;
  }

  it('mid-round crossing targetScore does NOT end early — finishes all 10 turns', () => {
    let state = setupSixNimmtForTest(players(2), { deckMode: 'standard', targetScore: 33 });
    const [a, b] = state.playerOrder;
    // Inflate totalPenalty as if already near target
    state.players[a!]!.totalPenalty = 30;
    state = forceBoard(state, [[1], [2], [3], [4]], {
      [a!]: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100],
      [b!]: [11, 21, 31, 41, 51, 61, 71, 81, 91, 101],
    });
    // Force a take that crosses 33 on turn 1
    state.rows = [[5, 6, 7, 8, 9], [50], [60], [70]];
    state = act(state, a!, { type: 'select_card', card: 10 });
    state = act(state, b!, { type: 'select_card', card: 11 });
    // a takes row → +bullheads of 5..9; should exceed 33
    assert.ok(state.players[a!]!.totalPenalty >= 33);
    assert.notEqual(state.phase, 'game_over');
    assert.equal(state.turnNo, 2);
    assert.equal(state.phase, 'select_card');

    // Play remaining turns to end of round
    while (
      state.turnNo < 10 ||
      (state.turnNo === 10 && state.phase === 'select_card' && state.players[a!]!.hand.length > 0)
    ) {
      if (state.phase === 'game_over') break;
      if (state.phase === 'round_end' || state.phase === 'game_over') break;
      const beforeTurn = state.turnNo;
      const beforePhase = state.phase;
      state = playSafeTurn(state);
      if (
        state.phase === beforePhase &&
        state.turnNo === beforeTurn &&
        state.phase === 'select_card'
      ) {
        // stuck?
        break;
      }
    }
    assert.ok(state.phase === 'game_over' || state.phase === 'round_end');
    // Must have completed turn 10
    assert.ok(state.turnNo === 10 || state.phase === 'game_over' || state.phase === 'round_end');
    // Hands empty after 10 turns
    for (const id of state.playerOrder) {
      assert.equal(state.players[id]!.hand.length, 0);
    }
  });

  it('round_end ack flow starts round 2', () => {
    let state = setupSixNimmtForTest(players(2), { deckMode: 'standard', targetScore: 66 });
    const [a, b] = state.playerOrder;
    // Jump to end of round with low penalties
    state.turnNo = 10;
    state = forceBoard(state, [[10], [20], [30], [40]], { [a!]: [15], [b!]: [25] });
    state = act(state, a!, { type: 'select_card', card: 15 });
    state = act(state, b!, { type: 'select_card', card: 25 });
    assert.equal(state.phase, 'round_end');
    assert.deepEqual(sixNimmtGame.getAwaitingPlayerIds!(state), [a, b]);

    state = act(state, a!, { type: 'ack_round' });
    assert.equal(state.phase, 'round_end');
    assert.deepEqual(sixNimmtGame.getAwaitingPlayerIds!(state), [b]);
    state = act(state, b!, { type: 'ack_round' });
    assert.equal(state.phase, 'select_card');
    assert.equal(state.roundNo, 2);
    assert.equal(state.turnNo, 1);
    for (const id of state.playerOrder) {
      assert.equal(state.players[id]!.hand.length, 10);
      assert.equal(state.players[id]!.roundPenalty, 0);
    }
  });

  it('single_round mode ends after round 1; lowest penalty wins; ties share', () => {
    let state = setupSixNimmtForTest(players(2), {
      deckMode: 'standard',
      targetScore: 'single_round',
    });
    const [a, b] = state.playerOrder;
    state.turnNo = 10;
    state = forceBoard(state, [[10], [20], [30], [40]], { [a!]: [15], [b!]: [25] });
    state = act(state, a!, { type: 'select_card', card: 15 });
    state = act(state, b!, { type: 'select_card', card: 25 });
    assert.equal(state.phase, 'game_over');
    const result = sixNimmtGame.isGameOver(state);
    assert.ok(result);
    assert.equal(result!.winners.length, 2); // both 0 penalty
    assert.deepEqual(new Set(result!.winners), new Set([a, b]));

    // Unequal penalties → sole winner
    state = setupSixNimmtForTest(players(2), {
      deckMode: 'standard',
      targetScore: 'single_round',
    });
    const [c, d] = state.playerOrder;
    state.players[c!]!.totalPenalty = 5;
    state.players[d!]!.totalPenalty = 12;
    state.turnNo = 10;
    state = forceBoard(state, [[10], [20], [30], [40]], { [c!]: [15], [d!]: [25] });
    state = act(state, c!, { type: 'select_card', card: 15 });
    state = act(state, d!, { type: 'select_card', card: 25 });
    assert.equal(state.phase, 'game_over');
    assert.deepEqual(sixNimmtGame.isGameOver(state)?.winners, [c]);
  });

  it('rejects invalid actions', () => {
    const state = setupSixNimmtForTest(players(2), { deckMode: 'standard', targetScore: 66 });
    const a = state.playerOrder[0]!;
    expectReject(() => act(state, a, { type: 'choose_row', rowIndex: 0 }));
    expectReject(() => act(state, a, { type: 'select_card', card: 999 }));
    expectReject(() => act(state, a, { type: 'ack_round' }));
  });
});
