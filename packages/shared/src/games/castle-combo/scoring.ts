import {
  CASTLE_COMBO_SHIELDS,
  castleComboDefById,
  type CastleComboCardDef,
  type CastleComboLocation,
  type CastleComboScoringScroll,
  type CastleComboShield,
} from './catalog.js';
import {
  castleComboBounds,
  normalizeCastleComboCoord,
  type CastleComboCoord,
} from './placement.js';
import type {
  CastleComboPlacedCard,
  CastleComboPlayerScore,
  CastleComboPlayerSeat,
  CastleComboScoreLine,
} from './types.js';

export interface CastleComboScoredCard {
  placed: CastleComboPlacedCard;
  def: CastleComboCardDef | null;
  /** Normalized (0..2, 0..2) when bounds known. */
  col: number;
  row: number;
}

function faceUpCards(cards: readonly CastleComboScoredCard[]): CastleComboScoredCard[] {
  return cards.filter((c) => c.placed.faceUp && c.def);
}

function allShields(cards: readonly CastleComboScoredCard[]): CastleComboShield[] {
  const out: CastleComboShield[] = [];
  for (const c of faceUpCards(cards)) {
    out.push(...c.def!.shields);
  }
  return out;
}

function countShield(cards: readonly CastleComboScoredCard[], shield: CastleComboShield): number {
  return allShields(cards).filter((s) => s === shield).length;
}

function distinctShieldTypes(cards: readonly CastleComboScoredCard[]): number {
  return new Set(allShields(cards)).size;
}

function missingShieldTypes(cards: readonly CastleComboScoredCard[]): number {
  const present = new Set(allShields(cards));
  return CASTLE_COMBO_SHIELDS.filter((s) => !present.has(s)).length;
}

function bannerCount(cards: readonly CastleComboScoredCard[], banner: CastleComboLocation): number {
  return faceUpCards(cards).filter((c) => c.def!.location === banner).length;
}

function cardsInRow(cards: readonly CastleComboScoredCard[], row: number): CastleComboScoredCard[] {
  return cards.filter((c) => c.row === row);
}

function cardsInCol(cards: readonly CastleComboScoredCard[], col: number): CastleComboScoredCard[] {
  return cards.filter((c) => c.col === col);
}

function cardsInCross(
  cards: readonly CastleComboScoredCard[],
  col: number,
  row: number,
): CastleComboScoredCard[] {
  const seen = new Set<string>();
  const out: CastleComboScoredCard[] = [];
  for (const c of cards) {
    if (c.col === col || c.row === row) {
      if (!seen.has(c.placed.instanceId)) {
        seen.add(c.placed.instanceId);
        out.push(c);
      }
    }
  }
  return out;
}

function scopeCards(
  all: readonly CastleComboScoredCard[],
  self: CastleComboScoredCard,
  scope: string | undefined,
): CastleComboScoredCard[] {
  switch (scope) {
    case 'row':
      return cardsInRow(all, self.row);
    case 'column':
      return cardsInCol(all, self.col);
    case 'rowAndColumn':
      return cardsInCross(all, self.col, self.row);
    case 'yourTableau':
    case undefined:
      return [...all];
    default:
      return [...all];
  }
}

/** Non-overlapping set count for a required multiset of shields. */
function countShieldSets(
  shields: readonly CastleComboShield[],
  required: readonly CastleComboShield[],
): number {
  const pool = new Map<CastleComboShield, number>();
  for (const s of shields) pool.set(s, (pool.get(s) ?? 0) + 1);
  let sets = 0;
  while (true) {
    let ok = true;
    for (const need of required) {
      const n = pool.get(need) ?? 0;
      if (n < 1) {
        ok = false;
        break;
      }
    }
    if (!ok) break;
    for (const need of required) {
      pool.set(need, (pool.get(need) ?? 0) - 1);
    }
    sets += 1;
  }
  return sets;
}

