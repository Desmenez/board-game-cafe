import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ABRACA_MAGIC_DIE_FACES,
  type AbracaAction,
  type AbracaPlayerView,
  type Player,
} from 'shared';
import { GameActionRejectedError } from '../src/game-action-rejected.js';
import { abracawhatGame } from '../src/games/abracawhat/engine.js';

/** Mutable engine state shape used by tests (not exported from engine). */
type AbracaState = {
  phase: 'playing' | 'game_over';
  roundNo: number;
  playerOrder: string[];
  playerNames: Record<string, string>;
  roundStartTurnIndex: number;
  currentTurnIndex: number;
  hands: Record<string, number[]>;
  life: Record<string, number>;
  tower: Record<string, number>;
  secretHeld: Record<string, number[]>;
  drawPile: number[];
  secretPile: number[];
  stonesOnBoard: Record<number, number>;
  lastCastRank: number | null;
  successfulCastsThisTurn: number;
  subPhase: 'normal' | 'pick_secret';
  lastDieRoll: { value: number; context: string } | null;
  lastEvent: string;
  result: { winners: string[]; reason: string } | null;
  lastTurnPlayerIndex: number;
  lastRoundDeltas: Record<string, number> | null;
  lastRoundSummary: {
    roundNo: number;
    reason: string;
    reasonLabel: string;
    players: Array<{
      id: string;
      name: string;
      baseDelta: number;
      secretDelta: number;
      totalDelta: number;
      newTowerFloor: number;
      remainingLife: number;
    }>;
  } | null;
  lastSpellReveal: { seq: number; outcome: string; playerId: string } | null;
  spellRevealSeq: number;
};

function players(n: number): Player[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `p${i + 1}`,
    name: `Player ${i + 1}`,
  }));
}

function setup(n: number): AbracaState {
  return abracawhatGame.setup(players(n)) as AbracaState;
}

function act(state: AbracaState, playerId: string, action: AbracaAction): AbracaState {
  return abracawhatGame.onAction(state, playerId, action) as AbracaState;
}

function view(state: AbracaState, playerId: string): AbracaPlayerView {
  return abracawhatGame.getPlayerView(state, playerId) as AbracaPlayerView;
}

function cur(state: AbracaState): string {
  return state.playerOrder[state.currentTurnIndex]!;
}

function expectReject(fn: () => unknown, messageIncludes?: string) {
  assert.throws(fn, (err: unknown) => {
    assert.ok(err instanceof GameActionRejectedError);
    if (messageIncludes) assert.match(err.message, new RegExp(messageIncludes));
    return true;
  });
}

/** Force the current player's hand and clear chain so a cast is legal. */
function giveHand(state: AbracaState, pid: string, hand: number[]): void {
  state.hands[pid] = [...hand];
  state.lastCastRank = null;
  state.successfulCastsThisTurn = 0;
  state.subPhase = 'normal';
}

describe('abracawhat setup', () => {
  const cases: Array<{ n: number; removed: number }> = [
    { n: 2, removed: 12 },
    { n: 3, removed: 6 },
    { n: 4, removed: 4 },
    { n: 5, removed: 0 },
  ];

  for (const c of cases) {
    it(`${c.n}p removes ${c.removed}, 4 secrets, 5 each`, () => {
      const s = setup(c.n);
      const total = 36 - c.removed;
      const dealt = c.n * 5;
      assert.equal(s.secretPile.length, 4);
      assert.equal(s.drawPile.length, total - 4 - dealt);
      for (const id of s.playerOrder) {
        assert.equal(s.hands[id]!.length, 5);
        assert.equal(s.life[id], 6);
        assert.equal(s.tower[id], 0);
      }
      assert.equal(s.roundNo, 1);
      assert.equal(s.currentTurnIndex, 0);
    });
  }
});

