import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DRACULA_VS_VAN_HELSING_CALL_MIN_DISCARD,
  DRACULA_VS_VAN_HELSING_MAX_ROUNDS,
  DRACULA_VS_VAN_HELSING_START_HP,
  compareDvhDistrictCards,
  createDvhDeck,
  type DvhAction,
  type DvhCard,
  type DvhColorRanking,
  type DvhPlayerView,
  type DvhState,
  type Player,
} from 'shared';
import { GameActionRejectedError } from '../src/game-action-rejected.js';
import {
  createDvhStateForTest,
  draculaVsVanHelsingGame,
} from '../src/games/dracula-vs-van-helsing/engine.js';

function mockPlayers(): Player[] {
  return [
    {
      id: 'p0',
      name: 'แดรก',
      avatar: { style: 'botttsNeutral', seed: 'p0' },
      connected: true,
    },
    {
      id: 'p1',
      name: 'เฮลซิง',
      avatar: { style: 'botttsNeutral', seed: 'p1' },
      connected: true,
    },
  ];
}

function seqRandom(seed = 1): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s % 10000) / 10000;
  };
}

function act(state: DvhState, playerId: string, action: DvhAction): DvhState {
  return draculaVsVanHelsingGame.onAction(state, playerId, action) as DvhState;
}

function view(state: DvhState, playerId: string): DvhPlayerView {
  return draculaVsVanHelsingGame.getPlayerView!(state, playerId) as DvhPlayerView;
}

function expectReject(fn: () => unknown, messageIncludes?: string) {
  assert.throws(fn, (err: unknown) => {
    assert.ok(err instanceof GameActionRejectedError);
    if (messageIncludes) assert.match(err.message, new RegExp(messageIncludes));
    return true;
  });
}

function card(color: DvhCard['color'], value: DvhCard['value'], revealed = false): DvhCard {
  return { id: `${color}-${value}`, color, value, revealed };
}

function setupManual(draculaId: string, seed = 42): DvhState {
  return createDvhStateForTest(
    mockPlayers(),
    { draculaMode: 'manual', draculaPlayerId: draculaId },
    seqRandom(seed),
  );
}

/** Six face-up discard cards (unique ids) for call/8 thresholds. */
function sixDiscard(): DvhCard[] {
  return [
    card('red', 1, true),
    card('red', 2, true),
    card('yellow', 1, true),
    card('yellow', 2, true),
    card('green', 1, true),
    card('purple', 1, true),
  ];
}

describe('Dracula vs Van Helsing — setup', () => {
  it('deals 5 each, 12 HP, 0 vampires, 22 left in deck, Dracula first', () => {
    const state = setupManual('p0');
    assert.equal(state.draculaId, 'p0');
    assert.equal(state.vanHelsingId, 'p1');
    assert.equal(state.currentPlayerId, 'p0');
    assert.equal(state.draculaHp, DRACULA_VS_VAN_HELSING_START_HP);
    assert.equal(state.round, 1);
    assert.equal(state.deck.length, 22);
    assert.equal(state.discard.length, 0);
    assert.equal(state.seats.p0!.slots.length, 5);
    assert.equal(state.seats.p1!.slots.length, 5);
    assert.ok(state.districts.every((d) => d.vampires === 0));
    const rankingColors = new Set(state.colorRanking);
    assert.equal(rankingColors.size, 4);
  });

  it('manual lobby assigns Dracula', () => {
    const state = setupManual('p1', 7);
    assert.equal(state.draculaId, 'p1');
    assert.equal(state.seats.p1!.role, 'dracula');
    assert.equal(state.seats.p0!.role, 'van_helsing');
  });
});

