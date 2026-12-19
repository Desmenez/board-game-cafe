import {
  THIRTEEN_CLUES_CATEGORY_LABEL_TH,
  THIRTEEN_CLUES_COLOR_HEX,
  THIRTEEN_CLUES_COLOR_LABEL_TH,
  THIRTEEN_CLUES_TITLE,
  THIRTEEN_CLUES_TYPE_LABEL_TH,
  getThirteenCluesCard,
  type ThirteenCluesCardDef,
  type ThirteenCluesCategory,
  type ThirteenCluesColor,
  type ThirteenCluesSubtype,
  type ThirteenCluesType,
} from 'shared';
import { imageMap } from '../../imageMap';

export const TC_TITLE = THIRTEEN_CLUES_TITLE;
export {
  THIRTEEN_CLUES_COLOR_HEX as TC_COLOR_HEX,
  THIRTEEN_CLUES_COLOR_LABEL_TH as TC_COLOR_LABEL,
  THIRTEEN_CLUES_TYPE_LABEL_TH as TC_TYPE_LABEL,
};

export const TC_COVER = imageMap.thirteenClues.cover;
export const TC_CARD_BACK = imageMap.thirteenClues.cardBack;
export const TC_TOKEN_13 = imageMap.thirteenClues.token13;
export const TC_DEDUCTION_SHEET = imageMap.thirteenClues.deductionSheet;

export function thirteenCluesCardImage(cardId: string): string {
  return imageMap.thirteenClues.cards[cardId] ?? TC_CARD_BACK;
}

export function thirteenCluesSubtypeLabel(subtype: ThirteenCluesSubtype): string {
  return THIRTEEN_CLUES_CATEGORY_LABEL_TH[subtype as ThirteenCluesCategory];
}

/** e.g. "ผู้ต้องสงสัย สีม่วง". */
export function thirteenCluesCardName(card: ThirteenCluesCardDef): string {
  return `${THIRTEEN_CLUES_TYPE_LABEL_TH[card.type]} สี${THIRTEEN_CLUES_COLOR_LABEL_TH[card.color]}`;
}

export function thirteenCluesCardNameById(cardId: string): string {
  return thirteenCluesCardName(getThirteenCluesCard(cardId));
}

export function thirteenCluesCardAlt(card: ThirteenCluesCardDef): string {
  return `${thirteenCluesCardName(card)} · ${thirteenCluesSubtypeLabel(card.subtype)}`;
}

export const TC_TYPE_ORDER: readonly ThirteenCluesType[] = ['person', 'location', 'weapon'];

export const TC_TYPE_GLYPH: Record<ThirteenCluesType, string> = {
  person: 'P',
  location: 'L',
  weapon: 'W',
};

export function thirteenCluesColorHex(color: ThirteenCluesColor): string {
  return THIRTEEN_CLUES_COLOR_HEX[color];
}

export function cardsByTypeSorted(ids: readonly string[], type: ThirteenCluesType) {
  return ids
    .map(getThirteenCluesCard)
    .filter((c) => c.type === type)
    .sort((a, b) => a.color.localeCompare(b.color));
}
