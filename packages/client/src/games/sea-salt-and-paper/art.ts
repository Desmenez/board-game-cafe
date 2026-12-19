import {
  SEA_SALT_AND_PAPER_TITLE,
  SSAP_COLOR_LABEL_TH,
  SSAP_TYPE_LABEL_TH,
  type SsapCard,
} from 'shared';
import { imageMap } from '../../imageMap';

export const SSAP_TITLE = SEA_SALT_AND_PAPER_TITLE;

export function ssapCardImage(artId: string): string {
  return imageMap.seaSaltAndPaper.cards[artId] || imageMap.seaSaltAndPaper.cardBack;
}

export function ssapCardBack(): string {
  return imageMap.seaSaltAndPaper.cardBack;
}

export function ssapTableBg(): string {
  return imageMap.seaSaltAndPaper.tableBg;
}

export function ssapCover(): string {
  return imageMap.seaSaltAndPaper.cover;
}

export function ssapCardAlt(card: Pick<SsapCard, 'type' | 'color' | 'artId'>): string {
  const type = SSAP_TYPE_LABEL_TH[card.type] ?? card.type;
  const color = card.color ? SSAP_COLOR_LABEL_TH[card.color] : '';
  return color ? `${type} (${color})` : type;
}

export function ssapFallbackOnError(e: { currentTarget: HTMLImageElement }): void {
  const img = e.currentTarget;
  if (img.dataset.fallback === '1') return;
  img.dataset.fallback = '1';
  img.src = ssapCardBack();
}
