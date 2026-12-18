/**
 * Saboteur path / special card geometry — verified from Cloudinary card art
 * (edge brightness + connected-component analysis + manual review, 2026-12-18).
 *
 * Rotation: portrait only. 180° maps N↔S and E↔W.
 */

export const SABOTEUR_ID = 'saboteur';
export const SABOTEUR_TITLE = 'Saboteur';
export const SABOTEUR_ACHIEVEMENT_TITLE = 'จอมขุดทองตัวจริง';

export const SABOTEUR_MIN_PLAYERS = 2;
export const SABOTEUR_MAX_PLAYERS = 12;
export const SABOTEUR_BASE_MIN_PLAYERS = 3;
export const SABOTEUR_BASE_MAX_PLAYERS = 10;
export const SABOTEUR_S2_MIN_PLAYERS = 2;
export const SABOTEUR_S2_MAX_PLAYERS = 12;
export const SABOTEUR_TOTAL_ROUNDS = 3;

export const SABOTEUR_CLOUD_FOLDER = 'board-game-cafe/saboteur';
export const SABOTEUR_COVER_VERSION = 1797605760;

/** Unified Path+Action draw-deck back (grey). Path/Action share one pile — never leak by back colour. */
export const SABOTEUR_DRAW_BACK_ID = 'card-015';
export const SABOTEUR_DRAW_BACK_VERSION = 1797605764;

/**
 * Face-down Goal back. Asset-map labels `card-014` as Single Repair (verified: green pickaxe icons).
 * Goals sit on fixed board slots; use the grey draw back (no dedicated goal-back asset in the set).
 */
export const SABOTEUR_GOAL_BACK_ID = 'card-015';
export const SABOTEUR_GOAL_BACK_VERSION = 1797605764;

export const SABOTEUR_ROLE_BACK_ID = 'card-017';
export const SABOTEUR_ROLE_BACK_VERSION = 1797605765;
export const SABOTEUR_GOLD_BACK_ID = 'card-019';
export const SABOTEUR_GOLD_BACK_VERSION = 1797605766;

export type SaboteurEdge = 'N' | 'E' | 'S' | 'W';
export type SaboteurDoor = 'blue' | 'green';
export type SaboteurRotation = 0 | 180;

export interface SaboteurPathGeometry {
  /** Open tunnel edges at 0° */
  edges: readonly SaboteurEdge[];
  /** Connected edge groups (non-intersecting paths = multiple groups) */
  connections: readonly (readonly SaboteurEdge[])[];
  deadEnd: boolean;
  door: SaboteurDoor | null;
  hasLadder: boolean;
  hasCrystal: boolean;
}

export const OPPOSITE_EDGE: Record<SaboteurEdge, SaboteurEdge> = {
  N: 'S',
  S: 'N',
  E: 'W',
  W: 'E',
};

export function rotateEdge(edge: SaboteurEdge, rotation: SaboteurRotation): SaboteurEdge {
  return rotation === 180 ? OPPOSITE_EDGE[edge] : edge;
}

export function rotateGeometry(
  geo: SaboteurPathGeometry,
  rotation: SaboteurRotation,
): SaboteurPathGeometry {
  if (rotation === 0) return geo;
  return {
    ...geo,
    edges: geo.edges.map((e) => rotateEdge(e, 180)),
    connections: geo.connections.map((g) => g.map((e) => rotateEdge(e, 180))),
  };
}

function g(
  edges: SaboteurEdge[],
  connections: SaboteurEdge[][],
  extra: Partial<SaboteurPathGeometry> = {},
): SaboteurPathGeometry {
  return {
    edges,
    connections,
    deadEnd: false,
    door: null,
    hasLadder: false,
    hasCrystal: false,
    ...extra,
  };
}

