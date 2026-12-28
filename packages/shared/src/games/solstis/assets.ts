/**
 * Solstis Cloudinary asset map — centralized by tile / spirit id.
 * Real versions and achievement cosmetics will be filled in a follow-up upload.
 * Until then, URL helpers return empty strings so the client can fall back to CSS/SVG.
 */

export const SOLSTIS_ID = 'solstis' as const;
export const SOLSTIS_TITLE = 'Solstis';
export const SOLSTIS_TITLE_TH = 'ซอลสทิส';
export const SOLSTIS_ACHIEVEMENT_TITLE = 'จุดไฟบนยอดเขา!';

export const SOLSTIS_MIN_PLAYERS = 2;
export const SOLSTIS_MAX_PLAYERS = 2;

export const SOLSTIS_CLOUD_NAME = 'dpkqjlk3g' as const;
export const SOLSTIS_CLOUD_FOLDER = 'board-game-cafe/solstis' as const;

export type SolstisAssetRef = { version: string; publicId: string };

export function solstisCloudinaryUrl(ref: SolstisAssetRef | null | undefined): string {
  if (!ref?.version || !ref.publicId) return '';
  return `https://res.cloudinary.com/${SOLSTIS_CLOUD_NAME}/image/upload/q_auto/f_auto/${ref.version}/${ref.publicId}`;
}

/** Cover / lobby thumbnail — empty until uploaded. */
export const SOLSTIS_COVER: SolstisAssetRef | null = null;

export function solstisCoverUrl(): string {
  return solstisCloudinaryUrl(SOLSTIS_COVER);
}

/** Land tile art keyed by `land-<row>-<column>`. */
export const SOLSTIS_LAND_ASSETS: Readonly<Record<string, SolstisAssetRef | null>> = {
  'land-1-4': null,
  'land-1-5': null,
  'land-1-6': null,
  'land-1-7': null,
  'land-2-3': null,
  'land-2-4': null,
  'land-2-5': null,
  'land-2-6': null,
  'land-2-7': null,
  'land-2-8': null,
  'land-3-2': null,
  'land-3-3': null,
  'land-3-4': null,
  'land-3-5': null,
  'land-3-6': null,
  'land-3-7': null,
  'land-3-8': null,
  'land-3-9': null,
  'land-4-1': null,
  'land-4-2': null,
  'land-4-3': null,
  'land-4-4': null,
  'land-4-5': null,
  'land-4-6': null,
  'land-4-7': null,
  'land-4-8': null,
  'land-4-9': null,
  'land-4-10': null,
  'land-5-1': null,
  'land-5-2': null,
  'land-5-3': null,
  'land-5-4': null,
  'land-5-5': null,
  'land-5-6': null,
  'land-5-7': null,
  'land-5-8': null,
  'land-5-9': null,
  'land-5-10': null,
  'land-6-1': null,
  'land-6-2': null,
  'land-6-3': null,
  'land-6-4': null,
  'land-6-5': null,
  'land-6-6': null,
  'land-6-7': null,
  'land-6-8': null,
  'land-6-9': null,
  'land-6-10': null,
};

export const SOLSTIS_RAINBOW_ASSET: SolstisAssetRef | null = null;
export const SOLSTIS_LAND_BACK_ASSET: SolstisAssetRef | null = null;
export const SOLSTIS_SPIRIT_BACK_ASSET: SolstisAssetRef | null = null;

export const SOLSTIS_SPIRIT_ASSETS: Readonly<Record<string, SolstisAssetRef | null>> = {
  trout: null,
  deer: null,
  bear: null,
  eagle: null,
  beetle: null,
  dragonfly: null,
  marmot: null,
  squirrel: null,
  wolf: null,
  bumblebee: null,
  sparrow: null,
  ladybug: null,
  butterfly: null,
  salamander: null,
  evil: null,
};

/** Achievement cosmetic public ids (fill versions when uploaded). */
export const SOLSTIS_ACHIEVEMENT_ASSETS = {
  icon: 'solstis-icon',
  plate1: 'solstis-plate-1',
  chip: 'solstis-chip',
  plate2: 'solstis-plate-2.mp4',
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
