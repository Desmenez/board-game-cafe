import type { SyntheticEvent } from 'react';
import { SIX_NIMMT_TITLE, bullheadsForCard, sixNimmtCardTier } from 'shared';
import { imageMap } from '../../imageMap';

export const SIX_NIMMT_UI_TITLE = SIX_NIMMT_TITLE;
export const SIX_NIMMT_CARD_BACK = imageMap.sixNimmt.cardBack;
export const SIX_NIMMT_BULLHEAD = imageMap.sixNimmt.bullhead;
export const SIX_NIMMT_TABLE_BG = imageMap.sixNimmt.tableBg;

export function sixNimmtCardImage(n: number): string {
  return imageMap.sixNimmt.cards[n] ?? SIX_NIMMT_CARD_BACK;
}

export function sixNimmtCardAlt(n: number): string {
  return `การ์ด ${n} · ${bullheadsForCard(n)} หัววัว`;
}

export function sixNimmtFallbackOnError(e: SyntheticEvent<HTMLImageElement>): void {
  const img = e.currentTarget;
  const value = Number(img.dataset.cardValue);
  if (!Number.isFinite(value)) {
    img.style.visibility = 'hidden';
    return;
  }
  const tier = sixNimmtCardTier(value);
  img.style.visibility = 'hidden';
  const parent = img.parentElement;
  if (!parent || parent.querySelector('.sn-card-fallback')) return;
  const fallback = document.createElement('div');
  fallback.className = `sn-card-fallback sn-card-fallback--${tier}`;
  fallback.textContent = String(value);
  parent.appendChild(fallback);
}
