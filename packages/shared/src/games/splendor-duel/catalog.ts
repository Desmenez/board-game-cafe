/** Splendor Duel — card catalog, constants, spiral board order. */

export const SPLENDOR_DUEL_ID = 'splendor-duel' as const;
export const SPLENDOR_DUEL_TITLE = 'Splendor Duel';
export const SPLENDOR_DUEL_TITLE_TH = 'สเพลนเดอร์ ดวล';
export const SPLENDOR_DUEL_ACHIEVEMENT_TITLE = 'เจ้าแห่งอัญมณีคู่ต่อสู้';

export const SPLENDOR_DUEL_MIN_PLAYERS = 2;
export const SPLENDOR_DUEL_MAX_PLAYERS = 2;

export const SPLENDOR_DUEL_CLOUD_FOLDER = 'board-game-cafe/splendor-duel';

export const SD_BOARD_SIZE = 5;
export const SD_MAX_TOKENS_IN_HAND = 10;
export const SD_MAX_RESERVED = 3;
export const SD_PRIVILEGE_COUNT = 3;
export const SD_VICTORY_PRESTIGE = 20;
export const SD_VICTORY_CROWNS = 10;
export const SD_VICTORY_COLOR_PRESTIGE = 10;

export type SdGemColor = 'white' | 'blue' | 'green' | 'red' | 'black';
export type SdTokenColor = SdGemColor | 'pearl' | 'gold';
export type SdBonusColor = SdGemColor | 'associate';
export type SdAbility = 'extra_turn' | 'take_matching_gem' | 'privilege' | 'steal';
export type SdCardLevel = 1 | 2 | 3;

export const SD_GEM_COLORS: readonly SdGemColor[] = [
  'white',
  'blue',
  'green',
  'red',
  'black',
] as const;

export const SD_TOKEN_COLORS: readonly SdTokenColor[] = [
  'white',
  'blue',
  'green',
  'red',
  'black',
  'pearl',
  'gold',
] as const;

export const SD_GEM_LABEL_TH: Readonly<Record<SdGemColor, string>> = {
  white: 'ขาว',
  blue: 'น้ำเงิน',
  green: 'เขียว',
  red: 'แดง',
  black: 'ดำ',
};

export const SD_TOKEN_LABEL_TH: Readonly<Record<SdTokenColor, string>> = {
  white: 'ขาว',
  blue: 'น้ำเงิน',
  green: 'เขียว',
  red: 'แดง',
  black: 'ดำ',
  pearl: 'ไข่มุก',
  gold: 'ทอง',
};

export const SD_ABILITY_LABEL_TH: Readonly<Record<SdAbility, string>> = {
  extra_turn: 'เล่นอีกครั้ง',
  take_matching_gem: 'หยิบอัญมณีสีเดียวกัน',
  privilege: 'ได้รับสิทธิพิเศษ',
  steal: 'ขโมยโทเคน',
};

/** Token supply placed randomly on the 5×5 board at setup. */
export const SD_TOKEN_SUPPLY: Readonly<Record<SdTokenColor, number>> = {
  white: 4,
  blue: 4,
  green: 4,
  red: 4,
  black: 4,
  pearl: 2,
  gold: 3,
};

export const SD_TOTAL_TOKENS = 25;
export const SD_TOTAL_JEWEL_CARDS = 67;
export const SD_TOTAL_ROYAL_CARDS = 4;
export const SD_TOTAL_CARDS = 71;

/** Zero-indexed spiral from center — replenish / initial fill order. */
export const SD_SPIRAL_ORDER: readonly Readonly<{ row: number; col: number }>[] = [
  { row: 2, col: 2 },
  { row: 2, col: 1 },
  { row: 1, col: 1 },
  { row: 1, col: 2 },
  { row: 1, col: 3 },
  { row: 2, col: 3 },
  { row: 3, col: 3 },
  { row: 3, col: 2 },
  { row: 3, col: 1 },
  { row: 3, col: 0 },
  { row: 2, col: 0 },
  { row: 1, col: 0 },
  { row: 0, col: 0 },
  { row: 0, col: 1 },
  { row: 0, col: 2 },
  { row: 0, col: 3 },
  { row: 0, col: 4 },
  { row: 1, col: 4 },
  { row: 2, col: 4 },
  { row: 3, col: 4 },
  { row: 4, col: 4 },
  { row: 4, col: 3 },
  { row: 4, col: 2 },
  { row: 4, col: 1 },
  { row: 4, col: 0 },
] as const;