describe('Dracula vs Van Helsing — hidden info', () => {
  it('never sends opponent unrevealed color/value or deck order', () => {
    const state = setupManual('p0');
    const v0 = view(state, 'p0');
    const v1 = view(state, 'p1');

    for (const slot of v0.seats.find((s) => s.id === 'p1')!.slots) {
      assert.equal(slot.revealed, false);
      assert.ok('hidden' in slot && slot.hidden === true);
      assert.equal('color' in slot, false);
      assert.equal('value' in slot, false);
    }
    for (const slot of v0.seats.find((s) => s.id === 'p0')!.slots) {
      assert.ok('color' in slot);
      assert.ok('value' in slot);
    }
    assert.equal(v0.deckCount, 22);
    assert.equal(v1.revealedDeckTopCard, null);
    // Full state deck must not appear on the view object.
    assert.equal('deck' in v0, false);
  });

  it('uses slot-based ids for opponent hidden cards (no real id/color/value in serialized view)', () => {
    const state = setupManual('p0');
    const realOpponentIds = state.seats.p1!.slots.map((c) => c.id);
    const realOpponentColors = state.seats.p1!.slots.map((c) => c.color);
    const realOpponentValues = state.seats.p1!.slots.map((c) => c.value);
    assert.ok(realOpponentIds.every((id) => /^[a-z]+-\d+$/.test(id)));

    const v0 = view(state, 'p0');
    const oppSlots = v0.seats.find((s) => s.id === 'p1')!.slots;
    for (let i = 0; i < 5; i += 1) {
      const slot = oppSlots[i]!;
      assert.equal(slot.id, `hidden-p1-${i}`);
      assert.ok('hidden' in slot && slot.hidden === true);
      assert.equal(slot.revealed, false);
    }

    const serialized = JSON.stringify(v0);
    for (const id of realOpponentIds) {
      assert.equal(
        serialized.includes(JSON.stringify(id)) || serialized.includes(`"${id}"`),
        false,
        `opponent real id ${id} must not appear in p0 view`,
      );
    }
    // Color/value strings may appear in ranking/discard context — assert they are absent
    // from each hidden slot object specifically (already checked), and that no slot carries them.
    for (const slot of oppSlots) {
      assert.equal('color' in slot, false);
      assert.equal('value' in slot, false);
    }
    void realOpponentColors;
    void realOpponentValues;

    // Own cards keep real ids for animation keys.
    const mySlots = v0.seats.find((s) => s.id === 'p0')!.slots;
    for (let i = 0; i < 5; i += 1) {
      assert.equal(mySlots[i]!.id, state.seats.p0!.slots[i]!.id);
    }
  });

  it('serialized opponent view never contains a face-down drawn card id (incl. motion/log)', () => {
    let state = setupManual('p0');
    // Ensure top of deck is face-down.
    assert.equal(state.deck[0]!.revealed, false);
    const drawnId = state.deck[0]!.id;
    assert.match(drawnId, /^[a-z]+-\d+$/);

    state = act(state, 'p0', { type: 'draw' });
    assert.equal(state.drawnCard?.id, drawnId);
    assert.equal(state.drawnCard?.revealed, false);

    const opponentView = view(state, 'p1');
    assert.equal(opponentView.drawnCard, null);
    assert.equal(opponentView.drawnCardPublic, null);

    const serialized = JSON.stringify(opponentView);
    assert.equal(
      serialized.includes(`"${drawnId}"`),
      false,
      `drawn hidden id ${drawnId} must not appear in opponent view JSON (motion/log included)`,
    );

    // Drawer still sees the real card locally; motion for drawer also omits face-down cardId.
    const drawerView = view(state, 'p0');
    assert.equal(drawerView.drawnCard?.id, drawnId);
    const drawerMotionIds = (drawerView.motion?.moves ?? []).map((m) => m.cardId).filter(Boolean);
    assert.ok(!drawerMotionIds.includes(drawnId));

    // Swap face-down drawn into a non-8 slot — opponent still must not see the drawn id.
    const swapSlot = state.seats.p0!.slots.findIndex((c) => c.value !== 8);
    assert.ok(swapSlot >= 0 && swapSlot <= 4);
    const swappedInId = drawnId;
    state = act(state, 'p0', { type: 'swap_drawn', slot: swapSlot as 0 | 1 | 2 | 3 | 4 });
    assert.equal(state.seats.p0!.slots[swapSlot]!.id, swappedInId);
    const afterSwapOpp = JSON.stringify(view(state, 'p1'));
    // Outgoing discard is public; drawn-into-slot id must stay secret while unrevealed.
    assert.equal(
      afterSwapOpp.includes(`"${swappedInId}"`),
      false,
      `swapped-in hidden id ${swappedInId} must not appear in opponent view after swap_drawn`,
    );
  });

  it('shows revealed opponent cards and keeps them revealed after effect 6 swap', () => {
    let state = setupManual('p0', 11);
    // Force a known reveal + swap path via direct state mutation for unit focus.
    state = structuredClone(state);
    state.seats.p1!.slots[2] = { ...state.seats.p1!.slots[2]!, revealed: true };
    const revealedId = state.seats.p1!.slots[2]!.id;
    const myCard = state.seats.p0!.slots[2]!;

    // Simulate being in effect 6 for p0.
    state.phase = 'effect';
    state.pendingEffect = { kind: 'swap_district' };
    state.pendingEffectPlayerId = 'p0';
    state.currentPlayerId = 'p0';

    state = act(state, 'p0', { type: 'choose_district', district: 2 });
    assert.equal(state.seats.p0!.slots[2]!.id, revealedId);
    assert.equal(state.seats.p0!.slots[2]!.revealed, true);
    assert.equal(state.seats.p1!.slots[2]!.id, myCard.id);
    assert.equal(state.seats.p1!.slots[2]!.revealed, myCard.revealed);

    const v1 = view(state, 'p1');
    const seen = v1.seats.find((s) => s.id === 'p0')!.slots[2]!;
    assert.equal(seen.revealed, true);
    assert.ok('color' in seen);
  });

  it('keeps revealed status when swapping a face-up drawn card into a slot', () => {
    let state = setupManual('p0', 3);
    state = structuredClone(state);
    // Put a revealed card as drawn (effect 2 style).
    state.phase = 'drawn';
    state.currentPlayerId = 'p0';
    state.drawnCard = card('red', 4, true);
    state.discard = sixDiscard();
    // Ensure slot 0 is not an 8 so discard is legal.
    state.seats.p0!.slots[0] = card('purple', 2, false);

    state = act(state, 'p0', { type: 'swap_drawn', slot: 0 });
    assert.equal(state.seats.p0!.slots[0]!.id, 'red-4');
    assert.equal(state.seats.p0!.slots[0]!.revealed, true);

    const v1 = view(state, 'p1');
    const slot = v1.seats.find((s) => s.id === 'p0')!.slots[0]!;
    assert.equal(slot.revealed, true);
    assert.ok('value' in slot && slot.value === 4);
  });
});

