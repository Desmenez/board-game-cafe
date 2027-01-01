import { CAMEL_UP_COLORS, type CamelUpColor, type CamelUpDesertEffect } from 'shared';

export const CAMEL_COLOR_LABEL: Record<CamelUpColor, string> = {
  blue: 'น้ำเงิน',
  green: 'เขียว',
  yellow: 'เหลือง',
  orange: 'ส้ม',
  white: 'ขาว',
};

export const DESERT_LABEL: Record<CamelUpDesertEffect, string> = {
  oasis: 'Oasis +1',
  mirage: 'Mirage −1',
};

const COLOR_WORD = new RegExp(`\\b(${CAMEL_UP_COLORS.join('|')})\\b`, 'g');

/** The server writes camel colours in English; show them the way the table names them. */
export function localizeCamelEvent(text: string): string {
  return text.replace(COLOR_WORD, (word) => CAMEL_COLOR_LABEL[word as CamelUpColor]);
}
