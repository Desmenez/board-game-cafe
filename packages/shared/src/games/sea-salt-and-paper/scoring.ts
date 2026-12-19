import type {
  SsapCard,
  SsapCardType,
  SsapColor,
  SsapPlayedDuo,
  SsapScoreBreakdown,
} from './types.js';

export type SsapCollectorType = 'shell' | 'octopus' | 'penguin' | 'sailor';

export interface SsapScoringModifiers {
  /** Extra Pepper: shells score 2 each (max 12) */
  shellsDouble?: boolean;
  /** Extra Pepper: octopus scores 1 each (max 5) */
  krakenOctopus?: boolean;
  /** Extra Pepper: mermaids score 0 for colors */
  whirlpoolMermaids?: boolean;
  /** Extra Pepper: shark+shark and swimmer+swimmer are valid duo pairs */
  waterRodeo?: boolean;
  /** Extra Salt available (lobster / jellyfish / crab_basket / starfish / seahorse) */
  extraSalt?: boolean;
}

const SHELL_TABLE = [0, 0, 2, 4, 6, 8, 10] as const;
const OCTOPUS_TABLE = [0, 0, 3, 6, 9, 12] as const;
const PENGUIN_TABLE = [0, 1, 3, 5] as const;
const SAILOR_TABLE = [0, 0, 5] as const;
const SHELL_DOUBLE_TABLE = [0, 2, 4, 6, 8, 10, 12] as const;
const KRAKEN_OCTOPUS_TABLE = [0, 1, 2, 3, 4, 5] as const;

function countType(cards: readonly SsapCard[], type: SsapCardType): number {
  return cards.filter((c) => c.type === type).length;
}

function colorCounts(cards: readonly SsapCard[]): Partial<Record<SsapColor, number>> {
  const counts: Partial<Record<SsapColor, number>> = {};
  for (const c of cards) {
    if (!c.color) continue;
    counts[c.color] = (counts[c.color] ?? 0) + 1;
  }
  return counts;
}

function sortedColorValues(counts: Partial<Record<SsapColor, number>>): number[] {
  return Object.values(counts)
    .filter((n): n is number => typeof n === 'number')
    .sort((a, b) => b - a);
}

/**
 * Optimal duo-pair counts from a multiset of duo-related types.
 * Extra Salt: crab↔lobster, swimmer↔jellyfish.
 * Extra Pepper water rodeo: shark↔shark, swimmer↔swimmer also score.
 */
export function countDuoPairs(
  cards: readonly SsapCard[],
  mods: SsapScoringModifiers = {},
): {
  crabs: number;
  boats: number;
  fish: number;
  sharkSwimmer: number;
  swimmerJellyfish: number;
  lobsterCrab: number;
  sharkShark: number;
  swimmerSwimmer: number;
  total: number;
} {
  const crab = countType(cards, 'crab');
  const boat = countType(cards, 'boat');
  const fish = countType(cards, 'fish');
  const shark = countType(cards, 'shark');
  const swimmer = countType(cards, 'swimmer');
  const jellyfish = mods.extraSalt ? countType(cards, 'jellyfish') : 0;
  const lobster = mods.extraSalt ? countType(cards, 'lobster') : 0;

  const boats = Math.floor(boat / 2);
  const fishes = Math.floor(fish / 2);

  // Maximize crab/lobster pairs: pair lobster with crab first, then crab+crab
  const lobsterCrab = Math.min(lobster, crab);
  const crabsLeft = crab - lobsterCrab;
  const crabs = Math.floor(crabsLeft / 2);

  // Maximize swimmer pairings: jellyfish first, then shark, then swimmer+swimmer
  let swimmersLeft = swimmer;
  const swimmerJellyfish = Math.min(jellyfish, swimmersLeft);
  swimmersLeft -= swimmerJellyfish;

  let sharksLeft = shark;
  const sharkSwimmer = Math.min(sharksLeft, swimmersLeft);
  sharksLeft -= sharkSwimmer;
  swimmersLeft -= sharkSwimmer;

  let sharkShark = 0;
  let swimmerSwimmer = 0;
  if (mods.waterRodeo) {
    sharkShark = Math.floor(sharksLeft / 2);
    swimmerSwimmer = Math.floor(swimmersLeft / 2);
  }

  const total =
    crabs +
    boats +
    fishes +
    sharkSwimmer +
    swimmerJellyfish +
    lobsterCrab +
    sharkShark +
    swimmerSwimmer;

  return {
    crabs,
    boats,
    fish: fishes,
    sharkSwimmer,
    swimmerJellyfish,
    lobsterCrab,
    sharkShark,
    swimmerSwimmer,
    total,
  };
}

