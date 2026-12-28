import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  SD_CARD_DEFS,
  SD_JEWEL_DEFS,
  SD_MAX_RESERVED,
  SD_MAX_TOKENS_IN_HAND,
  SD_PRIVILEGE_COUNT,
  SD_SPIRAL_ORDER,
  SD_TOTAL_CARDS,
  SD_TOTAL_JEWEL_CARDS,
  SD_TOTAL_ROYAL_CARDS,
  SD_TOTAL_TOKENS,
  SD_TOKEN_COLORS,
  assertSdCatalogIntegrity,
  sdCanPurchaseCard,
  sdCardDef,
  sdCheckVictory,
  sdEffectiveCost,
  sdEmptyCost,
  sdEmptyTokens,
  sdIsValidLineTake,
  sdLineGivesPrivilege,
  sdPaymentCovers,
  sdRoyalSlotsFromCrowns,
  sdTokenTotal,
  type Player,
  type SdBoardCell,
  type SdCost,
  type SdSeat,
  type SdTokenColor,
  type SplendorDuelAction,
  type SplendorDuelPlayerView,
  type SplendorDuelState,
} from 'shared';
import { GameActionRejectedError } from '../src/game-action-rejected.js';
import {
  assertSdViewNoLeak,
  createSplendorDuelState,
  grantPrivilege,
  splendorDuelGame,
} from '../src/games/splendor-duel/engine.js';
import { applySplendorDuelAction } from '../src/games/splendor-duel/rules.js';

function mockPlayers(n = 2): Player[] {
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

function act(
  state: SplendorDuelState,
  playerId: string,
  action: SplendorDuelAction,
  random: () => number = Math.random,
): SplendorDuelState {
  return applySplendorDuelAction(state, playerId, action, random);
}

function view(state: SplendorDuelState, playerId: string): SplendorDuelPlayerView {
  return splendorDuelGame.getPlayerView!(state, playerId) as SplendorDuelPlayerView;
}

function expectReject(fn: () => unknown, messageIncludes?: string) {
  assert.throws(fn, (err: unknown) => {
    assert.ok(err instanceof GameActionRejectedError);
    if (messageIncludes) assert.match(err.message, new RegExp(messageIncludes));
    return true;
  });
}

function countTokensEverywhere(state: SplendorDuelState): number {
  let n = 0;
  for (const row of state.board) {
    for (const cell of row) if (cell) n += 1;
  }
  n += state.bag.length;
  for (const id of state.playerOrder) {
    n += sdTokenTotal(state.seats[id]!.tokens);
  }
  return n;
}

function countCardsEverywhere(state: SplendorDuelState): number {
  let n = 0;
  for (const level of [1, 2, 3] as const) {
    n += state.pyramid[level].filter(Boolean).length;
    n += state.decks[level].length;
  }
  n += state.royalsAvailable.length;
  for (const id of state.playerOrder) {
    const s = state.seats[id]!;
    n += s.purchased.length;
    n += s.reserved.length;
    n += s.royals.length;
  }
  return n;
}

function findCell(board: SdBoardCell[][], color: SdTokenColor): { row: number; col: number } {
  for (let r = 0; r < 5; r += 1) {
    for (let c = 0; c < 5; c += 1) {
      if (board[r]![c] === color) return { row: r, col: c };
    }
  }
  throw new Error(`No ${color} on board`);
}

function findLineTakeable(
  board: SdBoardCell[][],
  n: 1 | 2 | 3,
): Array<{ row: number; col: number }> {
  for (let r = 0; r < 5; r += 1) {
    for (let c = 0; c < 5; c += 1) {
      const cell = board[r]![c];
      if (!cell || cell === 'gold') continue;
      if (n === 1) return [{ row: r, col: c }];
      // try horizontal
      const cells = [{ row: r, col: c }];
      for (let k = 1; k < n; k += 1) {
        const next = board[r]?.[c + k];
        if (!next || next === 'gold') break;
        cells.push({ row: r, col: c + k });
      }
      if (cells.length === n && sdIsValidLineTake(board, cells)) return cells;
    }
  }
  // vertical
  for (let r = 0; r < 5; r += 1) {
    for (let c = 0; c < 5; c += 1) {
      const cells = [{ row: r, col: c }];
      const cell = board[r]![c];
      if (!cell || cell === 'gold') continue;
      for (let k = 1; k < n; k += 1) {
        const next = board[r + k]?.[c];
        if (!next || next === 'gold') break;
        cells.push({ row: r + k, col: c });
      }
      if (cells.length === n && sdIsValidLineTake(board, cells)) return cells;
    }
  }
  throw new Error(`No line of ${n}`);
}

function forceBoard(state: SplendorDuelState, fill: SdBoardCell[][]) {
  state.board = fill;
}

function emptyBoard(): SdBoardCell[][] {
  return Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => null));
}

const sharedRoot = join(dirname(fileURLToPath(import.meta.url)), '../../shared');
const sdCardsJsonPath = join(sharedRoot, 'src/games/splendor-duel/data/cards.json');