/** Path / start / goal geometry keyed by Cloudinary card id */
export const SABOTEUR_PATH_GEOMETRY: Readonly<Record<string, SaboteurPathGeometry>> = {
  // Start / goals
  'card-001': g(['N', 'E', 'S', 'W'], [['N', 'E', 'S', 'W']], { hasLadder: true }),
  'card-012': g(['N', 'E', 'S', 'W'], [['N', 'E', 'S', 'W']]),
  'card-006': g(['S', 'W'], [['S', 'W']]),
  'card-009': g(['E', 'S'], [['E', 'S']]),

  // Base connected (31)
  'card-034': g(['N', 'E', 'S'], [['N', 'E', 'S']]),
  'card-035': g(['E', 'W'], [['E', 'W']]),
  'card-037': g(['N', 'E', 'S'], [['N', 'E', 'S']]),
  'card-038': g(['N', 'E', 'S', 'W'], [['N', 'E', 'S', 'W']]),
  'card-039': g(['N', 'S'], [['N', 'S']]),
  'card-040': g(['N', 'W'], [['N', 'W']]),
  'card-041': g(['N', 'S', 'W'], [['N', 'S', 'W']]),
  'card-043': g(['N', 'W'], [['N', 'W']]),
  'card-045': g(['N', 'E'], [['N', 'E']]),
  'card-046': g(['N', 'S', 'W'], [['N', 'S', 'W']]),
  'card-047': g(['E', 'W'], [['E', 'W']]),
  'card-048': g(['N', 'E', 'S', 'W'], [['N', 'E', 'S', 'W']]),
  'card-049': g(['N', 'E'], [['N', 'E']]),
  'card-050': g(['N', 'E', 'W'], [['N', 'E', 'W']]),
  'card-051': g(['S', 'W'], [['S', 'W']]),
  'card-052': g(['E', 'S'], [['E', 'S']]),
  'card-053': g(['E', 'S', 'W'], [['E', 'S', 'W']]),
  'card-054': g(['E', 'W'], [['E', 'W']]),
  'card-055': g(['N', 'E', 'S', 'W'], [['N', 'E', 'S', 'W']]),
  'card-056': g(['N', 'E', 'W'], [['N', 'E', 'W']]),
  'card-057': g(['S', 'W'], [['S', 'W']]),
  'card-058': g(['N', 'E', 'S'], [['N', 'E', 'S']]),
  'card-060': g(['N', 'E', 'W'], [['N', 'E', 'W']]),
  'card-061': g(['N', 'E', 'W'], [['N', 'E', 'W']]),
  'card-062': g(['N', 'S'], [['N', 'S']]),
  'card-063': g(['N', 'S'], [['N', 'S']]),
  'card-064': g(['N', 'E'], [['N', 'E']]),
  'card-065': g(['N', 'S'], [['N', 'S']]),
  'card-067': g(['E', 'S'], [['E', 'S']]),
  'card-069': g(['N', 'E', 'S', 'W'], [['N', 'E', 'S', 'W']]),
  'card-071': g(['N', 'E', 'S', 'W'], [['N', 'E', 'S', 'W']]),

  // Base dead-ends (9)
  'card-036': g(['N', 'S'], [['N'], ['S']], { deadEnd: true }),
  'card-042': g(['S'], [['S']], { deadEnd: true }),
  'card-044': g(['N', 'S', 'W'], [['N'], ['S'], ['W']], { deadEnd: true }),
  'card-059': g(['S', 'W'], [['S'], ['W']], { deadEnd: true }),
  'card-066': g(['N', 'E', 'S', 'W'], [['N'], ['E'], ['S'], ['W']], { deadEnd: true }),
  'card-068': g(['E', 'S'], [['E'], ['S']], { deadEnd: true }),
  'card-070': g(['W'], [['W']], { deadEnd: true }),
  'card-072': g(['N', 'E', 'W'], [['N'], ['E'], ['W']], { deadEnd: true }),
  'card-073': g(['E', 'W'], [['E'], ['W']], { deadEnd: true }),

  // Saboteur 2
  'card-074': g(['E', 'W'], [['E', 'W']], { hasLadder: true }),
  'card-075': g(['N', 'E', 'S', 'W'], [['N', 'S'], ['E'], ['W']]),
  'card-076': g(['N', 'W'], [['N', 'W']], { hasLadder: true }),
  'card-077': g(
    ['N', 'E', 'S', 'W'],
    [
      ['N', 'S'],
      ['E', 'W'],
    ],
  ),
  'card-078': g(['N', 'S'], [['N', 'S']], { door: 'blue' }),
  'card-079': g(['S', 'W'], [['S', 'W']], { door: 'blue' }),
  'card-080': g(
    ['N', 'E', 'S', 'W'],
    [
      ['N', 'E'],
      ['S', 'W'],
    ],
  ),
  'card-081': g(
    ['N', 'E', 'S', 'W'],
    [
      ['N', 'S'],
      ['E', 'W'],
    ],
  ),
  'card-082': g(['E', 'W'], [['E', 'W']], { door: 'green' }),
  'card-083': g(['S'], [['S']], { hasLadder: true }),
  'card-084': g(['S'], [['S']], { door: 'green' }),
  'card-085': g(['N', 'E'], [['N', 'E']], { hasLadder: true }),
  'card-086': g(['E', 'W'], [['E', 'W']], { door: 'blue' }),
  'card-087': g(['N', 'E', 'S', 'W'], [['E', 'W'], ['N'], ['S']]),
  'card-088': g(
    ['N', 'E', 'S', 'W'],
    [
      ['N', 'W'],
      ['E', 'S'],
    ],
  ),
  'card-089': g(['N', 'E', 'S'], [['E', 'S'], ['N']]),
  'card-090': g(['E', 'S'], [['E', 'S']], { door: 'green' }),
  'card-091': g(['N', 'E', 'S'], [['N', 'E'], ['S']]),
  'card-092': g(['W'], [['W']], { hasCrystal: true }),
  'card-093': g(['E', 'S'], [['E'], ['S']], { hasCrystal: true, deadEnd: true }),
  'card-094': g(['E', 'S', 'W'], [['E'], ['S'], ['W']], { hasCrystal: true, deadEnd: true }),
  'card-095': g(['E', 'S', 'W'], [['E'], ['S'], ['W']], { hasCrystal: true, deadEnd: true }),
  'card-098': g(['N', 'E', 'S', 'W'], [['N'], ['E'], ['S'], ['W']], {
    hasCrystal: true,
    deadEnd: true,
  }),
  'card-099': g(['N', 'E', 'S', 'W'], [['N', 'E', 'S', 'W']], { hasCrystal: true }),
  'card-103': g(['N', 'E', 'S'], [['N', 'E', 'S']], { hasCrystal: true }),
  'card-106': g(['E', 'S', 'W'], [['E', 'W'], ['S']], { hasCrystal: true }),
  'card-117': g(['N', 'E', 'S', 'W'], [['N', 'S'], ['E'], ['W']]),
  's2-mixed-h-dead-b': g(['E', 'S', 'W'], [['E', 'W'], ['S']]),
};

