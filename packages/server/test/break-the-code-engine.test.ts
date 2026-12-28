import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BTC_QUESTIONS,
  btcAnswerQuestion,
  btcBuildFullTileSet,
  btcConsecutiveGroups,
  btcCountPairs,
  btcFormatGroups,
  btcSameColorGroups,
  btcSortTiles,
  type BreakTheCodeAction,
  type BreakTheCodePlayerView,
  type BtcState,
  type BtcTile,
  type Player,
} from 'shared';
import { GameActionRejectedError } from '../src/game-action-rejected.js';
import { breakTheCodeGame } from '../src/games/break-the-code/engine.js';
import {
  createBreakTheCodeState,
  createBreakTheCodeStateForTest,
} from '../src/games/break-the-code/rules.js';

function mockPlayers(n: number): Player[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `p${i}`,
    name: `ผู้เล่น ${i + 1}`,
    avatar: { style: 'botttsNeutral' as const, seed: `p${i}` },
    connected: true,
  }));
}

function seqRandom(seed = 1): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s % 10000) / 10000;
  };
}

function act(state: BtcState, playerId: string, action: BreakTheCodeAction): BtcState {
  return breakTheCodeGame.onAction(state, playerId, action) as BtcState;
}

function view(state: BtcState, playerId: string): BreakTheCodePlayerView {
  return breakTheCodeGame.getPlayerView!(state, playerId) as BreakTheCodePlayerView;
}

function expectReject(fn: () => unknown, messageIncludes?: string) {
  assert.throws(fn, (err: unknown) => {
    assert.ok(err instanceof GameActionRejectedError);
    if (messageIncludes) assert.match(err.message, new RegExp(messageIncludes));
    return true;
  });
}

function T(value: BtcTile['value'], color: BtcTile['color'], id?: string): BtcTile {
  return { id: id ?? `t-${color}-${value}-${Math.random()}`, value, color };
}

describe('Break the Code — Cloudinary asset versions', () => {
  it('maps all 40 game images (guide has 14; counts said 13)', async () => {
    const {
      BREAK_THE_CODE_COVER_VERSION,
      BREAK_THE_CODE_GUIDE_VERSIONS,
      BREAK_THE_CODE_NOTEPAD_VERSION,
      BREAK_THE_CODE_QUESTION_BACK_VERSION,
      BREAK_THE_CODE_QUESTION_FRONT_VERSION,
      BREAK_THE_CODE_REFERENCE_GUIDE_VERSION,
      BREAK_THE_CODE_SCREEN_VERSION,
      BREAK_THE_CODE_TILE_VERSIONS,
    } = await import('shared');
    const tileKeys = Object.keys(BREAK_THE_CODE_TILE_VERSIONS);
    assert.equal(tileKeys.length, 20); // 19 fronts + tile-back (green-5 once)
    assert.equal(Object.keys(BREAK_THE_CODE_GUIDE_VERSIONS).length, 14);
    const total =
      1 + // cover
      tileKeys.length +
      2 + // question front/back
      1 + // screen
      1 + // notepad
      1 + // reference
      Object.keys(BREAK_THE_CODE_GUIDE_VERSIONS).length;
    assert.equal(total, 40);
    assert.ok(BREAK_THE_CODE_COVER_VERSION > 0);
    assert.ok(BREAK_THE_CODE_QUESTION_FRONT_VERSION > 0);
    assert.ok(BREAK_THE_CODE_QUESTION_BACK_VERSION > 0);
    assert.ok(BREAK_THE_CODE_SCREEN_VERSION > 0);
    assert.ok(BREAK_THE_CODE_NOTEPAD_VERSION > 0);
    assert.ok(BREAK_THE_CODE_REFERENCE_GUIDE_VERSION > 0);
    assert.equal(BREAK_THE_CODE_TILE_VERSIONS['green-5'], 1798423262);
  });
});