function collectorScore(
  type: SsapCollectorType,
  count: number,
  mods: SsapScoringModifiers,
): number {
  const n = Math.max(0, count);
  if (type === 'shell') {
    if (mods.shellsDouble) return SHELL_DOUBLE_TABLE[Math.min(n, 6)] ?? 0;
    return SHELL_TABLE[Math.min(n, 6)] ?? 0;
  }
  if (type === 'octopus') {
    if (mods.krakenOctopus) return KRAKEN_OCTOPUS_TABLE[Math.min(n, 5)] ?? 0;
    return OCTOPUS_TABLE[Math.min(n, 5)] ?? 0;
  }
  if (type === 'penguin') return PENGUIN_TABLE[Math.min(n, 3)] ?? 0;
  return SAILOR_TABLE[Math.min(n, 2)] ?? 0;
}

function maxCollectorCount(type: SsapCollectorType): number {
  if (type === 'shell') return 6;
  if (type === 'octopus') return 5;
  if (type === 'penguin') return 3;
  return 2;
}

/**
 * Assign seahorse as a wild collector to maximize total score
 * (collector tables + multipliers that care about that collector).
 */
export function assignSeahorse(
  cards: readonly SsapCard[],
  mods: SsapScoringModifiers,
): {
  as: SsapCollectorType | null;
  shell: number;
  octopus: number;
  penguin: number;
  sailor: number;
} {
  const shell = countType(cards, 'shell');
  const octopus = countType(cards, 'octopus');
  const penguin = countType(cards, 'penguin');
  const sailor = countType(cards, 'sailor');
  const hasSeahorse = countType(cards, 'seahorse') > 0;
  if (!hasSeahorse || !mods.extraSalt) {
    return { as: null, shell, octopus, penguin, sailor };
  }

  const multipliers = {
    penguinColony: countType(cards, 'penguin_colony'),
    captain: countType(cards, 'captain'),
  };

  const candidates: SsapCollectorType[] = [];
  if (shell >= 1 && shell < maxCollectorCount('shell')) candidates.push('shell');
  if (octopus >= 1 && octopus < maxCollectorCount('octopus')) candidates.push('octopus');
  if (penguin >= 1 && penguin < maxCollectorCount('penguin')) candidates.push('penguin');
  if (sailor >= 1 && sailor < maxCollectorCount('sailor')) candidates.push('sailor');

  if (candidates.length === 0) {
    return { as: null, shell, octopus, penguin, sailor };
  }

  let best: SsapCollectorType | null = null;
  let bestScore = -Infinity;
  for (const as of candidates) {
    const counts = { shell, octopus, penguin, sailor };
    counts[as] += 1;
    const score =
      collectorScore('shell', counts.shell, mods) +
      collectorScore('octopus', counts.octopus, mods) +
      collectorScore('penguin', counts.penguin, mods) +
      collectorScore('sailor', counts.sailor, mods) +
      multipliers.penguinColony * counts.penguin * 2 +
      multipliers.captain * counts.sailor * 3;
    if (score > bestScore) {
      bestScore = score;
      best = as;
    }
  }

  const out = { shell, octopus, penguin, sailor };
  if (best) out[best] += 1;
  return { as: best, ...out };
}

function mermaidPoints(
  mermaidCount: number,
  counts: Partial<Record<SsapColor, number>>,
  mods: SsapScoringModifiers,
): number {
  if (mods.whirlpoolMermaids) return 0;
  const m = Math.min(Math.max(mermaidCount, 0), 3);
  if (m === 0) return 0;
  const sorted = sortedColorValues(counts);
  let sum = 0;
  for (let i = 0; i < m; i += 1) sum += sorted[i] ?? 0;
  return sum;
}

