import assetMapJson from './data/dominoes-data.js';

export const KINGDOMINO_ID = 'kingdomino' as const;

export const KINGDOMINO_TERRAINS = ['wheat', 'grass', 'water', 'forest', 'swamp', 'mine'] as const;
export type KingdominoTerrain = (typeof KINGDOMINO_TERRAINS)[number];

export const KINGDOMINO_COLORS = ['pink', 'yellow', 'green', 'blue'] as const;
export type KingdominoColor = (typeof KINGDOMINO_COLORS)[number];

export type KingdominoDominoHalf = {
  terrain: KingdominoTerrain;
  crowns: number;
};

export type KingdominoDominoDef = {
  number: number;
  left: KingdominoDominoHalf;
  right: KingdominoDominoHalf;
  frontUrl: string;
  backUrl: string;
  leftHalfUrl: string;
  rightHalfUrl: string;
};

type DominoRow = [number, string, number, string, number, string, string, string, string];

type AssetMap = {
  dominoes: DominoRow[];
  terrain: Record<string, string>;
  starting_tiles: Record<string, string>;
  castles: Record<string, string>;
  kings: Record<string, string>;
  cover: string;
  cover_square: string;
  icons: Record<string, string>;
  achievements: Record<string, string>;
  verification: {
    squares: number;
    crowns: number;
    per_terrain: Record<string, Record<string, number>>;
  };
};

const assetMap = assetMapJson as unknown as AssetMap;

function isTerrain(value: string): value is KingdominoTerrain {
  return (KINGDOMINO_TERRAINS as readonly string[]).includes(value);
}

function parseDominoRow(row: DominoRow): KingdominoDominoDef {
  const [
    number,
    leftTerrain,
    leftCrowns,
    rightTerrain,
    rightCrowns,
    front,
    back,
    leftHalf,
    rightHalf,
  ] = row;
  if (!isTerrain(leftTerrain) || !isTerrain(rightTerrain)) {
    throw new Error(`Kingdomino domino #${number}: unknown terrain`);
  }
  return {
    number,
    left: { terrain: leftTerrain, crowns: leftCrowns },
    right: { terrain: rightTerrain, crowns: rightCrowns },
    frontUrl: front,
    backUrl: back,
    leftHalfUrl: leftHalf,
    rightHalfUrl: rightHalf,
  };
}

/** Domino 1–48 — numbers live only in `data/dominoes.json` for easy correction. */
export const KINGDOMINO_DOMINOES: readonly KingdominoDominoDef[] =
  assetMap.dominoes.map(parseDominoRow);

export const KINGDOMINO_DOMINO_BY_NUMBER: Readonly<Record<number, KingdominoDominoDef>> =
  Object.fromEntries(KINGDOMINO_DOMINOES.map((d) => [d.number, d]));

export function getKingdominoDomino(number: number): KingdominoDominoDef {
  const def = KINGDOMINO_DOMINO_BY_NUMBER[number];
  if (!def) throw new Error(`Kingdomino: missing domino #${number}`);
  return def;
}

export const KINGDOMINO_ASSET_URLS = {
  cover: assetMap.cover,
  coverSquare: assetMap.cover_square,
  terrain: assetMap.terrain,
  startingTiles: assetMap.starting_tiles as Record<KingdominoColor, string>,
  castles: assetMap.castles as Record<KingdominoColor, string>,
  kings: assetMap.kings as Record<KingdominoColor, string>,
  icons: assetMap.icons,
  achievements: assetMap.achievements,
} as const;

export const KINGDOMINO_ACHIEVEMENT_TITLE_TH =
  assetMap.achievements.title_th ?? 'ราชาโดมิโนสร้างอาณาจักร';

/** Expected totals from the official terrain table (rulebook p.8). */
export const KINGDOMINO_EXPECTED_SQUARES = 96;
export const KINGDOMINO_EXPECTED_CROWNS = 39;

export type KingdominoTerrainTotals = {
  squares: number;
  crowns: number;
  perTerrain: Record<KingdominoTerrain, Record<number, number>>;
};

export function tallyKingdominoDominoes(
  dominoes: readonly KingdominoDominoDef[] = KINGDOMINO_DOMINOES,
): KingdominoTerrainTotals {
  const perTerrain = Object.fromEntries(
    KINGDOMINO_TERRAINS.map((t) => [t, {} as Record<number, number>]),
  ) as Record<KingdominoTerrain, Record<number, number>>;
  let squares = 0;
  let crowns = 0;
  for (const d of dominoes) {
    for (const half of [d.left, d.right]) {
      squares += 1;
      crowns += half.crowns;
      perTerrain[half.terrain][half.crowns] = (perTerrain[half.terrain][half.crowns] ?? 0) + 1;
    }
  }
  return { squares, crowns, perTerrain };
}

/**
 * Startup / dev assertion: deck must total 96 squares and 39 crowns.
 * Throws when the JSON data drifts from the verified rulebook table.
 */
export function assertKingdominoDominoTotals(
  dominoes: readonly KingdominoDominoDef[] = KINGDOMINO_DOMINOES,
): void {
  const { squares, crowns, perTerrain } = tallyKingdominoDominoes(dominoes);
  const errors: string[] = [];
  if (squares !== KINGDOMINO_EXPECTED_SQUARES) {
    errors.push(`squares ${squares} !== ${KINGDOMINO_EXPECTED_SQUARES}`);
  }
  if (crowns !== KINGDOMINO_EXPECTED_CROWNS) {
    errors.push(`crowns ${crowns} !== ${KINGDOMINO_EXPECTED_CROWNS}`);
  }
  const expected = assetMap.verification.per_terrain;
  for (const terrain of KINGDOMINO_TERRAINS) {
    const want = expected[terrain] ?? {};
    const got = perTerrain[terrain];
    const keys = new Set([...Object.keys(want), ...Object.keys(got).map(String)]);
    for (const key of keys) {
      const c = Number(key);
      const w = want[key] ?? 0;
      const g = got[c] ?? 0;
      if (w !== g) {
        errors.push(`${terrain}-${c}: got ${g}, expected ${w}`);
      }
    }
  }
  if (errors.length) {
    throw new Error(`Kingdomino domino data invalid: ${errors.join('; ')}`);
  }
}

// Eager check whenever this module loads (shared build / server / client).
assertKingdominoDominoTotals();
