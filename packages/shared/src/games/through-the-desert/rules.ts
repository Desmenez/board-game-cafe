import { ttdHex, ttdIsInPlay, ttdNeighbors, TTD_HEXES } from './board.js';
import {
  TTD_AREA_POINTS_PER_EMPTY_HEX,
  TTD_CAMEL_COLOURS,
  TTD_LARGEST_CARAVAN_SOLE,
  TTD_LARGEST_CARAVAN_TIE,
  TTD_OASIS_POINTS,
  type TtdBoardSide,
  type TtdCamelColour,
  type TtdEnclosure,
  type TtdHexState,
  type TtdPlayerSeat,
  type TtdScoreBreakdown,
  type TtdState,
} from './types.js';

export function ttdCaravanSize(
  hexes: readonly TtdHexState[],
  playerId: string,
  colour: TtdCamelColour,
): number {
  return hexes.reduce(
    (n, hex) =>
      hex.piece && hex.piece.playerId === playerId && hex.piece.colour === colour ? n + 1 : n,
    0,
  );
}

export function ttdAllCaravanSizes(
  hexes: readonly TtdHexState[],
  playerId: string,
): Record<TtdCamelColour, number> {
  const sizes = Object.fromEntries(TTD_CAMEL_COLOURS.map((c) => [c, 0])) as Record<
    TtdCamelColour,
    number
  >;
  for (const hex of hexes) {
    if (hex.piece?.playerId === playerId) sizes[hex.piece.colour] += 1;
  }
  return sizes;
}

function isEmptyForFlood(hex: TtdHexState): boolean {
  return hex.piece == null && !hex.enclosed;
}

function sideOf(state: TtdState): TtdBoardSide {
  return state.boardSide;
}

function inPlayOpts(state: TtdState) {
  return { smallMap: state.smallMap, side: state.boardSide } as const;
}

/**
 * Mountain, missing hex, or (when smallMap) shaded-zone cell — enclosure border.
 * Out-of-play cells never enter the flood region.
 */
function isBlockingBorder(state: TtdState, hexId: number): boolean {
  const side = sideOf(state);
  const meta = ttdHex(side, hexId);
  if (!meta) return true;
  return !ttdIsInPlay(meta, inPlayOpts(state));
}

export function ttdLegalLeaderHexIds(state: TtdState): number[] {
  const side = sideOf(state);
  const opts = inPlayOpts(state);
  const leaderHexIds = new Set(state.hexes.filter((h) => h.piece?.isLeader).map((h) => h.id));
  const oasisHexIds = new Set(state.hexes.filter((h) => h.hasOasis).map((h) => h.id));

  return state.hexes
    .filter((hex) => {
      const meta = ttdHex(side, hex.id);
      if (!meta || !ttdIsInPlay(meta, opts)) return false;
      if (hex.piece) return false;
      if (hex.hasOasis) return false;
      if (hex.waterToken != null) return false;
      if (hex.enclosed) return false;
      // Not adjacent to oasis palm or any leader
      for (const n of ttdNeighbors(side, hex.id)) {
        if (!ttdIsInPlay(n, opts) && n.terrain !== 'mountain') continue;
        if (oasisHexIds.has(n.id)) return false;
        if (leaderHexIds.has(n.id)) return false;
      }
      return true;
    })
    .map((h) => h.id);
}

export function ttdLegalLeaderColours(state: TtdState, playerId: string): TtdCamelColour[] {
  const seat = state.players[playerId];
  if (!seat) return [];
  const placed = new Set(
    state.hexes
      .filter((h) => h.piece?.playerId === playerId && h.piece.isLeader)
      .map((h) => h.piece!.colour),
  );
  const remaining = seat.colours.filter((c) => !placed.has(c));
  const isFirstLeader = placed.size === 0;
  if (!isFirstLeader) return remaining;

  const takenFirst = new Set(
    Object.entries(state.firstLeaderColours)
      .filter(([id]) => id !== playerId)
      .map(([, colour]) => colour),
  );
  const unique = remaining.filter((c) => !takenFirst.has(c));
  // If every remaining colour is already used as someone's first, allow any remaining.
  return unique.length > 0 ? unique : remaining;
}