describe('abracawhat hand refill', () => {
  it('refills to 5 on end_turn and shrinks drawPile', () => {
    const s = setup(2);
    const pid = cur(s);
    const beforeDraw = s.drawPile.length;
    giveHand(s, pid, [8, 8, 8]);
    act(s, pid, { type: 'cast_spell', spellRank: 8 });
    assert.equal(s.hands[pid]!.length, 2);
    act(s, pid, { type: 'end_turn' });
    assert.equal(s.hands[pid]!.length, 5);
    assert.equal(s.drawPile.length, beforeDraw - 3);
    assert.notEqual(cur(s), pid);
  });

  it('refills on failed cast (fail_no_stone)', () => {
    const s = setup(2);
    const pid = cur(s);
    giveHand(s, pid, [8, 8, 8, 8, 8]);
    const before = s.hands[pid]!.length;
    assert.equal(before, 5);
    // Strip draw pile partially then fail cast of 2
    s.drawPile = [1, 2, 3];
    giveHand(s, pid, [8, 8]);
    act(s, pid, { type: 'cast_spell', spellRank: 2 });
    assert.equal(s.hands[pid]!.length, 5);
    assert.equal(s.drawPile.length, 0);
    assert.equal(s.life[pid], 5);
  });

  it('partial refill when drawPile has fewer than needed', () => {
    const s = setup(2);
    const pid = cur(s);
    giveHand(s, pid, [8, 8]);
    s.drawPile = [3, 4];
    act(s, pid, { type: 'cast_spell', spellRank: 8 });
    assert.equal(s.hands[pid]!.length, 1);
    act(s, pid, { type: 'end_turn' });
    assert.equal(s.hands[pid]!.length, 3);
    assert.equal(s.drawPile.length, 0);
  });
});

describe('abracawhat magic die', () => {
  it('faces are [1,1,2,2,3,3] and rolls never exceed 3', () => {
    assert.deepEqual([...ABRACA_MAGIC_DIE_FACES].sort(), [1, 1, 2, 2, 3, 3]);
    const seen = new Set<number>();
    for (let i = 0; i < 200; i += 1) {
      const s = setup(2);
      const pid = cur(s);
      giveHand(s, pid, [1, 8, 8, 8, 8]);
      act(s, pid, { type: 'cast_spell', spellRank: 1 });
      assert.ok(s.lastDieRoll);
      assert.ok(s.lastDieRoll!.value >= 1 && s.lastDieRoll!.value <= 3);
      seen.add(s.lastDieRoll!.value);
    }
    assert.ok(seen.has(1) && seen.has(2) && seen.has(3));
  });
});