/** Non-overlapping sets of `setSize` identical shields. */
function countIdenticalSets(shields: readonly CastleComboShield[], setSize: number): number {
  const pool = new Map<CastleComboShield, number>();
  for (const s of shields) pool.set(s, (pool.get(s) ?? 0) + 1);
  let sets = 0;
  for (const n of pool.values()) {
    sets += Math.floor(n / setSize);
  }
  return sets;
}

function pairOfBanners(cards: readonly CastleComboScoredCard[]): number {
  const castle = bannerCount(cards, 'castle');
  const village = bannerCount(cards, 'village');
  return Math.min(castle, village);
}

function goldInAllPurses(cards: readonly CastleComboScoredCard[]): number {
  return faceUpCards(cards).reduce((sum, c) => sum + c.placed.purseGold, 0);
}

function evaluateScroll(
  scroll: CastleComboScoringScroll,
  self: CastleComboScoredCard,
  all: readonly CastleComboScoredCard[],
  keys: number,
): number {
  if (!self.placed.faceUp || !self.def) return 0;

  const scoped = scopeCards(all, self, scroll.scope);
  const points = scroll.points;

  if (scroll.if) {
    switch (scroll.if) {
      case 'leftmostColumn':
        return self.col === 0 ? points : 0;
      case 'rightmostColumn':
        return self.col === 2 ? points : 0;
      case 'middleColumn':
        return self.col === 1 ? points : 0;
      case 'topRow':
        return self.row === 0 ? points : 0;
      case 'middleRow':
        return self.row === 1 ? points : 0;
      case 'bottomRow':
        return self.row === 2 ? points : 0;
      case 'corner':
        return (self.col === 0 || self.col === 2) && (self.row === 0 || self.row === 2)
          ? points
          : 0;
      case 'centerOfOuterEdgeExcludingCorners': {
        const edgeCenter =
          (self.row === 0 && self.col === 1) ||
          (self.row === 2 && self.col === 1) ||
          (self.col === 0 && self.row === 1) ||
          (self.col === 2 && self.row === 1);
        return edgeCenter ? points : 0;
      }
      case 'shieldMissing': {
        const shield = scroll.shield as CastleComboShield;
        return countShield(all, shield) === 0 ? points : 0;
      }
      case 'atLeastOneFaceDownCard':
        return all.some((c) => !c.placed.faceUp) ? points : 0;
      default:
        return 0;
    }
  }

  switch (scroll.per) {
    case 'shield':
      return points * countShield(scoped, scroll.shield as CastleComboShield);
    case 'differentShieldType':
      return points * distinctShieldTypes(scoped);
    case 'missingShieldType':
      return points * missingShieldTypes(scoped);
    case 'banner':
      return points * bannerCount(scoped, scroll.banner as CastleComboLocation);
    case 'cardWithDiscount':
      return points * faceUpCards(scoped).filter((c) => c.def!.discount != null).length;
    case 'cardWithTwoShields':
      return points * faceUpCards(scoped).filter((c) => c.def!.shields.length === 2).length;
    case 'cardWithExactlyOneShield':
      return points * faceUpCards(scoped).filter((c) => c.def!.shields.length === 1).length;
    case 'cardWithPrintedCost':
      return (
        points * faceUpCards(scoped).filter((c) => c.def!.printedCost === scroll.printedCost).length
      );
    case 'cardWithPrintedCostAtLeast':
      return (
        points *
        faceUpCards(scoped).filter((c) => c.def!.printedCost >= (scroll.printedCost ?? 0)).length
      );
    case 'cardWithPurse':
      return points * faceUpCards(scoped).filter((c) => c.def!.purseCapacity != null).length;
    case 'goldOnThisCard':
      return points * self.placed.purseGold;
    case 'goldInAllPurses':
      return points * goldInAllPurses(scoped);
    case 'keyAtGameEnd':
      return points * keys;
    case 'pairOfBanners':
      return points * pairOfBanners(scoped);
    case 'set': {
      const shields = allShields(scoped);
      if (scroll.identicalShields && scroll.setSize) {
        return points * countIdenticalSets(shields, scroll.setSize);
      }
      if (scroll.shields && Array.isArray(scroll.shields)) {
        return points * countShieldSets(shields, scroll.shields as CastleComboShield[]);
      }
      if (scroll.banner && scroll.count) {
        // e.g. brigand: set of `count` village banners
        const n = bannerCount(scoped, scroll.banner as CastleComboLocation);
        return points * Math.floor(n / scroll.count);
      }
      return 0;
    }
    case 'occupiedSpace':
      return points * all.length;
    case 'emptySpace':
      return points * Math.max(0, 9 - all.length);
    default:
      return 0;
  }
}

