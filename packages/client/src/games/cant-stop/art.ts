import type { CantStopColor } from 'shared';
import { imageMap } from '../../imageMap';

export const CANT_STOP_COLOR_HEX: Record<CantStopColor, string> = {
  red: '#e24b4b',
  blue: '#3d7fd9',
  green: '#2f9e6b',
  yellow: '#e0b12a',
};

export const CANT_STOP_COLOR_LABEL: Record<CantStopColor, string> = {
  red: 'แดง',
  blue: 'น้ำเงิน',
  green: 'เขียว',
  yellow: 'เหลือง',
};

export function cantStopCoverUrl(): string {
  return imageMap.cantStop.cover;
}

export function cantStopBoardUrl(): string {
  return imageMap.cantStop.board;
}

/** Hide broken Cloudinary img and reveal the next sibling stub. */
export function cantStopImgOnError(e: { currentTarget: HTMLImageElement }): void {
  e.currentTarget.style.display = 'none';
  const fallback = e.currentTarget.nextElementSibling as HTMLElement | null;
  if (fallback) fallback.hidden = false;
}

/**
 * Cover onError: try board art once, then CSS stub sibling.
 * Requires next sibling to be the stub (or another img that also chains).
 */
export function cantStopCoverImgOnError(e: { currentTarget: HTMLImageElement }): void {
  const img = e.currentTarget;
  if (img.dataset.cantStopCoverFallback !== '1') {
    img.dataset.cantStopCoverFallback = '1';
    const board = cantStopBoardUrl();
    if (board && !img.src.includes('/board')) {
      img.src = board;
      return;
    }
  }
  cantStopImgOnError(e);
}