describe('Break the Code — tile set & sort', () => {
  it('builds 20 unique physical tiles (9 black, 9 white, 2 green)', () => {
    const tiles = btcBuildFullTileSet();
    assert.equal(tiles.length, 20);
    assert.equal(tiles.filter((t) => t.color === 'black').length, 9);
    assert.equal(tiles.filter((t) => t.color === 'white').length, 9);
    assert.equal(tiles.filter((t) => t.color === 'green').length, 2);
    assert.ok(tiles.every((t) => (t.value === 5) === (t.color === 'green')));
    const ids = new Set(tiles.map((t) => t.id));
    assert.equal(ids.size, 20);
  });

  it('sorts black before white for equal numbers', () => {
    const sorted = btcSortTiles([T(3, 'white'), T(3, 'black'), T(1, 'white'), T(5, 'green')]);
    assert.deepEqual(
      sorted.map((t) => `${t.color}-${t.value}`),
      ['white-1', 'black-3', 'white-3', 'green-5'],
    );
  });
});

describe('Break the Code — setup deal', () => {
  it('2p: 5 each, 10 unused, no center', () => {
    const state = createBreakTheCodeState(mockPlayers(2), seqRandom(3));
    assert.equal(state.tilesPerPlayer, 5);
    assert.equal(state.centerTiles.length, 0);
    assert.equal(state.unusedTiles.length, 10);
    for (const id of state.playerOrder) {
      assert.equal(state.seats[id]!.tiles.length, 5);
    }
    const all = [
      ...state.playerOrder.flatMap((id) => state.seats[id]!.tiles),
      ...state.unusedTiles,
    ];
    assert.equal(all.length, 20);
    assert.equal(new Set(all.map((t) => t.id)).size, 20);
  });

  it('3p: 5 each + 5 center', () => {
    const state = createBreakTheCodeState(mockPlayers(3), seqRandom(5));
    assert.equal(state.tilesPerPlayer, 5);
    assert.equal(state.centerTiles.length, 5);
    assert.equal(state.unusedTiles.length, 0);
    const all = [
      ...state.playerOrder.flatMap((id) => state.seats[id]!.tiles),
      ...state.centerTiles,
    ];
    assert.equal(all.length, 20);
    assert.equal(new Set(all.map((t) => t.id)).size, 20);
  });

  it('4p: 4 each + 4 center; drops mid questions #2 and #17', () => {
    const state = createBreakTheCodeState(mockPlayers(4), seqRandom(7));
    assert.equal(state.tilesPerPlayer, 4);
    assert.equal(state.centerTiles.length, 4);
    const allQ = [...state.faceUpQuestions, ...state.questionDrawPile];
    assert.equal(allQ.length, 19);
    assert.ok(!allQ.includes(2));
    assert.ok(!allQ.includes(17));
  });
});

