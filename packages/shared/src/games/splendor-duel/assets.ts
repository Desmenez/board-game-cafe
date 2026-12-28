/**
 * Splendor Duel — centralized Cloudinary image mappings by card / token id.
 *
 * Delivery via `q_auto/f_auto`. Public ids include `.webp` as uploaded.
 */

import { SD_CARD_DEFS, SPLENDOR_DUEL_CLOUD_FOLDER } from './catalog.js';
import type { SdTokenColor } from './catalog.js';

export const SPLENDOR_DUEL_COVER_VERSION = 1798420863;
export const SPLENDOR_DUEL_BOARD_FRONT_VERSION = 1798420907;
export const SPLENDOR_DUEL_BOARD_BACK_VERSION = 1798420907;

/** Card face versions keyed by catalog id. */
export const SD_CARD_VERSIONS: Readonly<Record<string, number>> = Object.freeze({
  'l1-01': 1798420862,
  'l1-02': 1798420862,
  'l1-03': 1798420862,
  'l1-04': 1798420862,
  'l1-05': 1798420862,
  'l1-06': 1798420865,
  'l1-07': 1798420865,
  'l1-08': 1798420865,
  'l1-09': 1798420865,
  'l1-10': 1798420865,
  'l1-11': 1798420866,
  'l1-12': 1798420868,
  'l1-13': 1798420868,
  'l1-14': 1798420868,
  'l1-15': 1798420868,
  'l1-16': 1798420869,
  'l1-17': 1798420870,
  'l1-18': 1798420871,
  'l1-19': 1798420871,
  'l1-20': 1798420871,
  'l1-21': 1798420871,
  'l1-22': 1798420873,
  'l1-23': 1798420873,
  'l1-24': 1798420874,
  'l1-25': 1798420874,
  'l1-26': 1798420874,
  'l1-27': 1798420874,
  'l1-28': 1798420876,
  'l1-29': 1798420877,
  'l1-30': 1798420877,
  'l2-01': 1798420877,
  'l2-02': 1798420878,
  'l2-03': 1798420878,
  'l2-04': 1798420879,
  'l2-05': 1798420880,
  'l2-06': 1798420880,
  'l2-07': 1798420880,
  'l2-08': 1798420880,
  'l2-09': 1798420881,
  'l2-10': 1798420883,
  'l2-11': 1798420883,
  'l2-12': 1798420883,
  'l2-13': 1798420883,
  'l2-14': 1798420883,
  'l2-15': 1798420884,
  'l2-16': 1798420886,
  'l2-17': 1798420886,
  'l2-18': 1798420887,
  'l2-19': 1798420886,
  'l2-20': 1798420887,
  'l2-21': 1798420887,
  'l2-22': 1798420888,
  'l2-23': 1798420889,
  'l2-24': 1798420889,
  'l3-01': 1798420890,
  'l3-02': 1798420890,
  'l3-03': 1798420890,
  'l3-04': 1798420892,
  'l3-05': 1798420892,
  'l3-06': 1798420892,
  'l3-07': 1798420893,
  'l3-08': 1798420893,
  'l3-09': 1798420894,
  'l3-10': 1798420895,
  'l3-11': 1798420895,
  'l3-12': 1798420895,
  'l3-13': 1798420896,
  'royal-extra-turn': 1798420898,
  'royal-privilege': 1798420900,
  'royal-prestige': 1798420899,
  'royal-steal': 1798420900,
});

/** Deck / royal backs + victory tiles (under cards/). */
export const SD_CARD_BACK_VERSIONS: Readonly<Record<string, number>> = Object.freeze({
  'level-1-back': 1798420897,
  'level-2-back': 1798420897,
  'level-3-back': 1798420898,
  'royal-back': 1798420898,
  'victory-tile': 1798420901,
  'victory-tile-back': 1798420901,
});

/** Token file stem under tokens/ → Cloudinary version. */
export const SD_TOKEN_FILE_VERSIONS: Readonly<Record<string, number>> = Object.freeze({
  'gem-white': 1798420903,
  'gem-blue': 1798420901,
  'gem-green': 1798420902,
  'gem-red': 1798420902,
  'gem-black': 1798420901,
  pearl: 1798420904,
  gold: 1798420903,
  privilege: 1798420905,
});