/** Cloudinary versions for card public ids under board-game-cafe/saboteur/cards/ */
export const SABOTEUR_CARD_VERSIONS: Readonly<Record<string, number>> = {
  'card-001': 1797605760,
  'card-002': 1797605760,
  'card-003': 1797605760,
  'card-004': 1797605760,
  'card-005': 1797605760,
  'card-006': 1797605762,
  'card-007': 1797605762,
  'card-008': 1797605762,
  'card-009': 1797605762,
  'card-010': 1797605762,
  'card-011': 1797605763,
  'card-012': 1797605764,
  'card-013': 1797605764,
  'card-014': 1797605765,
  'card-015': 1797605764,
  'card-016': 1797605765,
  'card-017': 1797605765,
  'card-018': 1797605767,
  'card-019': 1797605766,
  'card-020': 1797605767,
  'card-021': 1797605767,
  'card-022': 1797605767,
  'card-023': 1797605768,
  'card-024': 1797605769,
  'card-025': 1797605769,
  'card-026': 1797605769,
  'card-027': 1797605769,
  'card-028': 1797605770,
  'card-029': 1797605770,
  'card-030': 1797605771,
  'card-031': 1797605772,
  'card-032': 1797605772,
  'card-033': 1797605772,
  'card-034': 1797605772,
  'card-035': 1797605773,
  'card-036': 1797605773,
  'card-037': 1797605774,
  'card-038': 1797605774,
  'card-039': 1797605775,
  'card-040': 1797605774,
  'card-041': 1797605775,
  'card-042': 1797605776,
  'card-043': 1797605776,
  'card-044': 1797605777,
  'card-045': 1797605777,
  'card-046': 1797605777,
  'card-047': 1797605777,
  'card-048': 1797605778,
  'card-049': 1797605779,
  'card-050': 1797605779,
  'card-051': 1797605779,
  'card-052': 1797605779,
  'card-053': 1797605780,
  'card-054': 1797605780,
  'card-055': 1797605781,
  'card-056': 1797605781,
  'card-057': 1797605781,
  'card-058': 1797605781,
  'card-059': 1797605782,
  'card-060': 1797605782,
  'card-061': 1797605783,
  'card-062': 1797605783,
  'card-063': 1797605784,
  'card-064': 1797605784,
  'card-065': 1797605784,
  'card-066': 1797605785,
  'card-067': 1797605785,
  'card-068': 1797605786,
  'card-069': 1797605786,
  'card-070': 1797605787,
  'card-071': 1797605787,
  'card-072': 1797605787,
  'card-073': 1797605788,
  'card-074': 1797605788,
  'card-075': 1797605789,
  'card-076': 1797605789,
  'card-077': 1797605789,
  'card-078': 1797605790,
  'card-079': 1797605790,
  'card-080': 1797605791,
  'card-081': 1797605792,
  'card-082': 1797605792,
  'card-083': 1797605792,
  'card-084': 1797605792,
  'card-085': 1797605793,
  'card-086': 1797605793,
  'card-087': 1797605794,
  'card-088': 1797605795,
  'card-089': 1797605795,
  'card-090': 1797605794,
  'card-091': 1797605795,
  'card-092': 1797605797,
  'card-093': 1797605798,
  'card-094': 1797605797,
  'card-095': 1797605797,
  'card-096': 1797605797,
  'card-097': 1797605798,
  'card-098': 1797605799,
  'card-099': 1797605800,
  'card-100': 1797605800,
  'card-101': 1797605800,
  'card-102': 1797605800,
  'card-103': 1797605801,
  'card-104': 1797605802,
  'card-105': 1797605802,
  'card-106': 1797605802,
  'card-107': 1797605806,
  'card-108': 1797605803,
  'card-109': 1797605803,
  'card-110': 1797605804,
  'card-111': 1797605804,
  'card-112': 1797605805,
  'card-113': 1797605805,
  'card-114': 1797605805,
  'card-115': 1797605806,
  'card-116': 1797605807,
  'card-117': 1797605808,
  's2-mixed-h-dead-b': 1797605808,
};

