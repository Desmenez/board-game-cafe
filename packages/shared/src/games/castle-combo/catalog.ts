/** Castle Combo — shared types, catalog, placement, scoring helpers. */

export type CastleComboLocation = 'castle' | 'village';

export type CastleComboShield =
  | 'nobility'
  | 'faith'
  | 'scholarship'
  | 'military'
  | 'craftsmanship'
  | 'peasantry';

export const CASTLE_COMBO_SHIELDS: readonly CastleComboShield[] = [
  'nobility',
  'faith',
  'scholarship',
  'military',
  'craftsmanship',
  'peasantry',
];

export const CASTLE_COMBO_SHIELD_LABEL_TH: Record<CastleComboShield, string> = {
  nobility: 'ขุนนาง',
  faith: 'ศรัทธา',
  scholarship: 'ความรู้',
  military: 'ทหาร',
  craftsmanship: 'ช่างฝีมือ',
  peasantry: 'ชาวบ้าน',
};

export type CastleComboDiscountAppliesTo = 'castle' | 'village' | 'any';

export interface CastleComboDiscount {
  amount: number;
  appliesTo: CastleComboDiscountAppliesTo;
}

export type CastleComboAbility = {
  type: string;
  resource?: 'gold' | 'key';
  amount?: number;
  effects?: CastleComboGainEffect[];
  options?: CastleComboAbility[];
  per?: string;
  shield?: CastleComboShield;
  scope?: string;
  banner?: CastleComboLocation;
  printedCost?: number;
  maxPurses?: number;
  gainGoldEqualToPrintedCost?: boolean;
  gainKeysEqualToPrintedCost?: boolean;
  opponentsGainKey?: number;
  opponentsGainGold?: number;
  [key: string]: unknown;
};

export interface CastleComboGainEffect {
  resource: 'gold' | 'key';
  amount: number;
  per?: string;
  shield?: CastleComboShield;
  scope?: string;
  banner?: CastleComboLocation;
  printedCost?: number;
}

export type CastleComboScoringScroll = Record<string, unknown> & {
  points: number;
  per?: string;
  if?: string;
  scope?: string;
  shield?: CastleComboShield;
  shields?: CastleComboShield[];
  banner?: CastleComboLocation;
  printedCost?: number;
  setSize?: number;
  identicalShields?: boolean;
  count?: number;
};

export interface CastleComboCardDef {
  id: string;
  nameEn: string;
  nameTh: string;
  location: CastleComboLocation;
  printedCost: number;
  shields: CastleComboShield[];
  messengerIcon: CastleComboLocation | null;
  discount: CastleComboDiscount | null;
  ability: CastleComboAbility | null;
  purseCapacity: number | null;
  scoringScroll: CastleComboScoringScroll;
}


import {
  CASTLE_COMBO_ACHIEVEMENT_TITLE,
  CASTLE_COMBO_CLOUD_FOLDER,
  CASTLE_COMBO_COVER_VERSION,
  CASTLE_COMBO_FACE_DOWN_GOLD,
  CASTLE_COMBO_FACE_DOWN_KEYS,
  CASTLE_COMBO_ID,
  CASTLE_COMBO_MAX_PLAYERS,
  CASTLE_COMBO_MIN_PLAYERS,
  CASTLE_COMBO_SCOREPAD_VERSION,
  CASTLE_COMBO_STARTING_GOLD,
  CASTLE_COMBO_STARTING_KEYS,
  CASTLE_COMBO_TITLE,
  CASTLE_COMBO_TITLE_TH,
  CASTLE_COMBO_TURNS_PER_PLAYER,
  CASTLE_COMBO_CARD_VERSIONS,
  CASTLE_COMBO_TOKEN_VERSIONS,
  castleComboCardUrl,
  castleComboCloudinaryUrl,
  castleComboCoverUrl,
  castleComboScorepadUrl,
  castleComboTokenUrl,
} from './assets.js';

export {
  CASTLE_COMBO_ACHIEVEMENT_TITLE,
  CASTLE_COMBO_CLOUD_FOLDER,
  CASTLE_COMBO_COVER_VERSION,
  CASTLE_COMBO_FACE_DOWN_GOLD,
  CASTLE_COMBO_FACE_DOWN_KEYS,
  CASTLE_COMBO_ID,
  CASTLE_COMBO_MAX_PLAYERS,
  CASTLE_COMBO_MIN_PLAYERS,
  CASTLE_COMBO_SCOREPAD_VERSION,
  CASTLE_COMBO_STARTING_GOLD,
  CASTLE_COMBO_STARTING_KEYS,
  CASTLE_COMBO_TITLE,
  CASTLE_COMBO_TITLE_TH,
  CASTLE_COMBO_TURNS_PER_PLAYER,
  CASTLE_COMBO_CARD_VERSIONS,
  CASTLE_COMBO_TOKEN_VERSIONS,
  castleComboCardUrl,
  castleComboCloudinaryUrl,
  castleComboCoverUrl,
  castleComboScorepadUrl,
  castleComboTokenUrl,
} from './assets.js';

