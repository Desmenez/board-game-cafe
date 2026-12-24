import type { CarcassonneEdgeKind, CarcassonneRotation, CarcassonneTileLetter } from './tiles.js';
import {
  assertCarcassonneTileTotals,
  CARCASSONNE_TILE_BY_LETTER,
  rotateCarcassonneEdges,
} from './tiles.js';

export interface CarcassonneTileArtDef {
  letter: CarcassonneTileLetter;
  /**
   * CW quarter-turns applied to the canonical type edges that produce
   * the edges as drawn in the uploaded image (NESW).
   */
  artBaseRotation: CarcassonneRotation;
  /** NESW edge kinds as drawn in the image (integrity / docs). */
  imgEdges: [CarcassonneEdgeKind, CarcassonneEdgeKind, CarcassonneEdgeKind, CarcassonneEdgeKind];
}

/**
 * Per-image art catalog (72 unique faces).
 * `city-curve-a` art matches letter K (CFRR); `city-curve-b` matches J (CRRF).
 */
export const CARCASSONNE_TILE_ART = {
  'city-adjacent-connected-01': { letter: 'P', artBaseRotation: 0, imgEdges: ['C', 'F', 'F', 'C'] },
  'city-adjacent-connected-02': { letter: 'P', artBaseRotation: 0, imgEdges: ['C', 'F', 'F', 'C'] },
  'city-adjacent-connected-03': { letter: 'P', artBaseRotation: 0, imgEdges: ['C', 'F', 'F', 'C'] },
  'city-adjacent-connected-shield-01': {
    letter: 'O',
    artBaseRotation: 0,
    imgEdges: ['C', 'F', 'F', 'C'],
  },
  'city-adjacent-connected-shield-02': {
    letter: 'O',
    artBaseRotation: 0,
    imgEdges: ['C', 'F', 'F', 'C'],
  },
  'city-adjacent-separate-01': { letter: 'I', artBaseRotation: 3, imgEdges: ['C', 'F', 'F', 'C'] },
  'city-adjacent-separate-02': { letter: 'I', artBaseRotation: 3, imgEdges: ['C', 'F', 'F', 'C'] },
  'city-corner-curve-01': { letter: 'N', artBaseRotation: 0, imgEdges: ['C', 'R', 'R', 'C'] },
  'city-corner-curve-02': { letter: 'N', artBaseRotation: 0, imgEdges: ['C', 'R', 'R', 'C'] },
  'city-corner-curve-03': { letter: 'N', artBaseRotation: 0, imgEdges: ['C', 'R', 'R', 'C'] },
  'city-corner-curve-shield-01': {
    letter: 'M',
    artBaseRotation: 0,
    imgEdges: ['C', 'R', 'R', 'C'],
  },
  'city-corner-curve-shield-02': {
    letter: 'M',
    artBaseRotation: 0,
    imgEdges: ['C', 'R', 'R', 'C'],
  },
  'city-curve-a-01': { letter: 'K', artBaseRotation: 0, imgEdges: ['C', 'F', 'R', 'R'] },
  'city-curve-a-02': { letter: 'K', artBaseRotation: 0, imgEdges: ['C', 'F', 'R', 'R'] },
  'city-curve-a-03': { letter: 'K', artBaseRotation: 0, imgEdges: ['C', 'F', 'R', 'R'] },
  'city-curve-b-01': { letter: 'J', artBaseRotation: 0, imgEdges: ['C', 'R', 'R', 'F'] },
  'city-curve-b-02': { letter: 'J', artBaseRotation: 0, imgEdges: ['C', 'R', 'R', 'F'] },
  'city-curve-b-03': { letter: 'J', artBaseRotation: 0, imgEdges: ['C', 'R', 'R', 'F'] },
  'city-four-sides-shield-01': { letter: 'C', artBaseRotation: 0, imgEdges: ['C', 'C', 'C', 'C'] },
  'city-one-side-01': { letter: 'E', artBaseRotation: 0, imgEdges: ['C', 'F', 'F', 'F'] },
  'city-one-side-02': { letter: 'E', artBaseRotation: 0, imgEdges: ['C', 'F', 'F', 'F'] },
  'city-one-side-03': { letter: 'E', artBaseRotation: 0, imgEdges: ['C', 'F', 'F', 'F'] },
  'city-one-side-04': { letter: 'E', artBaseRotation: 0, imgEdges: ['C', 'F', 'F', 'F'] },
  'city-one-side-05': { letter: 'E', artBaseRotation: 0, imgEdges: ['C', 'F', 'F', 'F'] },
  'city-opposite-connected-01': { letter: 'G', artBaseRotation: 1, imgEdges: ['F', 'C', 'F', 'C'] },
  'city-opposite-connected-shield-01': {
    letter: 'F',
    artBaseRotation: 1,
    imgEdges: ['F', 'C', 'F', 'C'],
  },
  'city-opposite-connected-shield-02': {
    letter: 'F',
    artBaseRotation: 1,
    imgEdges: ['F', 'C', 'F', 'C'],
  },
  'city-opposite-separate-01': { letter: 'H', artBaseRotation: 0, imgEdges: ['C', 'F', 'C', 'F'] },
  'city-opposite-separate-02': { letter: 'H', artBaseRotation: 0, imgEdges: ['C', 'F', 'C', 'F'] },
  'city-opposite-separate-03': { letter: 'H', artBaseRotation: 0, imgEdges: ['C', 'F', 'C', 'F'] },
  'city-parallel-road-01': { letter: 'D', artBaseRotation: 0, imgEdges: ['C', 'R', 'F', 'R'] },
  'city-parallel-road-02': { letter: 'D', artBaseRotation: 0, imgEdges: ['C', 'R', 'F', 'R'] },
  'city-parallel-road-03': { letter: 'D', artBaseRotation: 0, imgEdges: ['C', 'R', 'F', 'R'] },
  'city-parallel-road-04': { letter: 'D', artBaseRotation: 0, imgEdges: ['C', 'R', 'F', 'R'] },
  'city-three-sides-01': { letter: 'R', artBaseRotation: 0, imgEdges: ['C', 'C', 'F', 'C'] },
  'city-three-sides-02': { letter: 'R', artBaseRotation: 0, imgEdges: ['C', 'C', 'F', 'C'] },
  'city-three-sides-03': { letter: 'R', artBaseRotation: 0, imgEdges: ['C', 'C', 'F', 'C'] },
  'city-three-sides-road-01': { letter: 'T', artBaseRotation: 0, imgEdges: ['C', 'C', 'R', 'C'] },
  'city-three-sides-road-shield-01': {
    letter: 'S',
    artBaseRotation: 0,
    imgEdges: ['C', 'C', 'R', 'C'],
  },
  'city-three-sides-road-shield-02': {
    letter: 'S',
    artBaseRotation: 0,
    imgEdges: ['C', 'C', 'R', 'C'],
  },
  'city-three-sides-shield-01': { letter: 'Q', artBaseRotation: 0, imgEdges: ['C', 'C', 'F', 'C'] },
  'city-threeway-01': { letter: 'L', artBaseRotation: 0, imgEdges: ['C', 'R', 'R', 'R'] },
  'city-threeway-02': { letter: 'L', artBaseRotation: 0, imgEdges: ['C', 'R', 'R', 'R'] },
  'city-threeway-03': { letter: 'L', artBaseRotation: 0, imgEdges: ['C', 'R', 'R', 'R'] },
  'cloister-field-01': { letter: 'B', artBaseRotation: 0, imgEdges: ['F', 'F', 'F', 'F'] },
  'cloister-field-02': { letter: 'B', artBaseRotation: 0, imgEdges: ['F', 'F', 'F', 'F'] },
  'cloister-field-03': { letter: 'B', artBaseRotation: 0, imgEdges: ['F', 'F', 'F', 'F'] },
  'cloister-field-04': { letter: 'B', artBaseRotation: 0, imgEdges: ['F', 'F', 'F', 'F'] },
  'cloister-road-01': { letter: 'A', artBaseRotation: 0, imgEdges: ['F', 'F', 'R', 'F'] },
  'cloister-road-02': { letter: 'A', artBaseRotation: 0, imgEdges: ['F', 'F', 'R', 'F'] },
  'road-cross-01': { letter: 'X', artBaseRotation: 0, imgEdges: ['R', 'R', 'R', 'R'] },
  'road-curve-01': { letter: 'V', artBaseRotation: 1, imgEdges: ['F', 'F', 'R', 'R'] },
  'road-curve-02': { letter: 'V', artBaseRotation: 1, imgEdges: ['F', 'F', 'R', 'R'] },
  'road-curve-03': { letter: 'V', artBaseRotation: 1, imgEdges: ['F', 'F', 'R', 'R'] },
  'road-curve-04': { letter: 'V', artBaseRotation: 1, imgEdges: ['F', 'F', 'R', 'R'] },
  'road-curve-05': { letter: 'V', artBaseRotation: 1, imgEdges: ['F', 'F', 'R', 'R'] },
  'road-curve-06': { letter: 'V', artBaseRotation: 1, imgEdges: ['F', 'F', 'R', 'R'] },
  'road-curve-07': { letter: 'V', artBaseRotation: 1, imgEdges: ['F', 'F', 'R', 'R'] },
  'road-curve-08': { letter: 'V', artBaseRotation: 1, imgEdges: ['F', 'F', 'R', 'R'] },
  'road-curve-09': { letter: 'V', artBaseRotation: 1, imgEdges: ['F', 'F', 'R', 'R'] },
  'road-straight-01': { letter: 'U', artBaseRotation: 0, imgEdges: ['R', 'F', 'R', 'F'] },
  'road-straight-02': { letter: 'U', artBaseRotation: 0, imgEdges: ['R', 'F', 'R', 'F'] },
  'road-straight-03': { letter: 'U', artBaseRotation: 0, imgEdges: ['R', 'F', 'R', 'F'] },
  'road-straight-04': { letter: 'U', artBaseRotation: 0, imgEdges: ['R', 'F', 'R', 'F'] },
  'road-straight-05': { letter: 'U', artBaseRotation: 0, imgEdges: ['R', 'F', 'R', 'F'] },
  'road-straight-06': { letter: 'U', artBaseRotation: 0, imgEdges: ['R', 'F', 'R', 'F'] },
  'road-straight-07': { letter: 'U', artBaseRotation: 0, imgEdges: ['R', 'F', 'R', 'F'] },
  'road-straight-08': { letter: 'U', artBaseRotation: 0, imgEdges: ['R', 'F', 'R', 'F'] },
  'road-threeway-01': { letter: 'W', artBaseRotation: 0, imgEdges: ['F', 'R', 'R', 'R'] },
  'road-threeway-02': { letter: 'W', artBaseRotation: 0, imgEdges: ['F', 'R', 'R', 'R'] },
  'road-threeway-03': { letter: 'W', artBaseRotation: 0, imgEdges: ['F', 'R', 'R', 'R'] },
  'road-threeway-04': { letter: 'W', artBaseRotation: 0, imgEdges: ['F', 'R', 'R', 'R'] },
} as const satisfies Record<string, CarcassonneTileArtDef>;

