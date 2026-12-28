/** Break the Code — constants, tile catalog, question defs. */

export {
  BREAK_THE_CODE_CLOUD_FOLDER,
  BREAK_THE_CODE_COVER_VERSION,
  BREAK_THE_CODE_GUIDE_VERSIONS,
  BREAK_THE_CODE_NOTEPAD_VERSION,
  BREAK_THE_CODE_QUESTION_BACK_VERSION,
  BREAK_THE_CODE_QUESTION_CARD_ASPECT,
  BREAK_THE_CODE_QUESTION_FRONT_VERSION,
  BREAK_THE_CODE_REFERENCE_GUIDE_VERSION,
  BREAK_THE_CODE_SCREEN_VERSION,
  BREAK_THE_CODE_TILE_VERSIONS,
  btcCloudinaryPath,
  btcCoverPath,
  type BtcGuideKey,
} from './assets.js';

export const BREAK_THE_CODE_ID = 'break-the-code' as const;
export const BREAK_THE_CODE_TITLE = 'Break the Code';
export const BREAK_THE_CODE_TITLE_TH = 'ถอดรหัส';
export const BREAK_THE_CODE_MIN_PLAYERS = 2;
export const BREAK_THE_CODE_MAX_PLAYERS = 4;

export type BtcTileColor = 'black' | 'white' | 'green';
export type BtcTileValue = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type BtcColumn = 'a' | 'b' | 'c' | 'd' | 'e';

export const BTC_COLUMNS_5: readonly BtcColumn[] = ['a', 'b', 'c', 'd', 'e'];
export const BTC_COLUMNS_4: readonly BtcColumn[] = ['a', 'b', 'c', 'd'];

export interface BtcTile {
  id: string;
  value: BtcTileValue;
  color: BtcTileColor;
}

export type BtcQuestionKind =
  | 'sum_left3'
  | 'sum_mid3'
  | 'sum_right3'
  | 'sum_all'
  | 'count_black'
  | 'count_white'
  | 'same_color_groups'
  | 'sum_black'
  | 'sum_white'
  | 'consecutive_groups'
  | 'where_0'
  | 'where_1_or_2'
  | 'where_3_or_4'
  | 'where_5'
  | 'where_6_or_7'
  | 'where_8_or_9'
  | 'middle_gt_4'
  | 'diff_hi_lo'
  | 'count_pairs'
  | 'count_even'
  | 'count_odd';

export interface BtcQuestionDef {
  id: number;
  kind: BtcQuestionKind;
  /** English descriptive wording from questions.json. */
  textEn: string;
  /** Thai UI copy rendered as HTML on the blank card (default). */
  textTh: string;
  /** When set, asker must pick one of these numbers. */
  choices?: readonly [number, number];
  /** Removed in 4-player setup (no single middle tile) — section 10 recommendation. */
  requiresFiveTiles?: boolean;
  /** Tagiron shared-info marker only; Iello respondents ignore this. */
  tagironShared?: boolean;
}

/**
 * Full 21-question list from questions.json (Tagiron wording, user-approved).
 * Thai is the default UI language. HTML overlays the blank question-card front.
 */
