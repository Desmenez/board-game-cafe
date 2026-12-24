/**
 * Carcassonne base-game tile catalog (72 tiles / 24 types).
 * Edge order: North, East, South, West.
 * Letter ids match WikiCarpedia / Cmglee base set. Start tile = D.
 */

export const CARCASSONNE_ID = 'carcassonne';
export const CARCASSONNE_TITLE = 'Carcassonne';
export const CARCASSONNE_MEEPLES_PER_PLAYER = 7;
export const CARCASSONNE_MIN_PLAYERS = 2;
export const CARCASSONNE_MAX_PLAYERS = 5;

export type CarcassonneEdgeKind = 'C' | 'R' | 'F';
export type CarcassonneRotation = 0 | 1 | 2 | 3;
/** 0 = left when facing out from tile center; 1 = right. */
export type CarcassonneEdgeSide = 0 | 1;

export type CarcassonneTileLetter =
  | 'A'
  | 'B'
  | 'C'
  | 'D'
  | 'E'
  | 'F'
  | 'G'
  | 'H'
  | 'I'
  | 'J'
  | 'K'
  | 'L'
  | 'M'
  | 'N'
  | 'O'
  | 'P'
  | 'Q'
  | 'R'
  | 'S'
  | 'T'
  | 'U'
  | 'V'
  | 'W'
  | 'X';

export interface CarcassonneCityDef {
  /** Edge indices (0–3) belonging to this city on the unrotated tile. */
  edges: number[];
  pennant: boolean;
}

export interface CarcassonneRoadDef {
  /** Edge indices belonging to this road segment. Junction arms are separate. */
  edges: number[];
}

export interface CarcassonneFieldContact {
  edge: number;
  side: CarcassonneEdgeSide;
}

export interface CarcassonneFieldDef {
  /** Field contacts on F or R edges (C edges have no field contact). */
  contacts: CarcassonneFieldContact[];
  /** Indices into `cities` on the same tile that this field touches. */
  cities: number[];
}

export interface CarcassonneTileTypeDef {
  letter: CarcassonneTileLetter;
  count: number;
  /** Unrotated edges NESW. */
  edges: [CarcassonneEdgeKind, CarcassonneEdgeKind, CarcassonneEdgeKind, CarcassonneEdgeKind];
  cities: CarcassonneCityDef[];
  roads: CarcassonneRoadDef[];
  cloister: boolean;
  fields: CarcassonneFieldDef[];
  /** Human-readable Thai short label for UI. */
  labelTh: string;
}

/** Facing-out left/right for each edge (used by SVG + docs). */
export const CARCASSONNE_EDGE_DIRS = [
  { dx: 0, dy: -1 }, // N
  { dx: 1, dy: 0 }, // E
  { dx: 0, dy: 1 }, // S
  { dx: -1, dy: 0 }, // W
] as const;

export function oppositeEdge(edge: number): number {
  return (edge + 2) % 4;
}

export function rotateCarcassonneEdge(edge: number, rotation: CarcassonneRotation): number {
  return (edge + rotation) % 4;
}

export function rotateCarcassonneEdges(
  edges: readonly CarcassonneEdgeKind[],
  rotation: CarcassonneRotation,
): [CarcassonneEdgeKind, CarcassonneEdgeKind, CarcassonneEdgeKind, CarcassonneEdgeKind] {
  const out: CarcassonneEdgeKind[] = ['F', 'F', 'F', 'F'];
  for (let e = 0; e < 4; e += 1) {
    out[rotateCarcassonneEdge(e, rotation)] = edges[e]!;
  }
  return out as [
    CarcassonneEdgeKind,
    CarcassonneEdgeKind,
    CarcassonneEdgeKind,
    CarcassonneEdgeKind,
  ];
}

/**
 * Tile definitions — field contacts use facing-out left(0)/right(1).
 * Topology follows WikiCarpedia base tiles (farmers included).
 */