describe('Splendor Duel — catalog', () => {
  it('67 jewels (30/24/13) + 4 royals + spiral + token supply', () => {
    assert.doesNotThrow(() => assertSdCatalogIntegrity());
    assert.equal(SD_TOTAL_JEWEL_CARDS, 67);
    assert.equal(SD_TOTAL_ROYAL_CARDS, 4);
    assert.equal(SD_TOTAL_CARDS, 71);
    assert.equal(SD_SPIRAL_ORDER.length, 25);
    assert.equal(SD_SPIRAL_ORDER[0]!.row, 2);
    assert.equal(SD_SPIRAL_ORDER[0]!.col, 2);
    assert.equal(SD_SPIRAL_ORDER[24]!.row, 4);
    assert.equal(SD_SPIRAL_ORDER[24]!.col, 0);
  });

  it('sample card costs match catalog', () => {
    const c = sdCardDef('l1-01');
    assert.equal(c.cost.blue, 1);
    assert.equal(c.cost.green, 1);
    assert.equal(c.cost.red, 1);
    assert.equal(c.cost.black, 1);
    assert.equal(c.bonus, 'white');
    assert.equal(sdCardDef('l2-04').bonusCount, 2);
    assert.equal(sdCardDef('l3-13').points, 6);
    assert.equal(sdCardDef('royal-prestige').points, 3);
    assert.deepEqual([...sdCardDef('l1-03').abilities], ['extra_turn']);
  });

  it('matches official cards.json (incl. l1-26 / l2-11 / l2-19 fixes)', () => {
    const fixture = JSON.parse(readFileSync(sdCardsJsonPath, 'utf8')) as {
      jewels: Array<{
        id: string;
        level: number;
        cost: Partial<SdCost>;
        points: number;
        crowns: number;
        bonus: string | null;
        bonusCount: number;
        abilities: string[];
      }>;
      royals: Array<{
        id: string;
        points: number;
        crowns?: number;
        abilities: string[];
      }>;
      spiral: Array<[number, number]>;
    };

    assert.equal(sdCardDef('l1-26').points, 1);
    assert.deepEqual(sdCardDef('l2-11').cost, {
      white: 0,
      blue: 2,
      green: 4,
      red: 0,
      black: 0,
      pearl: 1,
    });
    assert.deepEqual(sdCardDef('l2-19').cost, {
      white: 0,
      blue: 0,
      green: 2,
      red: 4,
      black: 0,
      pearl: 1,
    });

    const byId = Object.fromEntries(SD_CARD_DEFS.map((c) => [c.id, c]));
    assert.equal(fixture.jewels.length + fixture.royals.length, SD_CARD_DEFS.length);

    for (const j of fixture.jewels) {
      const def = byId[j.id];
      assert.ok(def, `missing ${j.id}`);
      const cost = sdEmptyCost();
      for (const [k, v] of Object.entries(j.cost)) {
        cost[k as keyof SdCost] = v ?? 0;
      }
      assert.equal(def.level, j.level, j.id);
      assert.equal(def.points, j.points, j.id);
      assert.equal(def.crowns, j.crowns, j.id);
      assert.equal(def.bonus, j.bonus, j.id);
      assert.equal(def.bonusCount, j.bonusCount, j.id);
      assert.deepEqual(def.cost, cost, j.id);
      assert.deepEqual([...def.abilities], j.abilities, j.id);
    }

    for (const r of fixture.royals) {
      const def = byId[r.id];
      assert.ok(def, `missing ${r.id}`);
      assert.equal(def.level, 0, r.id);
      assert.equal(def.points, r.points, r.id);
      assert.deepEqual([...def.abilities], r.abilities, r.id);
    }

    assert.deepEqual(
      SD_SPIRAL_ORDER.map(({ row, col }) => [row, col]),
      fixture.spiral,
    );
  });
});

describe('Splendor Duel — setup', () => {
  it('requires exactly 2 players', () => {
    expectReject(() => createSplendorDuelState(mockPlayers(1)));
    expectReject(() => createSplendorDuelState(mockPlayers(3)));
    assert.doesNotThrow(() => createSplendorDuelState(mockPlayers(2), seqRandom(1)));
  });

  it('pyramid 3/4/5, decks 10/20/25, board full, bag empty, second gets privilege', () => {
    const state = createSplendorDuelState(mockPlayers(2), seqRandom(42));
    assert.equal(state.pyramid[3].length, 3);
    assert.equal(state.pyramid[2].length, 4);
    assert.equal(state.pyramid[1].length, 5);
    assert.equal(state.decks[3].length, 10);
    assert.equal(state.decks[2].length, 20);
    assert.equal(state.decks[1].length, 25);
    assert.equal(state.bag.length, 0);
    assert.equal(countTokensEverywhere(state), SD_TOTAL_TOKENS);
    assert.equal(countCardsEverywhere(state), SD_TOTAL_CARDS);
    assert.equal(state.royalsAvailable.length, 4);
    const second = state.playerOrder[1]!;
    assert.equal(state.seats[second]!.privileges, 1);
    assert.equal(state.privilegeSupply, 2);
    assert.equal(state.phase, 'turn');
    assert.equal(state.turnStep, 'optional');
  });

  it('concurrent games do not share mutable catalogs', () => {
    const a = createSplendorDuelState(mockPlayers(2), seqRandom(1));
    const b = createSplendorDuelState(mockPlayers(2), seqRandom(2));
    a.bag.push('gold');
    assert.equal(b.bag.length, 0);
    a.seats[a.playerOrder[0]!]!.tokens.white = 9;
    assert.equal(b.seats[b.playerOrder[0]!]!.tokens.white, 0);
  });
});