/** Cloudinary / manifest art key for one physical base-game tile. */
export type CarcassonneArtKey = keyof typeof CARCASSONNE_TILE_ART;

export const CARCASSONNE_ART_KEYS = Object.keys(CARCASSONNE_TILE_ART) as CarcassonneArtKey[];

/** Start tile — any city-parallel-road-01..04; pick 01. */
export const CARCASSONNE_START_ART_KEY: CarcassonneArtKey = 'city-parallel-road-01';

export function getCarcassonneTileArt(artKey: string): CarcassonneTileArtDef {
  const art = CARCASSONNE_TILE_ART[artKey as CarcassonneArtKey];
  if (!art) throw new Error(`Unknown Carcassonne art key: ${artKey}`);
  return art;
}

/** CSS/display quarter-turns: rotate image so it matches logical placement rotation. */
export function carcassonneDisplayRotation(
  logicalRotation: CarcassonneRotation,
  artBaseRotation: CarcassonneRotation,
): CarcassonneRotation {
  return ((logicalRotation - artBaseRotation + 4) % 4) as CarcassonneRotation;
}

/** Assert every image's edges equal the type edges rotated by artBaseRotation. */
export function assertCarcassonneArtEdgeIntegrity(): void {
  const errors: string[] = [];
  for (const [key, art] of Object.entries(CARCASSONNE_TILE_ART)) {
    const def = CARCASSONNE_TILE_BY_LETTER[art.letter];
    const expected = rotateCarcassonneEdges(def.edges, art.artBaseRotation);
    const got = art.imgEdges;
    if (expected.join('') !== got.join('')) {
      errors.push(
        `${key}: letter ${art.letter} offset ${art.artBaseRotation} => expected ${expected.join('')} got ${got.join('')}`,
      );
    }
  }
  if (Object.keys(CARCASSONNE_TILE_ART).length !== 72) {
    errors.push(`Expected 72 art keys, got ${Object.keys(CARCASSONNE_TILE_ART).length}`);
  }
  // counts per letter must match tile type counts
  const counts: Partial<Record<CarcassonneTileLetter, number>> = {};
  for (const art of Object.values(CARCASSONNE_TILE_ART)) {
    counts[art.letter] = (counts[art.letter] ?? 0) + 1;
  }
  for (const [letter, def] of Object.entries(CARCASSONNE_TILE_BY_LETTER) as [
    CarcassonneTileLetter,
    { count: number },
  ][]) {
    if ((counts[letter] ?? 0) !== def.count) {
      errors.push(`Letter ${letter}: art count ${counts[letter] ?? 0} != type count ${def.count}`);
    }
  }
  if (errors.length) throw new Error(`Carcassonne art integrity:\n${errors.join('\n')}`);
}

/** Shuffled draw pile of art keys (excludes the reserved start tile). */
export function buildCarcassonneDrawPile(random = Math.random): CarcassonneArtKey[] {
  assertCarcassonneTileTotals();
  assertCarcassonneArtEdgeIntegrity();
  const pile = CARCASSONNE_ART_KEYS.filter((k) => k !== CARCASSONNE_START_ART_KEY);
  for (let i = pile.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [pile[i], pile[j]] = [pile[j]!, pile[i]!];
  }
  return pile;
}
