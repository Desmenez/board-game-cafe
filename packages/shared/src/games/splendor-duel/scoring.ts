import {
  SD_GEM_COLORS,
  SD_VICTORY_COLOR_PRESTIGE,
  SD_VICTORY_CROWNS,
  SD_VICTORY_PRESTIGE,
  sdCardDef,
  type SdGemColor,
} from './catalog.js';
import type { SdPurchasedCard, SdSeat, SdVictoryKind } from './types.js';

/** Effective bonus color for a purchased card (associate → chosen color). */
export function sdEffectiveBonusColor(card: SdPurchasedCard): SdGemColor | null {
  const def = sdCardDef(card.cardId);
  if (def.bonus === 'associate') return card.associateColor;
  if (def.bonus === null) return null;
  return def.bonus;
}

/** Bonus counts by gem color (discounts). Gray cards contribute 0. */
export function sdBonusCounts(seat: SdSeat): Record<SdGemColor, number> {
  const out: Record<SdGemColor, number> = {
    white: 0,
    blue: 0,
    green: 0,
    red: 0,
    black: 0,
  };
  for (const card of seat.purchased) {
    const color = sdEffectiveBonusColor(card);
    if (!color) continue;
    const def = sdCardDef(card.cardId);
    out[color] += def.bonusCount;
  }
  return out;
}

/** True if the seat owns at least one card that grants a gem bonus (Associate prerequisite). */
export function sdHasAnyBonusCard(seat: SdSeat): boolean {
  return seat.purchased.some((c) => sdEffectiveBonusColor(c) != null);
}

/** Cards that can be used as Associate overlay targets (have a gem bonus). */
export function sdAssociateTargets(seat: SdSeat): SdPurchasedCard[] {
  return seat.purchased.filter((c) => {
    const def = sdCardDef(c.cardId);
    return def.bonus !== null && def.bonus !== 'associate';
  });
}

export function sdCardPrestige(card: SdPurchasedCard): number {
  return sdCardDef(card.cardId).points;
}

export function sdTotalPrestige(seat: SdSeat): number {
  let n = 0;
  for (const c of seat.purchased) n += sdCardPrestige(c);
  for (const id of seat.royals) n += sdCardDef(id).points;
  return n;
}

/** Prestige on cards counting toward a gem color (includes associates assigned to it). Gray excluded. */
export function sdColorPrestige(seat: SdSeat): Record<SdGemColor, number> {
  const out: Record<SdGemColor, number> = {
    white: 0,
    blue: 0,
    green: 0,
    red: 0,
    black: 0,
  };
  for (const card of seat.purchased) {
    const color = sdEffectiveBonusColor(card);
    if (!color) continue;
    out[color] += sdCardPrestige(card);
  }
  return out;
}

export function sdMaxColorPrestige(seat: SdSeat): { color: SdGemColor | null; value: number } {
  const by = sdColorPrestige(seat);
  let best: SdGemColor | null = null;
  let value = 0;
  for (const c of SD_GEM_COLORS) {
    if (by[c] > value) {
      value = by[c];
      best = c;
    }
  }
  return { color: best, value };
}

export function sdCheckVictory(seat: SdSeat): SdVictoryKind | null {
  if (seat.crowns >= SD_VICTORY_CROWNS) return 'crowns';
  const total = sdTotalPrestige(seat);
  if (total >= SD_VICTORY_PRESTIGE) return 'prestige';
  const { value } = sdMaxColorPrestige(seat);
  if (value >= SD_VICTORY_COLOR_PRESTIGE) return 'color_prestige';
  return null;
}

/** How many royal cards should be owned given crown count (0, 1, or 2). */
export function sdRoyalSlotsFromCrowns(crowns: number): number {
  if (crowns >= 6) return 2;
  if (crowns >= 3) return 1;
  return 0;
}