export const SABOTEUR_GOLD_TOKEN_VERSIONS = {
  1: 1797605807,
  2: 1797605808,
  5: 1797605809,
} as const;

export const SABOTEUR_BASE_PATH_IDS: readonly string[] = Array.from({ length: 40 }, (_, i) => {
  const n = 34 + i;
  return `card-${String(n).padStart(3, '0')}`;
});

/** 8 unique crystal arts; deck uses 10 (duplicate two shapes). */
export const SABOTEUR_S2_CRYSTAL_ART_IDS = [
  'card-092',
  'card-093',
  'card-094',
  'card-095',
  'card-098',
  'card-099',
  'card-103',
  'card-106',
] as const;

/** Crystal deck instances: 8 unique + duplicates of 094 & 099 */
export const SABOTEUR_S2_CRYSTAL_DECK_IDS: readonly string[] = [
  ...SABOTEUR_S2_CRYSTAL_ART_IDS,
  'card-094',
  'card-099',
];

export const SABOTEUR_S2_PATH_DECK_IDS: readonly string[] = [
  'card-074',
  'card-075',
  'card-076',
  'card-077',
  'card-078',
  'card-079',
  'card-080',
  'card-081',
  'card-082',
  'card-083',
  'card-084',
  'card-085',
  'card-086',
  'card-087',
  'card-088',
  'card-089',
  'card-090',
  'card-091',
  'card-117',
  's2-mixed-h-dead-b',
  ...SABOTEUR_S2_CRYSTAL_DECK_IDS,
];

export function assertSaboteurBasePathCounts(): void {
  let connected = 0;
  let dead = 0;
  for (const id of SABOTEUR_BASE_PATH_IDS) {
    const geo = SABOTEUR_PATH_GEOMETRY[id];
    if (!geo) throw new Error(`Missing geometry ${id}`);
    if (geo.deadEnd) dead += 1;
    else connected += 1;
  }
  if (connected !== 31 || dead !== 9) {
    throw new Error(`Base path counts: connected=${connected} dead=${dead}`);
  }
  if (SABOTEUR_S2_PATH_DECK_IDS.length !== 30) {
    throw new Error(`S2 path deck size ${SABOTEUR_S2_PATH_DECK_IDS.length}`);
  }
}
