import type { SpotsDieValue, SpotsDogDef } from './types.js';

function dog(
  id: string,
  name: string,
  spots: SpotsDieValue[],
  pawprints: 0 | 1 | 2,
): SpotsDogDef {
  return { id, name, spots, pawprints };
}

/**
 * Official Spots dog roster (32 cards).
 * Spot arrays are ordered left-to-right as printed; duplicate faces each take their own die.
 * Max 4 spots / 0–2 pawprints per card.
 */
export const SPOTS_DOGS: readonly SpotsDogDef[] = [
  dog('spots-dog-01', 'Leif, Mudge & Bucky', [1, 2, 2], 1),
  dog('spots-dog-02', 'Bristles', [2, 1], 0),
  dog('spots-dog-03', 'Sundrop & Nori', [2, 3], 0),
  dog('spots-dog-04', 'Goliath', [2, 1, 5], 1),
  dog('spots-dog-05', 'Gumbo', [2, 6, 1], 1),
  dog('spots-dog-06', 'Bongo', [1, 2], 0),
  dog('spots-dog-07', 'Pebble', [1, 4, 5], 1),
  dog('spots-dog-08', 'Wilbur', [1, 6, 3], 1),
  dog('spots-dog-09', 'Eloise', [4, 1], 0),
  dog('spots-dog-10', "Cabbage, Ham & Taters", [4, 1, 4], 1),
  dog('spots-dog-11', 'Honcho', [6, 4, 1], 1),
  dog('spots-dog-12', 'Ursula', [1, 5], 0),
  dog('spots-dog-13', 'Mayor', [6, 1], 0),
  dog('spots-dog-14', 'Burt', [1], 0),
  dog('spots-dog-15', 'Wolfgang', [3, 4, 2], 1),
  dog('spots-dog-16', 'Raya', [2, 5, 3], 1),
  dog('spots-dog-17', 'Doog', [6, 2, 5, 3], 2),
  dog('spots-dog-18', 'Jolene', [4, 2], 0),
  dog('spots-dog-19', 'Rogue', [2, 4, 5], 1),
  dog('spots-dog-20', 'Nutmeg', [2, 6, 4], 1),
  dog('spots-dog-21', 'Xerxes', [5, 2], 0),
  dog('spots-dog-22', 'Rupert', [2, 5, 6], 1),
  dog('spots-dog-23', 'Louise', [2, 6], 0),
  dog('spots-dog-24', "Missy & Ma'am", [3, 2], 0),
  dog('spots-dog-25', 'Mirabelle', [2, 5, 4], 1),
  dog('spots-dog-26', 'Lil Beth', [5, 2], 0),
  dog('spots-dog-27', 'Pierogi, Gyoza & Momo', [6, 5, 3], 1),
  dog('spots-dog-28', 'Handsome', [3, 6], 0),
  dog('spots-dog-29', 'Frankie', [5, 5], 0),
  dog('spots-dog-30', 'Zipper', [6, 4, 5], 1),
  dog('spots-dog-31', 'Bitsy', [4, 5], 0),
  dog('spots-dog-32', 'Gretchen', [5, 6], 0),
];

export const SPOTS_DOG_BY_ID: Readonly<Record<string, SpotsDogDef>> = Object.fromEntries(
  SPOTS_DOGS.map((d) => [d.id, d]),
);

export function getSpotsDog(dogId: string): SpotsDogDef {
  const dogDef = SPOTS_DOG_BY_ID[dogId];
  if (!dogDef) throw new Error(`Unknown Spots dog: ${dogId}`);
  return dogDef;
}
