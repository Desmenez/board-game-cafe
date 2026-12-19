/** Cloudinary version map for 13 Clues assets (from asset-map.json). */

export const THIRTEEN_CLUES_COVER_VERSION = 1797613448;
export const THIRTEEN_CLUES_CARD_BACK_VERSION = 1797613450;
export const THIRTEEN_CLUES_TOKEN_VERSION = 1797613453;
export const THIRTEEN_CLUES_DEDUCTION_SHEET_VERSION = 1797613456;

export const THIRTEEN_CLUES_CARD_VERSIONS: Readonly<Record<string, number>> = {
  'person-purple': 1797613459,
  'person-pink': 1797613461,
  'person-red': 1797613463,
  'person-green': 1797613466,
  'person-yellow': 1797613468,
  'person-blue': 1797613471,
  'person-orange': 1797613473,
  'person-white': 1797613475,
  'person-brown': 1797613478,
  'person-grey': 1797613480,
  'location-purple': 1797613483,
  'location-pink': 1797613485,
  'location-red': 1797613488,
  'location-green': 1797613490,
  'location-yellow': 1797613492,
  'location-blue': 1797613494,
  'location-orange': 1797613496,
  'location-white': 1797613499,
  'location-brown': 1797613501,
  'location-grey': 1797613503,
  'weapon-purple': 1797613506,
  'weapon-pink': 1797613508,
  'weapon-red': 1797613510,
  'weapon-green': 1797613513,
  'weapon-yellow': 1797613515,
  'weapon-blue': 1797613517,
  'weapon-orange': 1797613520,
  'weapon-white': 1797613522,
  'weapon-brown': 1797613524,
  'weapon-grey': 1797613526,
};

export const THIRTEEN_CLUES_ACHIEVEMENT_VERSIONS = {
  icon: 1797613529,
  plate1: 1797613532,
  chip: 1797613534,
  plate2: 1797613537,
} as const;

export function thirteenCluesCardPublicId(cardId: string): string {
  const version = THIRTEEN_CLUES_CARD_VERSIONS[cardId];
  if (version == null) {
    throw new Error(`Missing Cloudinary version for 13 Clues card ${cardId}`);
  }
  return `v${version}/board-game-cafe/13-clues/cards/${cardId}`;
}
