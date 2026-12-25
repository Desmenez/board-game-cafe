/** Cloudinary asset map for GoodCritters (`board-game-cafe/goodcritters/`). */

export const GOODCRITTERS_CLOUD_NAME = 'dpkqjlk3g' as const;

export type GoodCrittersAssetRef = { version: string; publicId: string };

export function goodCrittersCloudinaryUrl(ref: GoodCrittersAssetRef): string {
  return `https://res.cloudinary.com/${GOODCRITTERS_CLOUD_NAME}/image/upload/q_auto/f_auto/${ref.version}/${ref.publicId}`;
}

export const GOODCRITTERS_CRITTERS = [
  'ana',
  'bruno',
  'knuckles',
  'lima',
  'roxy',
  'slimjim',
  'tooths',
  'tommy',
] as const;

export type GoodCrittersCritterId = (typeof GOODCRITTERS_CRITTERS)[number];

export const GOODCRITTERS_CRITTER_LABEL: Record<GoodCrittersCritterId, string> = {
  ana: 'Ana',
  bruno: 'Bruno',
  knuckles: 'Knuckles',
  lima: 'Lima',
  roxy: 'Roxy',
  slimjim: 'Slim Jim',
  tooths: 'Tooths',
  tommy: 'Tommy',
};

/** Official box cover (Cloudinary). */
export const GOODCRITTERS_COVER = {
  version: 'v1798169523',
  publicId: 'board-game-cafe/goodcritters/cover',
} as const;

export const GOODCRITTERS_COVER_URL = goodCrittersCloudinaryUrl(GOODCRITTERS_COVER);

