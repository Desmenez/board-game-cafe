/**
 * Solstis Cloudinary asset map — centralized by tile / spirit id.
 * Fill versions here; client `imageMap` builds delivery URLs via `cloudinaryImage`.
 */

export const SOLSTIS_ID = 'solstis' as const;
export const SOLSTIS_TITLE = 'Solstis';
export const SOLSTIS_TITLE_TH = 'ซอลสทิส';
export const SOLSTIS_ACHIEVEMENT_TITLE = 'ผู้พิทักษ์ขุนเขา';

export const SOLSTIS_MIN_PLAYERS = 2;
export const SOLSTIS_MAX_PLAYERS = 2;

/** Printed land / rainbow tile aspect (≈763×1140). */
export const SOLSTIS_LAND_ASPECT = 763 / 1140;
/** Printed spirit token aspect (≈638×953). */
export const SOLSTIS_SPIRIT_ASPECT = 638 / 953;

export const SOLSTIS_CLOUD_NAME = 'dpkqjlk3g' as const;
export const SOLSTIS_CLOUD_FOLDER = 'board-game-cafe/solstis' as const;

export type SolstisAssetRef = { version: number; publicId: string };

export function solstisCloudinaryUrl(ref: SolstisAssetRef | null | undefined): string {
  if (!ref?.version || !ref.publicId) return '';
  return `https://res.cloudinary.com/${SOLSTIS_CLOUD_NAME}/image/upload/q_auto/f_auto/v${ref.version}/${ref.publicId}`;
}

function landRef(version: number, id: string): SolstisAssetRef {
  return { version, publicId: `${SOLSTIS_CLOUD_FOLDER}/land/${id}.webp` };
}

function spiritRef(version: number, id: string): SolstisAssetRef {
  return { version, publicId: `${SOLSTIS_CLOUD_FOLDER}/spirits/${id}.webp` };
}

export const SOLSTIS_COVER: SolstisAssetRef = {
  version: 1798421215,
  publicId: `${SOLSTIS_CLOUD_FOLDER}/cover.webp`,
};

export const SOLSTIS_COVER_VERSION = SOLSTIS_COVER.version;

export function solstisCoverUrl(): string {
  return solstisCloudinaryUrl(SOLSTIS_COVER);
}

/** Land tile art keyed by `land-<row>-<column>`. */
export const SOLSTIS_LAND_ASSETS: Readonly<Record<string, SolstisAssetRef>> = {
  'land-1-7': landRef(1798421213, 'land-1-7'),
  'land-1-4': landRef(1798421214, 'land-1-4'),
  'land-1-5': landRef(1798421214, 'land-1-5'),
  'land-1-6': landRef(1798421214, 'land-1-6'),
  'land-2-3': landRef(1798421214, 'land-2-3'),
  'land-2-4': landRef(1798421216, 'land-2-4'),
  'land-2-5': landRef(1798421216, 'land-2-5'),
  'land-2-6': landRef(1798421216, 'land-2-6'),
  'land-2-7': landRef(1798421216, 'land-2-7'),
  'land-2-8': landRef(1798421216, 'land-2-8'),
  'land-3-2': landRef(1798421217, 'land-3-2'),
  'land-3-3': landRef(1798421219, 'land-3-3'),
  'land-3-4': landRef(1798421219, 'land-3-4'),
  'land-3-5': landRef(1798421219, 'land-3-5'),
  'land-3-6': landRef(1798421219, 'land-3-6'),
  'land-3-7': landRef(1798421219, 'land-3-7'),
  'land-3-8': landRef(1798421220, 'land-3-8'),
  'land-3-9': landRef(1798421221, 'land-3-9'),
  'land-4-1': landRef(1798421221, 'land-4-1'),
  'land-4-2': landRef(1798421221, 'land-4-2'),
  'land-4-10': landRef(1798421221, 'land-4-10'),
  'land-4-3': landRef(1798421222, 'land-4-3'),
  'land-4-4': landRef(1798421222, 'land-4-4'),
  'land-4-5': landRef(1798421224, 'land-4-5'),
  'land-4-6': landRef(1798421224, 'land-4-6'),
  'land-4-7': landRef(1798421224, 'land-4-7'),
  'land-4-8': landRef(1798421224, 'land-4-8'),
  'land-4-9': landRef(1798421224, 'land-4-9'),
  'land-5-1': landRef(1798421225, 'land-5-1'),
  'land-5-2': landRef(1798421226, 'land-5-2'),
  'land-5-10': landRef(1798421226, 'land-5-10'),
  'land-5-3': landRef(1798421227, 'land-5-3'),
  'land-5-4': landRef(1798421227, 'land-5-4'),
  'land-5-5': landRef(1798421227, 'land-5-5'),
  'land-5-6': landRef(1798421227, 'land-5-6'),
  'land-5-7': landRef(1798421228, 'land-5-7'),
  'land-5-8': landRef(1798421229, 'land-5-8'),
  'land-5-9': landRef(1798421229, 'land-5-9'),
  'land-6-1': landRef(1798421229, 'land-6-1'),
  'land-6-2': landRef(1798421230, 'land-6-2'),
  'land-6-10': landRef(1798421230, 'land-6-10'),
  'land-6-3': landRef(1798421231, 'land-6-3'),
  'land-6-4': landRef(1798421232, 'land-6-4'),
  'land-6-5': landRef(1798421232, 'land-6-5'),
  'land-6-6': landRef(1798421232, 'land-6-6'),
  'land-6-7': landRef(1798421232, 'land-6-7'),
  'land-6-8': landRef(1798421232, 'land-6-8'),
  'land-6-9': landRef(1798421233, 'land-6-9'),
};