describe('Dracula vs Van Helsing — turn rules', () => {
  it('blocks call_end and discarding 8 when discard < 6', () => {
    const state = setupManual('p0', 5);
    assert.ok(state.discard.length < DRACULA_VS_VAN_HELSING_CALL_MIN_DISCARD);
    expectReject(() => act(state, 'p0', { type: 'call_end' }), 'กองทิ้ง');

    const s = structuredClone(state);
    s.phase = 'drawn';
    s.drawnCard = card('red', 8, false);
    expectReject(() => act(s, 'p0', { type: 'discard_drawn' }), 'ทิ้ง 8');
  });

  it('allows discarding 8 when discard already has 6 and ends the round', () => {
    let state = setupManual('p0', 9);
    state = structuredClone(state);
    state.discard = sixDiscard();
    state.phase = 'drawn';
    state.currentPlayerId = 'p0';
    state.drawnCard = card('red', 8, false);
    state = act(state, 'p0', { type: 'discard_drawn' });
    assert.ok(state.phase === 'resolving' || state.phase === 'game_over');
    assert.ok(state.resolution.length >= 1);
  });

  it('effect 5 grants another turn even after opponent called end', () => {
    let state = setupManual('p0', 15);
    state = structuredClone(state);
    state.discard = sixDiscard();
    state.phase = 'turn';
    state.currentPlayerId = 'p0';
    state = act(state, 'p0', { type: 'call_end' });
    assert.equal(state.endCalled, true);
    assert.equal(state.currentPlayerId, 'p1');

    state.phase = 'drawn';
    state.drawnCard = card('yellow', 5, false);
    state = act(state, 'p1', { type: 'discard_drawn' });
    assert.equal(state.phase, 'turn');
    assert.equal(state.currentPlayerId, 'p1');
    assert.equal(state.postCallExtraTurns, true);

    // Non-5 effect ends the chain → round resolves.
    state.phase = 'drawn';
    state.drawnCard = card('yellow', 2, false);
    // Ensure deck nonempty for effect 2.
    if (state.deck.length === 0) state.deck = [card('green', 3, false)];
    state = act(state, 'p1', { type: 'discard_drawn' });
    assert.ok(state.phase === 'resolving' || state.phase === 'game_over');
  });
});