describe('Splendor Duel — line selection', () => {
  it('validates contiguous H/V/diagonal lines; gold/empty interrupt', () => {
    const board = emptyBoard();
    board[0]![0] = 'white';
    board[0]![1] = 'blue';
    board[0]![2] = 'green';
    assert.equal(sdIsValidLineTake(board, [{ row: 0, col: 0 }]), true);
    assert.equal(
      sdIsValidLineTake(board, [
        { row: 0, col: 0 },
        { row: 0, col: 1 },
        { row: 0, col: 2 },
      ]),
      true,
    );
    board[0]![1] = 'gold';
    assert.equal(
      sdIsValidLineTake(board, [
        { row: 0, col: 0 },
        { row: 0, col: 2 },
      ]),
      false,
    );
    board[0]![1] = null;
    assert.equal(
      sdIsValidLineTake(board, [
        { row: 0, col: 0 },
        { row: 0, col: 2 },
      ]),
      false,
    );
    board[1]![1] = 'red';
    board[2]![2] = 'black';
    assert.equal(
      sdIsValidLineTake(board, [
        { row: 0, col: 0 },
        { row: 1, col: 1 },
        { row: 2, col: 2 },
      ]),
      true,
    );
    board[3]![3] = 'pearl';
    assert.equal(
      sdIsValidLineTake(board, [
        { row: 1, col: 1 },
        { row: 2, col: 2 },
        { row: 3, col: 3 },
      ]),
      true,
    );
  });

  it('privilege when 3 same color or 2 pearls', () => {
    const board = emptyBoard();
    board[0]![0] = 'white';
    board[0]![1] = 'white';
    board[0]![2] = 'white';
    assert.equal(
      sdLineGivesPrivilege(board, [
        { row: 0, col: 0 },
        { row: 0, col: 1 },
        { row: 0, col: 2 },
      ]),
      true,
    );
    board[1]![0] = 'pearl';
    board[1]![1] = 'pearl';
    board[1]![2] = 'blue';
    assert.equal(
      sdLineGivesPrivilege(board, [
        { row: 1, col: 0 },
        { row: 1, col: 1 },
        { row: 1, col: 2 },
      ]),
      true,
    );
    board[2]![0] = 'red';
    board[2]![1] = 'blue';
    assert.equal(
      sdLineGivesPrivilege(board, [
        { row: 2, col: 0 },
        { row: 2, col: 1 },
      ]),
      false,
    );
  });
});

describe('Splendor Duel — privileges & replenish', () => {
  it('use privilege takes gem/pearl, returns scroll to supply, never gold', () => {
    const state = createSplendorDuelState(mockPlayers(2), seqRandom(3));
    const second = state.playerOrder[1]!;
    // Make second the current player
    state.currentPlayerId = second;
    const gem = findCell(state.board, 'white');
    const beforeSupply = state.privilegeSupply;
    const after = act(state, second, { type: 'use_privilege', ...gem });
    assert.equal(after.seats[second]!.privileges, 0);
    assert.equal(after.privilegeSupply, beforeSupply + 1);
    assert.equal(after.seats[second]!.tokens.white, 1);
    assert.equal(after.board[gem.row]![gem.col], null);
    const gold = findCell(state.board, 'gold');
    state.currentPlayerId = second;
    state.seats[second]!.privileges = 1;
    expectReject(() => act(state, second, { type: 'use_privilege', ...gold }));
  });

  it('replenish places bag along spiral, gives opponent privilege, blocks further privileges', () => {
    const state = createSplendorDuelState(mockPlayers(2), seqRandom(5));
    const cur = state.currentPlayerId;
    const opp = state.playerOrder.find((id) => id !== cur)!;
    // Clear some board cells and put tokens in bag
    state.board[2]![2] = null;
    state.board[2]![1] = null;
    state.bag = ['red', 'blue'];
    const oppPriv = state.seats[opp]!.privileges;
    const after = act(state, cur, { type: 'replenish' }, seqRandom(9));
    assert.equal(after.replenishedThisTurn, true);
    assert.equal(after.privilegesBlockedThisTurn, true);
    assert.equal(after.seats[opp]!.privileges, Math.min(3, oppPriv + 1));
    // Spiral first empty slots filled
    assert.ok(after.board[2]![2] === 'red' || after.board[2]![2] === 'blue');
    if (after.seats[cur]!.privileges > 0) {
      const cell = findCell(after.board, 'white');
      expectReject(() => act(after, cur, { type: 'use_privilege', ...cell }));
    }
  });

  it('privilege transfer from opponent when supply empty; no-op at 3', () => {
    const state = createSplendorDuelState(mockPlayers(2), seqRandom(7));
    const a = state.playerOrder[0]!;
    const b = state.playerOrder[1]!;
    state.privilegeSupply = 0;
    state.seats[a]!.privileges = 0;
    state.seats[b]!.privileges = 2;
    grantPrivilege(state, a);
    assert.equal(state.seats[a]!.privileges, 1);
    assert.equal(state.seats[b]!.privileges, 1);
    state.seats[a]!.privileges = 3;
    grantPrivilege(state, a);
    assert.equal(state.seats[a]!.privileges, 3);
  });
});