export const GOODCRITTERS_CARD_ASSETS = {
  'ana-back': {
    version: 'v1798165473',
    publicId: 'board-game-cafe/goodcritters/cards/ana-back',
  } as const,
  'ana-guard': {
    version: 'v1798165474',
    publicId: 'board-game-cafe/goodcritters/cards/ana-guard',
  } as const,
  'ana-rob': {
    version: 'v1798165474',
    publicId: 'board-game-cafe/goodcritters/cards/ana-rob',
  } as const,
  'ana-skim': {
    version: 'v1798165474',
    publicId: 'board-game-cafe/goodcritters/cards/ana-skim',
  } as const,
  'ana-vote-no': {
    version: 'v1798165474',
    publicId: 'board-game-cafe/goodcritters/cards/ana-vote-no',
  } as const,
  'ana-vote-yes': {
    version: 'v1798165474',
    publicId: 'board-game-cafe/goodcritters/cards/ana-vote-yes',
  } as const,
  'bruno-back': {
    version: 'v1798165474',
    publicId: 'board-game-cafe/goodcritters/cards/bruno-back',
  } as const,
  'bruno-guard': {
    version: 'v1798165474',
    publicId: 'board-game-cafe/goodcritters/cards/bruno-guard',
  } as const,
  'bruno-rob': {
    version: 'v1798165474',
    publicId: 'board-game-cafe/goodcritters/cards/bruno-rob',
  } as const,
  'bruno-skim': {
    version: 'v1798165474',
    publicId: 'board-game-cafe/goodcritters/cards/bruno-skim',
  } as const,
  'bruno-vote-no': {
    version: 'v1798165474',
    publicId: 'board-game-cafe/goodcritters/cards/bruno-vote-no',
  } as const,
  'bruno-vote-yes': {
    version: 'v1798165474',
    publicId: 'board-game-cafe/goodcritters/cards/bruno-vote-yes',
  } as const,
  'knuckles-back': {
    version: 'v1798165476',
    publicId: 'board-game-cafe/goodcritters/cards/knuckles-back',
  } as const,
  'knuckles-guard': {
    version: 'v1798165477',
    publicId: 'board-game-cafe/goodcritters/cards/knuckles-guard',
  } as const,
  'knuckles-rob': {
    version: 'v1798165477',
    publicId: 'board-game-cafe/goodcritters/cards/knuckles-rob',
  } as const,
  'knuckles-skim': {
    version: 'v1798165477',
    publicId: 'board-game-cafe/goodcritters/cards/knuckles-skim',
  } as const,
  'knuckles-vote-no': {
    version: 'v1798165476',
    publicId: 'board-game-cafe/goodcritters/cards/knuckles-vote-no',
  } as const,
  'knuckles-vote-yes': {
    version: 'v1798165477',
    publicId: 'board-game-cafe/goodcritters/cards/knuckles-vote-yes',
  } as const,
  'lima-back': {
    version: 'v1798165477',
    publicId: 'board-game-cafe/goodcritters/cards/lima-back',
  } as const,
  'lima-guard': {
    version: 'v1798165478',
    publicId: 'board-game-cafe/goodcritters/cards/lima-guard',
  } as const,
  'lima-rob': {
    version: 'v1798165478',
    publicId: 'board-game-cafe/goodcritters/cards/lima-rob',
  } as const,
  'lima-skim': {
    version: 'v1798165478',
    publicId: 'board-game-cafe/goodcritters/cards/lima-skim',
  } as const,
  'lima-vote-no': {
    version: 'v1798165477',
    publicId: 'board-game-cafe/goodcritters/cards/lima-vote-no',
  } as const,
  'lima-vote-yes': {
    version: 'v1798165477',
    publicId: 'board-game-cafe/goodcritters/cards/lima-vote-yes',
  } as const,
  'loot-back': {
    version: 'v1798165486',
    publicId: 'board-game-cafe/goodcritters/cards/loot-back',
  } as const,
  'loot-cash-2000': {
    version: 'v1798165486',
    publicId: 'board-game-cafe/goodcritters/cards/loot-cash-2000',
  } as const,
  'loot-cash-3000': {
    version: 'v1798165486',
    publicId: 'board-game-cafe/goodcritters/cards/loot-cash-3000',
  } as const,
  'loot-cash-4000': {
    version: 'v1798165486',
    publicId: 'board-game-cafe/goodcritters/cards/loot-cash-4000',
  } as const,
  'loot-cash-5000': {
    version: 'v1798165487',
    publicId: 'board-game-cafe/goodcritters/cards/loot-cash-5000',
  } as const,
  'loot-gems-2000': {
    version: 'v1798165486',
    publicId: 'board-game-cafe/goodcritters/cards/loot-gems-2000',
  } as const,
  'loot-gems-3000': {
    version: 'v1798165487',
    publicId: 'board-game-cafe/goodcritters/cards/loot-gems-3000',
  } as const,
  'loot-gems-4000': {
    version: 'v1798165487',
    publicId: 'board-game-cafe/goodcritters/cards/loot-gems-4000',
  } as const,
  'loot-gems-5000': {
    version: 'v1798165487',
    publicId: 'board-game-cafe/goodcritters/cards/loot-gems-5000',
  } as const,
  'loot-jewelry-2000': {
    version: 'v1798165487',
    publicId: 'board-game-cafe/goodcritters/cards/loot-jewelry-2000',
  } as const,
  'loot-jewelry-3000': {
    version: 'v1798165487',
    publicId: 'board-game-cafe/goodcritters/cards/loot-jewelry-3000',
  } as const,
  'loot-jewelry-4000': {
    version: 'v1798165489',
    publicId: 'board-game-cafe/goodcritters/cards/loot-jewelry-4000',
  } as const,
  'loot-jewelry-5000': {
    version: 'v1798165489',
    publicId: 'board-game-cafe/goodcritters/cards/loot-jewelry-5000',
  } as const,
  'loot-paintings-2000': {
    version: 'v1798165489',
    publicId: 'board-game-cafe/goodcritters/cards/loot-paintings-2000',
  } as const,
  'loot-paintings-3000': {
    version: 'v1798165489',
    publicId: 'board-game-cafe/goodcritters/cards/loot-paintings-3000',
  } as const,
  'loot-paintings-4000': {
    version: 'v1798165489',
    publicId: 'board-game-cafe/goodcritters/cards/loot-paintings-4000',
  } as const,
  'loot-paintings-5000': {
    version: 'v1798165490',
    publicId: 'board-game-cafe/goodcritters/cards/loot-paintings-5000',
  } as const,
  'loot-sculptures-2000': {
    version: 'v1798165490',
    publicId: 'board-game-cafe/goodcritters/cards/loot-sculptures-2000',
  } as const,
  'loot-sculptures-3000': {
    version: 'v1798165490',
    publicId: 'board-game-cafe/goodcritters/cards/loot-sculptures-3000',
  } as const,
  'loot-sculptures-4000': {
    version: 'v1798165490',
    publicId: 'board-game-cafe/goodcritters/cards/loot-sculptures-4000',
  } as const,
  'loot-sculptures-5000': {
    version: 'v1798165490',
    publicId: 'board-game-cafe/goodcritters/cards/loot-sculptures-5000',
  } as const,
  'roxy-back': {
    version: 'v1798165479',
    publicId: 'board-game-cafe/goodcritters/cards/roxy-back',
  } as const,
  'roxy-guard': {
    version: 'v1798165480',
    publicId: 'board-game-cafe/goodcritters/cards/roxy-guard',
  } as const,
  'roxy-rob': {
    version: 'v1798165480',
    publicId: 'board-game-cafe/goodcritters/cards/roxy-rob',
  } as const,
  'roxy-skim': {
    version: 'v1798165480',
    publicId: 'board-game-cafe/goodcritters/cards/roxy-skim',
  } as const,
  'roxy-vote-no': {
    version: 'v1798165480',
    publicId: 'board-game-cafe/goodcritters/cards/roxy-vote-no',
  } as const,
  'roxy-vote-yes': {
    version: 'v1798165479',
    publicId: 'board-game-cafe/goodcritters/cards/roxy-vote-yes',
  } as const,
  'slimjim-back': {
    version: 'v1798165481',
    publicId: 'board-game-cafe/goodcritters/cards/slimjim-back',
  } as const,
  'slimjim-guard': {
    version: 'v1798165481',
    publicId: 'board-game-cafe/goodcritters/cards/slimjim-guard',
  } as const,
  'slimjim-rob': {
    version: 'v1798165482',
    publicId: 'board-game-cafe/goodcritters/cards/slimjim-rob',
  } as const,
  'slimjim-skim': {
    version: 'v1798165481',
    publicId: 'board-game-cafe/goodcritters/cards/slimjim-skim',
  } as const,
  'slimjim-vote-no': {
    version: 'v1798165481',
    publicId: 'board-game-cafe/goodcritters/cards/slimjim-vote-no',
  } as const,
  'slimjim-vote-yes': {
    version: 'v1798165481',
    publicId: 'board-game-cafe/goodcritters/cards/slimjim-vote-yes',
  } as const,
  'the-fuzz': {
    version: 'v1798165485',
    publicId: 'board-game-cafe/goodcritters/cards/the-fuzz',
  } as const,
  'tommy-back': {
    version: 'v1798165483',
    publicId: 'board-game-cafe/goodcritters/cards/tommy-back',
  } as const,
  'tommy-guard': {
    version: 'v1798165484',
    publicId: 'board-game-cafe/goodcritters/cards/tommy-guard',
  } as const,
  'tommy-rob': {
    version: 'v1798165484',
    publicId: 'board-game-cafe/goodcritters/cards/tommy-rob',
  } as const,
  'tommy-skim': {
    version: 'v1798165484',
    publicId: 'board-game-cafe/goodcritters/cards/tommy-skim',
  } as const,
  'tommy-vote-no': {
    version: 'v1798165484',
    publicId: 'board-game-cafe/goodcritters/cards/tommy-vote-no',
  } as const,
  'tommy-vote-yes': {
    version: 'v1798165484',
    publicId: 'board-game-cafe/goodcritters/cards/tommy-vote-yes',
  } as const,
  'tooths-back': {
    version: 'v1798165482',
    publicId: 'board-game-cafe/goodcritters/cards/tooths-back',
  } as const,
  'tooths-guard': {
    version: 'v1798165483',
    publicId: 'board-game-cafe/goodcritters/cards/tooths-guard',
  } as const,
  'tooths-rob': {
    version: 'v1798165484',
    publicId: 'board-game-cafe/goodcritters/cards/tooths-rob',
  } as const,
  'tooths-skim': {
    version: 'v1798165483',
    publicId: 'board-game-cafe/goodcritters/cards/tooths-skim',
  } as const,
  'tooths-vote-no': {
    version: 'v1798165483',
    publicId: 'board-game-cafe/goodcritters/cards/tooths-vote-no',
  } as const,
  'tooths-vote-yes': {
    version: 'v1798165482',
    publicId: 'board-game-cafe/goodcritters/cards/tooths-vote-yes',
  } as const,
} as const;