export const SOLSTIS_RAINBOW_ASSET: SolstisAssetRef = {
  version: 1798421234,
  publicId: `${SOLSTIS_CLOUD_FOLDER}/rainbow/rainbow.webp`,
};

export const SOLSTIS_LAND_BACK_ASSET: SolstisAssetRef = {
  version: 1798421240,
  publicId: `${SOLSTIS_CLOUD_FOLDER}/backs/land-back.webp`,
};

export const SOLSTIS_SPIRIT_BACK_ASSET: SolstisAssetRef = {
  version: 1798421241,
  publicId: `${SOLSTIS_CLOUD_FOLDER}/backs/spirit-back.webp`,
};

export const SOLSTIS_SPIRITS_REFERENCE_ASSET: SolstisAssetRef = {
  version: 1798421241,
  publicId: `${SOLSTIS_CLOUD_FOLDER}/reference/spirits-reference.webp`,
};

export const SOLSTIS_SPIRIT_ASSETS: Readonly<Record<string, SolstisAssetRef>> = {
  bear: spiritRef(1798421235, 'bear'),
  beetle: spiritRef(1798421235, 'beetle'),
  bumblebee: spiritRef(1798421235, 'bumblebee'),
  butterfly: spiritRef(1798421235, 'butterfly'),
  deer: spiritRef(1798421236, 'deer'),
  dragonfly: spiritRef(1798421236, 'dragonfly'),
  evil: spiritRef(1798421237, 'evil'),
  eagle: spiritRef(1798421238, 'eagle'),
  marmot: spiritRef(1798421238, 'marmot'),
  ladybug: spiritRef(1798421238, 'ladybug'),
  sparrow: spiritRef(1798421239, 'sparrow'),
  salamander: spiritRef(1798421239, 'salamander'),
  trout: spiritRef(1798421240, 'trout'),
  squirrel: spiritRef(1798421240, 'squirrel'),
  wolf: spiritRef(1798421241, 'wolf'),
};

/** Achievement cosmetics — top-level public ids under board-game-cafe-achievements delivery. */
export const SOLSTIS_ACHIEVEMENT_ASSETS = {
  icon: 'v1798421243/solstis-icon.png',
  plate1: 'v1798421242/solstis-plate-1.webp',
  chip: 'v1798421243/solstis-chip.webp',
  plate2: 'v1798421246/solstis-plate-2.mp4',
} as const;

export function solstisLandAssetUrl(tileId: string): string {
  return solstisCloudinaryUrl(SOLSTIS_LAND_ASSETS[tileId] ?? null);
}

export function solstisSpiritAssetUrl(spiritId: string): string {
  return solstisCloudinaryUrl(SOLSTIS_SPIRIT_ASSETS[spiritId] ?? null);
}

export function solstisRainbowAssetUrl(): string {
  return solstisCloudinaryUrl(SOLSTIS_RAINBOW_ASSET);
}

export function solstisLandBackUrl(): string {
  return solstisCloudinaryUrl(SOLSTIS_LAND_BACK_ASSET);
}

export function solstisSpiritBackUrl(): string {
  return solstisCloudinaryUrl(SOLSTIS_SPIRIT_BACK_ASSET);
}

export function solstisSpiritsReferenceUrl(): string {
  return solstisCloudinaryUrl(SOLSTIS_SPIRITS_REFERENCE_ASSET);
}

/** Cloudinary path segment for imageMap: `v{version}/{publicId}`. */
export function solstisAssetPath(ref: SolstisAssetRef): string {
  return `v${ref.version}/${ref.publicId}`;
}