export const CARCASSONNE_TILE_TYPES: readonly CarcassonneTileTypeDef[] = [
  // A — cloister + road south
  {
    letter: 'A',
    count: 2,
    edges: ['F', 'F', 'R', 'F'],
    cities: [],
    roads: [{ edges: [2] }],
    cloister: true,
    fields: [
      {
        contacts: [
          { edge: 0, side: 0 },
          { edge: 0, side: 1 },
          { edge: 1, side: 0 },
          { edge: 1, side: 1 },
          { edge: 3, side: 0 },
          { edge: 3, side: 1 },
          { edge: 2, side: 0 },
          { edge: 2, side: 1 },
        ],
        cities: [],
      },
    ],
    labelTh: 'อารามมีถนน',
  },
  // B — cloister
  {
    letter: 'B',
    count: 4,
    edges: ['F', 'F', 'F', 'F'],
    cities: [],
    roads: [],
    cloister: true,
    fields: [
      {
        contacts: [
          { edge: 0, side: 0 },
          { edge: 0, side: 1 },
          { edge: 1, side: 0 },
          { edge: 1, side: 1 },
          { edge: 2, side: 0 },
          { edge: 2, side: 1 },
          { edge: 3, side: 0 },
          { edge: 3, side: 1 },
        ],
        cities: [],
      },
    ],
    labelTh: 'อาราม',
  },
  // C — city all sides + pennant
  {
    letter: 'C',
    count: 1,
    edges: ['C', 'C', 'C', 'C'],
    cities: [{ edges: [0, 1, 2, 3], pennant: true }],
    roads: [],
    cloister: false,
    fields: [],
    labelTh: 'เมืองครบสี่ด้าน',
  },
  // D — city N + straight road E–W (start tile)
  {
    letter: 'D',
    count: 4,
    edges: ['C', 'R', 'F', 'R'],
    cities: [{ edges: [0], pennant: false }],
    roads: [{ edges: [1, 3] }],
    cloister: false,
    fields: [
      // Field between city and road (north of road) — touches city, no F edge
      {
        contacts: [
          { edge: 1, side: 0 },
          { edge: 3, side: 1 },
        ],
        cities: [0],
      },
      // South field
      {
        contacts: [
          { edge: 2, side: 0 },
          { edge: 2, side: 1 },
          { edge: 1, side: 1 },
          { edge: 3, side: 0 },
        ],
        cities: [],
      },
    ],
    labelTh: 'เมือง+ถนนตรง',
  },
  // E — city N only
  {
    letter: 'E',
    count: 5,
    edges: ['C', 'F', 'F', 'F'],
    cities: [{ edges: [0], pennant: false }],
    roads: [],
    cloister: false,
    fields: [
      {
        contacts: [
          { edge: 1, side: 0 },
          { edge: 1, side: 1 },
          { edge: 2, side: 0 },
          { edge: 2, side: 1 },
          { edge: 3, side: 0 },
          { edge: 3, side: 1 },
        ],
        cities: [0],
      },
    ],
    labelTh: 'เมืองด้านเดียว',
  },
  // F — city N–S connected + pennant
  {
    letter: 'F',
    count: 2,
    edges: ['C', 'F', 'C', 'F'],
    cities: [{ edges: [0, 2], pennant: true }],
    roads: [],
    cloister: false,
    fields: [
      {
        contacts: [
          { edge: 1, side: 0 },
          { edge: 1, side: 1 },
        ],
        cities: [0],
      },
      {
        contacts: [
          { edge: 3, side: 0 },
          { edge: 3, side: 1 },
        ],
        cities: [0],
      },
    ],
    labelTh: 'เมืองทะลุ+ตรา',
  },
  // G — city N–S connected
  {
    letter: 'G',
    count: 1,
    edges: ['C', 'F', 'C', 'F'],
    cities: [{ edges: [0, 2], pennant: false }],
    roads: [],
    cloister: false,
    fields: [
      {
        contacts: [
          { edge: 1, side: 0 },
          { edge: 1, side: 1 },
        ],
        cities: [0],
      },
      {
        contacts: [
          { edge: 3, side: 0 },
          { edge: 3, side: 1 },
        ],
        cities: [0],
      },
    ],
    labelTh: 'เมืองทะลุ',
  },
  // H — city N + S separate
  {
    letter: 'H',
    count: 3,
    edges: ['C', 'F', 'C', 'F'],
    cities: [
      { edges: [0], pennant: false },
      { edges: [2], pennant: false },
    ],
    roads: [],
    cloister: false,
    fields: [
      {
        contacts: [
          { edge: 1, side: 0 },
          { edge: 1, side: 1 },
          { edge: 3, side: 0 },
          { edge: 3, side: 1 },
        ],
        cities: [0, 1],
      },
    ],
    labelTh: 'เมืองตรงข้ามแยก',
  },
  // I — city N + E separate
  {
    letter: 'I',
    count: 2,
    edges: ['C', 'C', 'F', 'F'],
    cities: [
      { edges: [0], pennant: false },
      { edges: [1], pennant: false },
    ],
    roads: [],
    cloister: false,
    fields: [
      {
        contacts: [
          { edge: 2, side: 0 },
          { edge: 2, side: 1 },
          { edge: 3, side: 0 },
          { edge: 3, side: 1 },
        ],
        cities: [0, 1],
      },
    ],
    labelTh: 'เมืองมุมแยก',
  },
  // J — city N + road curve E–S
  {
    letter: 'J',
    count: 3,
    edges: ['C', 'R', 'R', 'F'],
    cities: [{ edges: [0], pennant: false }],
    roads: [{ edges: [1, 2] }],
    cloister: false,
    fields: [
      // Inside curve (SE) — no city
      {
        contacts: [
          { edge: 1, side: 1 },
          { edge: 2, side: 0 },
        ],
        cities: [],
      },
      // Outer field touching city
      {
        contacts: [
          { edge: 3, side: 0 },
          { edge: 3, side: 1 },
          { edge: 1, side: 0 },
          { edge: 2, side: 1 },
        ],
        cities: [0],
      },
    ],
    labelTh: 'เมือง+ถนนโค้ง',
  },
  // K — city N + road curve W–S (mirror of J)
  {
    letter: 'K',
    count: 3,
    edges: ['C', 'F', 'R', 'R'],
    cities: [{ edges: [0], pennant: false }],
    roads: [{ edges: [2, 3] }],
    cloister: false,
    fields: [
      {
        contacts: [
          { edge: 2, side: 1 },
          { edge: 3, side: 0 },
        ],
        cities: [],
      },
      {
        contacts: [
          { edge: 1, side: 0 },
          { edge: 1, side: 1 },
          { edge: 2, side: 0 },
          { edge: 3, side: 1 },
        ],
        cities: [0],
      },
    ],
    labelTh: 'เมือง+ถนนโค้ง (กระจก)',
  },
  // L — city N + T-junction roads E/S/W (each arm separate)
  {
    letter: 'L',
    count: 3,
    edges: ['C', 'R', 'R', 'R'],
    cities: [{ edges: [0], pennant: false }],
    roads: [{ edges: [1] }, { edges: [2] }, { edges: [3] }],
    cloister: false,
    fields: [
      // NE between city and E road
      {
        contacts: [{ edge: 1, side: 0 }],
        cities: [0],
      },
      // NW between city and W road
      {
        contacts: [{ edge: 3, side: 1 }],
        cities: [0],
      },
      // SE between E and S roads
      {
        contacts: [
          { edge: 1, side: 1 },
          { edge: 2, side: 0 },
        ],
        cities: [],
      },
      // SW between S and W roads
      {
        contacts: [
          { edge: 2, side: 1 },
          { edge: 3, side: 0 },
        ],
        cities: [],
      },
    ],
    labelTh: 'เมือง+ทางสามแยก',
  },
  // M — city N+W connected + pennant + road curve E–S
  {
    letter: 'M',
    count: 2,
    edges: ['C', 'R', 'R', 'C'],
    cities: [{ edges: [0, 3], pennant: true }],
    roads: [{ edges: [1, 2] }],
    cloister: false,
    fields: [
      {
        contacts: [
          { edge: 1, side: 1 },
          { edge: 2, side: 0 },
        ],
        cities: [],
      },
      {
        contacts: [
          { edge: 1, side: 0 },
          { edge: 2, side: 1 },
        ],
        cities: [0],
      },
    ],
    labelTh: 'เมืองมุม+ตรา+ถนนโค้ง',
  },
  // N — city N+W connected + road curve E–S
  {
    letter: 'N',
    count: 3,
    edges: ['C', 'R', 'R', 'C'],
    cities: [{ edges: [0, 3], pennant: false }],
    roads: [{ edges: [1, 2] }],
    cloister: false,
    fields: [
      {
        contacts: [
          { edge: 1, side: 1 },
          { edge: 2, side: 0 },
        ],
        cities: [],
      },
      {
        contacts: [
          { edge: 1, side: 0 },
          { edge: 2, side: 1 },
        ],
        cities: [0],
      },
    ],
    labelTh: 'เมืองมุม+ถนนโค้ง',
  },
  // O — city N+W connected + pennant (no road)
  {
    letter: 'O',
    count: 2,
    edges: ['C', 'F', 'F', 'C'],
    cities: [{ edges: [0, 3], pennant: true }],
    roads: [],
    cloister: false,
    fields: [
      {
        contacts: [
          { edge: 1, side: 0 },
          { edge: 1, side: 1 },
          { edge: 2, side: 0 },
          { edge: 2, side: 1 },
        ],
        cities: [0],
      },
    ],
    labelTh: 'เมืองมุม+ตรา',
  },
  // P — city N+W connected
  {
    letter: 'P',
    count: 3,
    edges: ['C', 'F', 'F', 'C'],
    cities: [{ edges: [0, 3], pennant: false }],
    roads: [],
    cloister: false,
    fields: [
      {
        contacts: [
          { edge: 1, side: 0 },
          { edge: 1, side: 1 },
          { edge: 2, side: 0 },
          { edge: 2, side: 1 },
        ],
        cities: [0],
      },
    ],
    labelTh: 'เมืองมุม',
  },
  // Q — city N+E+W + pennant
  {
    letter: 'Q',
    count: 1,
    edges: ['C', 'C', 'F', 'C'],
    cities: [{ edges: [0, 1, 3], pennant: true }],
    roads: [],
    cloister: false,
    fields: [
      {
        contacts: [
          { edge: 2, side: 0 },
          { edge: 2, side: 1 },
        ],
        cities: [0],
      },
    ],
    labelTh: 'เมืองสามด้าน+ตรา',
  },
  // R — city N+E+W
  {
    letter: 'R',
    count: 3,
    edges: ['C', 'C', 'F', 'C'],
    cities: [{ edges: [0, 1, 3], pennant: false }],
    roads: [],
    cloister: false,
    fields: [
      {
        contacts: [
          { edge: 2, side: 0 },
          { edge: 2, side: 1 },
        ],
        cities: [0],
      },
    ],
    labelTh: 'เมืองสามด้าน',
  },
  // S — city N+E+W + pennant + road south
  {
    letter: 'S',
    count: 2,
    edges: ['C', 'C', 'R', 'C'],
    cities: [{ edges: [0, 1, 3], pennant: true }],
    roads: [{ edges: [2] }],
    cloister: false,
    fields: [
      {
        contacts: [
          { edge: 2, side: 0 },
          { edge: 2, side: 1 },
        ],
        cities: [0],
      },
    ],
    labelTh: 'เมืองสามด้าน+ตรา+ถนน',
  },
  // T — city N+E+W + road south
  {
    letter: 'T',
    count: 1,
    edges: ['C', 'C', 'R', 'C'],
    cities: [{ edges: [0, 1, 3], pennant: false }],
    roads: [{ edges: [2] }],
    cloister: false,
    fields: [
      {
        contacts: [
          { edge: 2, side: 0 },
          { edge: 2, side: 1 },
        ],
        cities: [0],
      },
    ],
    labelTh: 'เมืองสามด้าน+ถนน',
  },
  // U — straight road N–S
  {
    letter: 'U',
    count: 8,
    edges: ['R', 'F', 'R', 'F'],
    cities: [],
    roads: [{ edges: [0, 2] }],
    cloister: false,
    fields: [
      {
        contacts: [
          { edge: 1, side: 0 },
          { edge: 1, side: 1 },
          { edge: 0, side: 1 },
          { edge: 2, side: 0 },
        ],
        cities: [],
      },
      {
        contacts: [
          { edge: 3, side: 0 },
          { edge: 3, side: 1 },
          { edge: 0, side: 0 },
          { edge: 2, side: 1 },
        ],
        cities: [],
      },
    ],
    labelTh: 'ถนนตรง',
  },
  // V — curved road S–E
  {
    letter: 'V',
    count: 9,
    edges: ['F', 'R', 'R', 'F'],
    cities: [],
    roads: [{ edges: [1, 2] }],
    cloister: false,
    fields: [
      // Inside curve
      {
        contacts: [
          { edge: 1, side: 1 },
          { edge: 2, side: 0 },
        ],
        cities: [],
      },
      // Outer field
      {
        contacts: [
          { edge: 0, side: 0 },
          { edge: 0, side: 1 },
          { edge: 3, side: 0 },
          { edge: 3, side: 1 },
          { edge: 1, side: 0 },
          { edge: 2, side: 1 },
        ],
        cities: [],
      },
    ],
    labelTh: 'ถนนโค้ง',
  },
  // W — T-junction (roads E/S/W separate)
  {
    letter: 'W',
    count: 4,
    edges: ['F', 'R', 'R', 'R'],
    cities: [],
    roads: [{ edges: [1] }, { edges: [2] }, { edges: [3] }],
    cloister: false,
    fields: [
      // North field spanning N edge and north sides of E/W roads
      {
        contacts: [
          { edge: 0, side: 0 },
          { edge: 0, side: 1 },
          { edge: 1, side: 0 },
          { edge: 3, side: 1 },
        ],
        cities: [],
      },
      {
        contacts: [
          { edge: 1, side: 1 },
          { edge: 2, side: 0 },
        ],
        cities: [],
      },
      {
        contacts: [
          { edge: 2, side: 1 },
          { edge: 3, side: 0 },
        ],
        cities: [],
      },
    ],
    labelTh: 'ทางสามแยก',
  },
  // X — crossroads (four separate road arms)
  {
    letter: 'X',
    count: 1,
    edges: ['R', 'R', 'R', 'R'],
    cities: [],
    roads: [{ edges: [0] }, { edges: [1] }, { edges: [2] }, { edges: [3] }],
    cloister: false,
    fields: [
      {
        contacts: [
          { edge: 0, side: 1 },
          { edge: 1, side: 0 },
        ],
        cities: [],
      },
      {
        contacts: [
          { edge: 1, side: 1 },
          { edge: 2, side: 0 },
        ],
        cities: [],
      },
      {
        contacts: [
          { edge: 2, side: 1 },
          { edge: 3, side: 0 },
        ],
        cities: [],
      },
      {
        contacts: [
          { edge: 3, side: 1 },
          { edge: 0, side: 0 },
        ],
        cities: [],
      },
    ],
    labelTh: 'ทางสี่แยก',
  },
] as const;

