import type { SpotsDieValue, SpotsDogDef } from './types.js';

/**
 * PLACEHOLDER dog roster — Spots has no public official text list of the 32 cards.
 * Spot patterns and pawprints are invented for playtesting and must be replaced
 * with real card data later. Keep `id` values stable when swapping art/names.
 */
function dog(
  id: string,
  name: string,
  spots: SpotsDieValue[],
  pawprints: 0 | 1 | 2,
): SpotsDogDef {
  return { id, name, spots, pawprints, placeholder: true };
}

/** All 32 placeholder dogs. */
export const SPOTS_DOGS: readonly SpotsDogDef[] = [
  // 1-spot cards
  dog('spots-dog-01', 'Pip (placeholder)', [1], 0),
  dog('spots-dog-02', 'Dot (placeholder)', [2], 0),
  dog('spots-dog-03', 'Bean (placeholder)', [3], 1),
  dog('spots-dog-04', 'Miso (placeholder)', [4], 0),
  dog('spots-dog-05', 'Nori (placeholder)', [5], 1),
  dog('spots-dog-06', 'Biscuit (placeholder)', [6], 0),

  // 2-spot cards
  dog('spots-dog-07', 'Maple (placeholder)', [1, 2], 0),
  dog('spots-dog-08', 'Cocoa (placeholder)', [1, 3], 1),
  dog('spots-dog-09', 'Pepper (placeholder)', [2, 4], 0),
  dog('spots-dog-10', 'Olive (placeholder)', [2, 5], 2),
  dog('spots-dog-11', 'Sunny (placeholder)', [3, 3], 0),
  dog('spots-dog-12', 'Clover (placeholder)', [3, 6], 1),
  dog('spots-dog-13', 'Mochi (placeholder)', [4, 5], 0),
  dog('spots-dog-14', 'Waffle (placeholder)', [4, 6], 1),
  dog('spots-dog-15', 'Pebble (placeholder)', [5, 6], 0),
  dog('spots-dog-16', 'Butter (placeholder)', [1, 6], 2),

  // 3-spot cards
  dog('spots-dog-17', 'Scout (placeholder)', [1, 2, 3], 0),
  dog('spots-dog-18', 'River (placeholder)', [1, 2, 4], 1),
  dog('spots-dog-19', 'Hazel (placeholder)', [1, 3, 5], 0),
  dog('spots-dog-20', 'Rusty (placeholder)', [2, 3, 4], 1),
  dog('spots-dog-21', 'Daisy (placeholder)', [2, 4, 6], 0),
  dog('spots-dog-22', 'Bandit (placeholder)', [3, 4, 5], 2),
  dog('spots-dog-23', 'Cookie (placeholder)', [3, 5, 6], 0),
  dog('spots-dog-24', 'Shadow (placeholder)', [1, 4, 6], 1),
  dog('spots-dog-25', 'Pumpkin (placeholder)', [2, 2, 5], 0),
  dog('spots-dog-26', 'Lucky (placeholder)', [4, 4, 5], 1),

  // Larger cards (4–5 spots) — a couple of harder dogs
  dog('spots-dog-27', 'Comet (placeholder)', [1, 2, 3, 4], 0),
  dog('spots-dog-28', 'Storm (placeholder)', [2, 3, 4, 5], 1),
  dog('spots-dog-29', 'Galaxy (placeholder)', [1, 3, 5, 6], 2),
  dog('spots-dog-30', 'Titan (placeholder)', [1, 2, 3, 4, 5], 0),
  dog('spots-dog-31', 'Nova (placeholder)', [2, 3, 4, 5, 6], 1),
  dog('spots-dog-32', 'Legend (placeholder)', [1, 2, 4, 5, 6], 2),
];

export const SPOTS_DOG_BY_ID: Readonly<Record<string, SpotsDogDef>> = Object.fromEntries(
  SPOTS_DOGS.map((d) => [d.id, d]),
);

export function getSpotsDog(dogId: string): SpotsDogDef {
  const dogDef = SPOTS_DOG_BY_ID[dogId];
  if (!dogDef) throw new Error(`Unknown Spots dog: ${dogId}`);
  return dogDef;
}