describe('Break the Code — questions', () => {
  const sample = btcSortTiles([
    T(2, 'white'),
    T(3, 'white'),
    T(4, 'black'),
    T(6, 'black'),
    T(9, 'black'),
  ]);

  it('answers all 21 kinds including none / 0 / green 5', () => {
    assert.equal(btcAnswerQuestion(sample, 1), '9'); // 2+3+4
    assert.equal(btcAnswerQuestion(sample, 2), '13'); // 3+4+6
    assert.equal(btcAnswerQuestion(sample, 3), '19'); // 4+6+9
    assert.equal(btcAnswerQuestion(sample, 4), '24');
    assert.equal(btcAnswerQuestion(sample, 5), '3');
    assert.equal(btcAnswerQuestion(sample, 6), '2');
    assert.equal(btcAnswerQuestion(sample, 7), btcFormatGroups(sample, btcSameColorGroups(sample)));
    assert.equal(btcAnswerQuestion(sample, 7), 'a และ b; c, d และ e');
    assert.equal(btcAnswerQuestion(sample, 8), '19');
    assert.equal(btcAnswerQuestion(sample, 9), '5');
    assert.equal(btcAnswerQuestion(sample, 10), 'a, b และ c');
    assert.equal(btcAnswerQuestion(sample, 11), 'ไม่มี');
    assert.equal(btcAnswerQuestion(sample, 12, 2), 'a');
    assert.equal(btcAnswerQuestion(sample, 13, 4), 'c');
    assert.equal(btcAnswerQuestion(sample, 14), 'ไม่มี');
    assert.equal(btcAnswerQuestion(sample, 15, 6), 'd');
    assert.equal(btcAnswerQuestion(sample, 16, 9), 'e');
    assert.equal(btcAnswerQuestion(sample, 17), 'ไม่'); // c=4
    assert.equal(btcAnswerQuestion(sample, 18), '7');
    assert.equal(btcAnswerQuestion(sample, 19), '0');
    assert.equal(btcAnswerQuestion(sample, 20), '3');
    assert.equal(btcAnswerQuestion(sample, 21), '2');

    const withGreens = btcSortTiles([T(5, 'green'), T(5, 'green'), T(1, 'black')]);
    assert.equal(btcAnswerQuestion(withGreens, 14), 'b, c');
    assert.equal(btcAnswerQuestion(withGreens, 5), '1'); // green not black
    assert.equal(btcAnswerQuestion(withGreens, 6), '0');
    assert.equal(btcAnswerQuestion(withGreens, 19), String(btcCountPairs(withGreens)));
    assert.equal(btcAnswerQuestion(withGreens, 19), '1');
    assert.equal(btcAnswerQuestion(withGreens, 21), '3'); // odds: 1,5,5
  });

  it('consecutive splits on duplicates (3,3,4)', () => {
    const tiles = btcSortTiles([T(3, 'black'), T(3, 'white'), T(4, 'black')]);
    const groups = btcConsecutiveGroups(tiles);
    // black-3, white-3 are equal so not consecutive; white-3 → black-4 is +1
    assert.deepEqual(groups, [[1, 2]]);
  });

  it('choice questions require selecting one number', () => {
    const players = mockPlayers(2);
    let state = createBreakTheCodeStateForTest(
      players,
      { faceUp: [12], drawPile: [] },
      seqRandom(1),
    );
    const current = state.currentPlayerId!;
    expectReject(() => act(state, current, { type: 'ask_question', questionId: 12 }), 'ต้องเลือก');
    state = act(state, current, { type: 'ask_question', questionId: 12, choice: 1 });
    assert.equal(state.history.length, 1);
    assert.equal(state.history[0]!.choice, 1);
  });
});

describe('Break the Code — respondents by player count (Iello)', () => {
  it('2p: opponent only; 3p: others; 4p: everyone including asker', () => {
    for (const n of [2, 3, 4] as const) {
      const players = mockPlayers(n);
      let state = createBreakTheCodeStateForTest(
        players,
        {
          faceUp: [5],
          drawPile: BTC_QUESTIONS.map((q) => q.id).filter((id) => id !== 5),
        },
        seqRandom(n),
      );
      // Ensure face-up 5 is present even if 4p filtered mid questions
      if (!state.faceUpQuestions.includes(5)) {
        state = { ...state, faceUpQuestions: [5, ...state.faceUpQuestions.slice(0, 5)] };
      }
      const asker = state.currentPlayerId!;
      state = act(state, asker, { type: 'ask_question', questionId: 5 });
      const answers = state.history[0]!.answers;
      if (n === 2 || n === 3) {
        assert.equal(answers.length, n - 1);
        assert.ok(answers.every((a) => a.playerId !== asker));
      } else {
        assert.equal(answers.length, 4);
        assert.ok(answers.some((a) => a.playerId === asker));
      }
    }
  });
});