export function buildScoredTableau(
  tableau: readonly CastleComboPlacedCard[],
): CastleComboScoredCard[] {
  const bounds = castleComboBounds(tableau.map((c) => ({ x: c.x, y: c.y })));
  return tableau.map((placed) => {
    const norm: CastleComboCoord = bounds
      ? normalizeCastleComboCoord({ x: placed.x, y: placed.y }, bounds)
      : { x: placed.x, y: placed.y };
    let def: CastleComboCardDef | null = null;
    if (placed.faceUp) {
      try {
        def = castleComboDefById(placed.defId);
      } catch {
        def = null;
      }
    }
    return {
      placed,
      def,
      col: norm.x,
      row: norm.y,
    };
  });
}

/**
 * Optimally allocate leftover supply gold onto face-up purses.
 * Prefer highest VP-per-gold purses first (goldOnThisCard rate), then banker-style
 * global purse gold. Returns new tableau + leftover gold.
 */
export function allocateGoldToPurses(seat: CastleComboPlayerSeat): {
  tableau: CastleComboPlacedCard[];
  leftoverGold: number;
} {
  const tableau = seat.tableau.map((c) => ({ ...c }));
  let gold = seat.gold;

  type PurseSlot = { index: number; room: number; rate: number };
  const slots: PurseSlot[] = [];

  for (let i = 0; i < tableau.length; i += 1) {
    const card = tableau[i]!;
    if (!card.faceUp) continue;
    const def = castleComboDefById(card.defId);
    if (def.purseCapacity == null) continue;
    const room = def.purseCapacity - card.purseGold;
    if (room <= 0) continue;
    const rate =
      def.scoringScroll.per === 'goldOnThisCard' ? (def.scoringScroll.points as number) : 1;
    slots.push({ index: i, room, rate });
  }

  slots.sort((a, b) => b.rate - a.rate || a.index - b.index);

  for (const slot of slots) {
    if (gold <= 0) break;
    const put = Math.min(slot.room, gold);
    tableau[slot.index]!.purseGold += put;
    gold -= put;
  }

  return { tableau, leftoverGold: gold };
}

export function scoreCastleComboSeat(seat: CastleComboPlayerSeat): CastleComboPlayerScore {
  const { tableau, leftoverGold } = allocateGoldToPurses(seat);
  const scored = buildScoredTableau(tableau);
  const lines: CastleComboScoreLine[] = [];
  let scrollPoints = 0;

  for (const card of scored) {
    if (!card.placed.faceUp || !card.def) continue;
    const pts = evaluateScroll(card.def.scoringScroll, card, scored, seat.keys);
    if (pts !== 0) {
      lines.push({
        defId: card.def.id,
        nameTh: card.def.nameTh,
        points: pts,
        detail: JSON.stringify(card.def.scoringScroll),
      });
      scrollPoints += pts;
    }
  }

  const keyPoints = seat.keys; // +1 VP per key
  return {
    playerId: seat.id,
    name: seat.name,
    scrollPoints,
    keyPoints,
    total: scrollPoints + keyPoints,
    leftoverGold,
    lines,
  };
}

export function rankCastleComboWinners(scores: readonly CastleComboPlayerScore[]): string[] {
  if (scores.length === 0) return [];
  const best = Math.max(...scores.map((s) => s.total));
  const top = scores.filter((s) => s.total === best);
  if (top.length === 1) return [top[0]!.playerId];
  const bestGold = Math.max(...top.map((s) => s.leftoverGold));
  const tied = top.filter((s) => s.leftoverGold === bestGold);
  return tied.map((s) => s.playerId);
}
