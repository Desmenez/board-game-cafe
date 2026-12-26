/** Digging for Dinos — fossil catalog, species shapes, Cloudinary versions. */

export const DIGGING_FOR_DINOS_ID = 'digging-for-dinos' as const;
export const DIGGING_FOR_DINOS_TITLE = 'Digging for Dinos';
export const DIGGING_FOR_DINOS_TITLE_TH = 'ขุดไดโนเสาร์';
export const DIGGING_FOR_DINOS_ACHIEVEMENT_TITLE = 'นักขุดฟอสซิลตำนาน';

export const DIGGING_FOR_DINOS_MIN_PLAYERS = 2;
export const DIGGING_FOR_DINOS_MAX_PLAYERS = 4;
export const DIGGING_FOR_DINOS_ERAS = 3;
export const DIGGING_FOR_DINOS_TILES_PER_ERA = 33;
export const DIGGING_FOR_DINOS_TOTAL_TILES = 99;
export const DIGGING_FOR_DINOS_DINO_TRIGGER = 4;

export const DIGGING_FOR_DINOS_CLOUD_FOLDER = 'board-game-cafe/digging-for-dinos';
export const DIGGING_FOR_DINOS_COVER_VERSION = 1798248838;

export type DfdSpecies =
  | 'velociraptor'
  | 'deinosuchus'
  | 'spinosaurus'
  | 'pterodactyl'
  | 'tyrannosaurus'
  | 'brontosaurus'
  | 'stegosaurus'
  | 'triceratops';

export type DfdPaleoColor = 'orange' | 'green' | 'purple' | 'blue';
export type DfdPaleoFace = 'orthogonal' | 'diagonal';
export type DfdEra = 1 | 2 | 3;

export const DFD_SPECIES_ORDER: readonly DfdSpecies[] = [
  'velociraptor',
  'deinosuchus',
  'spinosaurus',
  'pterodactyl',
  'tyrannosaurus',
  'brontosaurus',
  'stegosaurus',
  'triceratops',
] as const;

export const DFD_PALEO_COLORS: readonly DfdPaleoColor[] = [
  'orange',
  'green',
  'purple',
  'blue',
] as const;

export const DFD_SPECIES_LABEL_TH: Readonly<Record<DfdSpecies, string>> = {
  velociraptor: 'เวโลซิแรปเตอร์',
  deinosuchus: 'ไดโนซูคัส',
  spinosaurus: 'สไปโนซอรัส',
  pterodactyl: 'เทอโรแด็กทิล',
  tyrannosaurus: 'ทีเร็กซ์',
  brontosaurus: 'บรอนโตซอรัส',
  stegosaurus: 'สเตโกซอรัส',
  triceratops: 'ไทรเซอราทอปส์',
};

export const DFD_SPECIES_LABEL_EN: Readonly<Record<DfdSpecies, string>> = {
  velociraptor: 'Velociraptor',
  deinosuchus: 'Deinosuchus',
  spinosaurus: 'Spinosaurus',
  pterodactyl: 'Pterodactyl',
  tyrannosaurus: 'Tyrannosaurus',
  brontosaurus: 'Brontosaurus',
  stegosaurus: 'Stegosaurus',
  triceratops: 'Triceratops',
};

export interface DfdPieceDef {
  row: number;
  col: number;
  incompleteValue: number;
  /** Art filename stem under tiles/ (without .webp). */
  artKey: string;
}

export interface DfdSpeciesDef {
  species: DfdSpecies;
  completedVp: number;
  /** Bounding box rows × cols used for museum layout. */
  shapeRows: number;
  shapeCols: number;
  pieces: readonly DfdPieceDef[];
  /** Optional flip when completed (Velociraptor / Deinosuchus). */
  optionalFlip: boolean;
}

