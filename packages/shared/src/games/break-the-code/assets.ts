/** Break the Code — Cloudinary version map from game-assets-for-dev.json (40 game images). */

export const BREAK_THE_CODE_CLOUD_FOLDER = 'board-game-cafe/break-the-code';

export const BREAK_THE_CODE_COVER_VERSION = 1798423259;

/** Cipher tile fronts + tile-back. Green 5 is reused for both physical green tiles. */
export const BREAK_THE_CODE_TILE_VERSIONS = {
  'black-0': 1798423259,
  'black-1': 1798423259,
  'black-2': 1798423259,
  'black-3': 1798423259,
  'black-4': 1798423259,
  'black-6': 1798423261,
  'black-7': 1798423261,
  'black-8': 1798423262,
  'black-9': 1798423261,
  'green-5': 1798423262,
  'tile-back': 1798423262,
  'white-0': 1798423263,
  'white-1': 1798423264,
  'white-2': 1798423264,
  'white-3': 1798423264,
  'white-4': 1798423264,
  'white-6': 1798423264,
  'white-7': 1798423266,
  'white-8': 1798423266,
  'white-9': 1798423266,
} as const;

export const BREAK_THE_CODE_QUESTION_FRONT_VERSION = 1798423266;
export const BREAK_THE_CODE_QUESTION_BACK_VERSION = 1798423266;
export const BREAK_THE_CODE_SCREEN_VERSION = 1798423267;
export const BREAK_THE_CODE_NOTEPAD_VERSION = 1798423268;
export const BREAK_THE_CODE_REFERENCE_GUIDE_VERSION = 1798423268;

export const BREAK_THE_CODE_GUIDE_VERSIONS = {
  'center-tiles': 1798423268,
  'icon-gears-black': 1798423269,
  'icon-lock': 1798423269,
  'icon-players-2': 1798423269,
  'icon-players-3-4': 1798423270,
  'icon-question': 1798423271,
  'icon-slash': 1798423271,
  'icon-sort-gears': 1798423271,
  'letter-a': 1798423271,
  'letter-b': 1798423271,
  'letter-c': 1798423272,
  'letter-d': 1798423273,
  'letter-e': 1798423273,
  'slot-placeholder': 1798423274,
} as const;

export type BtcGuideKey = keyof typeof BREAK_THE_CODE_GUIDE_VERSIONS;

/** Landscape blank question front (1039×744). */
export const BREAK_THE_CODE_QUESTION_CARD_ASPECT = '1039 / 744';

export function btcCloudinaryPath(version: number, relativePublicId: string): string {
  return `v${version}/${BREAK_THE_CODE_CLOUD_FOLDER}/${relativePublicId}`;
}

export function btcCoverPath(): string {
  return btcCloudinaryPath(BREAK_THE_CODE_COVER_VERSION, 'cover');
}