describe('Splendor Duel — take tokens', () => {
  it('takes a line and can grant privilege to opponent', () => {
    const state = createSplendorDuelState(mockPlayers(2), seqRandom(11));
    const cur = state.currentPlayerId;
    const opp = state.playerOrder.find((id) => id !== cur)!;
    const board = emptyBoard();
    board[0]![0] = 'white';
    board[0]![1] = 'white';
    board[0]![2] = 'white';
    forceBoard(state, board);
    const oppBefore = state.seats[opp]!.privileges;
    const after = act(state, cur, {
      type: 'take_tokens',
      cells: [
        { row: 0, col: 0 },
        { row: 0, col: 1 },
        { row: 0, col: 2 },
      ],
    });
    assert.equal(after.seats[cur]!.tokens.white, 3);
    assert.ok(after.seats[opp]!.privileges >= oppBefore);
    assert.equal(after.currentPlayerId, opp);
  });
});

describe('Splendor Duel — reserve', () => {
  it('takes gold + reserves pyramid card; max 3; secret from opponent', () => {
    const state = createSplendorDuelState(mockPlayers(2), seqRandom(13));
    const cur = state.currentPlayerId;
    const opp = state.playerOrder.find((id) => id !== cur)!;
    const gold = findCell(state.board, 'gold');
    const cardId = state.pyramid[1][0]!;
    const after = act(state, cur, {
      type: 'reserve',
      source: 'pyramid',
      level: 1,
      index: 0,
      goldRow: gold.row,
      goldCol: gold.col,
    });
    assert.equal(after.seats[cur]!.tokens.gold, 1);
    assert.equal(after.seats[cur]!.reserved.length, 1);
    assert.equal(after.seats[cur]!.reserved[0], cardId);
    const vOpp = view(after, opp);
    const curSeat = vOpp.players.find((p) => p.id === cur)!;
    assert.equal(curSeat.reservedCount, 1);
    assert.equal(curSeat.reserved, null);
    const vCur = view(after, cur);
    assert.equal(vCur.you!.reserved!.length, 1);
    assert.equal(vCur.you!.reserved![0]!.id, cardId);
    assertSdViewNoLeak(after, vOpp);

    // Fill to 3 reserved
    const s = after;
    s.currentPlayerId = cur;
    s.phase = 'turn';
    s.turnStep = 'optional';
    s.seats[cur]!.reserved = ['l1-01', 'l1-02', 'l1-03'];
    // put gold back
    s.board[gold.row]![gold.col] = 'gold';
    expectReject(() =>
      act(s, cur, {
        type: 'reserve',
        source: 'deck',
        level: 1,
        goldRow: gold.row,
        goldCol: gold.col,
      }),
    );
    assert.equal(SD_MAX_RESERVED, 3);
  });
});