export const CASTLE_COMBO_CARD_DEFS: readonly CastleComboCardDef[] = [
  {
    "id": "castle-alchemist",
    "nameEn": "Alchemist",
    "location": "castle",
    "printedCost": 6,
    "shields": [
      "scholarship"
    ],
    "messengerIcon": null,
    "discount": {
      "amount": 1,
      "appliesTo": "any"
    },
    "ability": null,
    "purseCapacity": null,
    "scoringScroll": {
      "points": 4,
      "per": "cardWithDiscount",
      "scope": "yourTableau"
    },
    "nameTh": "นักเล่นแร่แปรธาตุ"
  },
  {
    "id": "castle-apothecary",
    "nameEn": "Apothecary",
    "location": "castle",
    "printedCost": 3,
    "shields": [
      "scholarship"
    ],
    "messengerIcon": "village",
    "discount": {
      "amount": 1,
      "appliesTo": "castle"
    },
    "ability": null,
    "purseCapacity": null,
    "scoringScroll": {
      "points": 3,
      "per": "shield",
      "shield": "scholarship",
      "scope": "column"
    },
    "nameTh": "เภสัชกร"
  },
  {
    "id": "castle-architect",
    "nameEn": "Architect",
    "location": "castle",
    "printedCost": 4,
    "shields": [
      "scholarship"
    ],
    "messengerIcon": "village",
    "discount": {
      "amount": 1,
      "appliesTo": "village"
    },
    "ability": null,
    "purseCapacity": null,
    "scoringScroll": {
      "points": 2,
      "per": "differentShieldType",
      "scope": "yourTableau"
    },
    "nameTh": "สถาปนิก"
  },
  {
    "id": "castle-astronomer",
    "nameEn": "Astronomer",
    "location": "castle",
    "printedCost": 5,
    "shields": [
      "scholarship",
      "scholarship"
    ],
    "messengerIcon": null,
    "discount": {
      "amount": 1,
      "appliesTo": "castle"
    },
    "ability": null,
    "purseCapacity": null,
    "scoringScroll": {
      "points": 8,
      "if": "leftmostColumn"
    },
    "nameTh": "นักดาราศาสตร์"
  },
  {
    "id": "castle-banker",
    "nameEn": "Banker",
    "location": "castle",
    "printedCost": 7,
    "shields": [
      "craftsmanship"
    ],
    "messengerIcon": "village",
    "discount": null,
    "ability": {
      "type": "choice",
      "options": [
        {
          "type": "placeGoldOnEachPurse",
          "amount": 2,
          "scope": "yourTableau"
        },
        {
          "type": "gain",
          "resource": "key",
          "amount": 3
        }
      ]
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 1,
      "per": "goldInAllPurses",
      "scope": "yourTableau"
    },
    "nameTh": "นายธนาคาร"
  },
  {
    "id": "castle-baron",
    "nameEn": "Baron",
    "location": "castle",
    "printedCost": 3,
    "shields": [
      "nobility"
    ],
    "messengerIcon": null,
    "discount": {
      "amount": 1,
      "appliesTo": "any"
    },
    "ability": null,
    "purseCapacity": null,
    "scoringScroll": {
      "points": 10,
      "if": "shieldMissing",
      "shield": "peasantry",
      "scope": "yourTableau"
    },
    "nameTh": "บารอน"
  },
  {
    "id": "castle-captain",
    "nameEn": "Captain",
    "location": "castle",
    "printedCost": 5,
    "shields": [
      "military",
      "military"
    ],
    "messengerIcon": "village",
    "discount": {
      "amount": 1,
      "appliesTo": "village"
    },
    "ability": null,
    "purseCapacity": null,
    "scoringScroll": {
      "points": 8,
      "if": "rightmostColumn"
    },
    "nameTh": "กัปตัน"
  },
  {
    "id": "castle-cardinal",
    "nameEn": "Cardinal",
    "location": "castle",
    "printedCost": 4,
    "shields": [
      "faith"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "key",
      "amount": 1,
      "per": "banner",
      "banner": "castle",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 3,
      "per": "shield",
      "shield": "faith",
      "scope": "row"
    },
    "nameTh": "คาร์ดินัล"
  },
  {
    "id": "castle-chancellor",
    "nameEn": "Chancellor",
    "location": "castle",
    "printedCost": 6,
    "shields": [
      "nobility",
      "scholarship"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "key",
      "amount": 1,
      "per": "shield",
      "shield": "scholarship",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 2,
      "per": "banner",
      "banner": "castle",
      "scope": "yourTableau"
    },
    "nameTh": "ชานเซลเลอร์"
  },
  {
    "id": "castle-chaplain",
    "nameEn": "Chaplain",
    "location": "castle",
    "printedCost": 5,
    "shields": [
      "faith"
    ],
    "messengerIcon": "village",
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "gold",
      "amount": 1,
      "per": "cardWithExactlyOneShield",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 2,
      "per": "banner",
      "banner": "village",
      "scope": "yourTableau"
    },
    "nameTh": "บาทหลวงประจำวัง"
  },
  {
    "id": "castle-chatelaine",
    "nameEn": "Chatelaine",
    "location": "castle",
    "printedCost": 2,
    "shields": [
      "nobility",
      "craftsmanship"
    ],
    "messengerIcon": null,
    "discount": {
      "amount": 1,
      "appliesTo": "castle"
    },
    "ability": null,
    "purseCapacity": null,
    "scoringScroll": {
      "points": 2,
      "per": "differentShieldType",
      "scope": "row"
    },
    "nameTh": "ชาเทอแลน"
  },
  {
    "id": "castle-devout",
    "nameEn": "Devout",
    "location": "castle",
    "printedCost": 4,
    "shields": [
      "faith"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "gold",
      "amount": 1,
      "per": "emptySpace",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 10,
      "if": "shieldMissing",
      "shield": "craftsmanship",
      "scope": "yourTableau"
    },
    "nameTh": "ผู้ศรัทธา"
  },
  {
    "id": "castle-duchess",
    "nameEn": "Duchess",
    "location": "castle",
    "printedCost": 5,
    "shields": [
      "nobility",
      "nobility"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "key",
      "amount": 2
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 8,
      "if": "topRow"
    },
    "nameTh": "ดัชเชส"
  },
  {
    "id": "castle-general",
    "nameEn": "General",
    "location": "castle",
    "printedCost": 7,
    "shields": [
      "military"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "key",
      "amount": 1,
      "per": "differentShieldType",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 6,
      "per": "set",
      "setSize": 3,
      "identicalShields": true,
      "scope": "yourTableau"
    },
    "nameTh": "นายพล"
  },
  {
    "id": "castle-glassblower",
    "nameEn": "Glassblower",
    "location": "castle",
    "printedCost": 5,
    "shields": [
      "craftsmanship"
    ],
    "messengerIcon": "village",
    "discount": null,
    "ability": {
      "type": "gain",
      "effects": [
        {
          "resource": "gold",
          "amount": 1,
          "per": "shield",
          "shield": "faith",
          "scope": "yourTableau"
        },
        {
          "resource": "gold",
          "amount": 1,
          "per": "shield",
          "shield": "craftsmanship",
          "scope": "yourTableau"
        }
      ]
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 4,
      "per": "set",
      "shields": [
        "faith",
        "craftsmanship"
      ],
      "scope": "yourTableau"
    },
    "nameTh": "ช่างเป่าแก้ว"
  },
  {
    "id": "castle-goldsmith",
    "nameEn": "Goldsmith",
    "location": "castle",
    "printedCost": 4,
    "shields": [
      "scholarship",
      "craftsmanship"
    ],
    "messengerIcon": "village",
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "key",
      "amount": 1,
      "per": "cardWithTwoShields",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 6,
      "if": "leftmostColumn"
    },
    "nameTh": "ช่างทอง"
  },
  {
    "id": "castle-gravedigger",
    "nameEn": "Gravedigger",
    "location": "castle",
    "printedCost": 4,
    "shields": [
      "faith",
      "scholarship"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "discardFaceUpVillageCharacter",
      "gainGoldEqualToPrintedCost": true
    },
    "purseCapacity": 8,
    "scoringScroll": {
      "points": 2,
      "per": "goldOnThisCard"
    },
    "nameTh": "คนขุดหลุมศพ"
  },
  {
    "id": "castle-guildmaster",
    "nameEn": "Guildmaster",
    "location": "castle",
    "printedCost": 5,
    "shields": [
      "craftsmanship",
      "craftsmanship"
    ],
    "messengerIcon": "village",
    "discount": null,
    "ability": {
      "type": "discardFaceUpVillageCharacter",
      "gainGoldEqualToPrintedCost": true
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 5,
      "if": "bottomRow"
    },
    "nameTh": "หัวหน้ากิลด์"
  },
  {
    "id": "castle-her-majesty",
    "nameEn": "Her Majesty",
    "location": "castle",
    "printedCost": 7,
    "shields": [
      "nobility"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "key",
      "amount": 1,
      "per": "shield",
      "shield": "nobility",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 10,
      "per": "set",
      "shields": [
        "nobility",
        "scholarship",
        "craftsmanship"
      ],
      "scope": "yourTableau"
    },
    "nameTh": "สมเด็จพระราชินี"
  },
  {
    "id": "castle-his-holiness",
    "nameEn": "His Holiness",
    "location": "castle",
    "printedCost": 7,
    "shields": [
      "faith"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "key",
      "amount": 3,
      "opponentsGainKey": 1
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 6,
      "per": "missingShieldType",
      "scope": "yourTableau"
    },
    "nameTh": "สมเด็จพระสันตะปาปา"
  },
  {
    "id": "castle-his-majesty",
    "nameEn": "His Majesty",
    "location": "castle",
    "printedCost": 6,
    "shields": [
      "nobility",
      "faith"
    ],
    "messengerIcon": "village",
    "discount": null,
    "ability": {
      "type": "opponentsGain",
      "resource": "gold",
      "amount": 1
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 4,
      "per": "shield",
      "shield": "nobility",
      "scope": "column"
    },
    "nameTh": "สมเด็จพระราชา"
  },
  {
    "id": "castle-jester",
    "nameEn": "Jester",
    "location": "castle",
    "printedCost": 3,
    "shields": [
      "nobility"
    ],
    "messengerIcon": "village",
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "gold",
      "amount": 2,
      "per": "shield",
      "shield": "nobility",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 2,
      "per": "shield",
      "shield": "nobility",
      "scope": "rowAndColumn"
    },
    "nameTh": "ตัวตลกประจำวัง"
  },
  {
    "id": "castle-judge",
    "nameEn": "Judge",
    "location": "castle",
    "printedCost": 4,
    "shields": [
      "scholarship"
    ],
    "messengerIcon": "village",
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "key",
      "amount": 2
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 3,
      "per": "pairOfBanners",
      "scope": "yourTableau"
    },
    "nameTh": "ผู้พิพากษา"
  },
  {
    "id": "castle-knight",
    "nameEn": "Knight",
    "location": "castle",
    "printedCost": 5,
    "shields": [
      "military"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "gold",
      "amount": 1,
      "per": "banner",
      "banner": "castle",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 3,
      "per": "shield",
      "shield": "nobility",
      "scope": "rowAndColumn"
    },
    "nameTh": "อัศวิน"
  },
  {
    "id": "castle-lookout",
    "nameEn": "Lookout",
    "location": "castle",
    "printedCost": 6,
    "shields": [
      "military"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "key",
      "amount": 1,
      "per": "shield",
      "shield": "military",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 4,
      "per": "differentShieldType",
      "scope": "column"
    },
    "nameTh": "ยามเฝ้ายาม"
  },
  {
    "id": "castle-mother-superior",
    "nameEn": "Mother Superior",
    "location": "castle",
    "printedCost": 5,
    "shields": [
      "faith",
      "faith"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "key",
      "amount": 4
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 5,
      "if": "topRow"
    },
    "nameTh": "แม่ชีใหญ่"
  },
  {
    "id": "castle-nun",
    "nameEn": "Nun",
    "location": "castle",
    "printedCost": 3,
    "shields": [
      "faith"
    ],
    "messengerIcon": "village",
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "gold",
      "amount": 1,
      "per": "banner",
      "banner": "castle",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 3,
      "per": "shield",
      "shield": "faith",
      "scope": "column"
    },
    "nameTh": "แม่ชี"
  },
  {
    "id": "castle-officer",
    "nameEn": "Officer",
    "location": "castle",
    "printedCost": 5,
    "shields": [
      "military"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "gain",
      "effects": [
        {
          "resource": "gold",
          "amount": 1,
          "per": "shield",
          "shield": "nobility",
          "scope": "yourTableau"
        },
        {
          "resource": "gold",
          "amount": 1,
          "per": "shield",
          "shield": "military",
          "scope": "yourTableau"
        }
      ]
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 4,
      "per": "set",
      "shields": [
        "nobility",
        "military"
      ],
      "scope": "yourTableau"
    },
    "nameTh": "นายทหาร"
  },
  {
    "id": "castle-patron",
    "nameEn": "Patron",
    "location": "castle",
    "printedCost": 7,
    "shields": [
      "scholarship"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "opponentsGain",
      "resource": "gold",
      "amount": 2
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 5,
      "per": "cardWithPrintedCostAtLeast",
      "printedCost": 5,
      "scope": "yourTableau"
    },
    "nameTh": "ผู้อุปถัมภ์"
  },
  {
    "id": "castle-pawnbroker",
    "nameEn": "Pawnbroker",
    "location": "castle",
    "printedCost": 4,
    "shields": [
      "craftsmanship"
    ],
    "messengerIcon": "village",
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "gold",
      "amount": 1,
      "per": "cardWithPrintedCost",
      "printedCost": 4,
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 3,
      "per": "cardWithPrintedCost",
      "printedCost": 4,
      "scope": "yourTableau"
    },
    "nameTh": "เจ้าของโรงรับจำนำ"
  },
  {
    "id": "castle-pilgrim",
    "nameEn": "Pilgrim",
    "location": "castle",
    "printedCost": 6,
    "shields": [
      "faith"
    ],
    "messengerIcon": "village",
    "discount": {
      "amount": 1,
      "appliesTo": "village"
    },
    "ability": null,
    "purseCapacity": null,
    "scoringScroll": {
      "points": 4,
      "per": "differentShieldType",
      "scope": "row"
    },
    "nameTh": "ผู้แสวงบุญ"
  },
  {
    "id": "castle-prince",
    "nameEn": "Prince",
    "location": "castle",
    "printedCost": 6,
    "shields": [
      "nobility"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "gold",
      "amount": 1,
      "per": "shield",
      "shield": "nobility",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 4,
      "per": "shield",
      "shield": "nobility",
      "scope": "row"
    },
    "nameTh": "เจ้าชาย"
  },
  {
    "id": "castle-princess",
    "nameEn": "Princess",
    "location": "castle",
    "printedCost": 3,
    "shields": [
      "nobility"
    ],
    "messengerIcon": "village",
    "discount": {
      "amount": 1,
      "appliesTo": "any"
    },
    "ability": null,
    "purseCapacity": null,
    "scoringScroll": {
      "points": 3,
      "per": "shield",
      "shield": "nobility",
      "scope": "row"
    },
    "nameTh": "เจ้าหญิง"
  },
  {
    "id": "castle-professor",
    "nameEn": "Professor",
    "location": "castle",
    "printedCost": 4,
    "shields": [
      "scholarship"
    ],
    "messengerIcon": "village",
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "gold",
      "amount": 1,
      "per": "differentShieldType",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 3,
      "per": "shield",
      "shield": "scholarship",
      "scope": "row"
    },
    "nameTh": "ศาสตราจารย์"
  },
  {
    "id": "castle-queen-mother",
    "nameEn": "Queen Mother",
    "location": "castle",
    "printedCost": 3,
    "shields": [
      "nobility",
      "nobility"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "placeGoldOnEachPurse",
      "amount": 2,
      "scope": "yourTableau"
    },
    "purseCapacity": 5,
    "scoringScroll": {
      "points": 2,
      "per": "goldOnThisCard"
    },
    "nameTh": "พระพันปีหลวง"
  },
  {
    "id": "castle-royal-guard",
    "nameEn": "Royal Guard",
    "location": "castle",
    "printedCost": 4,
    "shields": [
      "nobility",
      "military"
    ],
    "messengerIcon": "village",
    "discount": null,
    "ability": {
      "type": "allPlayersGain",
      "resource": "key",
      "amount": 1
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 3,
      "per": "shield",
      "shield": "nobility",
      "scope": "column"
    },
    "nameTh": "องครักษ์"
  },
  {
    "id": "castle-scribe",
    "nameEn": "Scribe",
    "location": "castle",
    "printedCost": 4,
    "shields": [
      "faith"
    ],
    "messengerIcon": "village",
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "gold",
      "amount": 1,
      "per": "shield",
      "shield": "faith",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 3,
      "per": "shield",
      "shield": "scholarship",
      "scope": "rowAndColumn"
    },
    "nameTh": "เสมียน"
  },
  {
    "id": "castle-steward",
    "nameEn": "Steward",
    "location": "castle",
    "printedCost": 0,
    "shields": [
      "nobility"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "fillPursesToCapacity",
      "maxPurses": 2,
      "scope": "yourTableau"
    },
    "purseCapacity": 3,
    "scoringScroll": {
      "points": 2,
      "per": "goldOnThisCard"
    },
    "nameTh": "สจ๊วต"
  },
  {
    "id": "castle-templar",
    "nameEn": "Templar",
    "location": "castle",
    "printedCost": 5,
    "shields": [
      "faith",
      "military"
    ],
    "messengerIcon": "village",
    "discount": null,
    "ability": {
      "type": "gain",
      "effects": [
        {
          "resource": "gold",
          "amount": 1,
          "per": "shield",
          "shield": "faith",
          "scope": "oneNeighborTableau"
        },
        {
          "resource": "key",
          "amount": 1,
          "per": "shield",
          "shield": "military",
          "scope": "yourTableau"
        }
      ]
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 1,
      "per": "keyAtGameEnd"
    },
    "nameTh": "เทมพลาร์"
  },
  {
    "id": "village-armorer",
    "nameEn": "Armorer",
    "location": "village",
    "printedCost": 3,
    "shields": [
      "craftsmanship"
    ],
    "messengerIcon": null,
    "discount": {
      "amount": 1,
      "appliesTo": "any"
    },
    "ability": null,
    "purseCapacity": null,
    "scoringScroll": {
      "points": 3,
      "per": "shield",
      "shield": "military",
      "scope": "rowAndColumn"
    },
    "nameTh": "ช่างเกราะ"
  },
  {
    "id": "village-baker",
    "nameEn": "Baker",
    "location": "village",
    "printedCost": 0,
    "shields": [
      "peasantry"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "gain",
      "effects": [
        {
          "resource": "gold",
          "amount": 1,
          "per": "shield",
          "shield": "peasantry",
          "scope": "yourTableau"
        },
        {
          "resource": "key",
          "amount": 1,
          "per": "banner",
          "banner": "village",
          "scope": "yourTableau"
        }
      ]
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 3,
      "if": "centerOfOuterEdgeExcludingCorners"
    },
    "nameTh": "คนทำขนมปัง"
  },
  {
    "id": "village-barbarian",
    "nameEn": "Barbarian",
    "location": "village",
    "printedCost": 2,
    "shields": [
      "military"
    ],
    "messengerIcon": "castle",
    "discount": null,
    "ability": {
      "type": "choice",
      "options": [
        {
          "type": "gain",
          "resource": "gold",
          "amount": 1,
          "per": "shield",
          "shield": "scholarship",
          "scope": "oneNeighborTableau"
        },
        {
          "type": "gain",
          "resource": "key",
          "amount": 2
        }
      ]
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 10,
      "if": "shieldMissing",
      "shield": "scholarship",
      "scope": "yourTableau"
    },
    "nameTh": "คนป่าเถื่อน"
  },
  {
    "id": "village-beekeeper",
    "nameEn": "Beekeeper",
    "location": "village",
    "printedCost": 2,
    "shields": [
      "peasantry"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "placeGoldOnEachPurse",
      "amount": 2,
      "scope": "yourTableau"
    },
    "purseCapacity": 9,
    "scoringScroll": {
      "points": 2,
      "per": "goldOnThisCard"
    },
    "nameTh": "คนเลี้ยงผึ้ง"
  },
  {
    "id": "village-beggar",
    "nameEn": "Beggar",
    "location": "village",
    "printedCost": 0,
    "shields": [
      "peasantry"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "gold",
      "amount": 1,
      "per": "occupiedSpace",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 2,
      "per": "shield",
      "shield": "faith",
      "scope": "rowAndColumn"
    },
    "nameTh": "ขอทาน"
  },
  {
    "id": "village-blacksmith",
    "nameEn": "Blacksmith",
    "location": "village",
    "printedCost": 5,
    "shields": [
      "military",
      "craftsmanship"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "choice",
      "options": [
        {
          "type": "gain",
          "resource": "gold",
          "amount": 1,
          "per": "shield",
          "shield": "nobility",
          "scope": "oneNeighborTableau"
        },
        {
          "type": "gain",
          "resource": "key",
          "amount": 2
        }
      ]
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 2,
      "per": "cardWithTwoShields",
      "scope": "yourTableau"
    },
    "nameTh": "ช่างตีเหล็ก"
  },
  {
    "id": "village-bombarder",
    "nameEn": "Bombardier",
    "location": "village",
    "printedCost": 2,
    "shields": [
      "military"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "choice",
      "options": [
        {
          "type": "gain",
          "resource": "gold",
          "amount": 1,
          "per": "shield",
          "shield": "craftsmanship",
          "scope": "oneNeighborTableau"
        },
        {
          "type": "gain",
          "resource": "key",
          "amount": 2
        }
      ]
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 3,
      "per": "shield",
      "shield": "military",
      "scope": "column"
    },
    "nameTh": "พลปืนใหญ่"
  },
  {
    "id": "village-brigand",
    "nameEn": "Brigand",
    "location": "village",
    "printedCost": 7,
    "shields": [
      "peasantry"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "key",
      "amount": 1,
      "per": "banner",
      "banner": "castle",
      "scope": "oneNeighborTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 7,
      "per": "set",
      "count": 3,
      "banner": "village",
      "scope": "yourTableau"
    },
    "nameTh": "โจร"
  },
  {
    "id": "village-carpenter",
    "nameEn": "Carpenter",
    "location": "village",
    "printedCost": 0,
    "shields": [
      "craftsmanship"
    ],
    "messengerIcon": "castle",
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "key",
      "amount": 1,
      "per": "missingShieldType",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 8,
      "if": "atLeastOneFaceDownCard",
      "scope": "yourTableau"
    },
    "nameTh": "ช่างไม้"
  },
  {
    "id": "village-clockmaker",
    "nameEn": "Clockmaker",
    "location": "village",
    "printedCost": 3,
    "shields": [
      "craftsmanship"
    ],
    "messengerIcon": "castle",
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "gold",
      "amount": 1,
      "per": "shield",
      "shield": "craftsmanship",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 3,
      "per": "shield",
      "shield": "craftsmanship",
      "scope": "row"
    },
    "nameTh": "ช่างนาฬิกา"
  },
  {
    "id": "village-doctor",
    "nameEn": "Doctor",
    "location": "village",
    "printedCost": 5,
    "shields": [
      "scholarship"
    ],
    "messengerIcon": "castle",
    "discount": null,
    "ability": {
      "type": "gain",
      "effects": [
        {
          "resource": "gold",
          "amount": 1,
          "per": "shield",
          "shield": "scholarship",
          "scope": "yourTableau"
        },
        {
          "resource": "gold",
          "amount": 1,
          "per": "shield",
          "shield": "peasantry",
          "scope": "yourTableau"
        }
      ]
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 4,
      "per": "set",
      "shields": [
        "scholarship",
        "peasantry"
      ],
      "scope": "yourTableau"
    },
    "nameTh": "หมอ"
  },
  {
    "id": "village-executioner",
    "nameEn": "Executioner",
    "location": "village",
    "printedCost": 0,
    "shields": [
      "military"
    ],
    "messengerIcon": "castle",
    "discount": null,
    "ability": {
      "type": "discardFaceUpCastleCharacter",
      "gainGoldEqualToPrintedCost": true
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 1,
      "per": "banner",
      "banner": "castle",
      "scope": "yourTableau"
    },
    "nameTh": "เพชฌฆาต"
  },
  {
    "id": "village-farmer",
    "nameEn": "Farmer",
    "location": "village",
    "printedCost": 5,
    "shields": [
      "peasantry",
      "peasantry"
    ],
    "messengerIcon": "castle",
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "key",
      "amount": 1,
      "per": "shield",
      "shield": "peasantry",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 7,
      "if": "bottomRow"
    },
    "nameTh": "ชาวนา"
  },
  {
    "id": "village-farmhand",
    "nameEn": "Farmhand",
    "location": "village",
    "printedCost": 0,
    "shields": [
      "peasantry"
    ],
    "messengerIcon": "castle",
    "discount": {
      "amount": 1,
      "appliesTo": "village"
    },
    "ability": null,
    "purseCapacity": 5,
    "scoringScroll": {
      "points": 2,
      "per": "goldOnThisCard"
    },
    "nameTh": "คนงานไร่"
  },
  {
    "id": "village-fisherman",
    "nameEn": "Fisherman",
    "location": "village",
    "printedCost": 2,
    "shields": [
      "peasantry",
      "peasantry"
    ],
    "messengerIcon": null,
    "discount": {
      "amount": 1,
      "appliesTo": "castle"
    },
    "ability": null,
    "purseCapacity": null,
    "scoringScroll": {
      "points": 4,
      "if": "corner"
    },
    "nameTh": "ชาวประมง"
  },
  {
    "id": "village-innkeeper",
    "nameEn": "Innkeeper",
    "location": "village",
    "printedCost": 0,
    "shields": [
      "craftsmanship"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "placeGoldOnEachPurse",
      "amount": 2,
      "scope": "yourTableau",
      "opponentsGainGold": 2
    },
    "purseCapacity": 6,
    "scoringScroll": {
      "points": 2,
      "per": "goldOnThisCard"
    },
    "nameTh": "เจ้าของโรงแรม"
  },
  {
    "id": "village-inventor",
    "nameEn": "Inventor",
    "location": "village",
    "printedCost": 2,
    "shields": [
      "scholarship",
      "scholarship"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "gold",
      "amount": 1,
      "per": "shield",
      "shield": "scholarship",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 1,
      "per": "banner",
      "banner": "village",
      "scope": "yourTableau"
    },
    "nameTh": "นักประดิษฐ์"
  },
  {
    "id": "village-locksmith",
    "nameEn": "Locksmith",
    "location": "village",
    "printedCost": 4,
    "shields": [
      "craftsmanship",
      "peasantry"
    ],
    "messengerIcon": "castle",
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "key",
      "amount": 1,
      "per": "shield",
      "shield": "craftsmanship",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 1,
      "per": "keyAtGameEnd"
    },
    "nameTh": "ช่างกุญแจ"
  },
  {
    "id": "village-master-at-arms",
    "nameEn": "Master-at-arms",
    "location": "village",
    "printedCost": 2,
    "shields": [
      "military",
      "military"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "gold",
      "amount": 1,
      "per": "shield",
      "shield": "military",
      "scope": "yourTableau"
    },
    "purseCapacity": 4,
    "scoringScroll": {
      "points": 2,
      "per": "goldOnThisCard"
    },
    "nameTh": "อาจารย์อาวุธ"
  },
  {
    "id": "village-mercenary",
    "nameEn": "Mercenary",
    "location": "village",
    "printedCost": 6,
    "shields": [
      "military",
      "peasantry"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "gold",
      "amount": 1,
      "per": "missingShieldType",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 7,
      "per": "set",
      "shields": [
        "faith",
        "military",
        "peasantry"
      ],
      "scope": "yourTableau"
    },
    "nameTh": "ทหารรับจ้าง"
  },
  {
    "id": "village-militiaman",
    "nameEn": "Militiaman",
    "location": "village",
    "printedCost": 2,
    "shields": [
      "military"
    ],
    "messengerIcon": "castle",
    "discount": null,
    "ability": {
      "type": "choice",
      "options": [
        {
          "type": "gain",
          "resource": "gold",
          "amount": 1,
          "per": "shield",
          "shield": "peasantry",
          "scope": "oneNeighborTableau"
        },
        {
          "type": "gain",
          "resource": "key",
          "amount": 2
        }
      ]
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 3,
      "per": "shield",
      "shield": "military",
      "scope": "row"
    },
    "nameTh": "ทหารกองหนุน"
  },
  {
    "id": "village-miraculously",
    "nameEn": "Miraculously Cured",
    "location": "village",
    "printedCost": 2,
    "shields": [
      "faith",
      "faith"
    ],
    "messengerIcon": "castle",
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "key",
      "amount": 1,
      "per": "cardWithPurse",
      "scope": "yourTableau"
    },
    "purseCapacity": 4,
    "scoringScroll": {
      "points": 2,
      "per": "goldOnThisCard"
    },
    "nameTh": "ผู้ทำปาฏิหาริย์"
  },
  {
    "id": "village-monk",
    "nameEn": "Monk",
    "location": "village",
    "printedCost": 4,
    "shields": [
      "faith",
      "peasantry"
    ],
    "messengerIcon": "castle",
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "key",
      "amount": 1,
      "per": "shield",
      "shield": "faith",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 2,
      "per": "shield",
      "shield": "peasantry",
      "scope": "rowAndColumn"
    },
    "nameTh": "พระ"
  },
  {
    "id": "village-philosopher",
    "nameEn": "Philosopher",
    "location": "village",
    "printedCost": 2,
    "shields": [
      "scholarship"
    ],
    "messengerIcon": null,
    "discount": {
      "amount": 1,
      "appliesTo": "castle"
    },
    "ability": null,
    "purseCapacity": null,
    "scoringScroll": {
      "points": 10,
      "if": "shieldMissing",
      "shield": "military",
      "scope": "yourTableau"
    },
    "nameTh": "นักปรัชญา"
  },
  {
    "id": "village-potter",
    "nameEn": "Potter",
    "location": "village",
    "printedCost": 2,
    "shields": [
      "craftsmanship",
      "craftsmanship"
    ],
    "messengerIcon": "castle",
    "discount": null,
    "ability": {
      "type": "placeGoldOnEachPurse",
      "amount": 2,
      "scope": "yourTableau"
    },
    "purseCapacity": 4,
    "scoringScroll": {
      "points": 2,
      "per": "goldOnThisCard"
    },
    "nameTh": "ช่างปั้นหม้อ"
  },
  {
    "id": "village-revolutionary",
    "nameEn": "Revolutionary",
    "location": "village",
    "printedCost": 4,
    "shields": [
      "peasantry"
    ],
    "messengerIcon": "castle",
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "key",
      "amount": 1,
      "per": "banner",
      "banner": "village",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 9,
      "if": "shieldMissing",
      "shield": "nobility",
      "scope": "yourTableau"
    },
    "nameTh": "นักปฏิวัติ"
  },
  {
    "id": "village-sculptor",
    "nameEn": "Sculptor",
    "location": "village",
    "printedCost": 3,
    "shields": [
      "faith",
      "craftsmanship"
    ],
    "messengerIcon": "castle",
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "key",
      "amount": 1,
      "per": "shield",
      "shield": "faith",
      "scope": "yourTableau"
    },
    "purseCapacity": 7,
    "scoringScroll": {
      "points": 2,
      "per": "goldOnThisCard"
    },
    "nameTh": "ช่างแกะสลัก"
  },
  {
    "id": "village-shepherd",
    "nameEn": "Shepherd",
    "location": "village",
    "printedCost": 5,
    "shields": [
      "peasantry"
    ],
    "messengerIcon": "castle",
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "gold",
      "amount": 1,
      "per": "emptySpace",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 3,
      "per": "shield",
      "shield": "peasantry",
      "scope": "row"
    },
    "nameTh": "คนเลี้ยงแกะ"
  },
  {
    "id": "village-spice-merchant",
    "nameEn": "Spice Merchant",
    "location": "village",
    "printedCost": 0,
    "shields": [
      "craftsmanship"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "gold",
      "amount": 2,
      "per": "shield",
      "shield": "craftsmanship",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 5,
      "if": "middleRow"
    },
    "nameTh": "พ่อค้าเครื่องเทศ"
  },
  {
    "id": "village-spy",
    "nameEn": "Spy",
    "location": "village",
    "printedCost": 4,
    "shields": [
      "scholarship",
      "military"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "gain",
      "effects": [
        {
          "resource": "gold",
          "amount": 1,
          "per": "shield",
          "shield": "scholarship",
          "scope": "yourTableau"
        },
        {
          "resource": "key",
          "amount": 1,
          "per": "shield",
          "shield": "military",
          "scope": "oneNeighborTableau"
        }
      ]
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 6,
      "if": "middleColumn"
    },
    "nameTh": "สายลับ"
  },
  {
    "id": "village-squire",
    "nameEn": "Squire",
    "location": "village",
    "printedCost": 0,
    "shields": [
      "military"
    ],
    "messengerIcon": null,
    "discount": {
      "amount": 1,
      "appliesTo": "any"
    },
    "ability": null,
    "purseCapacity": null,
    "scoringScroll": {
      "points": 2,
      "per": "shield",
      "shield": "craftsmanship",
      "scope": "rowAndColumn"
    },
    "nameTh": "สควายร์"
  },
  {
    "id": "village-stable-boy",
    "nameEn": "Stable Boy",
    "location": "village",
    "printedCost": 4,
    "shields": [
      "nobility",
      "peasantry"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "key",
      "amount": 1,
      "per": "shield",
      "shield": "nobility",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 3,
      "per": "shield",
      "shield": "peasantry",
      "scope": "column"
    },
    "nameTh": "เด็กเลี้ยงม้า"
  },
  {
    "id": "village-stonemason",
    "nameEn": "Stonemason",
    "location": "village",
    "printedCost": 3,
    "shields": [
      "craftsmanship"
    ],
    "messengerIcon": "castle",
    "discount": {
      "amount": 1,
      "appliesTo": "village"
    },
    "ability": null,
    "purseCapacity": null,
    "scoringScroll": {
      "points": 3,
      "per": "shield",
      "shield": "craftsmanship",
      "scope": "column"
    },
    "nameTh": "ช่างหิน"
  },
  {
    "id": "village-traveler",
    "nameEn": "Traveler",
    "location": "village",
    "printedCost": 0,
    "shields": [
      "peasantry"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "gold",
      "amount": 3,
      "per": "cardWithPrintedCost",
      "printedCost": 0,
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 2,
      "per": "cardWithPrintedCost",
      "printedCost": 0,
      "scope": "yourTableau"
    },
    "nameTh": "นักเดินทาง"
  },
  {
    "id": "village-usurper",
    "nameEn": "Usurper",
    "location": "village",
    "printedCost": 5,
    "shields": [
      "peasantry"
    ],
    "messengerIcon": "castle",
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "key",
      "amount": 1,
      "per": "cardWithExactlyOneShield",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 2,
      "per": "banner",
      "banner": "castle",
      "scope": "yourTableau"
    },
    "nameTh": "ผู้แย่งชิงบัลลังก์"
  },
  {
    "id": "village-vicar",
    "nameEn": "Vicar",
    "location": "village",
    "printedCost": 0,
    "shields": [
      "faith"
    ],
    "messengerIcon": "castle",
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "gold",
      "amount": 1,
      "per": "banner",
      "banner": "village",
      "scope": "yourTableau"
    },
    "purseCapacity": 5,
    "scoringScroll": {
      "points": 2,
      "per": "goldOnThisCard"
    },
    "nameTh": "บาทหลวงประจำหมู่บ้าน"
  },
  {
    "id": "village-winemaker",
    "nameEn": "Winemaker",
    "location": "village",
    "printedCost": 2,
    "shields": [
      "scholarship",
      "peasantry"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "gold",
      "amount": 1,
      "per": "banner",
      "banner": "village",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 2,
      "per": "differentShieldType",
      "scope": "column"
    },
    "nameTh": "คนทำไวน์"
  },
  {
    "id": "village-witch",
    "nameEn": "Witch",
    "location": "village",
    "printedCost": 4,
    "shields": [
      "peasantry"
    ],
    "messengerIcon": "castle",
    "discount": null,
    "ability": {
      "type": "gain",
      "effects": [
        {
          "resource": "gold",
          "amount": 1,
          "per": "shield",
          "shield": "peasantry",
          "scope": "yourTableau"
        },
        {
          "resource": "key",
          "amount": 1,
          "per": "shield",
          "shield": "faith",
          "scope": "oneNeighborTableau"
        }
      ]
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 9,
      "if": "shieldMissing",
      "shield": "faith",
      "scope": "yourTableau"
    },
    "nameTh": "แม่มด"
  },
  {
    "id": "village-woodcutter",
    "nameEn": "Woodcutter",
    "location": "village",
    "printedCost": 0,
    "shields": [
      "peasantry"
    ],
    "messengerIcon": null,
    "discount": null,
    "ability": {
      "type": "gain",
      "resource": "gold",
      "amount": 1,
      "per": "occupiedSpace",
      "scope": "yourTableau"
    },
    "purseCapacity": null,
    "scoringScroll": {
      "points": 5,
      "if": "rightmostColumn"
    },
    "nameTh": "คนตัดไม้"
  }
];