export const CARCASSONNE_TILE_BY_LETTER: Readonly<
  Record<CarcassonneTileLetter, CarcassonneTileTypeDef>
> = Object.fromEntries(CARCASSONNE_TILE_TYPES.map((t) => [t.letter, t])) as Record<
  CarcassonneTileLetter,
  CarcassonneTileTypeDef
>;

export const CARCASSONNE_START_LETTER: CarcassonneTileLetter = 'D';

export function assertCarcassonneTileTotals(): void {
  const total = CARCASSONNE_TILE_TYPES.reduce((n, t) => n + t.count, 0);
  if (total !== 72) {
    throw new Error(`Carcassonne tile count must be 72, got ${total}`);
  }
  if (CARCASSONNE_TILE_TYPES.length !== 24) {
    throw new Error(`Carcassonne must have 24 tile types, got ${CARCASSONNE_TILE_TYPES.length}`);
  }
  if (CARCASSONNE_TILE_BY_LETTER.D.count !== 4) {
    throw new Error('Start tile type D must have count 4');
  }
}

/** Build a shuffled draw pile of tile letters (excluding one D reserved for start). */
export function buildCarcassonneDrawPile(random = Math.random): CarcassonneTileLetter[] {
  assertCarcassonneTileTotals();
  const pile: CarcassonneTileLetter[] = [];
  for (const t of CARCASSONNE_TILE_TYPES) {
    const n = t.letter === CARCASSONNE_START_LETTER ? t.count - 1 : t.count;
    for (let i = 0; i < n; i += 1) pile.push(t.letter);
  }
  for (let i = pile.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [pile[i], pile[j]] = [pile[j]!, pile[i]!];
  }
  return pile;
}
