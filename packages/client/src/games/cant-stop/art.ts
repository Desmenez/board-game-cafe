import { CANT_STOP_COLOR_HEX, CANT_STOP_COLOR_LABEL } from 'shared';
import { imageMap } from '../../imageMap';

export { CANT_STOP_COLOR_HEX, CANT_STOP_COLOR_LABEL };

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
