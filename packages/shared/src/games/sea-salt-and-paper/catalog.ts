/**
 * Sea Salt & Paper — exact Base (58) + Extra Salt (8) + Extra Pepper (12) catalog.
 * Asset versions from Cloudinary manifest (verified HTTP 200).
 */

export const SEA_SALT_AND_PAPER_ID = 'sea-salt-and-paper';
export const SEA_SALT_AND_PAPER_TITLE = 'Sea Salt & Paper';
export const SEA_SALT_AND_PAPER_ACHIEVEMENT_TITLE = 'เจ้าสมุทรกระดาษพับ!';

export const SEA_SALT_AND_PAPER_MIN_PLAYERS = 2;
export const SEA_SALT_AND_PAPER_MAX_PLAYERS = 4;

export const SEA_SALT_AND_PAPER_CLOUD_FOLDER = 'board-game-cafe/sea-salt-and-paper';
export const SEA_SALT_AND_PAPER_COVER_VERSION = 1797676156;
export const SEA_SALT_AND_PAPER_CARD_BACK_VERSION = 1797676155;
export const SEA_SALT_AND_PAPER_TABLE_BG_VERSION = 1797676155;

export const SEA_SALT_AND_PAPER_VICTORY_TARGETS: Readonly<Record<2 | 3 | 4, number>> = {
  2: 40,
  3: 35,
  4: 30,
};

export type SsapColor =
  | 'dark_blue'
  | 'light_blue'
  | 'black'
  | 'yellow'
  | 'light_green'
  | 'white'
  | 'purple'
  | 'light_grey'
  | 'light_orange'
  | 'light_pink'
  | 'orange';

export type SsapCardCategory =
  | 'duo'
  | 'mermaid'
  | 'collector'
  | 'multiplier'
  | 'starfish'
  | 'seahorse'
  | 'event';

export type SsapCardType =
  | 'crab'
  | 'boat'
  | 'fish'
  | 'shark'
  | 'swimmer'
  | 'jellyfish'
  | 'lobster'
  | 'mermaid'
  | 'shell'
  | 'octopus'
  | 'penguin'
  | 'sailor'
  | 'lighthouse'
  | 'shoal_of_fish'
  | 'penguin_colony'
  | 'captain'
  | 'crab_basket'
  | 'starfish'
  | 'seahorse'
  | 'hermit_crab'
  | 'sunfish'
  | 'shark_swimmer'
  | 'shells_2_12'
  | 'kraken_1_5'
  | 'whirlpool_mermaid'
  | 'three_mermaids'
  | 'treasure_chest_10'
  | 'pufferfish_no_stop'
  | 'angelfish'
  | 'pink_dolphins'
  | 'coral_shield';

export type SsapEdition = 'base' | 'extra_salt' | 'extra_pepper';

export type SsapEventTrophy = '+' | '-';

export interface SsapColorDef {
  id: SsapColor;
  englishName: string;
  thaiName: string;
  hex: string;
}

export const SSAP_COLOR_DEFS: readonly SsapColorDef[] = [
  { id: 'dark_blue', englishName: 'Dark Blue', thaiName: 'น้ำเงินเข้ม', hex: '#1e3a5f' },
  { id: 'light_blue', englishName: 'Light Blue', thaiName: 'ฟ้าอ่อน', hex: '#5ba3d9' },
  { id: 'black', englishName: 'Black', thaiName: 'ดำ', hex: '#1a1a1a' },
  { id: 'yellow', englishName: 'Yellow', thaiName: 'เหลือง', hex: '#e8c84a' },
  { id: 'light_green', englishName: 'Light Green', thaiName: 'เขียวอ่อน', hex: '#7bc47f' },
  { id: 'white', englishName: 'White', thaiName: 'ขาว', hex: '#f5f5f5' },
  { id: 'purple', englishName: 'Purple', thaiName: 'ม่วง', hex: '#7c5cbf' },
  { id: 'light_grey', englishName: 'Light Grey', thaiName: 'เทาอ่อน', hex: '#b0b0b0' },
  { id: 'light_orange', englishName: 'Light Orange', thaiName: 'ส้มอ่อน', hex: '#f0a060' },
  { id: 'light_pink', englishName: 'Light Pink', thaiName: 'ชมพูอ่อน', hex: '#f0a0c0' },
  { id: 'orange', englishName: 'Orange', thaiName: 'ส้ม', hex: '#e07a2f' },
] as const;

