import {
  DRACULA_VS_VAN_HELSING_TITLE,
  DVH_COLOR_LABEL_TH,
  dvhDistrictCitizenColor,
  type DvhCard,
  type DvhCitizenTokenIndex,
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

export function dvhHpTokenUrl(): string {
  return imageMap.draculaVsVanHelsing.tokens.hp || dvhTokenPlaceholderDataUrl('hp');
}

/** @deprecated Prefer {@link dvhHpTokenUrl} / citizen helpers. */
export function dvhTokenUrl(kind: 'human' | 'vampire' | 'hp'): string {
  if (kind === 'hp') return dvhHpTokenUrl();
  if (kind === 'human')
    return imageMap.draculaVsVanHelsing.tokens.human || dvhTokenPlaceholderDataUrl('human');
  return imageMap.draculaVsVanHelsing.tokens.vampire || dvhTokenPlaceholderDataUrl('vampire');
}

export function dvhColorTokenUrl(color: DvhColor): string {
  return imageMap.draculaVsVanHelsing.colorTokens[color] || '';
}

export function dvhCityBoardUrl(): string {
  return imageMap.draculaVsVanHelsing.cityBoard || '';
}

export function dvhColorRankingBoardUrl(): string {
  return imageMap.draculaVsVanHelsing.colorRankingBoard || '';
}

export function dvhHumanCitizenUrl(color: DvhColor, n: DvhCitizenTokenIndex): string {
  return imageMap.draculaVsVanHelsing.humans[color]?.[n] || dvhTokenPlaceholderDataUrl('human');
}

export function dvhVampireCitizenUrl(color: DvhColor, n: DvhCitizenTokenIndex): string {
  return imageMap.draculaVsVanHelsing.vampires[color]?.[n] || dvhTokenPlaceholderDataUrl('vampire');
}

/**
 * Token faces for a district column: humans first (1..h), then vampires on the
 * remaining slots (h+1..4), paired by color+index from the print sheet.
 */
export function dvhDistrictCitizenTokens(
  districtIndex: number,
  humans: number,
  vampires: number,
): Array<{ kind: 'human' | 'vampire'; src: string; n: DvhCitizenTokenIndex }> {
  const color = dvhDistrictCitizenColor(districtIndex);
  const out: Array<{ kind: 'human' | 'vampire'; src: string; n: DvhCitizenTokenIndex }> = [];
  const h = Math.max(0, Math.min(4, humans));
  const v = Math.max(0, Math.min(4, vampires));
  for (let i = 1; i <= h; i++) {
    const n = i as DvhCitizenTokenIndex;
    out.push({ kind: 'human', src: dvhHumanCitizenUrl(color, n), n });
  }
  for (let i = 0; i < v; i++) {
    const n = Math.min(5, h + 1 + i) as DvhCitizenTokenIndex;
    out.push({ kind: 'vampire', src: dvhVampireCitizenUrl(color, n), n });
  }
  return out;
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
