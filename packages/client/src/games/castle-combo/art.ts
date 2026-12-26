import type { SyntheticEvent } from 'react';
import { imageMap } from '../../imageMap';

export const CC_TITLE = 'แคสเซิล คอมโบ';

export function ccCoverUrl(): string {
  return imageMap.castleCombo.cover;
}

export function ccScorepadUrl(): string {
  return imageMap.castleCombo.scorepad;
}

export function ccCardUrl(cardId: string): string {
  return imageMap.castleCombo.cards[cardId] ?? '';
}

export function ccCardBackUrl(location: 'castle' | 'village'): string {
  return imageMap.castleCombo.cards[location === 'castle' ? 'castle-back' : 'village-back'] ?? '';
}

export function ccTokenUrl(token: 'coin-1' | 'coin-5' | 'key-1' | 'key-3' | 'messenger'): string {
  return imageMap.castleCombo.tokens[token] ?? '';
}

/** Hide broken img; CSS/SVG fallbacks stay via onError only. */
export function ccImgOnError(e: SyntheticEvent<HTMLImageElement>) {
  e.currentTarget.style.visibility = 'hidden';
}