export type GoodCrittersCardAssetKey = keyof typeof GOODCRITTERS_CARD_ASSETS;

export const GOODCRITTERS_TOKEN_ASSETS = {
  'boss-ring': {
    version: 'v1798165490',
    publicId: 'board-game-cafe/goodcritters/tokens/boss-ring',
  } as const,
  'bribe-1000': {
    version: 'v1798165490',
    publicId: 'board-game-cafe/goodcritters/tokens/bribe-1000',
  } as const,
  'vote-ana-no': {
    version: 'v1798165492',
    publicId: 'board-game-cafe/goodcritters/tokens/vote-ana-no',
  } as const,
  'vote-ana-yes': {
    version: 'v1798165491',
    publicId: 'board-game-cafe/goodcritters/tokens/vote-ana-yes',
  } as const,
  'vote-bruno-no': {
    version: 'v1798165493',
    publicId: 'board-game-cafe/goodcritters/tokens/vote-bruno-no',
  } as const,
  'vote-bruno-yes': {
    version: 'v1798165491',
    publicId: 'board-game-cafe/goodcritters/tokens/vote-bruno-yes',
  } as const,
  'vote-knuckles-no': {
    version: 'v1798165492',
    publicId: 'board-game-cafe/goodcritters/tokens/vote-knuckles-no',
  } as const,
  'vote-knuckles-yes': {
    version: 'v1798165491',
    publicId: 'board-game-cafe/goodcritters/tokens/vote-knuckles-yes',
  } as const,
  'vote-lima-no': {
    version: 'v1798165492',
    publicId: 'board-game-cafe/goodcritters/tokens/vote-lima-no',
  } as const,
  'vote-lima-yes': {
    version: 'v1798165492',
    publicId: 'board-game-cafe/goodcritters/tokens/vote-lima-yes',
  } as const,
  'vote-roxy-no': {
    version: 'v1798165493',
    publicId: 'board-game-cafe/goodcritters/tokens/vote-roxy-no',
  } as const,
  'vote-roxy-yes': {
    version: 'v1798165492',
    publicId: 'board-game-cafe/goodcritters/tokens/vote-roxy-yes',
  } as const,
  'vote-slimjim-no': {
    version: 'v1798165493',
    publicId: 'board-game-cafe/goodcritters/tokens/vote-slimjim-no',
  } as const,
  'vote-slimjim-yes': {
    version: 'v1798165492',
    publicId: 'board-game-cafe/goodcritters/tokens/vote-slimjim-yes',
  } as const,
  'vote-tommy-no': {
    version: 'v1798165494',
    publicId: 'board-game-cafe/goodcritters/tokens/vote-tommy-no',
  } as const,
  'vote-tommy-yes': {
    version: 'v1798165492',
    publicId: 'board-game-cafe/goodcritters/tokens/vote-tommy-yes',
  } as const,
  'vote-tooths-no': {
    version: 'v1798165494',
    publicId: 'board-game-cafe/goodcritters/tokens/vote-tooths-no',
  } as const,
  'vote-tooths-yes': {
    version: 'v1798165492',
    publicId: 'board-game-cafe/goodcritters/tokens/vote-tooths-yes',
  } as const,
} as const;