export const SSAP_COLORS: readonly SsapColor[] = SSAP_COLOR_DEFS.map((c) => c.id);

export const SSAP_COLOR_HEX: Readonly<Record<SsapColor, string>> = Object.fromEntries(
  SSAP_COLOR_DEFS.map((c) => [c.id, c.hex]),
) as Record<SsapColor, string>;

export const SSAP_COLOR_LABEL_TH: Readonly<Record<SsapColor, string>> = Object.fromEntries(
  SSAP_COLOR_DEFS.map((c) => [c.id, c.thaiName]),
) as Record<SsapColor, string>;

export const SSAP_TYPE_LABEL_TH: Readonly<Record<SsapCardType, string>> = {
  crab: 'ปู',
  boat: 'เรือ',
  fish: 'ปลา',
  shark: 'ฉลาม',
  swimmer: 'นักว่ายน้ำ',
  jellyfish: 'แมงกะพรุน',
  lobster: 'กุ้งล็อบสเตอร์',
  mermaid: 'นางเงือก',
  shell: 'เปลือกหอย',
  octopus: 'ปลาหมึก',
  penguin: 'เพนกวิน',
  sailor: 'กะลาสี',
  lighthouse: 'ประภาคาร',
  shoal_of_fish: 'ฝูงปลา',
  penguin_colony: 'ฝูงเพนกวิน',
  captain: 'กัปตัน',
  crab_basket: 'ตะกร้าปู',
  starfish: 'ปลาดาว',
  seahorse: 'ม้าน้ำ',
  hermit_crab: 'ปูเสฉวน',
  sunfish: 'ปลาแสงอาทิตย์',
  shark_swimmer: 'โรดิโอใต้ทะเล',
  shells_2_12: 'ระบำเปลือกหอย',
  kraken_1_5: 'คราเคน',
  whirlpool_mermaid: 'พายุทอร์นาโด',
  three_mermaids: 'ระบำนางเงือก',
  treasure_chest_10: 'หีบสมบัติ',
  pufferfish_no_stop: 'ปลามีพิษ',
  angelfish: 'ปลาเทวดา',
  pink_dolphins: 'โลมาชมพู',
  coral_shield: 'แนวปะการัง',
};

export interface SsapCardDef {
  /** Cloudinary file stem / art id (unique face) */
  artId: string;
  edition: SsapEdition;
  category: SsapCardCategory;
  type: SsapCardType;
  /** null for event cards */
  color: SsapColor | null;
  copies: number;
  cloudVersion: number;
  /** Subfolder under cloud folder */
  folder: 'cards' | 'extra-salt' | 'extra-pepper';
  /** Extra Pepper only */
  trophy?: SsapEventTrophy;
}

function base(
  artId: string,
  category: SsapCardCategory,
  type: SsapCardType,
  color: SsapColor,
  version: number,
  copies = 1,
): SsapCardDef {
  return {
    artId,
    edition: 'base',
    category,
    type,
    color,
    copies,
    cloudVersion: version,
    folder: 'cards',
  };
}

function salt(
  artId: string,
  category: SsapCardCategory,
  type: SsapCardType,
  color: SsapColor,
  version: number,
): SsapCardDef {
  return {
    artId,
    edition: 'extra_salt',
    category,
    type,
    color,
    copies: 1,
    cloudVersion: version,
    folder: 'extra-salt',
  };
}

function pepper(
  artId: string,
  type: SsapCardType,
  trophy: SsapEventTrophy,
  version: number,
): SsapCardDef {
  return {
    artId,
    edition: 'extra_pepper',
    category: 'event',
    type,
    color: null,
    copies: 1,
    cloudVersion: version,
    folder: 'extra-pepper',
    trophy,
  };
}