export const DFD_SPECIES_DEFS: Readonly<Record<DfdSpecies, DfdSpeciesDef>> = {
  velociraptor: {
    species: 'velociraptor',
    completedVp: 5,
    shapeRows: 2,
    shapeCols: 1,
    optionalFlip: true,
    pieces: [
      { row: 0, col: 0, incompleteValue: 1, artKey: 'velociraptor-r0' },
      { row: 1, col: 0, incompleteValue: 1, artKey: 'velociraptor-r1' },
    ],
  },
  deinosuchus: {
    species: 'deinosuchus',
    completedVp: 5,
    shapeRows: 1,
    shapeCols: 2,
    optionalFlip: true,
    pieces: [
      { row: 0, col: 0, incompleteValue: 1, artKey: 'deinosuchus-c0' },
      { row: 0, col: 1, incompleteValue: 1, artKey: 'deinosuchus-c1' },
    ],
  },
  spinosaurus: {
    species: 'spinosaurus',
    completedVp: 13,
    shapeRows: 2,
    shapeCols: 2,
    optionalFlip: false,
    pieces: [
      { row: 0, col: 0, incompleteValue: 3, artKey: 'spinosaurus-r0c0' },
      { row: 0, col: 1, incompleteValue: 3, artKey: 'spinosaurus-r0c1' },
      { row: 1, col: 0, incompleteValue: 2, artKey: 'spinosaurus-r1c0' },
      { row: 1, col: 1, incompleteValue: 1, artKey: 'spinosaurus-r1c1' },
    ],
  },
  pterodactyl: {
    species: 'pterodactyl',
    completedVp: 13,
    shapeRows: 2,
    shapeCols: 2,
    optionalFlip: false,
    pieces: [
      { row: 0, col: 0, incompleteValue: 4, artKey: 'pterodactyl-r0c0' },
      { row: 0, col: 1, incompleteValue: 2, artKey: 'pterodactyl-r0c1' },
      { row: 1, col: 0, incompleteValue: 2, artKey: 'pterodactyl-r1c0' },
      { row: 1, col: 1, incompleteValue: 3, artKey: 'pterodactyl-r1c1' },
    ],
  },
  tyrannosaurus: {
    species: 'tyrannosaurus',
    completedVp: 17,
    shapeRows: 2,
    shapeCols: 3,
    optionalFlip: false,
    pieces: [
      { row: 0, col: 0, incompleteValue: 1, artKey: 'tyrannosaurus-r0c0' },
      { row: 0, col: 1, incompleteValue: 4, artKey: 'tyrannosaurus-r0c1' },
      { row: 0, col: 2, incompleteValue: 4, artKey: 'tyrannosaurus-r0c2' },
      { row: 1, col: 0, incompleteValue: 1, artKey: 'tyrannosaurus-r1c0' },
      { row: 1, col: 1, incompleteValue: 2, artKey: 'tyrannosaurus-r1c1' },
    ],
  },
  brontosaurus: {
    species: 'brontosaurus',
    completedVp: 17,
    shapeRows: 2,
    shapeCols: 3,
    optionalFlip: false,
    pieces: [
      { row: 0, col: 1, incompleteValue: 2, artKey: 'brontosaurus-r0c1' },
      { row: 0, col: 2, incompleteValue: 3, artKey: 'brontosaurus-r0c2' },
      { row: 1, col: 0, incompleteValue: 1, artKey: 'brontosaurus-r1c0' },
      { row: 1, col: 1, incompleteValue: 3, artKey: 'brontosaurus-r1c1' },
      { row: 1, col: 2, incompleteValue: 3, artKey: 'brontosaurus-r1c2' },
    ],
  },
  stegosaurus: {
    species: 'stegosaurus',
    completedVp: 17,
    shapeRows: 2,
    shapeCols: 3,
    optionalFlip: false,
    pieces: [
      { row: 0, col: 1, incompleteValue: 3, artKey: 'stegosaurus-r0c1' },
      { row: 0, col: 2, incompleteValue: 3, artKey: 'stegosaurus-r0c2' },
      { row: 1, col: 0, incompleteValue: 1, artKey: 'stegosaurus-r1c0' },
      { row: 1, col: 1, incompleteValue: 2, artKey: 'stegosaurus-r1c1' },
      { row: 1, col: 2, incompleteValue: 3, artKey: 'stegosaurus-r1c2' },
    ],
  },
  triceratops: {
    species: 'triceratops',
    completedVp: 22,
    shapeRows: 2,
    shapeCols: 3,
    optionalFlip: false,
    pieces: [
      { row: 0, col: 0, incompleteValue: 4, artKey: 'triceratops-r0c0' },
      { row: 0, col: 1, incompleteValue: 4, artKey: 'triceratops-r0c1' },
      { row: 0, col: 2, incompleteValue: 1, artKey: 'triceratops-r0c2' },
      { row: 1, col: 0, incompleteValue: 1, artKey: 'triceratops-r1c0' },
      { row: 1, col: 1, incompleteValue: 3, artKey: 'triceratops-r1c1' },
      { row: 1, col: 2, incompleteValue: 2, artKey: 'triceratops-r1c2' },
    ],
  },
};

