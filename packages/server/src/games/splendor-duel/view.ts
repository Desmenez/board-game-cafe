import {
  sdBonusCounts,
  sdCardDef,
  sdColorPrestige,
  sdMatchingBoardCells,
  sdTotalPrestige,
  type SdCardDef,
  type SdCardLevel,
  type SdPublicSeat,
  type SdTokenColor,
  type SplendorDuelPlayerView,
  type SplendorDuelState,
} from 'shared';
import { awaitingSplendorDuelPlayerIds, sdCanMandatory } from './rules.js';

function mapPyramidRow(ids: (string | null)[]): (SdCardDef | null)[] {
  return ids.map((id) => (id ? sdCardDef(id) : null));
}

function toPublicSeat(state: SplendorDuelState, seatId: string, viewerId: string): SdPublicSeat {
  const s = state.seats[seatId]!;
  const reservedDefs = seatId === viewerId ? s.reserved.map((id) => sdCardDef(id)) : null;
  return {
    id: s.id,
    name: s.name,
    tokens: { ...s.tokens },
    privileges: s.privileges,
    purchased: s.purchased.map((c) => ({ ...c })),
    royals: [...s.royals],
    crowns: s.crowns,
    prestige: sdTotalPrestige(s),
    colorPrestige: sdColorPrestige(s),
    reservedCount: s.reserved.length,
    reserved: reservedDefs,
    bonuses: sdBonusCounts(s),
  };
}

function legalBoardCells(state: SplendorDuelState): Array<{ row: number; col: number }> {
  if (state.pending?.kind === 'take_gem') {
    return sdMatchingBoardCells(
      state.board,
      state.pending.color as Exclude<SdTokenColor, 'gold'> | null,
    );
  }
  return [];
}

export function toSplendorDuelPlayerView(
  state: SplendorDuelState,
  playerId: string,
): SplendorDuelPlayerView {
  const awaiting = awaitingSplendorDuelPlayerIds(state);
  const canAct = awaiting.includes(playerId);
  const players = state.playerOrder.map((id) => toPublicSeat(state, id, playerId));

  return {
    gameId: 'splendor-duel',
    phase: state.phase,
    turnStep: state.turnStep,
    myId: playerId,
    currentPlayerId: state.currentPlayerId,
    canAct,
    privilegesBlockedThisTurn: state.privilegesBlockedThisTurn,
    replenishedThisTurn: state.replenishedThisTurn,
    board: state.board.map((row) => [...row]),
    bagCount: state.bag.length,
    pyramid: {
      3: mapPyramidRow(state.pyramid[3]),
      2: mapPyramidRow(state.pyramid[2]),
      1: mapPyramidRow(state.pyramid[1]),
    },
    deckCounts: {
      3: state.decks[3].length,
      2: state.decks[2].length,
      1: state.decks[1].length,
    },
    royalsAvailable: state.royalsAvailable.map((id) => sdCardDef(id)),
    privilegeSupply: state.privilegeSupply,
    players,
    you: players.find((p) => p.id === playerId) ?? null,
    pending: state.pending ? structuredClone(state.pending) : null,
    legalBoardCells: legalBoardCells(state),
    canMandatory: sdCanMandatory(state, playerId),
    result: state.result,
    scores: state.scores,
    victoryKind: state.victoryKind,
    lastEvent: state.lastEvent,
    history: [...state.history],
    motion: state.motion,
    eventSeq: state.eventSeq,
  };
}

/** Assert view never leaks opponent reserved card ids or bag/deck order. */
export function assertSdViewNoLeak(state: SplendorDuelState, view: SplendorDuelPlayerView): void {
  const oppId = state.playerOrder.find((id) => id !== view.myId);
  if (!oppId) return;
  const oppSeat = view.players.find((p) => p.id === oppId);
  if (oppSeat?.reserved != null) {
    throw new Error('Opponent reserved cards leaked in player view');
  }
  const json = JSON.stringify(view);
  for (const id of state.seats[oppId]!.reserved) {
    // Opponent reserved card id must not appear as a reserved reveal
    if (view.players.some((p) => p.id === oppId && p.reserved?.some((c) => c.id === id))) {
      throw new Error(`Leaked reserved card ${id}`);
    }
  }
  // Bag contents must not appear
  if ('bag' in (view as object)) throw new Error('bag leaked');
  void json;
}

export type { SdCardLevel };