describe('abracawhat spells', () => {
  it('1 Ancient Dragon damages all others by die', () => {
    const s = setup(3);
    const pid = cur(s);
    giveHand(s, pid, [1, 8, 8, 8, 8]);
    const others = s.playerOrder.filter((id) => id !== pid);
    act(s, pid, { type: 'cast_spell', spellRank: 1 });
    const dmg = s.lastDieRoll!.value;
    for (const id of others) assert.equal(s.life[id], 6 - dmg);
    assert.equal(s.life[pid], 6);
  });

  it('2 Dark Wanderer: others -1, caster +1 (cap 6)', () => {
    const s = setup(3);
    const pid = cur(s);
    giveHand(s, pid, [2, 8, 8, 8, 8]);
    s.life[pid] = 5;
    act(s, pid, { type: 'cast_spell', spellRank: 2 });
    assert.equal(s.life[pid], 6);
    for (const id of s.playerOrder.filter((x) => x !== pid)) assert.equal(s.life[id], 5);
  });

  it('3 Sweet Dream heals by die, capped at 6', () => {
    const s = setup(2);
    const pid = cur(s);
    giveHand(s, pid, [3, 8, 8, 8, 8]);
    s.life[pid] = 5;
    act(s, pid, { type: 'cast_spell', spellRank: 3 });
    assert.ok(s.lastDieRoll!.value <= 3);
    assert.equal(s.life[pid], Math.min(6, 5 + s.lastDieRoll!.value));
  });

  it('4 Night Singer → pick_secret; secret hidden from others; empty-hand waits for pick', () => {
    const s = setup(2);
    const pid = cur(s);
    const other = s.playerOrder.find((id) => id !== pid)!;
    giveHand(s, pid, [4, 8]);
    s.secretPile = [7, 6, 5, 3];
    act(s, pid, { type: 'cast_spell', spellRank: 4 });
    assert.equal(s.subPhase, 'pick_secret');
    assert.equal(s.roundNo, 1);
    act(s, pid, { type: 'pick_secret', index: 0 });
    assert.deepEqual(s.secretHeld[pid], [7]);
    const myView = view(s, pid);
    const otherView = view(s, other);
    assert.deepEqual(myView.mySecretRanks, [7]);
    assert.deepEqual(otherView.mySecretRanks, []);
    assert.equal(s.subPhase, 'normal');
    assert.equal(s.roundNo, 1);

    // Last stone Night Singer: pick before empty_hand
    const s2 = setup(2);
    const a = cur(s2);
    giveHand(s2, a, [4]);
    s2.secretPile = [2, 3, 5, 6];
    act(s2, a, { type: 'cast_spell', spellRank: 4 });
    assert.equal(s2.subPhase, 'pick_secret');
    assert.equal(s2.hands[a]!.length, 0);
    assert.equal(s2.roundNo, 1);
    act(s2, a, { type: 'pick_secret', index: 1 });
    assert.ok(s2.lastRoundSummary);
    assert.equal(s2.lastRoundSummary!.reason, 'empty_hand');
    const row = s2.lastRoundSummary!.players.find((p) => p.id === a)!;
    assert.equal(row.secretDelta, 1);
    assert.equal(row.baseDelta, 3);
  });

  it('5 Lightning Tempest: 2p = 1 dmg; 3p+ = left & right', () => {
    const s2 = setup(2);
    const a = cur(s2);
    const b = s2.playerOrder.find((id) => id !== a)!;
    giveHand(s2, a, [5, 8, 8, 8, 8]);
    act(s2, a, { type: 'cast_spell', spellRank: 5 });
    assert.equal(s2.life[b], 5);

    const s3 = setup(3);
    // Order p1,p2,p3 — p2's left=p1, right=p3
    s3.currentTurnIndex = 1;
    const mid = s3.playerOrder[1]!;
    giveHand(s3, mid, [5, 8, 8, 8, 8]);
    act(s3, mid, { type: 'cast_spell', spellRank: 5 });
    assert.equal(s3.life[s3.playerOrder[0]!], 5);
    assert.equal(s3.life[s3.playerOrder[2]!], 5);
    assert.equal(s3.life[mid], 6);
  });

  it('6 Blizzard hits left; 7 Fireball hits right; 8 Magic Drink heals to max 6', () => {
    const s = setup(3);
    s.currentTurnIndex = 1;
    const mid = s.playerOrder[1]!;
    const left = s.playerOrder[0]!;
    const right = s.playerOrder[2]!;
    giveHand(s, mid, [6, 7, 8, 8, 8]);
    act(s, mid, { type: 'cast_spell', spellRank: 6 });
    assert.equal(s.life[left], 5);
    assert.equal(s.life[right], 6);

    act(s, mid, { type: 'cast_spell', spellRank: 7 });
    assert.equal(s.life[right], 5);

    s.life[mid] = 6;
    act(s, mid, { type: 'cast_spell', spellRank: 8 });
    assert.equal(s.life[mid], 6);
  });
});

