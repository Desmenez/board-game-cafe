import {
  SD_GEM_COLORS,
  sdCardDef,
  sdEmptyCost,
  type SdCost,
  type SdGemColor,
  type SdTokenColor,
} from './catalog.js';
import { sdBonusCounts, sdHasAnyBonusCard } from './scoring.js';
import type { SdSeat } from './types.js';

export type SdPayment = Record<SdTokenColor, number>;

export function sdEmptyPayment(): SdPayment {
  return { white: 0, blue: 0, green: 0, red: 0, black: 0, pearl: 0, gold: 0 };
}

/** Remaining cost after applying permanent bonuses (floored at 0). No pearl bonuses. */
export function sdEffectiveCost(cardId: string, seat: SdSeat): SdCost {
  const def = sdCardDef(cardId);
  const bonuses = sdBonusCounts(seat);
  const cost = sdEmptyCost();
  for (const c of SD_GEM_COLORS) {
    cost[c] = Math.max(0, def.cost[c] - bonuses[c]);
  }
  cost.pearl = def.cost.pearl;
  return cost;
}

export function sdCanAffordWith(
  cost: SdCost,
  tokens: Readonly<Record<SdTokenColor, number>>,
  payment?: Partial<Record<SdTokenColor, number>>,
): { ok: boolean; payment: SdPayment } {
  if (payment) {
    const pay = sdEmptyPayment();
    for (const k of Object.keys(pay) as SdTokenColor[]) {
      pay[k] = Math.max(0, Math.floor(payment[k] ?? 0));
      if (pay[k] > (tokens[k] ?? 0)) return { ok: false, payment: pay };
    }
    // Validate payment covers cost with gold as wild
    const need = { ...cost };
    for (const c of SD_GEM_COLORS) {
      const use = Math.min(need[c], pay[c]);
      need[c] -= use;
    }
    const pearlUse = Math.min(need.pearl, pay.pearl);
    need.pearl -= pearlUse;
    const remaining = need.white + need.blue + need.green + need.red + need.black + need.pearl;
    if (remaining > pay.gold) return { ok: false, payment: pay };
    // No overpay beyond covering (allow exact gold for remaining only — extra gold rejected)
    const goldNeeded = remaining;
    if (pay.gold !== goldNeeded) {
      // Allow paying more colored tokens than needed? No — must be exact for each color
      // Re-check: colored/pearl must not exceed needed (no dumping via purchase)
    }
    for (const c of SD_GEM_COLORS) {
      if (pay[c] > cost[c]) return { ok: false, payment: pay };
    }
    if (pay.pearl > cost.pearl) return { ok: false, payment: pay };
    // Gold must equal remaining shortfall
    let shortfall = 0;
    for (const c of SD_GEM_COLORS) shortfall += cost[c] - pay[c];
    shortfall += cost.pearl - pay.pearl;
    if (pay.gold !== shortfall) return { ok: false, payment: pay };
    return { ok: true, payment: pay };
  }

  // Default: spend colored/pearl first, minimize gold
  const pay = sdEmptyPayment();
  let goldNeeded = 0;
  for (const c of SD_GEM_COLORS) {
    const have = tokens[c] ?? 0;
    const use = Math.min(cost[c], have);
    pay[c] = use;
    goldNeeded += cost[c] - use;
  }
  {
    const have = tokens.pearl ?? 0;
    const use = Math.min(cost.pearl, have);
    pay.pearl = use;
    goldNeeded += cost.pearl - use;
  }
  if (goldNeeded > (tokens.gold ?? 0)) return { ok: false, payment: pay };
  pay.gold = goldNeeded;
  return { ok: true, payment: pay };
}

export function sdCanPurchaseCard(seat: SdSeat, cardId: string): boolean {
  const def = sdCardDef(cardId);
  if (def.bonus === 'associate' && !sdHasAnyBonusCard(seat)) return false;
  const cost = sdEffectiveCost(cardId, seat);
  return sdCanAffordWith(cost, seat.tokens).ok;
}

export function sdPaymentCovers(
  seat: SdSeat,
  cardId: string,
  payment?: Partial<Record<SdTokenColor, number>>,
): SdPayment | null {
  const cost = sdEffectiveCost(cardId, seat);
  const { ok, payment: pay } = sdCanAffordWith(cost, seat.tokens, payment);
  return ok ? pay : null;
}

/** Gem colors the opponent can be stolen from (no gold). */
export function sdStealableColors(opponent: SdSeat): Array<Exclude<SdTokenColor, 'gold'>> {
  const out: Array<Exclude<SdTokenColor, 'gold'>> = [];
  for (const c of [...SD_GEM_COLORS, 'pearl'] as const) {
    if ((opponent.tokens[c] ?? 0) > 0) out.push(c);
  }
  return out;
}

export type { SdGemColor };