export function ttdLegalCamelHexIds(
  state: TtdState,
  playerId: string,
  colour: TtdCamelColour,
): number[] {
  const side = sideOf(state);
  const opts = inPlayOpts(state);
  const seat = state.players[playerId];
  if (!seat?.colours.includes(colour)) return [];
  if ((state.supply[colour] ?? 0) <= 0) return [];

  const mine = new Set(
    state.hexes
      .filter((h) => h.piece?.playerId === playerId && h.piece.colour === colour)
      .map((h) => h.id),
  );
  if (mine.size === 0) return [];

  const enemySame = new Set(
    state.hexes
      .filter((h) => h.piece != null && h.piece.playerId !== playerId && h.piece.colour === colour)
      .map((h) => h.id),
  );

  const candidates = new Set<number>();
  for (const id of mine) {
    for (const n of ttdNeighbors(side, id)) {
      if (!ttdIsInPlay(n, opts)) continue;
      candidates.add(n.id);
    }
  }

  return [...candidates].filter((id) => {
    const hex = state.hexes[id];
    const meta = ttdHex(side, id);
    if (!hex || !meta || !ttdIsInPlay(meta, opts)) return false;
    if (hex.piece) return false;
    if (hex.hasOasis) return false;
    if (hex.enclosed) return false;
    // Must not be adjacent to another player's same-colour caravan
    for (const n of ttdNeighbors(side, id)) {
      if (enemySame.has(n.id)) return false;
    }
    return true;
  });
}

export function ttdPlayerHasAnyLegalCamel(state: TtdState, playerId: string): boolean {
  const seat = state.players[playerId];
  if (!seat) return false;
  return seat.colours.some((c) => ttdLegalCamelHexIds(state, playerId, c).length > 0);
}

/**
 * Flood-fill empty regions adjacent to the just-placed camel and claim any that
 * are fully bounded by this one caravan (+ mountains / board edge).
 */
export function ttdDetectEnclosures(
  state: TtdState,
  playerId: string,
  colour: TtdCamelColour,
  fromHexId: number,
): TtdEnclosure[] {
  const side = sideOf(state);
  const opts = inPlayOpts(state);
  const visited = new Set<number>();
  const found: TtdEnclosure[] = [];

  for (const n of ttdNeighbors(side, fromHexId)) {
    if (!ttdIsInPlay(n, opts)) continue;
    const start = state.hexes[n.id];
    if (!start || !isEmptyForFlood(start)) continue;
    if (visited.has(n.id)) continue;

    const region: number[] = [];
    const queue = [n.id];
    visited.add(n.id);
    let valid = true;

    while (queue.length > 0) {
      const cur = queue.shift()!;
      region.push(cur);
      for (const nb of ttdNeighbors(side, cur)) {
        if (isBlockingBorder(state, nb.id)) continue;
        const cell = state.hexes[nb.id];
        if (!cell) continue;
        if (cell.piece) {
          if (cell.piece.playerId !== playerId || cell.piece.colour !== colour) {
            valid = false;
          }
          continue;
        }
        if (cell.enclosed) continue;
        if (visited.has(nb.id)) continue;
        visited.add(nb.id);
        queue.push(nb.id);
      }
    }

    if (!valid || region.length === 0) continue;

    // Region must actually touch this caravan (at least one neighbour is ours).
    const touchesCaravan = region.some((id) =>
      ttdNeighbors(side, id).some((nb) => {
        const cell = state.hexes[nb.id];
        return cell?.piece?.playerId === playerId && cell.piece.colour === colour;
      }),
    );
    if (!touchesCaravan) continue;

    const scoringHexCount = region.filter((id) => {
      const cell = state.hexes[id]!;
      return !cell.hasOasis;
    }).length;

    found.push({
      id: `enc-${playerId}-${colour}-${region[0]}-${state.enclosures.length + found.length}`,
      ownerId: playerId,
      colour,
      hexIds: region,
      scoringHexCount,
    });
  }

  return found;
}

