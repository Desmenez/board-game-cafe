import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CASTLE_COMBO_FACE_DOWN_GOLD,
  CASTLE_COMBO_FACE_DOWN_KEYS,
  CASTLE_COMBO_STARTING_GOLD,
  CASTLE_COMBO_STARTING_KEYS,
  CASTLE_COMBO_TURNS_PER_PLAYER,
  isValidCastleComboPlacement,
  rankCastleComboWinners,
  validCastleComboPlacements,
  type CastleComboAction,
  type CastleComboPlayerView,
  type CastleComboState,
  type Player,
} from 'shared';
import { GameActionRejectedError } from '../src/game-action-rejected.js';
import { castleComboGame } from '../src/games/castle-combo/engine.js';

function mockPlayers(n: number): Player[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `p${i + 1}`,
    name: `ผู้เล่น ${i + 1}`,
    avatar: { style: 'botttsNeutral' as const, seed: `p${i + 1}` },
    connected: true,
  }));
}

function act(
  state: CastleComboState,
  playerId: string,
  action: CastleComboAction,
): CastleComboState {
  return castleComboGame.onAction(state, playerId, action) as CastleComboState;
}

function view(state: CastleComboState, playerId: string): CastleComboPlayerView {
  return castleComboGame.getPlayerView!(state, playerId) as CastleComboPlayerView;
}

