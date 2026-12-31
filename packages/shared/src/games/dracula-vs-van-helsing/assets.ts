import { DRACULA_VS_VAN_HELSING_CLOUD_FOLDER, type DvhColor, type DvhValue } from './types.js';

/**
 * Cloudinary public ids under `board-game-cafe/dracula-vs-van-helsing/`.
 * Versions are placeholders (0) until art is uploaded — client falls back to CSS/SVG onError.
 */
export const DVH_COVER_VERSION = 0;

export function dvhCloudinaryPath(publicId: string, version = DVH_COVER_VERSION): string {
  if (!version) return `${DRACULA_VS_VAN_HELSING_CLOUD_FOLDER}/${publicId}`;
  return `v${version}/${DRACULA_VS_VAN_HELSING_CLOUD_FOLDER}/${publicId}`;
}

export function dvhCoverPath(): string {
  return dvhCloudinaryPath('cover', DVH_COVER_VERSION);
}

export function dvhCardFacePath(color: DvhColor, value: DvhValue): string {
  return dvhCloudinaryPath(`cards/${color}-${value}`, DVH_COVER_VERSION);
}

export function dvhCardBackPath(): string {
  return dvhCloudinaryPath('cards/back', DVH_COVER_VERSION);
}

export function dvhBoardPath(): string {
  return dvhCloudinaryPath('board', DVH_COVER_VERSION);
}

export function dvhTokenPath(kind: 'human' | 'vampire' | 'hp' | DvhColor): string {
  return dvhCloudinaryPath(`tokens/${kind}`, DVH_COVER_VERSION);
}