describe('abracawhat chain + fail_chain knockout', () => {
  it('rejects lower rank via fail_chain and advances after refill', () => {
    const s = setup(2);
    const pid = cur(s);
    giveHand(s, pid, [5, 3, 8, 8, 8]);
    act(s, pid, { type: 'cast_spell', spellRank: 5 });
    act(s, pid, { type: 'cast_spell', spellRank: 3 });
    assert.equal(s.lastSpellReveal?.outcome, 'fail_chain');
    assert.equal(s.life[pid], 5);
    assert.notEqual(cur(s), pid);
    assert.equal(s.hands[pid]!.length, 5);
  });

  it('fail_chain that knocks out caster ends round without skipping next starter', () => {
    const s = setup(3);
    const pid = cur(s);
    const startIdx = s.currentTurnIndex;
    giveHand(s, pid, [5, 2, 8, 8, 8]);
    s.life[pid] = 1;
    act(s, pid, { type: 'cast_spell', spellRank: 5 });
    const roundBefore = s.roundNo;
    act(s, pid, { type: 'cast_spell', spellRank: 2 });
    // Sole loser → new round; starter must be left of the player who took last turn
    assert.ok(s.roundNo === roundBefore + 1 || s.phase === 'game_over');
    if (s.phase === 'playing') {
      assert.equal(s.roundStartTurnIndex, (startIdx + 1) % 3);
      assert.equal(s.currentTurnIndex, s.roundStartTurnIndex);
      assert.ok(s.lastRoundSummary?.reason === 'knockout_sole');
    }
  });

  it('knockout by damage does not advance past new round starter (skip-starter bug)', () => {
    const s = setup(3);
    // p1 casts dragon with hand, kill everyone else
    const pid = 'p1';
    s.currentTurnIndex = 0;
    giveHand(s, pid, [1, 8, 8, 8, 8]);
    s.life.p2 = 1;
    s.life.p3 = 1;
    const origRandom = Math.random;
    Math.random = () => 0; // first die face = 1
    try {
      act(s, pid, { type: 'cast_spell', spellRank: 1 });
    } finally {
      Math.random = origRandom;
    }
    // Round ended via knockout; if still playing, current turn is new round starter (p2)
    if (s.phase === 'playing') {
      assert.equal(s.roundStartTurnIndex, 1);
      assert.equal(s.currentTurnIndex, 1);
      assert.equal(cur(s), 'p2');
      // Hands refilled for new round
      assert.equal(s.hands.p1!.length, 5);
      assert.equal(s.hands.p2!.length, 5);
    }
  });
});

describe('abracawhat fail_dragon sole loser scoring', () => {
  it('self-knockout via fail_dragon → survivors +1 + secrets, no +3', () => {
    const s = setup(3);
    const pid = cur(s);
    giveHand(s, pid, [8, 8, 8, 8, 8]); // no dragon stone
    s.life[pid] = 1;
    s.secretHeld.p2 = [5];
    s.secretHeld.p3 = [6, 7];
    const origRandom = Math.random;
    Math.random = () => 0; // damage 1
    try {
      act(s, pid, { type: 'cast_spell', spellRank: 1 });
    } finally {
      Math.random = origRandom;
    }
    assert.ok(s.lastRoundSummary);
    assert.equal(s.lastRoundSummary!.reason, 'knockout_sole');
    const byId = Object.fromEntries(s.lastRoundSummary!.players.map((p) => [p.id, p]));
    assert.equal(byId.p1!.totalDelta, 0);
    assert.equal(byId.p2!.baseDelta, 1);
    assert.equal(byId.p2!.secretDelta, 1);
    assert.equal(byId.p2!.totalDelta, 2);
    assert.equal(byId.p3!.baseDelta, 1);
    assert.equal(byId.p3!.secretDelta, 2);
    assert.equal(byId.p3!.totalDelta, 3);
  });
});

describe('abracawhat empty_hand scoring', () => {
  it('+3 + secrets for winner; others keep life and get secret bonus if alive', () => {
    const s = setup(3);
    const pid = cur(s);
    giveHand(s, pid, [8]);
    s.secretHeld[pid] = [2, 3];
    s.secretHeld.p2 = [4];
    s.secretHeld.p3 = [5];
    s.life.p2 = 4;
    s.life.p3 = 0;
    act(s, pid, { type: 'cast_spell', spellRank: 8 });
    assert.ok(s.lastRoundSummary);
    assert.equal(s.lastRoundSummary!.reason, 'empty_hand');
    const byId = Object.fromEntries(s.lastRoundSummary!.players.map((p) => [p.id, p]));
    assert.equal(byId[pid]!.baseDelta, 3);
    assert.equal(byId[pid]!.secretDelta, 2);
    assert.equal(byId[pid]!.totalDelta, 5);
    assert.equal(byId.p2!.baseDelta, 0);
    assert.equal(byId.p2!.secretDelta, 1);
    assert.equal(byId.p2!.remainingLife, 4);
    assert.equal(byId.p3!.totalDelta, 0);
    assert.equal(byId.p3!.remainingLife, 0);
  });
});