describe('Dracula vs Van Helsing — district comparison & win', () => {
  it('trump beats non-trump; equal non-trump uses colour rank (not BGA bug)', () => {
    const ranking: DvhColorRanking = ['red', 'yellow', 'purple', 'green'];
    const trumpWin = compareDvhDistrictCards(card('red', 1), card('green', 8), ranking);
    assert.equal(trumpWin.winner, 'dracula');

    const valueWin = compareDvhDistrictCards(card('yellow', 7), card('purple', 3), ranking);
    assert.equal(valueWin.winner, 'dracula');

    const colorTie = compareDvhDistrictCards(card('purple', 4), card('green', 4), ranking);
    assert.equal(colorTie.winner, 'dracula'); // purple ranked above green
  });

  it('stops resolution when Dracula hits 0 HP', () => {
    let state = setupManual('p0', 21);
    state = structuredClone(state);
    state.draculaHp = 1;
    state.colorRanking = ['red', 'yellow', 'purple', 'green'];
    // District 0: Van Helsing wins on value.
    state.seats.p0!.slots[0] = card('green', 1, true);
    state.seats.p1!.slots[0] = card('green', 8, true);
    // Would-be later districts shouldn't matter.
    state.seats.p0!.slots[1] = card('yellow', 8, true);
    state.seats.p1!.slots[1] = card('yellow', 1, true);

    state.phase = 'drawn';
    state.currentPlayerId = 'p0';
    state.drawnCard = card('red', 8, false);
    state.discard = sixDiscard();
    state = act(state, 'p0', { type: 'discard_drawn' });

    assert.equal(state.phase, 'game_over');
    assert.deepEqual(state.result?.winners, ['p1']);
    assert.equal(state.resolution.length, 1);
  });

  it('Dracula wins with 4 vampires in one district', () => {
    let state = setupManual('p0', 22);
    state = structuredClone(state);
    state.districts[0] = { vampires: 3 };
    state.colorRanking = ['red', 'yellow', 'purple', 'green'];
    state.seats.p0!.slots[0] = card('red', 2, true); // trump
    state.seats.p1!.slots[0] = card('green', 8, true);

    state.phase = 'drawn';
    state.currentPlayerId = 'p0';
    state.drawnCard = card('yellow', 8, false);
    state.discard = sixDiscard();
    state = act(state, 'p0', { type: 'discard_drawn' });

    assert.equal(state.phase, 'game_over');
    assert.deepEqual(state.result?.winners, ['p0']);
    assert.equal(state.districts[0]!.vampires, 4);
  });

  it('surviving round 5 awards Dracula', () => {
    let state = setupManual('p0', 23);
    state = structuredClone(state);
    state.round = DRACULA_VS_VAN_HELSING_MAX_ROUNDS;
    state.draculaHp = 5;
    state.districts = [
      { vampires: 1 },
      { vampires: 1 },
      { vampires: 1 },
      { vampires: 1 },
      { vampires: 1 },
    ];
    state.colorRanking = ['green', 'red', 'yellow', 'purple'];
    // Alternate winners so neither end condition hits mid-resolution.
    for (let i = 0; i < 5; i += 1) {
      if (i % 2 === 0) {
        state.seats.p0!.slots[i as 0 | 1 | 2 | 3 | 4] = card('red', (i + 1) as 1, true);
        state.seats.p1!.slots[i as 0 | 1 | 2 | 3 | 4] = card('yellow', (i + 2) as 2, true);
      } else {
        state.seats.p0!.slots[i as 0 | 1 | 2 | 3 | 4] = card('yellow', (i + 2) as 2, true);
        state.seats.p1!.slots[i as 0 | 1 | 2 | 3 | 4] = card('red', (i + 1) as 1, true);
      }
    }
    // Fix unique ids — use real unique cards:
    const deck = createDvhDeck();
    state.seats.p0!.slots = [
      { ...deck[0]!, revealed: true },
      { ...deck[1]!, revealed: true },
      { ...deck[2]!, revealed: true },
      { ...deck[3]!, revealed: true },
      { ...deck[4]!, revealed: true },
    ];
    state.seats.p1!.slots = [
      { ...deck[5]!, revealed: true },
      { ...deck[6]!, revealed: true },
      { ...deck[7]!, revealed: true },
      { ...deck[8]!, revealed: true },
      { ...deck[9]!, revealed: true },
    ];
    // Force van helsing to win all by giving VH all trumps with high values — actually
    // just ensure vampires stay < 4 and HP > 0. Easiest: VH never brings HP to 0.
    state.draculaHp = 12;

    state.phase = 'drawn';
    state.currentPlayerId = 'p0';
    state.drawnCard = { ...deck[10]!, value: 8, id: 'force-8', color: 'purple', revealed: false };
    // Patch to real 8:
    state.drawnCard = card('purple', 8, false);
    state.discard = sixDiscard();
    state = act(state, 'p0', { type: 'discard_drawn' });
    assert.equal(state.phase, 'game_over');
    assert.deepEqual(state.result?.winners, ['p0']);
    assert.match(state.result?.reason ?? '', /รอบ 5|อยู่รอด/);
  });
});