describe('Break the Code — 2p guess / final chance', () => {
  it('wrong guess continues; first correct offers final chance; decline awards first', () => {
    const players = mockPlayers(2);
    const p0Hand = btcSortTiles([
      T(0, 'black'),
      T(1, 'white'),
      T(2, 'black'),
      T(3, 'white'),
      T(4, 'black'),
    ]);
    const p1Hand = btcSortTiles([
      T(5, 'green'),
      T(6, 'white'),
      T(7, 'black'),
      T(8, 'white'),
      T(9, 'black'),
    ]);
    let state = createBreakTheCodeStateForTest(players, {
      hands: { p0: p0Hand, p1: p1Hand },
      faceUp: [4, 5],
      drawPile: [6, 8],
    });
    // Force first player p0
    state = {
      ...state,
      firstPlayerId: 'p0',
      currentPlayerId: 'p0',
      playerOrder: ['p0', 'p1'],
    };

    // Wrong guess by p0 (guessed own tiles instead of opponent)
    state = act(state, 'p0', {
      type: 'submit_guess',
      tiles: p0Hand.map((t) => ({ value: t.value, color: t.color })),
    });
    assert.equal(state.phase, 'playing');
    assert.equal(state.currentPlayerId, 'p1');

    state = act(state, 'p1', { type: 'ask_question', questionId: state.faceUpQuestions[0]! });
    assert.equal(state.currentPlayerId, 'p0');
    assert.equal(state.phase, 'playing');

    state = act(state, 'p0', {
      type: 'submit_guess',
      tiles: p1Hand.map((t) => ({ value: t.value, color: t.color })),
    });
    assert.equal(state.phase, 'final_chance');
    assert.equal(state.finalChancePlayerId, 'p1');

    state = act(state, 'p1', { type: 'decline_final_chance' });
    assert.equal(state.phase, 'game_over');
    assert.deepEqual(state.result?.winners, ['p0']);
  });

  it('second player correct wins immediately; final chance correct is a tie', () => {
    const players = mockPlayers(2);
    const p0Hand = btcSortTiles([
      T(0, 'black'),
      T(1, 'white'),
      T(2, 'black'),
      T(3, 'white'),
      T(4, 'black'),
    ]);
    const p1Hand = btcSortTiles([
      T(5, 'green'),
      T(6, 'white'),
      T(7, 'black'),
      T(8, 'white'),
      T(9, 'black'),
    ]);
    let state = createBreakTheCodeStateForTest(players, {
      hands: { p0: p0Hand, p1: p1Hand },
      faceUp: [4],
      drawPile: [5, 6],
    });
    state = {
      ...state,
      firstPlayerId: 'p0',
      currentPlayerId: 'p1',
      playerOrder: ['p0', 'p1'],
    };
    state = act(state, 'p1', {
      type: 'submit_guess',
      tiles: p0Hand.map((t) => ({ value: t.value, color: t.color })),
    });
    assert.equal(state.phase, 'game_over');
    assert.deepEqual(state.result?.winners, ['p1']);

    // Tie path
    state = createBreakTheCodeStateForTest(players, {
      hands: { p0: p0Hand, p1: p1Hand },
      faceUp: [4],
      drawPile: [5],
    });
    state = {
      ...state,
      firstPlayerId: 'p0',
      currentPlayerId: 'p0',
      playerOrder: ['p0', 'p1'],
    };
    state = act(state, 'p0', {
      type: 'submit_guess',
      tiles: p1Hand.map((t) => ({ value: t.value, color: t.color })),
    });
    assert.equal(state.phase, 'final_chance');
    state = act(state, 'p1', {
      type: 'submit_guess',
      tiles: p0Hand.map((t) => ({ value: t.value, color: t.color })),
    });
    assert.equal(state.phase, 'game_over');
    assert.deepEqual(state.result?.winners, ['p0', 'p1']);
  });
});