describe('abracawhat game over tiebreakers', () => {
  it('tower 8 ends game; tiebreak max final-round delta then remaining life', () => {
    const s = setup(2);
    const pid = cur(s);
    s.tower.p1 = 5;
    s.tower.p2 = 7;
    giveHand(s, pid, [8]);
    s.secretHeld[pid] = [];
    act(s, pid, { type: 'cast_spell', spellRank: 8 });
    // p1 gets +3 → 8; p2 stays 7 unless secrets — game over p1
    assert.equal(s.phase, 'game_over');
    assert.deepEqual(s.result?.winners, ['p1']);
  });

  it('shared win when delta and remaining life tie at tower 8', () => {
    const origRandom = Math.random;
    const s = setup(2);
    s.currentTurnIndex = 0;
    s.tower.p1 = 7;
    s.tower.p2 = 7;
    giveHand(s, 'p1', [8, 8, 8, 8, 8]);
    s.life.p1 = 1;
    Math.random = () => 0;
    try {
      act(s, 'p1', { type: 'cast_spell', spellRank: 1 }); // fail dragon dmg 1 → sole loser
    } finally {
      Math.random = origRandom;
    }
    // Only p2 survives with +1 → p2 reaches 8 alone
    assert.equal(s.phase, 'game_over');
    assert.deepEqual(s.result?.winners, ['p2']);

    // True shared: three players, two survivors with equal towers/deltas/life
    const s3 = setup(3);
    s3.tower.p1 = 7;
    s3.tower.p2 = 7;
    s3.tower.p3 = 7;
    s3.life.p1 = 1;
    s3.life.p2 = 4;
    s3.life.p3 = 4;
    s3.secretHeld.p2 = [];
    s3.secretHeld.p3 = [];
    s3.currentTurnIndex = 0;
    giveHand(s3, 'p1', [8, 8, 8, 8, 8]);
    Math.random = () => 0;
    try {
      act(s3, 'p1', { type: 'cast_spell', spellRank: 1 });
    } finally {
      Math.random = origRandom;
    }
    assert.equal(s3.phase, 'game_over');
    assert.deepEqual(new Set(s3.result?.winners), new Set(['p2', 'p3']));
    assert.match(s3.result?.reason ?? '', /แชร์ชัยชนะ/);
  });
});

describe('abracawhat hidden info + awaiting', () => {
  it('getPlayerView never leaks viewer hand or others secretHeld', () => {
    const s = setup(2);
    s.hands.p1 = [1, 2, 3, 4, 5];
    s.hands.p2 = [6, 7, 8, 8, 8];
    s.secretHeld.p1 = [3];
    s.secretHeld.p2 = [4, 5];
    const v1 = view(s, 'p1');
    const v2 = view(s, 'p2');
    assert.equal('myHand' in v1, false);
    assert.ok(!('hands' in v1));
    assert.deepEqual(v1.othersHands.p2, [6, 7, 8, 8, 8]);
    assert.equal(v1.othersHands.p1, undefined);
    assert.deepEqual(v1.mySecretRanks, [3]);
    assert.deepEqual(v2.mySecretRanks, [4, 5]);
    assert.equal(v1.players.find((p) => p.id === 'p2')!.handSize, 5);
  });

  it('getAwaitingPlayerIds returns current player while playing, [] when over', () => {
    const s = setup(2);
    assert.deepEqual(abracawhatGame.getAwaitingPlayerIds?.(s), [cur(s)]);
    s.phase = 'game_over';
    s.result = { winners: ['p1'], reason: 'test' };
    assert.deepEqual(abracawhatGame.getAwaitingPlayerIds?.(s), []);
  });
});

describe('abracawhat action guards', () => {
  it('rejects end_turn without successful cast and wrong player', () => {
    const s = setup(2);
    expectReject(() => act(s, cur(s), { type: 'end_turn' }), 'อย่างน้อยหนึ่งครั้ง');
    expectReject(() => act(s, 'p2', { type: 'cast_spell', spellRank: 8 }), 'ยังไม่ถึงตา');
  });
});
