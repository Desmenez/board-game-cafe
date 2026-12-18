/** Canonical 30-card deck for 13 Clues (spelling: grey, not gray). */

export const THIRTEEN_CLUES_COLORS = [
  'purple',
  'pink',
  'red',
  'green',
  'yellow',
  'blue',
  'orange',
  'white',
  'brown',
  'grey',
] as const;

export type ThirteenCluesColor = (typeof THIRTEEN_CLUES_COLORS)[number];

export const THIRTEEN_CLUES_TYPES = ['person', 'location', 'weapon'] as const;
export type ThirteenCluesType = (typeof THIRTEEN_CLUES_TYPES)[number];

export const THIRTEEN_CLUES_PERSON_SUBTYPES = ['man', 'woman'] as const;
export const THIRTEEN_CLUES_LOCATION_SUBTYPES = ['indoor', 'outdoor'] as const;
export const THIRTEEN_CLUES_WEAPON_SUBTYPES = ['melee', 'ranged'] as const;

export type ThirteenCluesPersonSubtype = (typeof THIRTEEN_CLUES_PERSON_SUBTYPES)[number];
export type ThirteenCluesLocationSubtype = (typeof THIRTEEN_CLUES_LOCATION_SUBTYPES)[number];
export type ThirteenCluesWeaponSubtype = (typeof THIRTEEN_CLUES_WEAPON_SUBTYPES)[number];

export type ThirteenCluesSubtype =
  | ThirteenCluesPersonSubtype
  | ThirteenCluesLocationSubtype
  | ThirteenCluesWeaponSubtype;

/** Valid Question-a-Witness categories (not type-only). */
export const THIRTEEN_CLUES_CATEGORIES = [
  'man',
  'woman',
  'indoor',
  'outdoor',
  'melee',
  'ranged',
] as const;

export type ThirteenCluesCategory = (typeof THIRTEEN_CLUES_CATEGORIES)[number];

export type ThirteenCluesQuestionKind =
  | { kind: 'color'; color: ThirteenCluesColor }
  | { kind: 'category'; category: ThirteenCluesCategory };

export interface ThirteenCluesCardDef {
  id: string;
  type: ThirteenCluesType;
  color: ThirteenCluesColor;
  subtype: ThirteenCluesSubtype;
}

const PERSON_SUBTYPE: Record<ThirteenCluesColor, ThirteenCluesPersonSubtype> = {
  purple: 'man',
  pink: 'man',
  red: 'man',
  white: 'man',
  grey: 'man',
  green: 'woman',
  yellow: 'woman',
  blue: 'woman',
  orange: 'woman',
  brown: 'woman',
};

const LOCATION_SUBTYPE: Record<ThirteenCluesColor, ThirteenCluesLocationSubtype> = {
  purple: 'indoor',
  red: 'indoor',
  yellow: 'indoor',
  orange: 'indoor',
  brown: 'indoor',
  pink: 'outdoor',
  green: 'outdoor',
  blue: 'outdoor',
  white: 'outdoor',
  grey: 'outdoor',
};

const WEAPON_SUBTYPE: Record<ThirteenCluesColor, ThirteenCluesWeaponSubtype> = {
  purple: 'melee',
  red: 'melee',
  green: 'melee',
  white: 'melee',
  brown: 'melee',
  pink: 'ranged',
  yellow: 'ranged',
  blue: 'ranged',
  orange: 'ranged',
  grey: 'ranged',
};

function card(type: ThirteenCluesType, color: ThirteenCluesColor): ThirteenCluesCardDef {
  const subtype =
    type === 'person'
      ? PERSON_SUBTYPE[color]
      : type === 'location'
        ? LOCATION_SUBTYPE[color]
        : WEAPON_SUBTYPE[color];
  return { id: `${type}-${color}`, type, color, subtype };
}

export const THIRTEEN_CLUES_ALL_CARDS: readonly ThirteenCluesCardDef[] = THIRTEEN_CLUES_COLORS.flatMap(
  (color) =>
    THIRTEEN_CLUES_TYPES.map((type) => card(type, color)),
);

export const THIRTEEN_CLUES_CARD_BY_ID: Readonly<Record<string, ThirteenCluesCardDef>> =
  Object.fromEntries(THIRTEEN_CLUES_ALL_CARDS.map((c) => [c.id, c]));

export function getThirteenCluesCard(id: string): ThirteenCluesCardDef {
  const cardDef = THIRTEEN_CLUES_CARD_BY_ID[id];
  if (!cardDef) throw new Error(`Unknown 13 Clues card: ${id}`);
  return cardDef;
}

export function isThirteenCluesColor(value: unknown): value is ThirteenCluesColor {
  return typeof value === 'string' && (THIRTEEN_CLUES_COLORS as readonly string[]).includes(value);
}

export function isThirteenCluesCategory(value: unknown): value is ThirteenCluesCategory {
  return (
    typeof value === 'string' && (THIRTEEN_CLUES_CATEGORIES as readonly string[]).includes(value)
  );
}

export function isThirteenCluesType(value: unknown): value is ThirteenCluesType {
  return typeof value === 'string' && (THIRTEEN_CLUES_TYPES as readonly string[]).includes(value);
}

export function cardMatchesQuestion(
  cardDef: ThirteenCluesCardDef,
  question: ThirteenCluesQuestionKind,
): boolean {
  if (question.kind === 'color') return cardDef.color === question.color;
  return cardDef.subtype === question.category;
}

export const THIRTEEN_CLUES_COLOR_LABEL_TH: Record<ThirteenCluesColor, string> = {
  purple: 'ม่วง',
  pink: 'ชมพู',
  red: 'แดง',
  green: 'เขียว',
  yellow: 'เหลือง',
  blue: 'น้ำเงิน',
  orange: 'ส้ม',
  white: 'ขาว',
  brown: 'น้ำตาล',
  grey: 'เทา',
};

export const THIRTEEN_CLUES_TYPE_LABEL_TH: Record<ThirteenCluesType, string> = {
  person: 'ผู้ต้องสงสัย',
  location: 'สถานที่',
  weapon: 'อาวุธ',
};

export const THIRTEEN_CLUES_CATEGORY_LABEL_TH: Record<ThirteenCluesCategory, string> = {
  man: 'ชาย',
  woman: 'หญิง',
  indoor: 'ในร่ม',
  outdoor: 'กลางแจ้ง',
  melee: 'ประชิด',
  ranged: 'ระยะไกล',
};

export const THIRTEEN_CLUES_COLOR_HEX: Record<ThirteenCluesColor, string> = {
  purple: '#7c3aed',
  pink: '#ec4899',
  red: '#dc2626',
  green: '#16a34a',
  yellow: '#ca8a04',
  blue: '#2563eb',
  orange: '#ea580c',
  white: '#e5e7eb',
  brown: '#92400e',
  grey: '#6b7280',
};
