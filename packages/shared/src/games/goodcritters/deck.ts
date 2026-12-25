import type { GoodCrittersCritterId } from './assets.js';
import { GOODCRITTERS_CRITTERS } from './assets.js';

export const GOODCRITTERS_MIN_PLAYERS = 4;
export const GOODCRITTERS_MAX_PLAYERS = 8;

export const GOODCRITTERS_LOOT_TYPES = [
  'cash',
  'gems',
  'jewelry',
  'paintings',
  'sculptures',
] as const;
export type GoodCrittersLootType = (typeof GOODCRITTERS_LOOT_TYPES)[number];

export const GOODCRITTERS_LOOT_VALUES = [2000, 3000, 4000, 5000] as const;
export type GoodCrittersLootValue = (typeof GOODCRITTERS_LOOT_VALUES)[number];

/** Copies of each (type × value) in the base loot deck. */
export const GOODCRITTERS_LOOT_COPIES = 7;
export const GOODCRITTERS_LOOT_CARD_COUNT =
  GOODCRITTERS_LOOT_TYPES.length * GOODCRITTERS_LOOT_VALUES.length * GOODCRITTERS_LOOT_COPIES; // 140
export const GOODCRITTERS_STARTING_STASH_TOTAL = 14000;
export const GOODCRITTERS_PAYOFF_VALUE = 1000;
export const GOODCRITTERS_PAYOFF_CARDS_PER_PLAYER = 5;
export const GOODCRITTERS_PAYOFF_TOKENS_PER_PLAYER = 2;
export const GOODCRITTERS_MAX_CONSECUTIVE_BOSS_ROUNDS = 3;

export type GoodCrittersActionKind = 'vote_yes' | 'vote_no' | 'skim' | 'rob' | 'guard';

export const GOODCRITTERS_ACTION_KINDS: readonly GoodCrittersActionKind[] = [
  'vote_yes',
  'vote_no',
  'skim',
  'rob',
  'guard',
] as const;

export type GoodCrittersCardKind = 'loot' | 'fuzz' | 'payoff';

export interface GoodCrittersLootCard {
  id: string;
  kind: 'loot';
  lootType: GoodCrittersLootType;
  value: GoodCrittersLootValue;
}

export interface GoodCrittersFuzzCard {
  id: string;
  kind: 'fuzz';
}

export interface GoodCrittersPayoffCard {
  id: string;
  kind: 'payoff';
  value: typeof GOODCRITTERS_PAYOFF_VALUE;
}

export type GoodCrittersPileCard = GoodCrittersLootCard | GoodCrittersFuzzCard;
export type GoodCrittersStashCard = GoodCrittersLootCard;
export type GoodCrittersAnyCard =
  | GoodCrittersLootCard
  | GoodCrittersFuzzCard
  | GoodCrittersPayoffCard;

/** Official Fuzz placement: split remaining loot into P parts; shuffle Fuzz into part K (1-indexed from top). */
export const GOODCRITTERS_FUZZ_TABLE: Record<
  number,
  { remainingLoot: number; parts: number; fuzzPart: number }
> = {
  4: { remainingLoot: 124, parts: 6, fuzzPart: 4 },
  5: { remainingLoot: 120, parts: 7, fuzzPart: 5 },
  6: { remainingLoot: 116, parts: 5, fuzzPart: 4 },
  7: { remainingLoot: 112, parts: 7, fuzzPart: 6 },
  8: { remainingLoot: 108, parts: 5, fuzzPart: 5 },
};

export function createFullLootDeck(idPrefix = 'loot'): GoodCrittersLootCard[] {
  const cards: GoodCrittersLootCard[] = [];
  for (const lootType of GOODCRITTERS_LOOT_TYPES) {
    for (const value of GOODCRITTERS_LOOT_VALUES) {
      for (let copy = 0; copy < GOODCRITTERS_LOOT_COPIES; copy += 1) {
        cards.push({
          id: `${idPrefix}-${lootType}-${value}-${copy + 1}`,
          kind: 'loot',
          lootType,
          value,
        });
      }
    }
  }
  if (cards.length !== GOODCRITTERS_LOOT_CARD_COUNT) {
    throw new Error(`Expected ${GOODCRITTERS_LOOT_CARD_COUNT} loot cards, got ${cards.length}`);
  }
  return cards;
}