/** Cloudinary version numbers for each tile art key. */
export const DFD_TILE_VERSIONS: Readonly<Record<string, number>> = {
  'velociraptor-r0': 1798248866,
  'velociraptor-r1': 1798248868,
  'deinosuchus-c0': 1798248851,
  'deinosuchus-c1': 1798248853,
  'spinosaurus-r0c0': 1798248870,
  'spinosaurus-r0c1': 1798248872,
  'spinosaurus-r1c0': 1798248874,
  'spinosaurus-r1c1': 1798248876,
  'pterodactyl-r0c0': 1798248856,
  'pterodactyl-r0c1': 1798248858,
  'pterodactyl-r1c0': 1798248861,
  'pterodactyl-r1c1': 1798248863,
  'tyrannosaurus-r0c0': 1798248890,
  'tyrannosaurus-r0c1': 1798248892,
  'tyrannosaurus-r0c2': 1798248894,
  'tyrannosaurus-r1c0': 1798248896,
  'tyrannosaurus-r1c1': 1798248898,
  'brontosaurus-r0c1': 1798248840,
  'brontosaurus-r0c2': 1798248842,
  'brontosaurus-r1c0': 1798248844,
  'brontosaurus-r1c1': 1798248847,
  'brontosaurus-r1c2': 1798248849,
  'stegosaurus-r0c1': 1798248879,
  'stegosaurus-r0c2': 1798248881,
  'stegosaurus-r1c0': 1798248883,
  'stegosaurus-r1c1': 1798248885,
  'stegosaurus-r1c2': 1798248887,
  'triceratops-r0c0': 1798248901,
  'triceratops-r0c1': 1798248903,
  'triceratops-r0c2': 1798248905,
  'triceratops-r1c0': 1798248907,
  'triceratops-r1c1': 1798248910,
  'triceratops-r1c2': 1798248912,
};

export const DFD_BACK_VERSIONS: Readonly<Record<DfdEra, number>> = {
  1: 1798248914,
  2: 1798248916,
  3: 1798248919,
};

export const DFD_DIGIT_VERSIONS: Readonly<Record<number, number>> = {
  0: 1798248921,
  1: 1798248923,
  2: 1798248925,
  3: 1798248928,
  4: 1798248930,
  5: 1798248932,
  6: 1798248934,
  7: 1798248937,
  8: 1798248939,
  9: 1798248941,
};

export const DFD_TOKEN_VERSIONS: Readonly<Record<DfdPaleoColor, { ortho: number; diag: number }>> =
  {
    purple: { ortho: 1798248943, diag: 1798248945 },
    green: { ortho: 1798248947, diag: 1798248950 },
    blue: { ortho: 1798248952, diag: 1798248954 },
    orange: { ortho: 1798248957, diag: 1798248959 },
  };

export const DFD_BADGE_VERSIONS: Readonly<Record<DfdSpecies, number>> = {
  triceratops: 1798248961,
  tyrannosaurus: 1798248963,
  brontosaurus: 1798248965,
  stegosaurus: 1798248967,
  spinosaurus: 1798248970,
  pterodactyl: 1798248972,
  deinosuchus: 1798248974,
  velociraptor: 1798248976,
};

export const DFD_ICON_VERSIONS = {
  hat: 1798248979,
  pickaxe: 1798248981,
  compass: 1798248983,
  trowel: 1798248986,
} as const;

export const DFD_ACHIEVEMENT_ASSETS = {
  icon: 'v1798249387/digging-for-dinos-icon.png',
  plate1: 'v1798249389/digging-for-dinos-plate-1.webp',
  chip: 'v1798249392/digging-for-dinos-chip.webp',
  plate2: 'v1798249397/digging-for-dinos-plate-2.mp4',
} as const;

export const DFD_ORTHOGONAL_DIRS: readonly [number, number][] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

export const DFD_DIAGONAL_DIRS: readonly [number, number][] = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];

export function dfdBoardSizeForPlayers(playerCount: number): 4 | 5 {
  return playerCount === 2 ? 4 : 5;
}

export function dfdInitialDealCount(playerCount: number): number {
  const size = dfdBoardSizeForPlayers(playerCount);
  return size * size;
}

