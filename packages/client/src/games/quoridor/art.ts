import type { QuoridorColor, QuoridorSeat } from 'shared';
import { imageMap } from '../../imageMap';

export const QUORIDOR_COLOR_HEX: Record<QuoridorColor, string> = {
  red: '#d64545',
  blue: '#3d7fd9',
  green: '#2f9e6b',
  yellow: '#d4a017',
};

export const QUORIDOR_COLOR_LABEL: Record<QuoridorColor, string> = {
  red: 'แดง',
  blue: 'น้ำเงิน',
  green: 'เขียว',
  yellow: 'เหลือง',
};

export const QUORIDOR_SEAT_LABEL: Record<QuoridorSeat, string> = {
  bottom: 'ล่าง',
  left: 'ซ้าย',
  top: 'บน',
  right: 'ขวา',
};

export function quoridorCoverUrl(): string {
  return imageMap.quoridor.cover;
}

/** Hide broken Cloudinary img and reveal the next sibling stub. */
export function quoridorImgOnError(e: { currentTarget: HTMLImageElement }): void {
  e.currentTarget.style.display = 'none';
  const fallback = e.currentTarget.nextElementSibling as HTMLElement | null;
  if (fallback) fallback.hidden = false;
}