export type GoodCrittersTokenAssetKey = keyof typeof GOODCRITTERS_TOKEN_ASSETS;

export const GOODCRITTERS_STANDEE_ASSETS = {
  'standee-ana': {
    version: 'v1798165494',
    publicId: 'board-game-cafe/goodcritters/standees/standee-ana',
  } as const,
  'standee-bruno': {
    version: 'v1798165494',
    publicId: 'board-game-cafe/goodcritters/standees/standee-bruno',
  } as const,
  'standee-knuckles': {
    version: 'v1798165494',
    publicId: 'board-game-cafe/goodcritters/standees/standee-knuckles',
  } as const,
  'standee-lima': {
    version: 'v1798165494',
    publicId: 'board-game-cafe/goodcritters/standees/standee-lima',
  } as const,
  'standee-roxy': {
    version: 'v1798165494',
    publicId: 'board-game-cafe/goodcritters/standees/standee-roxy',
  } as const,
  'standee-slimjim': {
    version: 'v1798165494',
    publicId: 'board-game-cafe/goodcritters/standees/standee-slimjim',
  } as const,
  'standee-tommy': {
    version: 'v1798165495',
    publicId: 'board-game-cafe/goodcritters/standees/standee-tommy',
  } as const,
  'standee-tooths': {
    version: 'v1798165495',
    publicId: 'board-game-cafe/goodcritters/standees/standee-tooths',
  } as const,
} as const;

export type GoodCrittersStandeeAssetKey = keyof typeof GOODCRITTERS_STANDEE_ASSETS;

export const GOODCRITTERS_EXPECTED_ASSET_COUNT = 96 as const;

export function listGoodCrittersAssetRefs(): GoodCrittersAssetRef[] {
  return [
    ...Object.values(GOODCRITTERS_CARD_ASSETS),
    ...Object.values(GOODCRITTERS_TOKEN_ASSETS),
    ...Object.values(GOODCRITTERS_STANDEE_ASSETS),
  ];
}