/**
 * Score hand + played cards (and face-up duos). Coral shield shell is excluded by caller.
 * Starfish only scores when played face-up (+2 each).
 */
export function scoreSsapCards(
  handAndPlayed: readonly SsapCard[],
  playedDuos: readonly SsapPlayedDuo[],
  mods: SsapScoringModifiers = {},
): SsapScoreBreakdown {
  const cards = [...handAndPlayed];
  const duo = countDuoPairs(cards, mods);

  const seahorse = assignSeahorse(cards, mods);
  const shellPts = collectorScore('shell', seahorse.shell, mods);
  const octopusPts = collectorScore('octopus', seahorse.octopus, mods);
  const penguinPts = collectorScore('penguin', seahorse.penguin, mods);
  const sailorPts = collectorScore('sailor', seahorse.sailor, mods);
  const collectorPoints = shellPts + octopusPts + penguinPts + sailorPts;

  const boats = countType(cards, 'boat');
  const fish = countType(cards, 'fish');
  const crabs = countType(cards, 'crab');
  const lighthouse = countType(cards, 'lighthouse');
  const shoal = countType(cards, 'shoal_of_fish');
  const colony = countType(cards, 'penguin_colony');
  const captain = countType(cards, 'captain');
  const crabBasket = mods.extraSalt ? countType(cards, 'crab_basket') : 0;

  const multiplierPoints =
    lighthouse * boats +
    shoal * fish +
    colony * seahorse.penguin * 2 +
    captain * seahorse.sailor * 3 +
    crabBasket * crabs;

  const mermaids = countType(cards, 'mermaid');
  const counts = colorCounts(cards);
  const mermaidPts = mermaidPoints(mermaids, counts, mods);

  // Starfish: only played as trio face-up (+2 each). Unplayed in hand = 0.
  let starfishPlayed = 0;
  for (const d of playedDuos) {
    if (d.starfishCard) starfishPlayed += 1;
  }
  const starfishPoints = starfishPlayed * 2;

  const duoPoints = duo.total;
  const cardPoints = duoPoints + collectorPoints + multiplierPoints + mermaidPts + starfishPoints;
  const sorted = sortedColorValues(counts);
  const colorBonus = sorted[0] ?? 0;

  return {
    duoPoints,
    collectorPoints,
    multiplierPoints,
    mermaidPoints: mermaidPts,
    starfishPoints,
    cardPoints,
    colorBonus,
    colorCounts: counts,
    seahorseAs: seahorse.as,
    details: {
      crabs: duo.crabs,
      boats: duo.boats,
      fish: duo.fish,
      sharkSwimmer: duo.sharkSwimmer,
      swimmerJellyfish: duo.swimmerJellyfish,
      lobsterCrab: duo.lobsterCrab,
      sharkShark: duo.sharkShark,
      swimmerSwimmer: duo.swimmerSwimmer,
      shells: seahorse.shell,
      octopuses: seahorse.octopus,
      penguins: seahorse.penguin,
      sailors: seahorse.sailor,
      mermaids,
      starfishPlayed,
    },
  };
}

/** Cards that count for scoring: hand + all played duo cards + starfish (not coral shield). */
export function scoringCardsFromSeat(
  hand: readonly SsapCard[],
  playedDuos: readonly SsapPlayedDuo[],
): SsapCard[] {
  const out = [...hand];
  for (const d of playedDuos) {
    out.push(...d.cards);
    if (d.starfishCard) out.push(d.starfishCard);
  }
  return out;
}

export function hasInstantMermaidWin(
  hand: readonly SsapCard[],
  mods: { threeMermaids?: boolean },
): boolean {
  const n = countType(hand, 'mermaid');
  const need = mods.threeMermaids ? 3 : 4;
  return n >= need;
}

export function endRoundThreshold(mods: { treasureChest?: boolean }): number {
  return mods.treasureChest ? 10 : 7;
}

export function isCollectorType(type: SsapCardType): boolean {
  return (
    type === 'shell' ||
    type === 'octopus' ||
    type === 'penguin' ||
    type === 'sailor' ||
    type === 'seahorse'
  );
}