describe('Break the Code — 3–4p guess / final round', () => {
  it('one guess only; correct starts final round; wrong eliminates; out-of-turn rejected', () => {
    const players = mockPlayers(3);
    const center = btcSortTiles([
      T(1, 'black'),
      T(2, 'white'),
      T(3, 'black'),
      T(4, 'white'),
      T(5, 'green'),
    ]);
    let state = createBreakTheCodeStateForTest(players, {
      center,
      faceUp: [4, 5, 6, 8, 9, 11],
      drawPile: [12, 13],
    });
    state = {
      ...state,
      firstPlayerId: 'p0',
      currentPlayerId: 'p0',
      playerOrder: ['p0', 'p1', 'p2'],
    };

    expectReject(() =>
      act(state, 'p1', {
        type: 'submit_guess',
        tiles: center.map((t) => ({ value: t.value, color: t.color })),
      }),
    );

    // p0 wrong
    state = act(state, 'p0', {
      type: 'submit_guess',
      tiles: [
        { value: 0, color: 'black' },
        { value: 1, color: 'white' },
        { value: 2, color: 'black' },
        { value: 3, color: 'white' },
        { value: 4, color: 'black' },
      ],
    });
    assert.equal(state.seats.p0!.guessStatus, 'incorrect');
    assert.equal(state.currentPlayerId, 'p1');

    // p0 cannot act again
    expectReject(() =>
      act(state, 'p0', { type: 'ask_question', questionId: state.faceUpQuestions[0]! }),
    );

    // p1 correct → final round with p2 remaining
    state = act(state, 'p1', {
      type: 'submit_guess',
      tiles: center.map((t) => ({ value: t.value, color: t.color })),
    });
    assert.equal(state.seats.p1!.guessStatus, 'correct');
    assert.equal(state.finalRound, true);
    assert.equal(state.currentPlayerId, 'p2');

    // p1 sees center; p2 does not
    const v1 = view(state, 'p1');
    const v2 = view(state, 'p2');
    assert.ok(v1.centerTiles);
    assert.equal(v2.centerTiles, null);

    // Wrong guess history must not include tiles in 3p
    assert.ok(state.guessHistory.every((g) => g.tiles == null));

    // p2 asks last question path — finish round
    state = act(state, 'p2', { type: 'ask_question', questionId: state.faceUpQuestions[0]! });
    assert.equal(state.phase, 'game_over');
    assert.deepEqual(state.result?.winners, ['p1']);
  });

  it('last player of round correct ends immediately; all wrong → no winner', () => {
    const players = mockPlayers(3);
    const center = btcSortTiles([
      T(0, 'black'),
      T(1, 'white'),
      T(2, 'black'),
      T(3, 'white'),
      T(4, 'black'),
    ]);
    let state = createBreakTheCodeStateForTest(players, {
      center,
      faceUp: [4, 5, 6],
      drawPile: [],
    });
    state = {
      ...state,
      firstPlayerId: 'p0',
      currentPlayerId: 'p2',
      playerOrder: ['p0', 'p1', 'p2'],
    };
    state = act(state, 'p2', {
      type: 'submit_guess',
      tiles: center.map((t) => ({ value: t.value, color: t.color })),
    });
    assert.equal(state.phase, 'game_over');
    assert.deepEqual(state.result?.winners, ['p2']);

    // All wrong
    state = createBreakTheCodeStateForTest(players, {
      center,
      faceUp: [4, 5, 6],
      drawPile: [8],
    });
    state = {
      ...state,
      firstPlayerId: 'p0',
      currentPlayerId: 'p0',
      playerOrder: ['p0', 'p1', 'p2'],
    };
    const wrong = [
      { value: 9 as const, color: 'black' as const },
      { value: 8 as const, color: 'white' as const },
      { value: 7 as const, color: 'black' as const },
      { value: 6 as const, color: 'white' as const },
      { value: 5 as const, color: 'green' as const },
    ];
    state = act(state, 'p0', { type: 'submit_guess', tiles: wrong });
    state = act(state, 'p1', { type: 'submit_guess', tiles: wrong });
    state = act(state, 'p2', { type: 'submit_guess', tiles: wrong });
    assert.equal(state.phase, 'game_over');
    assert.deepEqual(state.result?.winners, []);
  });
});

describe('Break the Code — hidden info', () => {
  it('never leaks other hands, unused tiles, draw order, or center before guess', () => {
    const state = createBreakTheCodeState(mockPlayers(3), seqRandom(11));
    const v = view(state, state.playerOrder[0]!);
    assert.equal(v.myTiles.length, 5);
    assert.equal(v.centerTiles, null);
    assert.equal(v.unusedTiles, null);
    assert.equal(v.drawPileCount, state.questionDrawPile.length);
    // @ts-expect-error intentional — ensure payload shape has no draw pile array
    assert.equal((v as { questionDrawPile?: unknown }).questionDrawPile, undefined);
    for (const other of state.playerOrder.slice(1)) {
      const ov = view(state, other);
      assert.ok(ov.myTiles.every((t) => state.seats[other]!.tiles.some((x) => x.id === t.id)));
      assert.ok(
        !ov.myTiles.some((t) =>
          state.seats[state.playerOrder[0]!]!.tiles.some((x) => x.id === t.id),
        ),
      );
    }
  });

  it('rejects incomplete / impossible guesses without consuming the turn', () => {
    const players = mockPlayers(2);
    const state = createBreakTheCodeState(players, seqRandom(2));
    const current = state.currentPlayerId!;
    const before = state.currentPlayerId;
    expectReject(() =>
      act(state, current, {
        type: 'submit_guess',
        tiles: [{ value: 1, color: 'black' }],
      }),
    );
    expectReject(() =>
      act(state, current, {
        type: 'submit_guess',
        tiles: [
          { value: 1, color: 'black' },
          { value: 1, color: 'black' },
          { value: 2, color: 'white' },
          { value: 3, color: 'white' },
          { value: 4, color: 'black' },
        ],
      }),
    );
    assert.equal(state.currentPlayerId, before);
  });
});

