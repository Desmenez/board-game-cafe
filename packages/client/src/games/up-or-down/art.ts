import {
  UP_OR_DOWN_COLOR_HEX,
  UP_OR_DOWN_COLOR_LABEL_TH,
  UP_OR_DOWN_TITLE,
  upOrDownColorOf,
  type UpOrDownColor,
  type UpOrDownColumnDirection,
} from 'shared';
import { imageMap } from '../../imageMap';

export const UOD_TITLE = UP_OR_DOWN_TITLE;
export { UP_OR_DOWN_COLOR_HEX, UP_OR_DOWN_COLOR_LABEL_TH };

export const UP_OR_DOWN_CARD_BACK = imageMap.upOrDown.cardBack;

export function upOrDownCardImage(n: number): string {
  return imageMap.upOrDown.cards[n] ?? UP_OR_DOWN_CARD_BACK;
}

export function upOrDownCardAlt(n: number): string {
  const color = upOrDownColorOf(n);
  return `${n} · ${UP_OR_DOWN_COLOR_LABEL_TH[color]}`;
}

export function upOrDownColorOfNumber(n: number): UpOrDownColor {
  return upOrDownColorOf(n);
}

export function directionLabelTh(dir: UpOrDownColumnDirection | null): string {
  if (dir === 'ascending') return 'ขึ้น ↑';
  if (dir === 'descending') return 'ลง ↓';
  return 'ยังไม่ล็อก';
}