export const CASTLE_COMBO_CASTLE_DEFS = CASTLE_COMBO_CARD_DEFS.filter((c) => c.location === 'castle');
export const CASTLE_COMBO_VILLAGE_DEFS = CASTLE_COMBO_CARD_DEFS.filter((c) => c.location === 'village');

export function castleComboDefById(id: string): CastleComboCardDef {
  const def = CASTLE_COMBO_CARD_DEFS.find((c) => c.id === id);
  if (!def) throw new Error(`Unknown Castle Combo card: ${id}`);
  return def;
}

export type CastleComboShieldCounts = Record<CastleComboShield, number>;

export function countCastleComboShields(
  defs: readonly CastleComboCardDef[],
): CastleComboShieldCounts {
  const counts: CastleComboShieldCounts = {
    nobility: 0,
    faith: 0,
    scholarship: 0,
    military: 0,
    craftsmanship: 0,
    peasantry: 0,
  };
  for (const def of defs) {
    for (const s of def.shields) counts[s] += 1;
  }
  return counts;
}

/** Official rulebook shield distribution invariant (back of rulebook). */
export const CASTLE_COMBO_OFFICIAL_SHIELD_COUNTS = {
  castle: { nobility: 14, faith: 12, scholarship: 11, military: 8, craftsmanship: 7, peasantry: 0 },
  village: { nobility: 1, faith: 5, scholarship: 6, military: 10, craftsmanship: 11, peasantry: 20 },
  total: { nobility: 15, faith: 17, scholarship: 17, military: 18, craftsmanship: 18, peasantry: 20 },
} as const;