export function createFuzzCard(id = 'fuzz-1'): GoodCrittersFuzzCard {
  return { id, kind: 'fuzz' };
}

export function createPayoffCards(playerId: string): GoodCrittersPayoffCard[] {
  return Array.from({ length: GOODCRITTERS_PAYOFF_CARDS_PER_PLAYER }, (_, i) => ({
    id: `payoff-${playerId}-${i + 1}`,
    kind: 'payoff' as const,
    value: GOODCRITTERS_PAYOFF_VALUE,
  }));
}

export function lootValueTotal(cards: readonly GoodCrittersStashCard[]): number {
  return cards.reduce((sum, c) => sum + c.value, 0);
}

export function scoreSeatTotal(
  stash: readonly GoodCrittersStashCard[],
  payoffCount: number,
): number {
  return lootValueTotal(stash) + payoffCount * GOODCRITTERS_PAYOFF_VALUE;
}

/** Fisher–Yates with injectable RNG (mutates array). */
export function shuffleGoodCritters<T>(items: T[], random: () => number = Math.random): T[] {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const tmp = items[i]!;
    items[i] = items[j]!;
    items[j] = tmp;
  }
  return items;
}

/**
 * Build loot pile: shuffle remaining loot, split into P parts (top→bottom = 1..P),
 * insert The Fuzz! randomly into part K, restack 1..P.
 */
export function buildLootPileWithFuzz(
  remainingLoot: GoodCrittersLootCard[],
  playerCount: number,
  random: () => number = Math.random,
): GoodCrittersPileCard[] {
  const cfg = GOODCRITTERS_FUZZ_TABLE[playerCount];
  if (!cfg) throw new Error(`Unsupported player count for Fuzz table: ${playerCount}`);
  if (remainingLoot.length !== cfg.remainingLoot) {
    throw new Error(
      `Expected ${cfg.remainingLoot} remaining loot for ${playerCount}p, got ${remainingLoot.length}`,
    );
  }

  const shuffled = shuffleGoodCritters([...remainingLoot], random);
  const { parts: P, fuzzPart: K } = cfg;

  // Split into P roughly equal parts from top (index 0) = part 1.
  const partSizes: number[] = [];
  const base = Math.floor(shuffled.length / P);
  let rem = shuffled.length % P;
  for (let i = 0; i < P; i += 1) {
    const extra = rem > 0 ? 1 : 0;
    if (rem > 0) rem -= 1;
    partSizes.push(base + extra);
  }

  const parts: GoodCrittersPileCard[][] = [];
  let offset = 0;
  for (let i = 0; i < P; i += 1) {
    const size = partSizes[i]!;
    parts.push(shuffled.slice(offset, offset + size));
    offset += size;
  }

  const fuzz = createFuzzCard();
  const target = parts[K - 1]!;
  const insertAt = Math.floor(random() * (target.length + 1));
  target.splice(insertAt, 0, fuzz);

  return parts.flat();
}

/** Deal starting stash: one of each value, random types from the full deck (mutates deck). */
export function dealStartingStash(
  deck: GoodCrittersLootCard[],
  random: () => number = Math.random,
): GoodCrittersLootCard[] {
  const stash: GoodCrittersLootCard[] = [];
  for (const value of GOODCRITTERS_LOOT_VALUES) {
    const idxs = deck.map((c, i) => (c.value === value ? i : -1)).filter((i) => i >= 0);
    if (idxs.length === 0) throw new Error(`No loot of value ${value} left for starting stash`);
    const pick = idxs[Math.floor(random() * idxs.length)]!;
    stash.push(deck.splice(pick, 1)[0]!);
  }
  return stash;
}

export function assignCritters(
  playerCount: number,
  random: () => number = Math.random,
): GoodCrittersCritterId[] {
  const pool = shuffleGoodCritters([...GOODCRITTERS_CRITTERS], random);
  return pool.slice(0, playerCount);
}

export function nextClockwiseId(order: readonly string[], currentId: string): string {
  const i = order.indexOf(currentId);
  if (i < 0) throw new Error(`Player ${currentId} not in order`);
  return order[(i + 1) % order.length]!;
}

export function clockwiseFrom(order: readonly string[], startId: string): string[] {
  const i = order.indexOf(startId);
  if (i < 0) throw new Error(`Player ${startId} not in order`);
  return [...order.slice(i), ...order.slice(0, i)];
}