describe('Splendor Duel — purchase & payment', () => {
  it('applies bonuses, double bonus, gold substitute, tokens to bag', () => {
    const state = createSplendorDuelState(mockPlayers(2), seqRandom(17));
    const cur = state.currentPlayerId;
    const s = state.seats[cur]!;
    // Give bonuses via fake purchased cards
    s.purchased.push({ cardId: 'l1-02', associateColor: null, overlayOnCardId: null }); // white x1
    s.purchased.push({ cardId: 'l2-04', associateColor: null, overlayOnCardId: null }); // white x2 — wait that's white x2 itself
    // Reset — give blue bonuses for buying something with blue cost
    s.purchased = [{ cardId: 'l1-07', associateColor: null, overlayOnCardId: null }]; // blue x1
    s.crowns = 1;
    // Put an affordable card on pyramid: l1-02 costs 3U, with 1 blue bonus need 2 blue
    state.pyramid[1][0] = 'l1-02';
    s.tokens.blue = 1;
    s.tokens.gold = 1;
    const cost = sdEffectiveCost('l1-02', s);
    assert.equal(cost.blue, 2);
    assert.ok(sdCanPurchaseCard(s, 'l1-02'));
    const pay = sdPaymentCovers(s, 'l1-02')!;
    assert.equal(pay.blue, 1);
    assert.equal(pay.gold, 1);
    const bagBefore = state.bag.length;
    const after = act(state, cur, {
      type: 'purchase',
      source: 'pyramid',
      level: 1,
      index: 0,
    });
    // May be in pending (crowns etc.) or next turn
    const seatAfter = after.seats[cur]!;
    assert.ok(seatAfter.purchased.some((c) => c.cardId === 'l1-02'));
    assert.equal(seatAfter.tokens.blue, 0);
    assert.equal(seatAfter.tokens.gold, 0);
    assert.equal(after.bag.length, bagBefore + 2);
  });

  it('associate cannot be purchased without existing bonus; reserve allowed', () => {
    const state = createSplendorDuelState(mockPlayers(2), seqRandom(19));
    const cur = state.currentPlayerId;
    const s = state.seats[cur]!;
    s.purchased = [];
    s.tokens = sdEmptyTokens();
    s.tokens.black = 4;
    s.tokens.pearl = 1;
    state.pyramid[1][0] = 'l1-26'; // associate
    assert.equal(sdCanPurchaseCard(s, 'l1-26'), false);
    expectReject(() =>
      act(state, cur, { type: 'purchase', source: 'pyramid', level: 1, index: 0 }),
    );
    // With a bonus card, ok
    s.purchased.push({ cardId: 'l1-01', associateColor: null, overlayOnCardId: null });
    assert.equal(sdCanPurchaseCard(s, 'l1-26'), true);
  });
});

describe('Splendor Duel — abilities', () => {
  it('extra_turn grants another full turn after discard/victory check', () => {
    const state = createSplendorDuelState(mockPlayers(2), seqRandom(21));
    const cur = state.currentPlayerId;
    const s = state.seats[cur]!;
    // Purchase l1-03 (extra_turn, white) — cost 2U 2G 1P
    s.tokens.blue = 2;
    s.tokens.green = 2;
    s.tokens.pearl = 1;
    state.pyramid[1][0] = 'l1-03';
    const after = act(state, cur, {
      type: 'purchase',
      source: 'pyramid',
      level: 1,
      index: 0,
    });
    assert.equal(after.currentPlayerId, cur);
    assert.equal(after.phase, 'turn');
    assert.equal(after.turnStep, 'optional');
  });

  it('privilege ability grants a privilege scroll', () => {
    const state = createSplendorDuelState(mockPlayers(2), seqRandom(23));
    const cur = state.currentPlayerId;
    const s = state.seats[cur]!;
    // l2-03 privilege white — cost 4W 2K 1P
    s.tokens.white = 4;
    s.tokens.black = 2;
    s.tokens.pearl = 1;
    state.pyramid[2][0] = 'l2-03';
    const before = s.privileges;
    const after = act(state, cur, {
      type: 'purchase',
      source: 'pyramid',
      level: 2,
      index: 0,
    });
    assert.ok(after.seats[cur]!.privileges >= before);
  });

  it('steal prompts choice; ignores when opponent has none', () => {
    const state = createSplendorDuelState(mockPlayers(2), seqRandom(29));
    const cur = state.currentPlayerId;
    const opp = state.playerOrder.find((id) => id !== cur)!;
    const s = state.seats[cur]!;
    state.seats[opp]!.tokens = sdEmptyTokens();
    // l2-02 steal — 4U 3R
    s.tokens.blue = 4;
    s.tokens.red = 3;
    state.pyramid[2][0] = 'l2-02';
    const after = act(state, cur, {
      type: 'purchase',
      source: 'pyramid',
      level: 2,
      index: 0,
    });
    // No steal pending because opponent empty
    assert.notEqual(after.phase, 'choose_steal');

    // With multiple stealable colors → must choose
    const state2 = createSplendorDuelState(mockPlayers(2), seqRandom(31));
    const cur2 = state2.currentPlayerId;
    const opp2 = state2.playerOrder.find((id) => id !== cur2)!;
    state2.seats[opp2]!.tokens.white = 2;
    state2.seats[opp2]!.tokens.blue = 1;
    state2.seats[cur2]!.tokens.blue = 4;
    state2.seats[cur2]!.tokens.red = 3;
    state2.pyramid[2][0] = 'l2-02';
    const mid = act(state2, cur2, {
      type: 'purchase',
      source: 'pyramid',
      level: 2,
      index: 0,
    });
    assert.equal(mid.phase, 'choose_steal');
    const done = act(mid, cur2, { type: 'choose_steal', color: 'white' });
    assert.equal(done.seats[cur2]!.tokens.white, 1);
    assert.equal(done.seats[opp2]!.tokens.white, 1);
  });

  it('take_matching_gem takes from board or ignores', () => {
    const state = createSplendorDuelState(mockPlayers(2), seqRandom(37));
    const cur = state.currentPlayerId;
    const s = state.seats[cur]!;
    // l1-04 white take_matching — 2R 2K
    s.tokens.red = 2;
    s.tokens.black = 2;
    state.pyramid[1][0] = 'l1-04';
    // Ensure a white on board
    state.board[0]![0] = 'white';
    const after = act(state, cur, {
      type: 'purchase',
      source: 'pyramid',
      level: 1,
      index: 0,
    });
    // Auto or choose — either way should get white if only one, or pending
    if (after.phase === 'choose_take_gem') {
      const cell =
        after.pending && 'color' in after.pending
          ? findCell(after.board, 'white')
          : { row: 0, col: 0 };
      const done = act(after, cur, { type: 'choose_board_token', ...cell });
      assert.ok(done.seats[cur]!.tokens.white >= 1);
    } else {
      assert.ok(after.seats[cur]!.tokens.white >= 1);
    }
  });

  it('associate copies the covered card bonus color (no free choice)', () => {
    const state = createSplendorDuelState(mockPlayers(2), seqRandom(41));
    const cur = state.currentPlayerId;
    const s = state.seats[cur]!;
    // l1-01 is white bonus — Associate must become white when covering it.
    s.purchased = [{ cardId: 'l1-01', associateColor: null, overlayOnCardId: null }];
    s.tokens.black = 4;
    s.tokens.pearl = 1;
    state.pyramid[1][0] = 'l1-26';
    const mid = act(state, cur, {
      type: 'purchase',
      source: 'pyramid',
      level: 1,
      index: 0,
    });
    assert.equal(mid.phase, 'choose_associate');
    expectReject(
      () =>
        act(mid, cur, {
          type: 'choose_associate',
          overlayOnCardId: 'l1-01',
          color: 'black',
        } as unknown as SplendorDuelAction),
      'สี Associate',
    );
    const done = act(mid, cur, {
      type: 'choose_associate',
      overlayOnCardId: 'l1-01',
    });
    const assoc = done.seats[cur]!.purchased.find((c) => c.cardId === 'l1-26')!;
    assert.equal(assoc.associateColor, 'white');
    assert.equal(assoc.overlayOnCardId, 'l1-01');
  });

  it('take_gem pending resolves via choose_board_token on a matching cell', () => {
    const state = createSplendorDuelState(mockPlayers(2), seqRandom(42));
    const cur = state.currentPlayerId;
    const s = state.seats[cur]!;
    s.tokens.red = 2;
    s.tokens.black = 2;
    state.pyramid[1][0] = 'l1-04'; // white + take_matching_gem
    state.board[0]![0] = 'white';
    state.board[0]![1] = 'blue';
    const mid = act(state, cur, {
      type: 'purchase',
      source: 'pyramid',
      level: 1,
      index: 0,
    });
    assert.equal(mid.phase, 'choose_take_gem');
    expectReject(() => act(mid, cur, { type: 'choose_board_token', row: 0, col: 1 }), 'สี');
    const done = act(mid, cur, { type: 'choose_board_token', row: 0, col: 0 });
    assert.ok(done.seats[cur]!.tokens.white >= 1);
    assert.notEqual(done.phase, 'choose_take_gem');
  });
});