export function assertCastleComboCatalogIntegrity(): void {
  if (CASTLE_COMBO_CARD_DEFS.length !== 78) {
    throw new Error(`Expected 78 cards, got ${CASTLE_COMBO_CARD_DEFS.length}`);
  }
  if (CASTLE_COMBO_CASTLE_DEFS.length !== 39) {
    throw new Error(`Expected 39 Castle cards, got ${CASTLE_COMBO_CASTLE_DEFS.length}`);
  }
  if (CASTLE_COMBO_VILLAGE_DEFS.length !== 39) {
    throw new Error(`Expected 39 Village cards, got ${CASTLE_COMBO_VILLAGE_DEFS.length}`);
  }
  const castle = countCastleComboShields(CASTLE_COMBO_CASTLE_DEFS);
  const village = countCastleComboShields(CASTLE_COMBO_VILLAGE_DEFS);
  const total = countCastleComboShields(CASTLE_COMBO_CARD_DEFS);
  for (const shield of CASTLE_COMBO_SHIELDS) {
    if (castle[shield] !== CASTLE_COMBO_OFFICIAL_SHIELD_COUNTS.castle[shield]) {
      throw new Error(`Castle ${shield}: expected ${CASTLE_COMBO_OFFICIAL_SHIELD_COUNTS.castle[shield]}, got ${castle[shield]}`);
    }
    if (village[shield] !== CASTLE_COMBO_OFFICIAL_SHIELD_COUNTS.village[shield]) {
      throw new Error(`Village ${shield}: expected ${CASTLE_COMBO_OFFICIAL_SHIELD_COUNTS.village[shield]}, got ${village[shield]}`);
    }
    if (total[shield] !== CASTLE_COMBO_OFFICIAL_SHIELD_COUNTS.total[shield]) {
      throw new Error(`Total ${shield}: expected ${CASTLE_COMBO_OFFICIAL_SHIELD_COUNTS.total[shield]}, got ${total[shield]}`);
    }
  }
  const totalShields = Object.values(total).reduce((a, b) => a + b, 0);
  if (totalShields !== 105) throw new Error(`Expected 105 shields, got ${totalShields}`);
}