/** Exact 55 face files = 58 base cards (mermaid-white ×4). */
export const SSAP_BASE_CARD_DEFS: readonly SsapCardDef[] = [
  base('mermaid-white', 'mermaid', 'mermaid', 'white', 1797676155, 4),
  base('crab-dark_blue-1', 'duo', 'crab', 'dark_blue', 1797676155),
  base('crab-dark_blue-2', 'duo', 'crab', 'dark_blue', 1797676155),
  base('crab-light_blue-1', 'duo', 'crab', 'light_blue', 1797676157),
  base('crab-light_blue-2', 'duo', 'crab', 'light_blue', 1797676158),
  base('crab-black-1', 'duo', 'crab', 'black', 1797676157),
  base('crab-yellow-1', 'duo', 'crab', 'yellow', 1797676157),
  base('crab-yellow-2', 'duo', 'crab', 'yellow', 1797676157),
  base('crab-light_green-1', 'duo', 'crab', 'light_green', 1797676158),
  base('crab-light_grey-1', 'duo', 'crab', 'light_grey', 1797676160),
  base('boat-dark_blue-1', 'duo', 'boat', 'dark_blue', 1797676160),
  base('boat-dark_blue-2', 'duo', 'boat', 'dark_blue', 1797676160),
  base('boat-light_blue-1', 'duo', 'boat', 'light_blue', 1797676160),
  base('boat-light_blue-2', 'duo', 'boat', 'light_blue', 1797676160),
  base('boat-black-1', 'duo', 'boat', 'black', 1797676160),
  base('boat-black-2', 'duo', 'boat', 'black', 1797676162),
  base('boat-yellow-1', 'duo', 'boat', 'yellow', 1797676162),
  base('boat-yellow-2', 'duo', 'boat', 'yellow', 1797676162),
  base('fish-dark_blue-1', 'duo', 'fish', 'dark_blue', 1797676162),
  base('fish-dark_blue-2', 'duo', 'fish', 'dark_blue', 1797676162),
  base('fish-light_blue-1', 'duo', 'fish', 'light_blue', 1797676162),
  base('fish-black-1', 'duo', 'fish', 'black', 1797676164),
  base('fish-black-2', 'duo', 'fish', 'black', 1797676165),
  base('fish-yellow-1', 'duo', 'fish', 'yellow', 1797676165),
  base('fish-light_green-1', 'duo', 'fish', 'light_green', 1797676164),
  base('swimmer-dark_blue-1', 'duo', 'swimmer', 'dark_blue', 1797676165),
  base('swimmer-light_blue-1', 'duo', 'swimmer', 'light_blue', 1797676164),
  base('swimmer-black-1', 'duo', 'swimmer', 'black', 1797676166),
  base('swimmer-yellow-1', 'duo', 'swimmer', 'yellow', 1797676167),
  base('swimmer-light_orange-1', 'duo', 'swimmer', 'light_orange', 1797676167),
  base('shark-dark_blue-1', 'duo', 'shark', 'dark_blue', 1797676167),
  base('shark-light_blue-1', 'duo', 'shark', 'light_blue', 1797676167),
  base('shark-black-1', 'duo', 'shark', 'black', 1797676167),
  base('shark-light_green-1', 'duo', 'shark', 'light_green', 1797676169),
  base('shark-purple-1', 'duo', 'shark', 'purple', 1797676169),
  base('shell-dark_blue-1', 'collector', 'shell', 'dark_blue', 1797676169),
  base('shell-light_blue-1', 'collector', 'shell', 'light_blue', 1797676169),
  base('shell-black-1', 'collector', 'shell', 'black', 1797676169),
  base('shell-yellow-1', 'collector', 'shell', 'yellow', 1797676170),
  base('shell-light_green-1', 'collector', 'shell', 'light_green', 1797676171),
  base('shell-light_grey-1', 'collector', 'shell', 'light_grey', 1797676171),
  base('octopus-light_blue-1', 'collector', 'octopus', 'light_blue', 1797676171),
  base('octopus-yellow-1', 'collector', 'octopus', 'yellow', 1797676172),
  base('octopus-light_green-1', 'collector', 'octopus', 'light_green', 1797676171),
  base('octopus-purple-1', 'collector', 'octopus', 'purple', 1797676172),
  base('octopus-light_grey-1', 'collector', 'octopus', 'light_grey', 1797676173),
  base('penguin-purple-1', 'collector', 'penguin', 'purple', 1797676173),
  base('penguin-light_orange-1', 'collector', 'penguin', 'light_orange', 1797676173),
  base('penguin-light_pink-1', 'collector', 'penguin', 'light_pink', 1797676173),
  base('sailor-light_pink-1', 'collector', 'sailor', 'light_pink', 1797676174),
  base('sailor-orange-1', 'collector', 'sailor', 'orange', 1797676174),
  base('lighthouse-purple-1', 'multiplier', 'lighthouse', 'purple', 1797676175),
  base('shoal_of_fish-light_grey-1', 'multiplier', 'shoal_of_fish', 'light_grey', 1797676176),
  base('penguin_colony-light_green-1', 'multiplier', 'penguin_colony', 'light_green', 1797676176),
  base('captain-light_orange-1', 'multiplier', 'captain', 'light_orange', 1797676176),
];