describe('Splendor Duel — royals & crowns', () => {
  it('crossing 3 and 6 crowns grants royals; abilities resolve', () => {
    assert.equal(sdRoyalSlotsFromCrowns(2), 0);
    assert.equal(sdRoyalSlotsFromCrowns(3), 1);
    assert.equal(sdRoyalSlotsFromCrowns(6), 2);
    const state = createSplendorDuelState(mockPlayers(2), seqRandom(43));
    const cur = state.currentPlayerId;
    const s = state.seats[cur]!;
    s.crowns = 2;
    // Buy l1-02 (1 crown) → cross 3
    s.tokens.blue = 3;
    state.pyramid[1][0] = 'l1-02';
    let after = act(state, cur, {
      type: 'purchase',
      source: 'pyramid',
      level: 1,
      index: 0,
    });
    if (after.phase === 'choose_royal') {
      const royalId = after.royalsAvailable[0]!;
      after = act(after, cur, { type: 'choose_royal', royalId });
    }
    assert.equal(after.seats[cur]!.crowns, 3);
    assert.equal(after.seats[cur]!.royals.length, 1);
  });
});

describe('Splendor Duel — discard & victory', () => {
  it('discard required before victory when >10 tokens', () => {
    const state = createSplendorDuelState(mockPlayers(2), seqRandom(47));
    const cur = state.currentPlayerId;
    const s = state.seats[cur]!;
    // Already past royal thresholds; buying a 0-crown prestige card shouldn't queue royals.
    s.crowns = 10;
    s.royals = ['royal-prestige', 'royal-steal'];
    state.royalsAvailable = state.royalsAvailable.filter(
      (id) => id !== 'royal-prestige' && id !== 'royal-steal',
    );
    s.tokens = sdEmptyTokens();
    s.tokens.white = 11;
    s.tokens.red = 4;
    s.tokens.pearl = 1;
    // l1-28: gray 3pts, cost 4R 1P — 0 crowns
    state.pyramid[1][0] = 'l1-28';
    const mid = act(state, cur, {
      type: 'purchase',
      source: 'pyramid',
      level: 1,
      index: 0,
    });
    // Ability/royal queue empty → discard before victory check
    assert.equal(mid.phase, 'discard');
    const total = sdTokenTotal(mid.seats[cur]!.tokens);
    assert.ok(total > SD_MAX_TOKENS_IN_HAND);
    const discard: Partial<Record<SdTokenColor, number>> = {
      white: total - SD_MAX_TOKENS_IN_HAND,
    };
    const done = act(mid, cur, { type: 'discard_tokens', tokens: discard });
    assert.equal(done.phase, 'game_over');
    assert.equal(done.victoryKind, 'crowns');
    assert.deepEqual(done.result?.winners, [cur]);
  });

  it('wins on 20 prestige, 10 crowns, or 10 same-color prestige', () => {
    const base = createSplendorDuelState(mockPlayers(2), seqRandom(53));
    const cur = base.currentPlayerId;

    // Crowns
    {
      const state = structuredClone(base);
      state.seats[cur]!.crowns = 10;
      assert.equal(sdCheckVictory(state.seats[cur]!), 'crowns');
    }
    // Prestige via royals + cards
    {
      const state = structuredClone(base);
      const s = state.seats[cur]!;
      s.purchased = [
        { cardId: 'l3-13', associateColor: null, overlayOnCardId: null }, // 6
        { cardId: 'l2-24', associateColor: null, overlayOnCardId: null }, // 5
        { cardId: 'l1-28', associateColor: null, overlayOnCardId: null }, // 3
        { cardId: 'l3-02', associateColor: null, overlayOnCardId: null }, // 4
        { cardId: 'l3-04', associateColor: null, overlayOnCardId: null }, // 4 → 22
      ];
      assert.equal(sdCheckVictory(s), 'prestige');
    }
    // Color prestige with associate
    {
      const state = structuredClone(base);
      const s = state.seats[cur]!;
      s.purchased = [
        { cardId: 'l3-02', associateColor: null, overlayOnCardId: null }, // white 4
        { cardId: 'l3-01', associateColor: null, overlayOnCardId: null }, // white 3
        { cardId: 'l2-01', associateColor: null, overlayOnCardId: null }, // white 2
        {
          cardId: 'l2-21',
          associateColor: 'white',
          overlayOnCardId: 'l3-02',
        }, // associate 2 → white total 11
      ];
      assert.equal(sdCheckVictory(s), 'color_prestige');
    }
  });
});