export interface SdCost {
  white: number;
  blue: number;
  green: number;
  red: number;
  black: number;
  pearl: number;
}

export interface SdCardDef {
  id: string;
  /** 0 = royal card */
  level: 0 | SdCardLevel;
  cost: SdCost;
  points: number;
  crowns: number;
  /** null = gray (no bonus); 'associate' = multicolor; else gem color */
  bonus: SdBonusColor | null;
  bonusCount: number;
  abilities: readonly SdAbility[];
}

export const SD_CARD_DEFS: readonly SdCardDef[] = [
  {
    id: 'l1-01',
    level: 1,
    cost: { white: 0, blue: 1, green: 1, red: 1, black: 1, pearl: 0 },
    points: 0,
    crowns: 0,
    bonus: 'white',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l1-02',
    level: 1,
    cost: { white: 0, blue: 3, green: 0, red: 0, black: 0, pearl: 0 },
    points: 0,
    crowns: 1,
    bonus: 'white',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l1-03',
    level: 1,
    cost: { white: 0, blue: 2, green: 2, red: 0, black: 0, pearl: 1 },
    points: 0,
    crowns: 0,
    bonus: 'white',
    bonusCount: 1,
    abilities: ['extra_turn'],
  },
  {
    id: 'l1-04',
    level: 1,
    cost: { white: 0, blue: 0, green: 0, red: 2, black: 2, pearl: 0 },
    points: 0,
    crowns: 0,
    bonus: 'white',
    bonusCount: 1,
    abilities: ['take_matching_gem'],
  },
  {
    id: 'l1-05',
    level: 1,
    cost: { white: 0, blue: 0, green: 2, red: 3, black: 0, pearl: 0 },
    points: 1,
    crowns: 0,
    bonus: 'white',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l1-06',
    level: 1,
    cost: { white: 1, blue: 0, green: 1, red: 1, black: 1, pearl: 0 },
    points: 0,
    crowns: 0,
    bonus: 'blue',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l1-07',
    level: 1,
    cost: { white: 0, blue: 0, green: 3, red: 0, black: 0, pearl: 0 },
    points: 0,
    crowns: 1,
    bonus: 'blue',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l1-08',
    level: 1,
    cost: { white: 0, blue: 0, green: 2, red: 2, black: 0, pearl: 1 },
    points: 0,
    crowns: 0,
    bonus: 'blue',
    bonusCount: 1,
    abilities: ['extra_turn'],
  },
  {
    id: 'l1-09',
    level: 1,
    cost: { white: 2, blue: 0, green: 0, red: 0, black: 2, pearl: 0 },
    points: 0,
    crowns: 0,
    bonus: 'blue',
    bonusCount: 1,
    abilities: ['take_matching_gem'],
  },
  {
    id: 'l1-10',
    level: 1,
    cost: { white: 0, blue: 0, green: 0, red: 2, black: 3, pearl: 0 },
    points: 1,
    crowns: 0,
    bonus: 'blue',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l1-11',
    level: 1,
    cost: { white: 1, blue: 1, green: 0, red: 1, black: 1, pearl: 0 },
    points: 0,
    crowns: 0,
    bonus: 'green',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l1-12',
    level: 1,
    cost: { white: 0, blue: 0, green: 0, red: 3, black: 0, pearl: 0 },
    points: 0,
    crowns: 1,
    bonus: 'green',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l1-13',
    level: 1,
    cost: { white: 0, blue: 0, green: 0, red: 2, black: 2, pearl: 1 },
    points: 0,
    crowns: 0,
    bonus: 'green',
    bonusCount: 1,
    abilities: ['extra_turn'],
  },
  {
    id: 'l1-14',
    level: 1,
    cost: { white: 2, blue: 2, green: 0, red: 0, black: 0, pearl: 0 },
    points: 0,
    crowns: 0,
    bonus: 'green',
    bonusCount: 1,
    abilities: ['take_matching_gem'],
  },
  {
    id: 'l1-15',
    level: 1,
    cost: { white: 3, blue: 0, green: 0, red: 0, black: 2, pearl: 0 },
    points: 1,
    crowns: 0,
    bonus: 'green',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l1-16',
    level: 1,
    cost: { white: 1, blue: 1, green: 1, red: 1, black: 0, pearl: 0 },
    points: 0,
    crowns: 0,
    bonus: 'black',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l1-17',
    level: 1,
    cost: { white: 3, blue: 0, green: 0, red: 0, black: 0, pearl: 0 },
    points: 0,
    crowns: 1,
    bonus: 'black',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l1-18',
    level: 1,
    cost: { white: 2, blue: 2, green: 0, red: 0, black: 0, pearl: 1 },
    points: 0,
    crowns: 0,
    bonus: 'black',
    bonusCount: 1,
    abilities: ['extra_turn'],
  },
  {
    id: 'l1-19',
    level: 1,
    cost: { white: 0, blue: 0, green: 2, red: 2, black: 0, pearl: 0 },
    points: 0,
    crowns: 0,
    bonus: 'black',
    bonusCount: 1,
    abilities: ['take_matching_gem'],
  },
  {
    id: 'l1-20',
    level: 1,
    cost: { white: 0, blue: 2, green: 3, red: 0, black: 0, pearl: 0 },
    points: 1,
    crowns: 0,
    bonus: 'black',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l1-21',
    level: 1,
    cost: { white: 1, blue: 1, green: 1, red: 0, black: 1, pearl: 0 },
    points: 0,
    crowns: 0,
    bonus: 'red',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l1-22',
    level: 1,
    cost: { white: 0, blue: 0, green: 0, red: 0, black: 3, pearl: 0 },
    points: 0,
    crowns: 1,
    bonus: 'red',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l1-23',
    level: 1,
    cost: { white: 2, blue: 0, green: 0, red: 0, black: 2, pearl: 1 },
    points: 0,
    crowns: 0,
    bonus: 'red',
    bonusCount: 1,
    abilities: ['extra_turn'],
  },
  {
    id: 'l1-24',
    level: 1,
    cost: { white: 0, blue: 2, green: 2, red: 0, black: 0, pearl: 0 },
    points: 0,
    crowns: 0,
    bonus: 'red',
    bonusCount: 1,
    abilities: ['take_matching_gem'],
  },
  {
    id: 'l1-25',
    level: 1,
    cost: { white: 2, blue: 3, green: 0, red: 0, black: 0, pearl: 0 },
    points: 1,
    crowns: 0,
    bonus: 'red',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l1-26',
    level: 1,
    cost: { white: 0, blue: 0, green: 0, red: 0, black: 4, pearl: 1 },
    points: 0,
    crowns: 0,
    bonus: 'associate',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l1-27',
    level: 1,
    cost: { white: 4, blue: 0, green: 0, red: 0, black: 0, pearl: 1 },
    points: 0,
    crowns: 1,
    bonus: 'associate',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l1-28',
    level: 1,
    cost: { white: 0, blue: 0, green: 0, red: 4, black: 0, pearl: 1 },
    points: 3,
    crowns: 0,
    bonus: null,
    bonusCount: 0,
    abilities: [],
  },
  {
    id: 'l1-29',
    level: 1,
    cost: { white: 0, blue: 2, green: 0, red: 2, black: 1, pearl: 1 },
    points: 1,
    crowns: 0,
    bonus: 'associate',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l1-30',
    level: 1,
    cost: { white: 2, blue: 0, green: 2, red: 0, black: 1, pearl: 1 },
    points: 1,
    crowns: 0,
    bonus: 'associate',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l2-01',
    level: 2,
    cost: { white: 0, blue: 0, green: 2, red: 2, black: 2, pearl: 1 },
    points: 2,
    crowns: 1,
    bonus: 'white',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l2-02',
    level: 2,
    cost: { white: 0, blue: 4, green: 0, red: 3, black: 0, pearl: 0 },
    points: 1,
    crowns: 0,
    bonus: 'white',
    bonusCount: 1,
    abilities: ['steal'],
  },
  {
    id: 'l2-03',
    level: 2,
    cost: { white: 4, blue: 0, green: 0, red: 0, black: 2, pearl: 1 },
    points: 2,
    crowns: 0,
    bonus: 'white',
    bonusCount: 1,
    abilities: ['privilege'],
  },
  {
    id: 'l2-04',
    level: 2,
    cost: { white: 0, blue: 5, green: 2, red: 0, black: 0, pearl: 0 },
    points: 1,
    crowns: 0,
    bonus: 'white',
    bonusCount: 2,
    abilities: [],
  },
  {
    id: 'l2-05',
    level: 2,
    cost: { white: 2, blue: 0, green: 0, red: 2, black: 2, pearl: 1 },
    points: 2,
    crowns: 1,
    bonus: 'blue',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l2-06',
    level: 2,
    cost: { white: 0, blue: 0, green: 4, red: 0, black: 3, pearl: 0 },
    points: 1,
    crowns: 0,
    bonus: 'blue',
    bonusCount: 1,
    abilities: ['steal'],
  },
  {
    id: 'l2-07',
    level: 2,
    cost: { white: 2, blue: 4, green: 0, red: 0, black: 0, pearl: 1 },
    points: 2,
    crowns: 0,
    bonus: 'blue',
    bonusCount: 1,
    abilities: ['privilege'],
  },
  {
    id: 'l2-08',
    level: 2,
    cost: { white: 0, blue: 0, green: 5, red: 2, black: 0, pearl: 0 },
    points: 1,
    crowns: 0,
    bonus: 'blue',
    bonusCount: 2,
    abilities: [],
  },
  {
    id: 'l2-09',
    level: 2,
    cost: { white: 2, blue: 2, green: 0, red: 0, black: 2, pearl: 1 },
    points: 2,
    crowns: 1,
    bonus: 'green',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l2-10',
    level: 2,
    cost: { white: 3, blue: 0, green: 0, red: 4, black: 0, pearl: 0 },
    points: 1,
    crowns: 0,
    bonus: 'green',
    bonusCount: 1,
    abilities: ['steal'],
  },
  {
    id: 'l2-11',
    level: 2,
    cost: { white: 0, blue: 2, green: 0, red: 4, black: 0, pearl: 1 },
    points: 2,
    crowns: 0,
    bonus: 'green',
    bonusCount: 1,
    abilities: ['privilege'],
  },
  {
    id: 'l2-12',
    level: 2,
    cost: { white: 0, blue: 0, green: 0, red: 5, black: 2, pearl: 0 },
    points: 1,
    crowns: 0,
    bonus: 'green',
    bonusCount: 2,
    abilities: [],
  },
  {
    id: 'l2-13',
    level: 2,
    cost: { white: 0, blue: 2, green: 2, red: 2, black: 0, pearl: 1 },
    points: 2,
    crowns: 1,
    bonus: 'black',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l2-14',
    level: 2,
    cost: { white: 4, blue: 0, green: 3, red: 0, black: 0, pearl: 0 },
    points: 1,
    crowns: 0,
    bonus: 'black',
    bonusCount: 1,
    abilities: ['steal'],
  },
  {
    id: 'l2-15',
    level: 2,
    cost: { white: 0, blue: 0, green: 0, red: 2, black: 4, pearl: 1 },
    points: 2,
    crowns: 0,
    bonus: 'black',
    bonusCount: 1,
    abilities: ['privilege'],
  },
  {
    id: 'l2-16',
    level: 2,
    cost: { white: 5, blue: 2, green: 0, red: 0, black: 0, pearl: 0 },
    points: 1,
    crowns: 0,
    bonus: 'black',
    bonusCount: 2,
    abilities: [],
  },
  {
    id: 'l2-17',
    level: 2,
    cost: { white: 2, blue: 2, green: 2, red: 0, black: 0, pearl: 1 },
    points: 2,
    crowns: 1,
    bonus: 'red',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l2-18',
    level: 2,
    cost: { white: 0, blue: 3, green: 0, red: 0, black: 4, pearl: 0 },
    points: 1,
    crowns: 0,
    bonus: 'red',
    bonusCount: 1,
    abilities: ['steal'],
  },
  {
    id: 'l2-19',
    level: 2,
    cost: { white: 2, blue: 2, green: 0, red: 0, black: 2, pearl: 1 },
    points: 2,
    crowns: 0,
    bonus: 'red',
    bonusCount: 1,
    abilities: ['privilege'],
  },
  {
    id: 'l2-20',
    level: 2,
    cost: { white: 2, blue: 0, green: 0, red: 0, black: 5, pearl: 0 },
    points: 1,
    crowns: 0,
    bonus: 'red',
    bonusCount: 2,
    abilities: [],
  },
  {
    id: 'l2-21',
    level: 2,
    cost: { white: 0, blue: 0, green: 6, red: 0, black: 0, pearl: 1 },
    points: 2,
    crowns: 0,
    bonus: 'associate',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l2-22',
    level: 2,
    cost: { white: 0, blue: 0, green: 6, red: 0, black: 0, pearl: 1 },
    points: 0,
    crowns: 2,
    bonus: 'associate',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l2-23',
    level: 2,
    cost: { white: 0, blue: 6, green: 0, red: 0, black: 0, pearl: 1 },
    points: 0,
    crowns: 2,
    bonus: 'associate',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l2-24',
    level: 2,
    cost: { white: 0, blue: 6, green: 0, red: 0, black: 0, pearl: 1 },
    points: 5,
    crowns: 0,
    bonus: null,
    bonusCount: 0,
    abilities: [],
  },
  {
    id: 'l3-01',
    level: 3,
    cost: { white: 0, blue: 3, green: 0, red: 5, black: 3, pearl: 1 },
    points: 3,
    crowns: 2,
    bonus: 'white',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l3-02',
    level: 3,
    cost: { white: 6, blue: 2, green: 0, red: 0, black: 2, pearl: 0 },
    points: 4,
    crowns: 0,
    bonus: 'white',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l3-03',
    level: 3,
    cost: { white: 3, blue: 0, green: 3, red: 0, black: 5, pearl: 1 },
    points: 3,
    crowns: 2,
    bonus: 'blue',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l3-04',
    level: 3,
    cost: { white: 2, blue: 6, green: 2, red: 0, black: 0, pearl: 0 },
    points: 4,
    crowns: 0,
    bonus: 'blue',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l3-05',
    level: 3,
    cost: { white: 5, blue: 3, green: 0, red: 3, black: 0, pearl: 1 },
    points: 3,
    crowns: 2,
    bonus: 'green',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l3-06',
    level: 3,
    cost: { white: 0, blue: 2, green: 6, red: 2, black: 0, pearl: 0 },
    points: 4,
    crowns: 0,
    bonus: 'green',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l3-07',
    level: 3,
    cost: { white: 3, blue: 0, green: 5, red: 3, black: 0, pearl: 1 },
    points: 3,
    crowns: 2,
    bonus: 'black',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l3-08',
    level: 3,
    cost: { white: 2, blue: 0, green: 0, red: 2, black: 6, pearl: 0 },
    points: 4,
    crowns: 0,
    bonus: 'black',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l3-09',
    level: 3,
    cost: { white: 0, blue: 5, green: 3, red: 0, black: 3, pearl: 1 },
    points: 3,
    crowns: 2,
    bonus: 'red',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l3-10',
    level: 3,
    cost: { white: 0, blue: 0, green: 2, red: 6, black: 2, pearl: 0 },
    points: 4,
    crowns: 0,
    bonus: 'red',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l3-11',
    level: 3,
    cost: { white: 0, blue: 0, green: 0, red: 8, black: 0, pearl: 0 },
    points: 3,
    crowns: 0,
    bonus: 'associate',
    bonusCount: 1,
    abilities: ['extra_turn'],
  },
  {
    id: 'l3-12',
    level: 3,
    cost: { white: 0, blue: 0, green: 0, red: 0, black: 8, pearl: 0 },
    points: 0,
    crowns: 3,
    bonus: 'associate',
    bonusCount: 1,
    abilities: [],
  },
  {
    id: 'l3-13',
    level: 3,
    cost: { white: 8, blue: 0, green: 0, red: 0, black: 0, pearl: 0 },
    points: 6,
    crowns: 0,
    bonus: null,
    bonusCount: 0,
    abilities: [],
  },
  {
    id: 'royal-extra-turn',
    level: 0,
    cost: { white: 0, blue: 0, green: 0, red: 0, black: 0, pearl: 0 },
    points: 2,
    crowns: 0,
    bonus: null,
    bonusCount: 0,
    abilities: ['extra_turn'],
  },
  {
    id: 'royal-privilege',
    level: 0,
    cost: { white: 0, blue: 0, green: 0, red: 0, black: 0, pearl: 0 },
    points: 2,
    crowns: 0,
    bonus: null,
    bonusCount: 0,
    abilities: ['privilege'],
  },
  {
    id: 'royal-prestige',
    level: 0,
    cost: { white: 0, blue: 0, green: 0, red: 0, black: 0, pearl: 0 },
    points: 3,
    crowns: 0,
    bonus: null,
    bonusCount: 0,
    abilities: [],
  },
  {
    id: 'royal-steal',
    level: 0,
    cost: { white: 0, blue: 0, green: 0, red: 0, black: 0, pearl: 0 },
    points: 2,
    crowns: 0,
    bonus: null,
    bonusCount: 0,
    abilities: ['steal'],
  },
] as const;

