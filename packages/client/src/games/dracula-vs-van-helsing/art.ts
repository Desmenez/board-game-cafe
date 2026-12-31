import {
  DRACULA_VS_VAN_HELSING_TITLE,
  DVH_COLOR_LABEL_TH,
  dvhCardBackPath,
  dvhCardFacePath,
  dvhCoverPath,
  dvhTokenPath,
  type DvhCard,
  type DvhColor,
  type DvhValue,
  type DvhViewCard,
} from 'shared';
import { imageMap } from '../../imageMap';
import {
  DVH_CARD_BACK_DATA_URL,
  DVH_COVER_DATA_URL,
  dvhCardPlaceholderDataUrl,
  dvhTokenPlaceholderDataUrl,
} from './placeholders';

export const DVH_TITLE = DRACULA_VS_VAN_HELSING_TITLE;

export function dvhCoverUrl(): string {
  return imageMap.draculaVsVanHelsing.cover || DVH_COVER_DATA_URL;
}

export function dvhCardBackUrl(): string {
  return imageMap.draculaVsVanHelsing.cardBack || DVH_CARD_BACK_DATA_URL;
}

export function dvhCardFaceUrl(color: DvhColor, value: DvhValue): string {
  return (
    imageMap.draculaVsVanHelsing.faces[color]?.[value] || dvhCardPlaceholderDataUrl(color, value)
  );
}

export function dvhTokenUrl(kind: 'human' | 'vampire' | 'hp'): string {
  return imageMap.draculaVsVanHelsing.tokens[kind] || dvhTokenPlaceholderDataUrl(kind);
}

export function dvhColorTokenUrl(color: DvhColor): string {
  return imageMap.draculaVsVanHelsing.colorTokens[color] || '';
}

export function dvhViewCardImage(card: DvhViewCard): string {
  if ('hidden' in card && card.hidden) return dvhCardBackUrl();
  if (!('color' in card) || !('value' in card)) return dvhCardBackUrl();
  return dvhCardFaceUrl(card.color, card.value);
}

export function dvhCardAlt(card: DvhViewCard | DvhCard): string {
  if ('hidden' in card && card.hidden) return 'การ์ดปิด';
  if (!('color' in card) || !('value' in card)) return 'การ์ด';
  return `${DVH_COLOR_LABEL_TH[card.color]} ${card.value}`;
}

export function dvhImgOnError(fallback: string) {
  return (e: { currentTarget: HTMLImageElement }) => {
    const img = e.currentTarget;
    if (img.dataset.dvhFallback === '1') return;
    img.dataset.dvhFallback = '1';
    img.src = fallback;
  };
}

export function dvhCardImgOnError(color?: DvhColor, value?: DvhValue) {
  const fallback =
    color && value != null ? dvhCardPlaceholderDataUrl(color, value) : DVH_CARD_BACK_DATA_URL;
  return dvhImgOnError(fallback);
}

/** Prefetch helpers for Cloudinary wiring later. */
export const DVH_ASSET_PATHS = {
  cover: dvhCoverPath(),
  back: dvhCardBackPath(),
  face: dvhCardFacePath,
  token: dvhTokenPath,
};