export const BTC_QUESTIONS: readonly BtcQuestionDef[] = [
  {
    id: 1,
    kind: 'sum_left3',
    textEn: 'Sum of the three leftmost tiles',
    textTh: 'ผลรวมของไทล์สามใบทางซ้ายสุด',
  },
  {
    id: 2,
    kind: 'sum_mid3',
    textEn: 'Sum of the three middle tiles',
    textTh: 'ผลรวมของไทล์สามใบตรงกลาง',
    requiresFiveTiles: true,
  },
  {
    id: 3,
    kind: 'sum_right3',
    textEn: 'Sum of the three rightmost tiles',
    textTh: 'ผลรวมของไทล์สามใบทางขวาสุด',
  },
  {
    id: 4,
    kind: 'sum_all',
    textEn: 'Sum of all tiles',
    textTh: 'ผลรวมของไทล์ทั้งหมด',
    tagironShared: true,
  },
  {
    id: 5,
    kind: 'count_black',
    textEn: 'How many black tiles?',
    textTh: 'คุณมีไทล์สีดำกี่ใบ',
  },
  {
    id: 6,
    kind: 'count_white',
    textEn: 'How many white tiles?',
    textTh: 'คุณมีไทล์สีขาวกี่ใบ',
  },
  {
    id: 7,
    kind: 'same_color_groups',
    textEn: 'Which neighboring tiles have the same color?',
    textTh: 'ไทล์ที่อยู่ติดกันและมีสีเดียวกัน\nอยู่ตำแหน่งใด',
  },
  {
    id: 8,
    kind: 'sum_black',
    textEn: 'Sum of black numbers',
    textTh: 'ผลรวมของตัวเลขบนไทล์สีดำ',
  },
  {
    id: 9,
    kind: 'sum_white',
    textEn: 'Sum of white numbers',
    textTh: 'ผลรวมของตัวเลขบนไทล์สีขาว',
  },
  {
    id: 10,
    kind: 'consecutive_groups',
    textEn: 'Which neighboring tiles have consecutive numbers?',
    textTh: 'ไทล์ที่อยู่ติดกันและมีตัวเลขเรียงต่อกัน\nอยู่ตำแหน่งใด',
  },
  {
    id: 11,
    kind: 'where_0',
    textEn: 'Where are your #0 tiles?',
    textTh: 'ไทล์เลข 0 ของคุณ\nอยู่ตำแหน่งใด',
  },
  {
    id: 12,
    kind: 'where_1_or_2',
    textEn: 'Where are your #1 or #2 tiles?',
    textTh: 'ไทล์เลข 1 หรือ 2 ของคุณ\nอยู่ตำแหน่งใด',
    choices: [1, 2],
  },
  {
    id: 13,
    kind: 'where_3_or_4',
    textEn: 'Where are your #3 or #4 tiles?',
    textTh: 'ไทล์เลข 3 หรือ 4 ของคุณ\nอยู่ตำแหน่งใด',
    choices: [3, 4],
  },
  {
    id: 14,
    kind: 'where_5',
    textEn: 'Where are your #5 tiles?',
    textTh: 'ไทล์เลข 5 ของคุณ\nอยู่ตำแหน่งใด',
  },
  {
    id: 15,
    kind: 'where_6_or_7',
    textEn: 'Where are your #6 or #7 tiles?',
    textTh: 'ไทล์เลข 6 หรือ 7 ของคุณ\nอยู่ตำแหน่งใด',
    choices: [6, 7],
  },
  {
    id: 16,
    kind: 'where_8_or_9',
    textEn: 'Where are your #8 or #9 tiles?',
    textTh: 'ไทล์เลข 8 หรือ 9 ของคุณ\nอยู่ตำแหน่งใด',
    choices: [8, 9],
  },
  {
    id: 17,
    kind: 'middle_gt_4',
    textEn: 'Is your middle tile (c) greater than 4?',
    textTh: 'ไทล์ตรงกลาง (c) ของคุณ\nมีค่ามากกว่า 4 หรือไม่',
    requiresFiveTiles: true,
    tagironShared: true,
  },
  {
    id: 18,
    kind: 'diff_hi_lo',
    textEn: 'Difference between highest and lowest tiles',
    textTh: 'ผลต่างระหว่างไทล์ที่มีค่า\nมากที่สุดกับน้อยที่สุด',
    tagironShared: true,
  },
  {
    id: 19,
    kind: 'count_pairs',
    textEn: 'How many pairs of equal numbers?',
    textTh: 'คุณมีไทล์เลขเดียวกันเป็นคู่กี่คู่',
  },
  {
    id: 20,
    kind: 'count_even',
    textEn: 'How many even tiles?',
    textTh: 'คุณมีไทล์เลขคู่กี่ใบ',
  },
  {
    id: 21,
    kind: 'count_odd',
    textEn: 'How many odd tiles?',
    textTh: 'คุณมีไทล์เลขคี่กี่ใบ',
  },
] as const;

export function btcQuestionById(id: number): BtcQuestionDef | undefined {
  return BTC_QUESTIONS.find((q) => q.id === id);
}

export function btcTilesPerPlayer(playerCount: number): 4 | 5 {
  return playerCount === 4 ? 4 : 5;
}

export function btcColumnsForPlayerCount(playerCount: number): readonly BtcColumn[] {
  return playerCount === 4 ? BTC_COLUMNS_4 : BTC_COLUMNS_5;
}

/** Full physical set: black 0–9 (no 5), white 0–9 (no 5), two green 5s. */
export function btcBuildFullTileSet(): BtcTile[] {
  const tiles: BtcTile[] = [];
  for (const value of [0, 1, 2, 3, 4, 6, 7, 8, 9] as const) {
    tiles.push({ id: `btc-black-${value}`, value, color: 'black' });
    tiles.push({ id: `btc-white-${value}`, value, color: 'white' });
  }
  tiles.push({ id: 'btc-green-5-a', value: 5, color: 'green' });
  tiles.push({ id: 'btc-green-5-b', value: 5, color: 'green' });
  if (tiles.length !== 20) {
    throw new Error(`Break the Code tile set must be 20, got ${tiles.length}`);
  }
  return tiles;
}

const COLOR_ORDER: Record<BtcTileColor, number> = { black: 0, green: 1, white: 2 };

/** Ascending value; same value → black left of white. Greens are identical. */
export function btcSortTiles(tiles: readonly BtcTile[]): BtcTile[] {
  return [...tiles].sort((a, b) => {
    if (a.value !== b.value) return a.value - b.value;
    return COLOR_ORDER[a.color] - COLOR_ORDER[b.color];
  });
}

export function btcTileArtKey(tile: Pick<BtcTile, 'color' | 'value'>): string {
  return `${tile.color}-${tile.value}`;
}

/** Achievement cosmetics under board-game-cafe-achievements/break-the-code/. */
export function btcAchievementAssets(): {
  icon: string;
  plate1: string;
  chip: string;
  plate2: string;
} {
  return {
    icon: 'v1798423525/break-the-code-icon.png',
    plate1: 'v1798423528/break-the-code-plate-1.webp',
    chip: 'v1798423532/break-the-code-chip.webp',
    plate2: 'v1798423536/break-the-code-plate-2.mp4',
  };
}

export const BREAK_THE_CODE_ACHIEVEMENT_TITLE = 'ยอดนักถอดรหัส';