export const SD_JEWEL_DEFS: readonly SdCardDef[] = SD_CARD_DEFS.filter((c) => c.level > 0);
export const SD_ROYAL_DEFS: readonly SdCardDef[] = SD_CARD_DEFS.filter((c) => c.level === 0);

const BY_ID: Readonly<Record<string, SdCardDef>> = Object.fromEntries(
  SD_CARD_DEFS.map((c) => [c.id, c]),
);

export function sdCardDef(id: string): SdCardDef {
  const def = BY_ID[id];
  if (!def) throw new Error(`Unknown Splendor Duel card: ${id}`);
  return def;
}

export function sdEmptyCost(): SdCost {
  return { white: 0, blue: 0, green: 0, red: 0, black: 0, pearl: 0 };
}

export function sdEmptyTokens(): Record<SdTokenColor, number> {
  return { white: 0, blue: 0, green: 0, red: 0, black: 0, pearl: 0, gold: 0 };
}

export function sdTokenTotal(tokens: Readonly<Record<SdTokenColor, number>>): number {
  let n = 0;
  for (const c of SD_TOKEN_COLORS) n += tokens[c] ?? 0;
  return n;
}

export function assertSdCatalogIntegrity(): void {
  const jewels = SD_JEWEL_DEFS;
  const royals = SD_ROYAL_DEFS;
  if (jewels.length !== SD_TOTAL_JEWEL_CARDS) {
    throw new Error(`Expected ${SD_TOTAL_JEWEL_CARDS} jewel cards, got ${jewels.length}`);
  }
  if (royals.length !== SD_TOTAL_ROYAL_CARDS) {
    throw new Error(`Expected ${SD_TOTAL_ROYAL_CARDS} royal cards, got ${royals.length}`);
  }
  const byLevel = { 1: 0, 2: 0, 3: 0 };
  const ids = new Set<string>();
  for (const c of jewels) {
    if (ids.has(c.id)) throw new Error(`Duplicate card id ${c.id}`);
    ids.add(c.id);
    if (c.level !== 1 && c.level !== 2 && c.level !== 3) {
      throw new Error(`Jewel card ${c.id} has invalid level ${c.level}`);
    }
    byLevel[c.level] += 1;
  }
  if (byLevel[1] !== 30 || byLevel[2] !== 24 || byLevel[3] !== 13) {
    throw new Error(`Level counts wrong: ${JSON.stringify(byLevel)}`);
  }
  for (const c of royals) {
    if (ids.has(c.id)) throw new Error(`Duplicate card id ${c.id}`);
    ids.add(c.id);
  }
  let supply = 0;
  for (const c of SD_TOKEN_COLORS) supply += SD_TOKEN_SUPPLY[c];
  if (supply !== SD_TOTAL_TOKENS) throw new Error(`Token supply ${supply} != ${SD_TOTAL_TOKENS}`);
  if (SD_SPIRAL_ORDER.length !== 25) throw new Error('Spiral must have 25 cells');
  const seen = new Set<string>();
  for (const { row, col } of SD_SPIRAL_ORDER) {
    const key = `${row},${col}`;
    if (seen.has(key)) throw new Error(`Duplicate spiral cell ${key}`);
    seen.add(key);
    if (row < 0 || row > 4 || col < 0 || col > 4) throw new Error(`Spiral OOB ${key}`);
  }
}