export function dfdPieceKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function dfdSpeciesDef(species: DfdSpecies): DfdSpeciesDef {
  return DFD_SPECIES_DEFS[species];
}

export function dfdPieceDef(
  species: DfdSpecies,
  row: number,
  col: number,
): DfdPieceDef | undefined {
  return DFD_SPECIES_DEFS[species].pieces.find((p) => p.row === row && p.col === col);
}

/** Build one era's 33 fossil tile prototypes (no ids / era stamped yet). */
export function dfdEraTilePrototypes(): ReadonlyArray<{
  species: DfdSpecies;
  pieceRow: number;
  pieceCol: number;
  incompleteValue: number;
  artKey: string;
}> {
  const out: Array<{
    species: DfdSpecies;
    pieceRow: number;
    pieceCol: number;
    incompleteValue: number;
    artKey: string;
  }> = [];
  for (const species of DFD_SPECIES_ORDER) {
    const def = DFD_SPECIES_DEFS[species];
    for (const piece of def.pieces) {
      out.push({
        species,
        pieceRow: piece.row,
        pieceCol: piece.col,
        incompleteValue: piece.incompleteValue,
        artKey: piece.artKey,
      });
    }
  }
  return out;
}

export function assertDfdCatalogIntegrity(): void {
  const prototypes = dfdEraTilePrototypes();
  if (prototypes.length !== DIGGING_FOR_DINOS_TILES_PER_ERA) {
    throw new Error(
      `Digging for Dinos: expected ${DIGGING_FOR_DINOS_TILES_PER_ERA} tiles/era, got ${prototypes.length}`,
    );
  }
  if (DFD_SPECIES_ORDER.length !== 8) {
    throw new Error('Digging for Dinos: expected 8 species');
  }
  for (const species of DFD_SPECIES_ORDER) {
    const def = DFD_SPECIES_DEFS[species];
    const sum = def.pieces.reduce((acc, p) => acc + p.incompleteValue, 0);
    const expectedSum: Record<DfdSpecies, number> = {
      velociraptor: 2,
      deinosuchus: 2,
      spinosaurus: 9,
      pterodactyl: 11,
      tyrannosaurus: 12,
      brontosaurus: 12,
      stegosaurus: 12,
      triceratops: 15,
    };
    if (sum !== expectedSum[species]) {
      throw new Error(`${species}: incomplete sum ${sum} !== ${expectedSum[species]}`);
    }
    for (const piece of def.pieces) {
      if (!(piece.artKey in DFD_TILE_VERSIONS)) {
        throw new Error(`Missing tile version for ${piece.artKey}`);
      }
    }
  }
}

export function dfdCloudinaryPath(version: number, relativePath: string): string {
  return `v${version}/${DIGGING_FOR_DINOS_CLOUD_FOLDER}/${relativePath}`;
}

export function dfdCoverPath(): string {
  return dfdCloudinaryPath(DIGGING_FOR_DINOS_COVER_VERSION, 'cover');
}

export function dfdTilePath(artKey: string): string {
  const version = DFD_TILE_VERSIONS[artKey];
  if (version == null) throw new Error(`Unknown tile artKey ${artKey}`);
  return dfdCloudinaryPath(version, `tiles/${artKey}`);
}

export function dfdBackPath(era: DfdEra): string {
  return dfdCloudinaryPath(DFD_BACK_VERSIONS[era], `backs/back-${era}`);
}

export function dfdDigitPath(digit: number): string {
  const version = DFD_DIGIT_VERSIONS[digit];
  if (version == null) throw new Error(`Unknown digit ${digit}`);
  return dfdCloudinaryPath(version, `digits/digit-${digit}`);
}

export function dfdTokenPath(color: DfdPaleoColor, face: DfdPaleoFace): string {
  const versions = DFD_TOKEN_VERSIONS[color];
  const version = face === 'orthogonal' ? versions.ortho : versions.diag;
  const suffix = face === 'orthogonal' ? 'ortho' : 'diag';
  return dfdCloudinaryPath(version, `tokens/token-${color}-${suffix}`);
}

export function dfdBadgePath(species: DfdSpecies): string {
  return dfdCloudinaryPath(DFD_BADGE_VERSIONS[species], `badges/badge-${species}`);
}

export function dfdIconPath(icon: keyof typeof DFD_ICON_VERSIONS): string {
  return dfdCloudinaryPath(DFD_ICON_VERSIONS[icon], `icons/icon-${icon}`);
}