export const SSAP_EXTRA_SALT_CARD_DEFS: readonly SsapCardDef[] = [
  salt('es-jellyfish-purple-1', 'duo', 'jellyfish', 'purple', 1797676176),
  salt('es-jellyfish-light_pink-1', 'duo', 'jellyfish', 'light_pink', 1797676176),
  salt('es-lobster-black-1', 'duo', 'lobster', 'black', 1797676178),
  salt('es-crab_basket-light_green-1', 'multiplier', 'crab_basket', 'light_green', 1797676178),
  salt('es-starfish-dark_blue-1', 'starfish', 'starfish', 'dark_blue', 1797676178),
  salt('es-starfish-light_blue-1', 'starfish', 'starfish', 'light_blue', 1797676178),
  salt('es-starfish-yellow-1', 'starfish', 'starfish', 'yellow', 1797676179),
  salt('es-seahorse-white-1', 'seahorse', 'seahorse', 'white', 1797676179),
];

export const SSAP_EXTRA_PEPPER_CARD_DEFS: readonly SsapCardDef[] = [
  pepper('ep-01-hermit_crab', 'hermit_crab', '-', 1797676180),
  pepper('ep-02-sunfish', 'sunfish', '-', 1797676180),
  pepper('ep-03-shark_swimmer', 'shark_swimmer', '-', 1797676180),
  pepper('ep-04-shells_2_12', 'shells_2_12', '-', 1797676180),
  pepper('ep-05-kraken_1_5', 'kraken_1_5', '+', 1797676181),
  pepper('ep-06-whirlpool_mermaid', 'whirlpool_mermaid', '+', 1797676181),
  pepper('ep-07-three_mermaids', 'three_mermaids', '-', 1797676182),
  pepper('ep-08-treasure_chest_10', 'treasure_chest_10', '+', 1797676182),
  pepper('ep-09-pufferfish_no_stop', 'pufferfish_no_stop', '+', 1797676183),
  pepper('ep-10-angelfish', 'angelfish', '-', 1797676183),
  pepper('ep-11-pink_dolphins', 'pink_dolphins', '-', 1797676183),
  pepper('ep-12-coral_shield', 'coral_shield', '-', 1797676183),
];

export const SSAP_ALL_PLAYING_CARD_DEFS: readonly SsapCardDef[] = [
  ...SSAP_BASE_CARD_DEFS,
  ...SSAP_EXTRA_SALT_CARD_DEFS,
];

export const SSAP_CARD_VERSIONS: Readonly<Record<string, number>> = Object.fromEntries([
  ...SSAP_BASE_CARD_DEFS.map((d) => [d.artId, d.cloudVersion]),
  ...SSAP_EXTRA_SALT_CARD_DEFS.map((d) => [d.artId, d.cloudVersion]),
  ...SSAP_EXTRA_PEPPER_CARD_DEFS.map((d) => [d.artId, d.cloudVersion]),
]);

export function ssapDefByArtId(artId: string): SsapCardDef | undefined {
  return (
    SSAP_BASE_CARD_DEFS.find((d) => d.artId === artId) ??
    SSAP_EXTRA_SALT_CARD_DEFS.find((d) => d.artId === artId) ??
    SSAP_EXTRA_PEPPER_CARD_DEFS.find((d) => d.artId === artId)
  );
}