describe('Dracula vs Van Helsing — effects 4 & 7', () => {
  it('effect 4 swaps own slots keeping revealed flags', () => {
    let state = setupManual('p0', 30);
    state = structuredClone(state);
    state.seats.p0!.slots[0] = card('red', 1, true);
    state.seats.p0!.slots[3] = card('green', 6, false);
    state.phase = 'effect';
    state.pendingEffect = { kind: 'swap_own', firstSlot: null };
    state.pendingEffectPlayerId = 'p0';
    state.currentPlayerId = 'p0';

    state = act(state, 'p0', { type: 'choose_own_slot', slot: 0 });
    state = act(state, 'p0', { type: 'choose_own_slot', slot: 3 });
    assert.equal(state.seats.p0!.slots[0]!.id, 'green-6');
    assert.equal(state.seats.p0!.slots[0]!.revealed, false);
    assert.equal(state.seats.p0!.slots[3]!.id, 'red-1');
    assert.equal(state.seats.p0!.slots[3]!.revealed, true);
  });

  it('effect 7 swaps trump with another colour and persists ranking', () => {
    let state = setupManual('p0', 31);
    state = structuredClone(state);
    state.colorRanking = ['red', 'yellow', 'purple', 'green'];
    state.phase = 'effect';
    state.pendingEffect = { kind: 'swap_trump' };
    state.pendingEffectPlayerId = 'p0';
    state.currentPlayerId = 'p0';
    state = act(state, 'p0', { type: 'choose_trump_swap', color: 'green' });
    assert.deepEqual(state.colorRanking, ['green', 'yellow', 'purple', 'red']);
  });
});