describe('Castle Combo rules — QA edge cases', () => {
  it('1. accepts only 2–5 players', () => {
    assert.doesNotThrow(() => castleComboGame.setup(mockPlayers(2)));
    assert.doesNotThrow(() => castleComboGame.setup(mockPlayers(5)));
    assert.throws(() => castleComboGame.setup(mockPlayers(1)), GameActionRejectedError);
    assert.throws(() => castleComboGame.setup(mockPlayers(6)), GameActionRejectedError);
  });

  it('3. setup: messenger at village, 15 gold, 2 keys, 3+3 display', () => {
    const state = castleComboGame.setup(mockPlayers(3)) as CastleComboState;
    assert.equal(state.messengerAt, 'village');
    assert.equal(state.castleDisplay.length, 3);
    assert.equal(state.villageDisplay.length, 3);
    assert.equal(state.castleDeck.length, 36);
    assert.equal(state.villageDeck.length, 36);
    for (const p of state.players) {
      assert.equal(p.gold, CASTLE_COMBO_STARTING_GOLD);
      assert.equal(p.keys, CASTLE_COMBO_STARTING_KEYS);
      assert.equal(p.tableau.length, 0);
      assert.equal(p.turnsCompleted, 0);
    }
  });

  it('4. max 1 key per turn (cannot move AND refresh)', () => {
    const state = castleComboGame.setup(mockPlayers(2)) as CastleComboState;
    const pid = state.players[state.currentPlayerIndex]!.id;
    const afterMove = act(state, pid, { type: 'spend_key', mode: 'move_messenger' });
    assert.equal(afterMove.keySpentThisTurn, true);
    assert.equal(afterMove.messengerAt, 'castle');
    assert.equal(afterMove.players.find((p) => p.id === pid)!.keys, CASTLE_COMBO_STARTING_KEYS - 1);
    assert.throws(
      () => act(afterMove, pid, { type: 'spend_key', mode: 'refresh_display' }),
      GameActionRejectedError,
    );
  });

  it('6. face-down purchase always legal: +6 gold +2 keys, no ability', () => {
    const state = castleComboGame.setup(mockPlayers(2)) as CastleComboState;
    const pid = state.players[state.currentPlayerIndex]!.id;
    const before = state.players.find((p) => p.id === pid)!;
    const next = act(state, pid, {
      type: 'recruit',
      displayIndex: 0,
      faceUp: false,
      x: 0,
      y: 0,
    });
    const seat = next.players.find((p) => p.id === pid)!;
    assert.equal(seat.gold, before.gold + CASTLE_COMBO_FACE_DOWN_GOLD);
    assert.equal(seat.keys, before.keys + CASTLE_COMBO_FACE_DOWN_KEYS);
    assert.equal(seat.tableau.length, 1);
    assert.equal(seat.tableau[0]!.faceUp, false);
    assert.equal(seat.turnsCompleted, 1);
  });

  it('7. dynamic 3×3 placement: orthogonal + bounding box', () => {
    assert.deepEqual(validCastleComboPlacements([]), [{ x: 0, y: 0 }]);
    assert.equal(isValidCastleComboPlacement([{ x: 0, y: 0 }], { x: 1, y: 0 }), true);
    assert.equal(isValidCastleComboPlacement([{ x: 0, y: 0 }], { x: 1, y: 1 }), false);
    const line = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 0 },
    ];
    assert.equal(isValidCastleComboPlacement(line, { x: 3, y: 0 }), false);
    assert.equal(isValidCastleComboPlacement(line, { x: 1, y: 1 }), true);
  });

  it('5. discounts apply from face-up tableau and floor cost at 0', () => {
    const state = castleComboGame.setup(mockPlayers(2)) as CastleComboState;
    const cur = state.players[state.currentPlayerIndex]!;
    cur.tableau.push({
      instanceId: 'discount#1',
      defId: 'castle-alchemist',
      faceUp: true,
      x: 0,
      y: 0,
      purseGold: 0,
    });
    cur.gold = 0;
    const loc = state.messengerAt;
    const display = loc === 'castle' ? state.castleDisplay : state.villageDisplay;
    display[0] = 'castle-banker';
    assert.throws(
      () => act(state, cur.id, { type: 'recruit', displayIndex: 0, faceUp: true, x: 1, y: 0 }),
      GameActionRejectedError,
    );
    cur.gold = 6; // banker 7 - alchemist any-1 = 6
    const after = act(state, cur.id, {
      type: 'recruit',
      displayIndex: 0,
      faceUp: true,
      x: 1,
      y: 0,
    });
    const afterSeat = after.players.find((p) => p.id === cur.id)!;
    assert.equal(afterSeat.gold, 0);
  });

  it('anti-leak getPlayerView hides decks and face-down faces', () => {
    const state = castleComboGame.setup(mockPlayers(2)) as CastleComboState;
    const p1 = state.players[0]!.id;
    const p2 = state.players[1]!.id;
    const cur = state.players[state.currentPlayerIndex]!.id;
    const next = act(state, cur, { type: 'recruit', displayIndex: 0, faceUp: false, x: 0, y: 0 });
    const viewP1 = view(next, p1);
    const viewP2 = view(next, p2);
    assert.equal('castleDeck' in viewP1, false);
    assert.equal(typeof viewP1.castleDeckCount, 'number');
    for (const v of [viewP1, viewP2]) {
      for (const seat of v.players) {
        for (const card of seat.tableau) {
          if (!card.faceUp) {
            assert.equal(card.defId, null);
            assert.equal(card.def, null);
          }
        }
      }
    }
  });

  it('getAwaitingPlayerIds tracks the active player', () => {
    const state = castleComboGame.setup(mockPlayers(3)) as CastleComboState;
    const awaiting = castleComboGame.getAwaitingPlayerIds!(state);
    assert.deepEqual(awaiting, [state.players[state.currentPlayerIndex]!.id]);
  });

  it('9 turns per player constant', () => {
    assert.equal(CASTLE_COMBO_TURNS_PER_PLAYER, 9);
  });

  it('12. shared victory when VP and leftover gold tie', () => {
    const winners = rankCastleComboWinners([
      {
        playerId: 'a',
        name: 'A',
        scrollPoints: 10,
        keyPoints: 0,
        total: 10,
        leftoverGold: 3,
        lines: [],
      },
      {
        playerId: 'b',
        name: 'B',
        scrollPoints: 10,
        keyPoints: 0,
        total: 10,
        leftoverGold: 3,
        lines: [],
      },
    ]);
    assert.deepEqual(winners.sort(), ['a', 'b']);
  });
});
