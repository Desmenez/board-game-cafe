/**
 * Splendor Duel — centralized Cloudinary image mappings by card / token id.
 *
 * Assets are still being uploaded. Leave versions empty / 0 for now; the client
 * falls back to CSS/SVG rendering. When art lands under
 * `board-game-cafe/splendor-duel/`, fill `SD_CARD_VERSIONS` / `SD_TOKEN_VERSIONS`
 * / cover / achievement cosmetics here (and in achievements.ts).
 */

import { SD_CARD_DEFS, SD_TOKEN_COLORS, SPLENDOR_DUEL_CLOUD_FOLDER } from './catalog.js';

/** Cover version — 0 means unset (no Cloudinary URL yet). */
export const SPLENDOR_DUEL_COVER_VERSION = 0;

/** Board art version — 0 means unset. */
export const SPLENDOR_DUEL_BOARD_VERSION = 0;

/**
 * Card face versions keyed by catalog id (`l1-01`, `royal-steal`, …)
 * plus backs (`back-1` / `back-2` / `back-3` / `back-royal`).
 * Missing / 0 → client uses CSS/SVG placeholder.
 */
export const SD_CARD_VERSIONS: Readonly<Record<string, number>> = Object.freeze(
  Object.fromEntries([
    ...SD_CARD_DEFS.map((c) => [c.id, 0] as const),
    ['back-1', 0],
    ['back-2', 0],
    ['back-3', 0],
    ['back-royal', 0],
  ]),
);

/** Token chip versions keyed by token color. */
export const SD_TOKEN_VERSIONS: Readonly<Record<string, number>> = Object.freeze(
  Object.fromEntries(SD_TOKEN_COLORS.map((c) => [c, 0] as const)),
);

/** Privilege scroll / misc UI tokens. */
export const SD_MISC_VERSIONS: Readonly<Record<string, number>> = Object.freeze({
  privilege: 0,
  bag: 0,
});

export function sdCloudinaryUrl(version: number, publicId: string): string {
  if (!version) return '';
  return `https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v${version}/${publicId}`;
}

export function sdCoverUrl(): string {
  return sdCloudinaryUrl(SPLENDOR_DUEL_COVER_VERSION, `${SPLENDOR_DUEL_CLOUD_FOLDER}/cover`);
}

export function sdBoardUrl(): string {
  return sdCloudinaryUrl(SPLENDOR_DUEL_BOARD_VERSION, `${SPLENDOR_DUEL_CLOUD_FOLDER}/board`);
}

export function sdCardUrl(cardId: string): string {
  const version = SD_CARD_VERSIONS[cardId] ?? 0;
  return sdCloudinaryUrl(version, `${SPLENDOR_DUEL_CLOUD_FOLDER}/cards/${cardId}`);
}

export function sdCardBackUrl(level: 1 | 2 | 3 | 'royal'): string {
  const key = level === 'royal' ? 'back-royal' : `back-${level}`;
  const version = SD_CARD_VERSIONS[key] ?? 0;
  return sdCloudinaryUrl(version, `${SPLENDOR_DUEL_CLOUD_FOLDER}/cards/${key}`);
}

export function sdTokenUrl(tokenId: string): string {
  const version = SD_TOKEN_VERSIONS[tokenId] ?? 0;
  return sdCloudinaryUrl(version, `${SPLENDOR_DUEL_CLOUD_FOLDER}/tokens/${tokenId}`);
}

export function sdMiscUrl(id: string): string {
  const version = SD_MISC_VERSIONS[id] ?? 0;
  return sdCloudinaryUrl(version, `${SPLENDOR_DUEL_CLOUD_FOLDER}/tokens/${id}`);
}