describe('Break the Code — questions exhaust', () => {
  it('using the last card with no winners ends the game', () => {
    const players = mockPlayers(2);
    let state = createBreakTheCodeStateForTest(players, {
      faceUp: [4],
      drawPile: [],
    });
    const current = state.currentPlayerId!;
    state = act(state, current, { type: 'ask_question', questionId: 4 });
    assert.equal(state.phase, 'game_over');
    assert.deepEqual(state.result?.winners, []);
  });
});

describe('Break the Code — dealId + notepad helpers', () => {
  it('assigns a unique dealId per dealt game and exposes it on the player view', () => {
    const a = createBreakTheCodeState(mockPlayers(2), seqRandom(1));
    const b = createBreakTheCodeState(mockPlayers(2), seqRandom(1));
    assert.ok(a.dealId.length > 0);
    assert.notEqual(a.dealId, b.dealId);
    const v = view(a, a.playerOrder[0]!);
    assert.equal(v.dealId, a.dealId);
  });

  it('scopes notepad storage keys per deal and never loads legacy local keys', async () => {
    const { BTC_NOTEPAD_STORAGE_PREFIX, btcNotepadStorageKey, isLegacyBtcNotepadKey } =
      await import('shared');
    const key = btcNotepadStorageKey('deal-aaa', 'p0');
    assert.equal(key, `${BTC_NOTEPAD_STORAGE_PREFIX}deal-aaa.p0`);
    assert.equal(isLegacyBtcNotepadKey('break-the-code.notepad.local.p0'), true);
    assert.equal(isLegacyBtcNotepadKey(key), false);
  });

  it('notepad table rows: one named opponent row in 2/3/4p (no center table row)', async () => {
    const { btcNotepadAlignRows, btcNotepadRowKeys, btcNotepadRowLabel } = await import('shared');

    const seat = (id: string, name: string) =>
      ({ id, name, tileCount: 5, guessStatus: null, takingTurns: true }) as const;

    const two = [seat('p0', 'Host'), seat('p1', 'Guest')];
    const three = [...two, seat('p2', 'Pat')];
    const four = [...three, seat('p3', 'Sam')];

    const rows2 = btcNotepadRowKeys({ seats: [...two], myPlayerId: 'p0', playerCount: 2 });
    assert.deepEqual(rows2, ['p1']);
    assert.equal(btcNotepadRowLabel(rows2[0]!, two), 'Guest');

    const rows3 = btcNotepadRowKeys({ seats: [...three], myPlayerId: 'p0', playerCount: 3 });
    assert.deepEqual(rows3, ['p1', 'p2']);
    assert.deepEqual(
      rows3.map((k) => btcNotepadRowLabel(k, three)),
      ['Guest', 'Pat'],
    );
    assert.ok(!rows3.includes('center'));

    const rows4 = btcNotepadRowKeys({ seats: [...four], myPlayerId: 'p0', playerCount: 4 });
    assert.deepEqual(rows4, ['p1', 'p2', 'p3']);
    assert.deepEqual(
      rows4.map((k) => btcNotepadRowLabel(k, four)),
      ['Guest', 'Pat', 'Sam'],
    );
    assert.ok(!rows4.includes('center'));
    assert.equal(btcNotepadRowLabel('center', four), 'ศูนย์กลาง');

    // Align keeps matching opponent marks; never remaps legacy `center` onto an opponent.
    const aligned = btcNotepadAlignRows(
      { seats: [...three], myPlayerId: 'p0', playerCount: 3, columns: ['a', 'b', 'c', 'd'] },
      {
        center: { a: { value: 9 }, b: {}, c: {}, d: {} },
        p1: { a: { value: 1 }, b: {}, c: {}, d: {} },
      },
      () => ({}),
    );
    assert.deepEqual(Object.keys(aligned).sort(), ['p1', 'p2']);
    assert.deepEqual(aligned.p1?.a, { value: 1 });
    assert.deepEqual(aligned.p2?.a, {});
    assert.equal((aligned as Record<string, unknown>).center, undefined);
  });
});