describe('Splendor Duel — anti-leak', () => {
  it('getPlayerView hides opponent reserved ids, bag, deck order', () => {
    const state = createSplendorDuelState(mockPlayers(2), seqRandom(59));
    const cur = state.currentPlayerId;
    const opp = state.playerOrder.find((id) => id !== cur)!;
    state.seats[opp]!.reserved = ['l3-13', 'l2-24'];
    state.bag = ['gold', 'pearl', 'white'];
    const v = view(state, cur);
    assert.equal(v.players.find((p) => p.id === opp)!.reserved, null);
    assert.equal(v.bagCount, 3);
    assert.equal((v as { bag?: unknown }).bag, undefined);
    assertSdViewNoLeak(state, v);
    // motion / history should not include reserved card ids of opponent
    const json = JSON.stringify(v);
    assert.equal(json.includes('l3-13'), false);
  });
});

describe('Splendor Duel — randomized simulations', () => {
  it('full random games conserve 25 tokens and 71 cards', () => {
    for (let seed = 1; seed <= 25; seed += 1) {
      let state = createSplendorDuelState(mockPlayers(2), seqRandom(seed));
      assert.equal(countTokensEverywhere(state), 25);
      assert.equal(countCardsEverywhere(state), 71);
      const random = seqRandom(seed + 1000);
      let steps = 0;
      while (state.phase !== 'game_over' && steps < 400) {
        steps += 1;
        const awaiting = splendorDuelGame.getAwaitingPlayerIds!(state);
        if (awaiting.length === 0) break;
        const pid = awaiting[0]!;
        const s = state.seats[pid]!;

        if (state.pending?.kind === 'discard') {
          const total = sdTokenTotal(s.tokens);
          const need = total - SD_MAX_TOKENS_IN_HAND;
          const tokens = sdEmptyTokens();
          let left = need;
          for (const c of SD_TOKEN_COLORS) {
            const take = Math.min(s.tokens[c], left);
            tokens[c] = take;
            left -= take;
            if (left <= 0) break;
          }
          state = act(state, pid, { type: 'discard_tokens', tokens }, random);
          continue;
        }
        if (state.pending?.kind === 'associate' || state.phase === 'choose_associate') {
          const overlay = s.purchased.find((c) => {
            const d = sdCardDef(c.cardId);
            return d.bonus && d.bonus !== 'associate';
          });
          if (!overlay) break;
          state = act(
            state,
            pid,
            { type: 'choose_associate', overlayOnCardId: overlay.cardId },
            random,
          );
          continue;
        }
        if (state.phase === 'choose_steal') {
          const opp = state.seats[state.playerOrder.find((id) => id !== pid)!]!;
          const color = (['white', 'blue', 'green', 'red', 'black', 'pearl'] as const).find(
            (c) => opp.tokens[c] > 0,
          );
          if (!color) break;
          state = act(state, pid, { type: 'choose_steal', color }, random);
          continue;
        }
        if (state.phase === 'choose_royal') {
          state = act(
            state,
            pid,
            { type: 'choose_royal', royalId: state.royalsAvailable[0]! },
            random,
          );
          continue;
        }
        if (state.phase === 'choose_take_gem') {
          const cells =
            state.pending?.kind === 'take_gem'
              ? // find any matching
                (() => {
                  for (let r = 0; r < 5; r++)
                    for (let c = 0; c < 5; c++) {
                      const cell = state.board[r]![c];
                      if (!cell || cell === 'gold') continue;
                      if (state.pending!.kind === 'take_gem') {
                        if (state.pending.color == null || cell === state.pending.color)
                          return { row: r, col: c };
                      }
                    }
                  return null;
                })()
              : null;
          if (!cells) break;
          state = act(state, pid, { type: 'choose_board_token', ...cells }, random);
          continue;
        }

        // Optional / mandatory
        if (state.turnStep === 'optional' && state.bag.length > 0 && random() < 0.15) {
          try {
            state = act(state, pid, { type: 'replenish' }, random);
            continue;
          } catch {
            /* ignore */
          }
        }
        if (
          state.turnStep === 'optional' &&
          s.privileges > 0 &&
          !state.privilegesBlockedThisTurn &&
          random() < 0.2
        ) {
          try {
            for (let r = 0; r < 5; r++) {
              for (let c = 0; c < 5; c++) {
                const cell = state.board[r]![c];
                if (cell && cell !== 'gold') {
                  state = act(state, pid, { type: 'use_privilege', row: r, col: c }, random);
                  throw new Error('did');
                }
              }
            }
          } catch (e) {
            if (e instanceof Error && e.message === 'did') continue;
          }
        }

        // Try purchase
        let did = false;
        for (const level of [1, 2, 3] as const) {
          for (let i = 0; i < state.pyramid[level].length; i++) {
            const id = state.pyramid[level][i];
            if (id && sdCanPurchaseCard(s, id)) {
              try {
                state = act(
                  state,
                  pid,
                  { type: 'purchase', source: 'pyramid', level, index: i },
                  random,
                );
                did = true;
                break;
              } catch {
                /* */
              }
            }
          }
          if (did) break;
        }
        if (did) {
          assert.equal(countTokensEverywhere(state), 25, `tokens seed ${seed}`);
          assert.equal(countCardsEverywhere(state), 71, `cards seed ${seed}`);
          continue;
        }

        // Try take 1 token
        try {
          const cells = findLineTakeable(state.board, 1);
          state = act(state, pid, { type: 'take_tokens', cells }, random);
          assert.equal(countTokensEverywhere(state), 25, `tokens seed ${seed}`);
          continue;
        } catch {
          /* */
        }

        // Try reserve
        try {
          let goldCell: { row: number; col: number } | null = null;
          for (let r = 0; r < 5; r++)
            for (let c = 0; c < 5; c++)
              if (state.board[r]![c] === 'gold') goldCell = { row: r, col: c };
          if (goldCell && s.reserved.length < 3) {
            for (const level of [1, 2, 3] as const) {
              const idx = state.pyramid[level].findIndex(Boolean);
              if (idx >= 0) {
                state = act(
                  state,
                  pid,
                  {
                    type: 'reserve',
                    source: 'pyramid',
                    level,
                    index: idx,
                    goldRow: goldCell.row,
                    goldCol: goldCell.col,
                  },
                  random,
                );
                did = true;
                break;
              }
            }
          }
        } catch {
          /* */
        }
        if (did) {
          assert.equal(countCardsEverywhere(state), 71);
          continue;
        }

        // Must replenish
        if (state.bag.length > 0 && state.turnStep === 'optional') {
          try {
            state = act(state, pid, { type: 'replenish' }, random);
            continue;
          } catch {
            break;
          }
        }
        break;
      }
      assert.equal(countTokensEverywhere(state), 25, `final tokens seed ${seed}`);
      assert.equal(countCardsEverywhere(state), 71, `final cards seed ${seed}`);
    }
  });
});

describe('Splendor Duel — awaiting', () => {
  it('getAwaitingPlayerIds tracks current / pending player', () => {
    const state = createSplendorDuelState(mockPlayers(2), seqRandom(61));
    assert.deepEqual(splendorDuelGame.getAwaitingPlayerIds!(state), [state.currentPlayerId]);
    state.phase = 'game_over';
    assert.deepEqual(splendorDuelGame.getAwaitingPlayerIds!(state), []);
  });
});

// silence unused seat type import warning in some TS configs
void (0 as unknown as SdSeat);
void SD_PRIVILEGE_COUNT;
void SD_JEWEL_DEFS;
