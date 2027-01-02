/** Crypt treasure catalog — April 2018 (KS) card set with Cloudinary public ids. */

export const CRYPT_TREASURE_TYPES = [
  'idol',
  'jewelry',
  'pottery',
  'manuscript',
  'remains',
  'tapestry',
] as const;
export type CryptTreasureType = (typeof CRYPT_TREASURE_TYPES)[number];

export type CryptSetupMark = 'III' | 'IV' | null;

export interface CryptTreasureDef {
  /** Stable catalog id = Cloudinary public_id of the front. */
  publicId: string;
  type: CryptTreasureType;
  value: 1 | 2 | 3 | 4;
  copy: 1 | 2;
  setup: CryptSetupMark;
  version: number;
  backPublicId: string;
  backVersion: number;
}

const BACK_VERSION: Record<CryptTreasureType, number> = {
  idol: 1798799862,
  jewelry: 1798799861,
  pottery: 1798799861,
  manuscript: 1798799861,
  remains: 1798799861,
  tapestry: 1798799861,
};

function t(
  type: CryptTreasureType,
  value: 1 | 2 | 3 | 4,
  copy: 1 | 2,
  setup: CryptSetupMark,
  version: number,
): CryptTreasureDef {
  return {
    publicId: `crypt-treasure-${type}-${value}-${copy}`,
    type,
    value,
    copy,
    setup,
    version,
    backPublicId: `crypt-back-${type}`,
    backVersion: BACK_VERSION[type],
  };
}

/** All 48 treasure fronts in print/catalog order. */
export const CRYPT_TREASURE_DEFS: readonly CryptTreasureDef[] = [
  t('idol', 1, 1, null, 1798799870),
  t('idol', 1, 2, 'IV', 1798799871),
  t('idol', 2, 1, 'III', 1798799871),
  t('idol', 2, 2, null, 1798799871),
  t('idol', 3, 1, null, 1798799871),
  t('idol', 3, 2, 'III', 1798799871),
  t('idol', 4, 1, 'IV', 1798799872),
  t('idol', 4, 2, null, 1798799873),
  t('jewelry', 1, 1, null, 1798799873),
  t('jewelry', 1, 2, 'IV', 1798799873),
  t('jewelry', 2, 1, 'III', 1798799873),
  t('jewelry', 2, 2, null, 1798799873),
  t('jewelry', 3, 1, null, 1798799874),
  t('jewelry', 3, 2, 'III', 1798799873),
  t('jewelry', 4, 1, null, 1798799874),
  t('jewelry', 4, 2, 'IV', 1798799875),
  t('pottery', 1, 1, null, 1798799878),
  t('pottery', 1, 2, 'IV', 1798799877),
  t('pottery', 2, 1, 'III', 1798799877),
  t('pottery', 2, 2, null, 1798799878),
  t('pottery', 3, 1, null, 1798799878),
  t('pottery', 3, 2, 'III', 1798799878),
  t('pottery', 4, 1, null, 1798799879),
  t('pottery', 4, 2, 'IV', 1798799879),
  t('manuscript', 1, 1, null, 1798799875),
  t('manuscript', 1, 2, 'IV', 1798799875),
  t('manuscript', 2, 1, 'III', 1798799875),
  t('manuscript', 2, 2, null, 1798799875),
  t('manuscript', 3, 1, null, 1798799876),
  t('manuscript', 3, 2, 'III', 1798799876),
  t('manuscript', 4, 1, 'IV', 1798799876),
  t('manuscript', 4, 2, null, 1798799877),
  t('remains', 1, 1, null, 1798799879),
  t('remains', 1, 2, 'IV', 1798799880),
  t('remains', 2, 1, 'III', 1798799880),
  t('remains', 2, 2, null, 1798799880),
  t('remains', 3, 1, null, 1798799881),
  t('remains', 3, 2, 'III', 1798799880),
  t('remains', 4, 1, null, 1798799881),
  t('remains', 4, 2, 'IV', 1798799881),
  t('tapestry', 1, 1, null, 1798799882),
  t('tapestry', 1, 2, 'IV', 1798799883),
  t('tapestry', 2, 1, 'III', 1798799882),
  t('tapestry', 2, 2, null, 1798799883),
  t('tapestry', 3, 1, null, 1798799883),
  t('tapestry', 3, 2, 'III', 1798799883),
  t('tapestry', 4, 1, 'IV', 1798799884),
  t('tapestry', 4, 2, null, 1798799884),
];

export const CRYPT_BACK_PUBLIC_IDS: Record<CryptTreasureType, string> = {
  idol: 'crypt-back-idol',
  jewelry: 'crypt-back-jewelry',
  pottery: 'crypt-back-pottery',
  manuscript: 'crypt-back-manuscript',
  remains: 'crypt-back-remains',
  tapestry: 'crypt-back-tapestry',
};

export const CRYPT_COLLECTOR_VERSIONS: Record<CryptTreasureType, { A: number; B: number }> = {
  idol: { A: 1798799861, B: 1798799863 },
  tapestry: { A: 1798799866, B: 1798799866 },
  jewelry: { A: 1798799863, B: 1798799864 },
  manuscript: { A: 1798799864, B: 1798799864 },
  pottery: { A: 1798799864, B: 1798799864 },
  remains: { A: 1798799864, B: 1798799866 },
};

export const CRYPT_COVER = {
  publicId: 'crypt-cover',
  version: 1798799866,
} as const;

export const CRYPT_TOKEN_VERSIONS = {
  black: 1798799868,
  blue: 1798799868,
  white: 1798799869,
  red: 1798799869,
  sheet: 1798799868,
} as const;

export const CRYPT_TURN_CARD_VERSIONS = {
  firstPlayer: 1798799866,
  lastPlayer: 1798799867,
  torchLit: 1798799869,
  torchUnlit: 1798799869,
} as const;

export const CRYPT_TYPE_LABEL_TH: Record<CryptTreasureType, string> = {
  idol: 'รูปปั้น',
  jewelry: 'เครื่องประดับ',
  pottery: 'เครื่องปั้น',
  manuscript: 'คัมภีร์',
  remains: 'ซาก',
  tapestry: 'พรม',
};

/** Remains A recovers this many exhausted dice (card text). Switch to recover-all if rules change. */
export const CRYPT_REMAINS_A_RECOVER_COUNT = 2;

export function cryptBackPublicId(type: CryptTreasureType): string {
  return CRYPT_BACK_PUBLIC_IDS[type];
}

export function cryptCollectorPublicId(
  type: CryptTreasureType,
  side: 'A' | 'B',
): `crypt-collector-${CryptTreasureType}-${'a' | 'b'}` {
  return `crypt-collector-${type}-${side === 'A' ? 'a' : 'b'}`;
}