/** Map game token color → Cloudinary file stem. */
export const SD_TOKEN_FILE_BY_COLOR: Readonly<Record<SdTokenColor, string>> = Object.freeze({
  white: 'gem-white',
  blue: 'gem-blue',
  green: 'gem-green',
  red: 'gem-red',
  black: 'gem-black',
  pearl: 'pearl',
  gold: 'gold',
});

/** @deprecated use SD_TOKEN_FILE_VERSIONS + SD_TOKEN_FILE_BY_COLOR */
export const SD_TOKEN_VERSIONS: Readonly<Record<string, number>> = Object.freeze(
  Object.fromEntries(
    Object.entries(SD_TOKEN_FILE_BY_COLOR).map(([color, file]) => [
      color,
      SD_TOKEN_FILE_VERSIONS[file] ?? 0,
    ]),
  ),
);

export const SD_MISC_VERSIONS: Readonly<Record<string, number>> = Object.freeze({
  privilege: 1798420905,
});

/** Legacy board version alias (front). */
export const SPLENDOR_DUEL_BOARD_VERSION = SPLENDOR_DUEL_BOARD_FRONT_VERSION;

export function sdCloudinaryUrl(version: number, publicId: string): string {
  if (!version) return '';
  return `https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v${version}/${publicId}`;
}

export function sdCoverUrl(): string {
  return sdCloudinaryUrl(SPLENDOR_DUEL_COVER_VERSION, `${SPLENDOR_DUEL_CLOUD_FOLDER}/cover.webp`);
}

export function sdBoardUrl(side: 'front' | 'back' = 'front'): string {
  const version =
    side === 'front' ? SPLENDOR_DUEL_BOARD_FRONT_VERSION : SPLENDOR_DUEL_BOARD_BACK_VERSION;
  return sdCloudinaryUrl(version, `${SPLENDOR_DUEL_CLOUD_FOLDER}/board/board-${side}.webp`);
}

export function sdCardUrl(cardId: string): string {
  const version = SD_CARD_VERSIONS[cardId] ?? 0;
  return sdCloudinaryUrl(version, `${SPLENDOR_DUEL_CLOUD_FOLDER}/cards/${cardId}.webp`);
}

export function sdCardBackUrl(level: 1 | 2 | 3 | 'royal'): string {
  const key =
    level === 'royal'
      ? 'royal-back'
      : level === 1
        ? 'level-1-back'
        : level === 2
          ? 'level-2-back'
          : 'level-3-back';
  const version = SD_CARD_BACK_VERSIONS[key] ?? 0;
  return sdCloudinaryUrl(version, `${SPLENDOR_DUEL_CLOUD_FOLDER}/cards/${key}.webp`);
}

export function sdVictoryTileUrl(side: 'front' | 'back' = 'front'): string {
  const key = side === 'front' ? 'victory-tile' : 'victory-tile-back';
  const version = SD_CARD_BACK_VERSIONS[key] ?? 0;
  return sdCloudinaryUrl(version, `${SPLENDOR_DUEL_CLOUD_FOLDER}/cards/${key}.webp`);
}

export function sdTokenUrl(tokenId: string): string {
  // Accept either color key (white) or file stem (gem-white)
  const file = SD_TOKEN_FILE_BY_COLOR[tokenId as SdTokenColor] ?? tokenId;
  const version = SD_TOKEN_FILE_VERSIONS[file] ?? 0;
  return sdCloudinaryUrl(version, `${SPLENDOR_DUEL_CLOUD_FOLDER}/tokens/${file}.webp`);
}

export function sdMiscUrl(id: string): string {
  const version = SD_MISC_VERSIONS[id] ?? SD_TOKEN_FILE_VERSIONS[id] ?? 0;
  return sdCloudinaryUrl(version, `${SPLENDOR_DUEL_CLOUD_FOLDER}/tokens/${id}.webp`);
}

/** Assert every catalog card has a Cloudinary version (dev / tests). */
export function assertSdAssetVersions(): void {
  for (const def of SD_CARD_DEFS) {
    if (!SD_CARD_VERSIONS[def.id]) {
      throw new Error(`Missing Splendor Duel card asset version: ${def.id}`);
    }
  }
}