export function ttdAdjacentOasisIds(
  side: TtdBoardSide,
  hexId: number,
  hexes: readonly TtdHexState[],
): number[] {
  return ttdNeighbors(side, hexId)
    .filter((n) => hexes[n.id]?.hasOasis)
    .map((n) => n.id);
}

export function ttdAreaPointsForPlayer(state: TtdState, playerId: string): number {
  return state.enclosures
    .filter((e) => e.ownerId === playerId)
    .reduce((sum, e) => sum + e.scoringHexCount * TTD_AREA_POINTS_PER_EMPTY_HEX, 0);
}

export function ttdComputeScoreBreakdown(state: TtdState): TtdScoreBreakdown[] {
  const sizesByPlayer = state.playerOrder.map((id) => ({
    id,
    sizes: ttdAllCaravanSizes(state.hexes, id),
  }));

  const caravanBonuses = Object.fromEntries(
    state.playerOrder.map((id) => [
      id,
      Object.fromEntries(TTD_CAMEL_COLOURS.map((c) => [c, 0])) as Record<TtdCamelColour, number>,
    ]),
  ) as Record<string, Record<TtdCamelColour, number>>;

  for (const colour of TTD_CAMEL_COLOURS) {
    let best = 0;
    for (const row of sizesByPlayer) {
      best = Math.max(best, row.sizes[colour]);
    }
    if (best <= 0) continue;
    const tied = sizesByPlayer.filter((row) => row.sizes[colour] === best);
    const award = tied.length === 1 ? TTD_LARGEST_CARAVAN_SOLE : TTD_LARGEST_CARAVAN_TIE;
    for (const row of tied) {
      caravanBonuses[row.id]![colour] = award;
    }
  }

  return state.playerOrder.map((id) => {
    const seat = state.players[id]!;
    const water = seat.waterTokens.reduce((a, b) => a + b, 0);
    const oasis = seat.oasisPoints;
    const area = ttdAreaPointsForPlayer(state, id);
    const bonuses = caravanBonuses[id]!;
    const largestCaravan = TTD_CAMEL_COLOURS.reduce((s, c) => s + bonuses[c], 0);
    return {
      playerId: id,
      name: seat.name,
      water,
      oasis,
      area,
      largestCaravan,
      total: water + oasis + area + largestCaravan,
      caravanSizes: ttdAllCaravanSizes(state.hexes, id),
      caravanBonuses: bonuses,
    };
  });
}

export function ttdWinnersFromBreakdown(breakdown: TtdScoreBreakdown[]): {
  winners: string[];
  reason: string;
} {
  if (breakdown.length === 0) return { winners: [], reason: 'ไม่มีผู้เล่น' };
  const best = Math.max(...breakdown.map((b) => b.total));
  const tied = breakdown.filter((b) => b.total === best);
  if (tied.length > 1) {
    return {
      winners: tied.map((b) => b.playerId),
      reason: `เสมอที่ ${best} แต้ม`,
    };
  }
  const win = tied[0]!;
  return {
    winners: [win.playerId],
    reason: `${win.name} ชนะด้วย ${win.total} แต้ม`,
  };
}

export function ttdLeadersRemaining(seat: TtdPlayerSeat, hexes: readonly TtdHexState[]): number {
  const placed = hexes.filter((h) => h.piece?.playerId === seat.id && h.piece.isLeader).length;
  return seat.colours.length - placed;
}

export { TTD_HEXES, TTD_OASIS_POINTS };
