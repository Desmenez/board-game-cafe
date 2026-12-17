import { getSwdCard } from './cards.js';
import { getSwdProgress } from './progress.js';
import { getSwdWonder } from './wonders.js';
import type {
  SwdCardColor,
  SwdCostBreakdown,
  SwdPlayerPublic,
  SwdResource,
  SwdResources,
  SwdScienceSymbol,
  SwdScoreBreakdown,
} from './types.js';

export const SWD_RESOURCES: readonly SwdResource[] = [
  'wood',
  'clay',
  'stone',
  'glass',
  'papyrus',
] as const;

export function swdShuffle<T>(items: T[], random: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

export function playerBuildings(player: SwdPlayerPublic) {
  return player.buildings.map((id) => getSwdCard(id));
}

export function playerHasChain(player: SwdPlayerPublic, chain: string): boolean {
  return playerBuildings(player).some((c) => c.providesChain === chain);
}

export function playerTradeFixed(player: SwdPlayerPublic): Set<SwdResource> {
  const set = new Set<SwdResource>();
  for (const card of playerBuildings(player)) {
    for (const effect of card.effects) {
      if (effect.kind === 'trade') {
        for (const r of effect.resources) set.add(r);
      }
    }
  }
  return set;
}

/** Brown + grey production only (for trade pricing). */
export function opponentTradeProduction(opponent: SwdPlayerPublic): SwdResources {
  const out: SwdResources = {};
  for (const card of playerBuildings(opponent)) {
    if (card.color !== 'brown' && card.color !== 'grey') continue;
    if (!card.produces) continue;
    for (const [r, n] of Object.entries(card.produces) as [SwdResource, number][]) {
      out[r] = (out[r] ?? 0) + n;
    }
  }
  return out;
}

export function playerFixedProduction(player: SwdPlayerPublic): SwdResources {
  const out: SwdResources = {};
  for (const card of playerBuildings(player)) {
    if (!card.produces) continue;
    for (const [r, n] of Object.entries(card.produces) as [SwdResource, number][]) {
      out[r] = (out[r] ?? 0) + n;
    }
  }
  return out;
}

export function playerWildProducers(player: SwdPlayerPublic): SwdResource[][] {
  const wilds: SwdResource[][] = [];
  for (const card of playerBuildings(player)) {
    if (card.produceOneOf && card.produceOneOf.length > 0) {
      wilds.push([...card.produceOneOf]);
    }
  }
  for (const w of player.wonders) {
    if (!w.built) continue;
    const def = getSwdWonder(w.wonderId);
    for (const effect of def.effects) {
      if (effect.kind === 'produce_one_of') wilds.push([...effect.resources]);
    }
  }
  return wilds;
}

export function unitTradePrice(
  resource: SwdResource,
  buyer: SwdPlayerPublic,
  seller: SwdPlayerPublic,
): number {
  if (playerTradeFixed(buyer).has(resource)) return 1;
  const opp = opponentTradeProduction(seller);
  return 2 + (opp[resource] ?? 0);
}

export function playerHasProgress(player: SwdPlayerPublic, id: string): boolean {
  return player.progress.includes(id);
}

function applyResourceDiscount(
  needed: SwdResources,
  discountUnits: number,
  expensiveFirst: SwdResource[],
): SwdResources {
  const next = { ...needed };
  let left = discountUnits;
  for (const r of expensiveFirst) {
    if (left <= 0) break;
    const have = next[r] ?? 0;
    if (have <= 0) continue;
    const take = Math.min(have, left);
    next[r] = have - take;
    left -= take;
  }
  return next;
}

/**
 * Allocate wild producers to the most expensive remaining needs.
 * Mutates a copy of `needed`.
 */
function applyWilds(
  needed: SwdResources,
  wilds: SwdResource[][],
  priceOf: (r: SwdResource) => number,
): SwdResources {
  const next = { ...needed };
  const remainingWilds = [...wilds];
  while (remainingWilds.length > 0) {
    const types = SWD_RESOURCES.filter((r) => (next[r] ?? 0) > 0).sort(
      (a, b) => priceOf(b) - priceOf(a),
    );
    if (types.length === 0) break;
    let used = false;
    for (const need of types) {
      const idx = remainingWilds.findIndex((w) => w.includes(need));
      if (idx < 0) continue;
      remainingWilds.splice(idx, 1);
      next[need] = (next[need] ?? 0) - 1;
      used = true;
      break;
    }
    if (!used) break;
  }
  return next;
}

export function computeBuildCost(
  cardId: string,
  buyer: SwdPlayerPublic,
  opponent: SwdPlayerPublic,
  opts?: { free?: boolean },
): SwdCostBreakdown {
  const card = getSwdCard(cardId);
  const chained = Boolean(card.requiresChain && playerHasChain(buyer, card.requiresChain));
  if (chained || opts?.free) {
    return {
      coinCost: 0,
      tradeCost: 0,
      total: 0,
      chained: chained && !opts?.free,
      tradeByResource: {},
      economyToOpponent: 0,
    };
  }

  let needed: SwdResources = { ...card.resourceCost };
  const fixed = playerFixedProduction(buyer);
  for (const r of SWD_RESOURCES) {
    needed[r] = Math.max(0, (needed[r] ?? 0) - (fixed[r] ?? 0));
  }

  const priceOf = (r: SwdResource) => unitTradePrice(r, buyer, opponent);
  // Apply wilds before Masonry so the discount is not wasted on wild-covered resources.
  needed = applyWilds(needed, playerWildProducers(buyer), priceOf);
  const order = [...SWD_RESOURCES].sort((a, b) => priceOf(b) - priceOf(a));
  if (playerHasProgress(buyer, 'masonry') && card.color === 'blue') {
    needed = applyResourceDiscount(needed, 2, order);
  }

  const tradeByResource: SwdCostBreakdown['tradeByResource'] = {};
  let tradeCost = 0;
  for (const r of SWD_RESOURCES) {
    const units = needed[r] ?? 0;
    if (units <= 0) continue;
    const unitPrice = priceOf(r);
    const subtotal = units * unitPrice;
    tradeByResource[r] = { units, unitPrice, subtotal };
    tradeCost += subtotal;
  }

  const coinCost = card.coinCost;
  const economyToOpponent = playerHasProgress(opponent, 'economy') ? tradeCost : 0;

  return {
    coinCost,
    tradeCost,
    total: coinCost + tradeCost,
    chained: false,
    tradeByResource,
    economyToOpponent,
  };
}

export function computeWonderCost(
  wonderId: string,
  buyer: SwdPlayerPublic,
  opponent: SwdPlayerPublic,
): SwdCostBreakdown {
  const wonder = getSwdWonder(wonderId);
  let needed: SwdResources = { ...wonder.resourceCost };
  const fixed = playerFixedProduction(buyer);
  for (const r of SWD_RESOURCES) {
    needed[r] = Math.max(0, (needed[r] ?? 0) - (fixed[r] ?? 0));
  }
  const priceOf = (r: SwdResource) => unitTradePrice(r, buyer, opponent);
  // Apply wilds before Architecture so the discount is not wasted on wild-covered resources.
  needed = applyWilds(needed, playerWildProducers(buyer), priceOf);
  const order = [...SWD_RESOURCES].sort((a, b) => priceOf(b) - priceOf(a));
  if (playerHasProgress(buyer, 'architecture')) {
    needed = applyResourceDiscount(needed, 2, order);
  }

  const tradeByResource: SwdCostBreakdown['tradeByResource'] = {};
  let tradeCost = 0;
  for (const r of SWD_RESOURCES) {
    const units = needed[r] ?? 0;
    if (units <= 0) continue;
    const unitPrice = priceOf(r);
    const subtotal = units * unitPrice;
    tradeByResource[r] = { units, unitPrice, subtotal };
    tradeCost += subtotal;
  }
  return {
    coinCost: 0,
    tradeCost,
    total: tradeCost,
    chained: false,
    tradeByResource,
    economyToOpponent: playerHasProgress(opponent, 'economy') ? tradeCost : 0,
  };
}

export function discardCoinValue(player: SwdPlayerPublic): number {
  const yellows = playerBuildings(player).filter((c) => c.color === 'yellow').length;
  return 2 + yellows;
}

export function collectScienceSymbols(player: SwdPlayerPublic): SwdScienceSymbol[] {
  const symbols: SwdScienceSymbol[] = [];
  for (const card of playerBuildings(player)) {
    if (card.science) symbols.push(card.science);
  }
  if (playerHasProgress(player, 'law')) symbols.push('law');
  return symbols;
}

export function distinctScienceCount(player: SwdPlayerPublic): number {
  return new Set(collectScienceSymbols(player)).size;
}

export function sciencePairJustCompleted(
  player: SwdPlayerPublic,
  symbol: Exclude<SwdScienceSymbol, 'law'>,
): boolean {
  return collectScienceSymbols(player).filter((s) => s === symbol).length === 2;
}

export function countColor(player: SwdPlayerPublic, color: SwdCardColor): number {
  return playerBuildings(player).filter((c) => c.color === color).length;
}

export function countBrownGrey(player: SwdPlayerPublic): number {
  return countColor(player, 'brown') + countColor(player, 'grey');
}

export function builtWonderCount(player: SwdPlayerPublic): number {
  return player.wonders.filter((w) => w.built).length;
}

function bestCityMetric(
  a: SwdPlayerPublic,
  b: SwdPlayerPublic,
  metric: (p: SwdPlayerPublic) => number,
): number {
  return Math.max(metric(a), metric(b));
}

export function militaryVpFromPawn(conflictPawn: number, playerIndex: number): number {
  const toward = playerIndex === 0 ? -conflictPawn : conflictPawn;
  if (toward >= 6) return 10;
  if (toward >= 3) return 5;
  if (toward >= 1) return 2;
  return 0;
}

export function scorePlayer(
  player: SwdPlayerPublic,
  opponent: SwdPlayerPublic,
  conflictPawn: number,
  playerIndex: number,
): SwdScoreBreakdown {
  const buildings = playerBuildings(player);
  let blue = 0;
  let green = 0;
  let yellow = 0;
  let purple = 0;

  for (const card of buildings) {
    if (card.color === 'blue') blue += card.vp;
    else if (card.color === 'green') green += card.vp;
    else if (card.color === 'yellow') yellow += card.vp;
  }

  for (const card of buildings.filter((c) => c.color === 'purple')) {
    for (const effect of card.effects) {
      if (effect.kind !== 'vp_per_best_city') continue;
      if (effect.color === 'yellow') {
        purple += effect.amount * bestCityMetric(player, opponent, (p) => countColor(p, 'yellow'));
      } else if (effect.color === 'blue') {
        purple += effect.amount * bestCityMetric(player, opponent, (p) => countColor(p, 'blue'));
      } else if (effect.color === 'green') {
        purple += effect.amount * bestCityMetric(player, opponent, (p) => countColor(p, 'green'));
      } else if (effect.color === 'red') {
        purple += effect.amount * bestCityMetric(player, opponent, (p) => countColor(p, 'red'));
      } else if (effect.color === 'brown_grey') {
        purple += effect.amount * bestCityMetric(player, opponent, countBrownGrey);
      } else if (effect.color === 'wonder') {
        purple += effect.amount * bestCityMetric(player, opponent, builtWonderCount);
      } else if (effect.color === 'coins3') {
        purple += effect.amount * bestCityMetric(player, opponent, (p) => Math.floor(p.coins / 3));
      }
    }
  }

  let wonders = 0;
  for (const w of player.wonders) {
    if (!w.built) continue;
    wonders += getSwdWonder(w.wonderId).vp;
  }

  let progress = 0;
  for (const id of player.progress) {
    const token = getSwdProgress(id);
    for (const effect of token.effects) {
      if (effect.kind === 'vp') progress += effect.amount;
      if (effect.kind === 'mathematics') {
        progress += 3 * player.progress.length;
      }
    }
  }

  const military = militaryVpFromPawn(conflictPawn, playerIndex);
  const coins = Math.floor(player.coins / 3);
  const total = blue + green + yellow + purple + wonders + progress + military + coins;

  return {
    playerId: player.id,
    playerName: player.name,
    blue,
    green,
    yellow,
    purple,
    wonders,
    progress,
    military,
    coins,
    total,
    blueCardPoints: blue,
  };
}
