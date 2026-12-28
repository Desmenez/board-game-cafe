import type { SolstisPending, SolstisPlayerView, SolstisPublicSeat, SolstisState } from 'shared';
import { getSolstisAwaitingPlayerIds, validRainbowPositions } from './rules.js';

function filterPendingForViewer(
  pending: SolstisPending | null,
  viewerId: string,
): SolstisPending | null {
  if (!pending) return null;
  // Drawn spirits during choose are visible only to the choosing player.
  if (pending.kind === 'spirit_choose' && pending.playerId !== viewerId) {
    return {
      kind: 'spirit_choose',
      playerId: pending.playerId,
      drawn: [], // hide identities
      openSquareKeys: pending.openSquareKeys,
    };
  }
  if (pending.kind === 'capture' && pending.playerId !== viewerId) {
    // Played / second-chance tile identity is public once revealed.
    return pending;
  }
  return pending;
}

export function toSolstisPlayerView(state: SolstisState, playerId: string): SolstisPlayerView {
  const currentPlayerId = state.playerOrder[state.currentPlayerIndex]!;
  const awaiting = new Set(getSolstisAwaitingPlayerIds(state));
  const mySeat = state.seats[playerId];

  const seats: SolstisPublicSeat[] = state.playerOrder.map((id) => {
    const s = state.seats[id]!;
    return {
      id: s.id,
      name: s.name,
      handCount: s.hand.length,
      panorama: { ...s.panorama },
      placedSpirits: [...s.placedSpirits],
      consumedSquares: { ...s.consumedSquares },
      asideRainbows: s.asideRainbows,
      isCurrent: id === currentPlayerId,
    };
  });

  let validRainbow: SolstisPlayerView['validRainbowPositions'] = [];
  let validSpiritSquares: string[] = [];
  if (state.pending?.kind === 'place_rainbow' && state.pending.playerId === playerId && mySeat) {
    validRainbow = validRainbowPositions(mySeat);
  }
  if (
    (state.pending?.kind === 'place_spirit' || state.pending?.kind === 'spirit_encounter') &&
    state.pending.playerId === playerId
  ) {
    validSpiritSquares =
      state.pending.kind === 'place_spirit' || state.pending.kind === 'spirit_encounter'
        ? [...state.pending.openSquareKeys]
        : [];
  }

  return {
    gameId: 'solstis',
    phase: state.phase,
    myId: playerId,
    options: state.options,
    playerOrder: [...state.playerOrder],
    currentPlayerId,
    seats,
    you: mySeat
      ? {
          id: mySeat.id,
          hand: [...mySeat.hand],
          panorama: { ...mySeat.panorama },
          placedSpirits: [...mySeat.placedSpirits],
          asideRainbows: mySeat.asideRainbows,
        }
      : null,
    display: state.display.map((d) => ({
      faceUp: d.faceUp,
      hasFaceDown: d.faceDown !== null,
    })),
    landDrawCount: state.landDrawPile.length,
    rainbowSupply: state.rainbowSupply,
    spiritDrawCount: state.spiritDrawPile.length,
    spiritFaceUp: [...state.spiritFaceUp],
    evilHolderId: state.evilHolderId,
    evilCoveredSpiritId: state.evilCoveredSpiritId,
    pending: filterPendingForViewer(state.pending, playerId),
    canAct: awaiting.has(playerId),
    validRainbowPositions: validRainbow,
    validSpiritSquares,
    scores: state.scores,
    winners: [...state.winners],
    result: state.result,
    lastEvent: state.lastEvent,
    eventSeq: state.eventSeq,
    motion: state.motion,
    history: [...state.history],
    marmotExtraTurn: state.marmotExtraTurn,
    deerDrawBonus: state.deerDrawBonus,
  };
}

export function awaitingSolstisPlayerIds(state: SolstisState): string[] {
  return getSolstisAwaitingPlayerIds(state);
}