describe('Dracula vs Van Helsing — random full-game simulation', () => {
  it('plays random legal actions until game over without leaking hidden info', () => {
    let state = createDvhStateForTest(mockPlayers(), { draculaMode: 'random' }, seqRandom(99));
    const rng = seqRandom(100);
    let steps = 0;
    const maxSteps = 2000;

    while (state.phase !== 'game_over' && steps < maxSteps) {
      steps += 1;
      const awaiting = draculaVsVanHelsingGame.getAwaitingPlayerIds?.(state) ?? [
        state.currentPlayerId,
      ];
      assert.ok(awaiting.length > 0);

      for (const pid of awaiting) {
        const v = view(state, pid);
        // Hidden-info invariant every step.
        for (const seat of v.seats) {
          if (seat.id === pid) continue;
          for (const slot of seat.slots) {
            if (!slot.revealed) {
              assert.ok('hidden' in slot);
              assert.equal('color' in slot, false);
            }
          }
        }
        assert.equal('deck' in v, false);

        if (!v.canAct) continue;

        if (v.phase === 'resolving') {
          state = act(state, pid, { type: 'ack_resolution' });
          break;
        }

        if (v.phase === 'turn') {
          const legal: DvhAction[] = [{ type: 'draw' }];
          if (v.canCallEnd) legal.push({ type: 'call_end' });
          const pick = legal[Math.floor(rng() * legal.length)]!;
          state = act(state, pid, pick);
          break;
        }

        if (v.phase === 'drawn' && v.drawnCard) {
          const options: DvhAction[] = [];
          if (v.drawnCard.value !== 8 || v.canDiscardDrawnAsEight) {
            options.push({ type: 'discard_drawn' });
          }
          for (let slot = 0; slot < 5; slot += 1) {
            const idx = slot as 0 | 1 | 2 | 3 | 4;
            const outgoing = state.seats[pid]!.slots[idx]!;
            if (outgoing.value === 8 && state.discard.length < 6) continue;
            options.push({ type: 'swap_drawn', slot: idx });
          }
          assert.ok(options.length > 0, 'must have at least one legal drawn action');
          state = act(state, pid, options[Math.floor(rng() * options.length)]!);
          break;
        }

        if (v.phase === 'effect' && v.pendingEffect) {
          const pe = v.pendingEffect;
          if (pe.kind === 'reveal_own') {
            const slots = state.seats[pid]!.slots.map((c, i) => ({ c, i })).filter(
              (x) => !x.c.revealed,
            );
            const slot = slots[Math.floor(rng() * slots.length)]!.i as 0 | 1 | 2 | 3 | 4;
            state = act(state, pid, { type: 'choose_own_slot', slot });
          } else if (pe.kind === 'reveal_opponent') {
            const oppId = state.playerOrder.find((id) => id !== pid)!;
            const slots = state.seats[oppId]!.slots.map((c, i) => ({ c, i })).filter(
              (x) => !x.c.revealed,
            );
            const slot = slots[Math.floor(rng() * slots.length)]!.i as 0 | 1 | 2 | 3 | 4;
            state = act(state, pid, { type: 'choose_opponent_slot', slot });
          } else if (pe.kind === 'swap_own') {
            if (pe.firstSlot == null) {
              state = act(state, pid, {
                type: 'choose_own_slot',
                slot: Math.floor(rng() * 5) as 0 | 1 | 2 | 3 | 4,
              });
            } else {
              let slot = Math.floor(rng() * 5) as 0 | 1 | 2 | 3 | 4;
              while (slot === pe.firstSlot) slot = Math.floor(rng() * 5) as 0 | 1 | 2 | 3 | 4;
              state = act(state, pid, { type: 'choose_own_slot', slot });
            }
          } else if (pe.kind === 'swap_district') {
            state = act(state, pid, {
              type: 'choose_district',
              district: Math.floor(rng() * 5) as 0 | 1 | 2 | 3 | 4,
            });
          } else if (pe.kind === 'swap_trump') {
            const trump = state.colorRanking[0];
            const choices = state.colorRanking.filter((c) => c !== trump);
            state = act(state, pid, {
              type: 'choose_trump_swap',
              color: choices[Math.floor(rng() * choices.length)]!,
            });
          }
          break;
        }
      }
    }

    assert.equal(state.phase, 'game_over');
    assert.ok(state.result);
    assert.ok(state.result!.winners.length === 1);
    assert.ok(steps < maxSteps);
  });
});