export function assertSsapBaseCatalog(): void {
  const totalCopies = SSAP_BASE_CARD_DEFS.reduce((s, d) => s + d.copies, 0);
  if (totalCopies !== 58) {
    throw new Error(`Base catalog must be 58 cards, got ${totalCopies}`);
  }
  if (SSAP_EXTRA_SALT_CARD_DEFS.length !== 8) {
    throw new Error(`Extra Salt must be 8 cards, got ${SSAP_EXTRA_SALT_CARD_DEFS.length}`);
  }
  if (SSAP_EXTRA_PEPPER_CARD_DEFS.length !== 12) {
    throw new Error(`Extra Pepper must be 12 cards, got ${SSAP_EXTRA_PEPPER_CARD_DEFS.length}`);
  }

  const typeCounts: Record<string, number> = {};
  const colorCounts: Record<string, number> = {};
  for (const d of SSAP_BASE_CARD_DEFS) {
    typeCounts[d.type] = (typeCounts[d.type] ?? 0) + d.copies;
    if (d.color) colorCounts[d.color] = (colorCounts[d.color] ?? 0) + d.copies;
  }
  const expectedTypes: Record<string, number> = {
    crab: 9,
    boat: 8,
    fish: 7,
    shark: 5,
    swimmer: 5,
    mermaid: 4,
    shell: 6,
    octopus: 5,
    penguin: 3,
    sailor: 2,
    lighthouse: 1,
    shoal_of_fish: 1,
    penguin_colony: 1,
    captain: 1,
  };
  for (const [t, n] of Object.entries(expectedTypes)) {
    if (typeCounts[t] !== n) throw new Error(`Base type ${t}: expected ${n}, got ${typeCounts[t]}`);
  }
  const expectedColors: Record<string, number> = {
    dark_blue: 9,
    light_blue: 9,
    black: 8,
    yellow: 8,
    light_green: 6,
    white: 4,
    purple: 4,
    light_grey: 4,
    light_orange: 3,
    light_pink: 2,
    orange: 1,
  };
  for (const [c, n] of Object.entries(expectedColors)) {
    if (colorCounts[c] !== n) {
      throw new Error(`Base color ${c}: expected ${n}, got ${colorCounts[c]}`);
    }
  }
}

export const SSAP_EVENT_RULE_TH: Readonly<Record<SsapCardType, string>> = {
  hermit_crab: 'เล่นปู+ปู ได้เลือกการ์ดจากกองทิ้งทั้งสองกอง (สูงสุด 2 ใบ)',
  sunfish: 'เล่นปลา+ปลา ได้จั่วจากสำรับ 2 ใบเข้ามือ',
  shark_swimmer:
    'เปิดดูโอใหม่: นักว่ายน้ำ+นักว่ายน้ำ (สลับการ์ด) และฉลาม+ฉลาม (ขโมยดูโอที่เล่นแล้ว)',
  shells_2_12: 'เปลือกหอยแต่ละใบให้ 2 แต้ม (สูงสุด 12)',
  kraken_1_5: 'ปลาหมึกแต่ละใบให้ 1 แต้ม (สูงสุด 5)',
  whirlpool_mermaid: 'นางเงือกไม่ให้แต้มสี (แต่ 4 ใบยังชนะทันที)',
  three_mermaids: 'ถือนางเงือก 3 ใบชนะเกมทันที (แทน 4 ใบ)',
  treasure_chest_10: 'ต้องมีอย่างน้อย 10 แต้มการ์ดถึงจะจบรอบได้',
  pufferfish_no_stop: 'ห้ามเรียก STOP — ต้องเรียก LAST CHANCE เท่านั้น',
  angelfish: 'ท้ายตา ถ้าใบบนกองทิ้งทั้งสองสีเดียวกัน เลือก 1 ใบเข้ามือ',
  pink_dolphins: 'เมื่อทิ้งการ์ด Collector ในขั้นจั่ว ให้จั่วใบบนสำรับเข้ามือทันที',
  coral_shield: 'วางเปลือกหอยคว่ำหน้าเป็นโล่ปะการัง — ป้องกันการโจมตีทั้งหมด',
  // non-events unused:
  crab: '',
  boat: '',
  fish: '',
  shark: '',
  swimmer: '',
  jellyfish: '',
  lobster: '',
  mermaid: '',
  shell: '',
  octopus: '',
  penguin: '',
  sailor: '',
  lighthouse: '',
  shoal_of_fish: '',
  penguin_colony: '',
  captain: '',
  crab_basket: '',
  starfish: '',
  seahorse: '',
};

export function victoryTargetForPlayerCount(n: number): number {
  if (n <= 2) return SEA_SALT_AND_PAPER_VICTORY_TARGETS[2];
  if (n === 3) return SEA_SALT_AND_PAPER_VICTORY_TARGETS[3];
  return SEA_SALT_AND_PAPER_VICTORY_TARGETS[4];
}
