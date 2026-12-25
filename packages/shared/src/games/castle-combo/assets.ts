/** Castle Combo — Cloudinary asset versions (from asset-map.json). */

export const CASTLE_COMBO_ID = 'castle-combo' as const;
export const CASTLE_COMBO_TITLE = 'Castle Combo';
export const CASTLE_COMBO_TITLE_TH = 'แคสเซิล คอมโบ';
export const CASTLE_COMBO_ACHIEVEMENT_TITLE = 'คอมโบแห่งปราสาท!';

export const CASTLE_COMBO_MIN_PLAYERS = 2;
export const CASTLE_COMBO_MAX_PLAYERS = 5;
export const CASTLE_COMBO_TURNS_PER_PLAYER = 9;
export const CASTLE_COMBO_STARTING_GOLD = 15;
export const CASTLE_COMBO_STARTING_KEYS = 2;
export const CASTLE_COMBO_FACE_DOWN_GOLD = 6;
export const CASTLE_COMBO_FACE_DOWN_KEYS = 2;

export const CASTLE_COMBO_CLOUD_FOLDER = 'board-game-cafe/castle-combo';
export const CASTLE_COMBO_COVER_VERSION = 1798212052;
export const CASTLE_COMBO_SCOREPAD_VERSION = 1798212051;

export const CASTLE_COMBO_CARD_VERSIONS: Readonly<Record<string, number>> = {
  'castle-alchemist': 1798212063,
  'castle-apothecary': 1798212063,
  'castle-architect': 1798212062,
  'castle-astronomer': 1798212063,
  'castle-back': 1798212051,
  'castle-banker': 1798212068,
  'castle-baron': 1798212068,
  'castle-captain': 1798212061,
  'castle-cardinal': 1798212065,
  'castle-chancellor': 1798212067,
  'castle-chaplain': 1798212064,
  'castle-chatelaine': 1798212070,
  'castle-devout': 1798212063,
  'castle-duchess': 1798212068,
  'castle-general': 1798212066,
  'castle-glassblower': 1798212066,
  'castle-goldsmith': 1798212062,
  'castle-gravedigger': 1798212065,
  'castle-guildmaster': 1798212066,
  'castle-her-majesty': 1798212068,
  'castle-his-holiness': 1798212064,
  'castle-his-majesty': 1798212068,
  'castle-jester': 1798212067,
  'castle-judge': 1798212062,
  'castle-knight': 1798212060,
  'castle-lookout': 1798212060,
  'castle-mother-superior': 1798212065,
  'castle-nun': 1798212063,
  'castle-officer': 1798212060,
  'castle-patron': 1798212062,
  'castle-pawnbroker': 1798212069,
  'castle-pilgrim': 1798212063,
  'castle-prince': 1798212068,
  'castle-princess': 1798212067,
  'castle-professor': 1798212062,
  'castle-queen-mother': 1798212066,
  'castle-royal-guard': 1798212060,
  'castle-scribe': 1798212065,
  'castle-steward': 1798212065,
  'castle-templar': 1798212065,
  'village-armorer': 1798212057,
  'village-back': 1798212051,
  'village-baker': 1798212051,
  'village-barbarian': 1798212057,
  'village-beekeeper': 1798212052,
  'village-beggar': 1798212054,
  'village-blacksmith': 1798212057,
  'village-bombarder': 1798212057,
  'village-brigand': 1798212054,
  'village-carpenter': 1798212054,
  'village-clockmaker': 1798212056,
  'village-doctor': 1798212059,
  'village-executioner': 1798212057,
  'village-farmer': 1798212054,
  'village-farmhand': 1798212051,
  'village-fisherman': 1798212052,
  'village-innkeeper': 1798212055,
  'village-inventor': 1798212060,
  'village-locksmith': 1798212054,
  'village-master-at-arms': 1798212057,
  'village-mercenary': 1798212057,
  'village-militiaman': 1798212058,
  'village-miraculously': 1798212059,
  'village-monk': 1798212054,
  'village-philosopher': 1798212059,
  'village-potter': 1798212058,
  'village-revolutionary': 1798212052,
  'village-sculptor': 1798212055,
  'village-shepherd': 1798212054,
  'village-spice-merchant': 1798212057,
  'village-spy': 1798212060,
  'village-squire': 1798212059,
  'village-stable-boy': 1798212052,
  'village-stonemason': 1798212057,
  'village-traveler': 1798212051,
  'village-usurper': 1798212052,
  'village-vicar': 1798212060,
  'village-winemaker': 1798212054,
  'village-witch': 1798212054,
  'village-woodcutter': 1798212054,
};

export const CASTLE_COMBO_TOKEN_VERSIONS: Readonly<Record<string, number>> = {
  'coin-1': 1798212069,
  'coin-5': 1798212069,
  'key-1': 1798212069,
  'key-3': 1798212070,
  'messenger': 1798212070,
};

export function castleComboCloudinaryUrl(version: number, publicId: string): string {
  return `https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v${version}/${publicId}`;
}

export function castleComboCoverUrl(): string {
  return castleComboCloudinaryUrl(
    CASTLE_COMBO_COVER_VERSION,
    `${CASTLE_COMBO_CLOUD_FOLDER}/cover`,
  );
}

export function castleComboScorepadUrl(): string {
  return castleComboCloudinaryUrl(
    CASTLE_COMBO_SCOREPAD_VERSION,
    `${CASTLE_COMBO_CLOUD_FOLDER}/scorepad`,
  );
}

export function castleComboCardUrl(cardId: string): string {
  const version = CASTLE_COMBO_CARD_VERSIONS[cardId];
  if (version == null) throw new Error(`Unknown Castle Combo card asset: ${cardId}`);
  return castleComboCloudinaryUrl(version, `${CASTLE_COMBO_CLOUD_FOLDER}/cards/${cardId}`);
}

export function castleComboTokenUrl(tokenId: string): string {
  const version = CASTLE_COMBO_TOKEN_VERSIONS[tokenId];
  if (version == null) throw new Error(`Unknown Castle Combo token asset: ${tokenId}`);
  return castleComboCloudinaryUrl(version, `${CASTLE_COMBO_CLOUD_FOLDER}/tokens/${tokenId}`);
}
