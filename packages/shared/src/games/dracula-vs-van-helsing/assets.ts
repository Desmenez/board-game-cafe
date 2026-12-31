import {
  DRACULA_VS_VAN_HELSING_CLOUD_FOLDER,
  DVH_COLORS,
  DVH_VALUES,
  type DvhColor,
  type DvhValue,
} from './types.js';

/**
 * Cloudinary versions from `game-assets-for-dev.json` (print-and-play upload batch).
 * Paths: `board-game-cafe/dracula-vs-van-helsing/{cover,cards,boards,tokens}/…`
 * Card back public id is `cards/card-back` (not `cards/back`).
 */

export const DVH_COVER_VERSION = 1798709471;
export const DVH_CARD_BACK_VERSION = 1798709472;

export const DVH_CARD_FACE_VERSIONS: Record<DvhColor, Record<DvhValue, number>> = {
  red: {
    1: 1798709479,
    2: 1798709479,
    3: 1798709479,
    4: 1798709480,
    5: 1798709479,
    6: 1798709480,
    7: 1798709481,
    8: 1798709482,
  },
  yellow: {
    1: 1798709482,
    2: 1798709482,
    3: 1798709482,
    4: 1798709483,
    5: 1798709484,
    6: 1798709485,
    7: 1798709484,
    8: 1798709485,
  },
  purple: {
    1: 1798709474,
    2: 1798709474,
    3: 1798709477,
    4: 1798709476,
    5: 1798709477,
    6: 1798709477,
    7: 1798709477,
    8: 1798709477,
  },
  green: {
    1: 1798709472,
    2: 1798709471,
    3: 1798709472,
    4: 1798709471,
    5: 1798709474,
    6: 1798709474,
    7: 1798709474,
    8: 1798709474,
  },
};

export const DVH_BOARD_VERSIONS = {
  cityBoard: 1798709487,
  cityBoardBack: 1798709485,
  colorRankingBoard: 1798709487,
  colorRankingBoardBack: 1798709487,
} as const;

export const DVH_COLOR_TOKEN_VERSIONS: Record<DvhColor, number> = {
  red: 1798709488,
  yellow: 1798709489,
  purple: 1798709487,
  green: 1798709487,
};

export const DVH_HP_TOKEN_VERSION = 1798709490;
export const DVH_HP_TOKEN_BACK_VERSION = 1798709489;

/** human-{color}-{1..5} — portrait fronts */
export const DVH_HUMAN_TOKEN_VERSIONS: Record<DvhColor, Record<1 | 2 | 3 | 4 | 5, number>> = {
  red: { 1: 1798709493, 2: 1798709494, 3: 1798709494, 4: 1798709494, 5: 1798709495 },
  yellow: { 1: 1798709495, 2: 1798709495, 3: 1798709496, 4: 1798709497, 5: 1798709496 },
  purple: { 1: 1798709492, 2: 1798709492, 3: 1798709492, 4: 1798709493, 5: 1798709493 },
  green: { 1: 1798709490, 2: 1798709490, 3: 1798709490, 4: 1798709491, 5: 1798709491 },
};

/** vampire-{color}-{n} is the back of human-{color}-{n} */
export const DVH_VAMPIRE_TOKEN_VERSIONS: Record<DvhColor, Record<1 | 2 | 3 | 4 | 5, number>> = {
  red: { 1: 1798709501, 2: 1798709502, 3: 1798709502, 4: 1798709502, 5: 1798709502 },
  yellow: { 1: 1798709503, 2: 1798709504, 3: 1798709504, 4: 1798709504, 5: 1798709504 },
  purple: { 1: 1798709499, 2: 1798709500, 3: 1798709500, 4: 1798709500, 5: 1798709501 },
  green: { 1: 1798709497, 2: 1798709497, 3: 1798709498, 4: 1798709498, 5: 1798709499 },
};

/** Suit icons from the print art (for reference / UI labels). */
export const DVH_SUIT_ICON: Record<DvhColor, 'drop' | 'cross' | 'coffin' | 'candle'> = {
  red: 'drop',
  yellow: 'cross',
  purple: 'coffin',
  green: 'candle',
};

export function dvhCloudinaryPath(relative: string, version: number): string {
  return `v${version}/${DRACULA_VS_VAN_HELSING_CLOUD_FOLDER}/${relative}`;
}

export function dvhCoverPath(): string {
  return dvhCloudinaryPath('cover', DVH_COVER_VERSION);
}

export function dvhCardFacePath(color: DvhColor, value: DvhValue): string {
  return dvhCloudinaryPath(`cards/${color}-${value}`, DVH_CARD_FACE_VERSIONS[color][value]);
}

export function dvhCardBackPath(): string {
  return dvhCloudinaryPath('cards/card-back', DVH_CARD_BACK_VERSION);
}

export function dvhCityBoardPath(): string {
  return dvhCloudinaryPath('boards/city-board', DVH_BOARD_VERSIONS.cityBoard);
}

export function dvhColorRankingBoardPath(): string {
  return dvhCloudinaryPath('boards/color-ranking-board', DVH_BOARD_VERSIONS.colorRankingBoard);
}

export function dvhColorTokenPath(color: DvhColor): string {
  return dvhCloudinaryPath(`tokens/color-token-${color}`, DVH_COLOR_TOKEN_VERSIONS[color]);
}

export function dvhHpTokenPath(): string {
  return dvhCloudinaryPath('tokens/hp-token', DVH_HP_TOKEN_VERSION);
}

export function dvhHpTokenBackPath(): string {
  return dvhCloudinaryPath('tokens/hp-token-back', DVH_HP_TOKEN_BACK_VERSION);
}

export type DvhCitizenTokenIndex = 1 | 2 | 3 | 4 | 5;

export function dvhHumanTokenPath(color: DvhColor, n: DvhCitizenTokenIndex): string {
  return dvhCloudinaryPath(`tokens/human-${color}-${n}`, DVH_HUMAN_TOKEN_VERSIONS[color][n]);
}

export function dvhVampireTokenPath(color: DvhColor, n: DvhCitizenTokenIndex): string {
  return dvhCloudinaryPath(`tokens/vampire-${color}-${n}`, DVH_VAMPIRE_TOKEN_VERSIONS[color][n]);
}

/** District column → citizen suit color (5th district reuses red). */
export function dvhDistrictCitizenColor(districtIndex: number): DvhColor {
  return DVH_COLORS[districtIndex % DVH_COLORS.length]!;
}

/** @deprecated Prefer typed helpers above — kept for older callers. */
export function dvhBoardPath(): string {
  return dvhCityBoardPath();
}

/** @deprecated Prefer dvhColorTokenPath / citizen helpers. */
export function dvhTokenPath(kind: 'human' | 'vampire' | 'hp' | DvhColor): string {
  if (kind === 'hp') return dvhHpTokenPath();
  if (kind === 'human') return dvhHumanTokenPath('red', 1);
  if (kind === 'vampire') return dvhVampireTokenPath('red', 1);
  return dvhColorTokenPath(kind);
}

/** Sanity: every face/value has a version entry. */
export function dvhAssertAssetCoverage(): boolean {
  for (const color of DVH_COLORS) {
    for (const value of DVH_VALUES) {
      if (!DVH_CARD_FACE_VERSIONS[color][value]) return false;
    }
  }
  return true;
}
