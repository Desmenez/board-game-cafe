import {
  SOLSTIS_FIRE_ICONS,
  SOLSTIS_LAND_ASPECT,
  SOLSTIS_ROW_COLOR,
  SOLSTIS_ROW_COLOR_LABEL_TH,
  SOLSTIS_SPIRIT_ASPECT,
  SOLSTIS_SPIRIT_DEFS,
  parseLandTileId,
  solstisCoverUrl,
  solstisLandAssetUrl,
  solstisLandBackUrl,
  solstisRainbowAssetUrl,
  solstisSpiritAssetUrl,
  solstisSpiritBackUrl,
  solstisSpiritsReferenceUrl,
  type SolstisLandTileId,
  type SolstisRowColor,
  type SolstisSpiritId,
} from 'shared';
import { imageMap } from '../../imageMap';

export const SOLSTIS_UI_TITLE = 'Solstis';
export const SOLSTIS_UI_TITLE_TH = 'ซอลสทิส';

export { SOLSTIS_LAND_ASPECT, SOLSTIS_SPIRIT_ASPECT };

export const SOLSTIS_ROW_BG: Record<SolstisRowColor, string> = {
  purple: '#7c5cbf',
  pink: '#d4789c',
  blue: '#4a8fc7',
  green: '#5a9e6f',
  orange: '#d4894a',
  red: '#c45c4a',
};

export function solstisCover(): string {
  return imageMap.solstis.cover || solstisCoverUrl();
}

export function solstisLandUrl(tileId: string): string {
  return imageMap.solstis.land[tileId] || solstisLandAssetUrl(tileId);
}

export function solstisSpiritUrl(id: SolstisSpiritId): string {
  return imageMap.solstis.spirit[id] || solstisSpiritAssetUrl(id);
}

export function solstisRainbowUrl(): string {
  return imageMap.solstis.rainbow || solstisRainbowAssetUrl();
}

export function solstisLandBack(): string {
  return imageMap.solstis.landBack || solstisLandBackUrl();
}

export function solstisSpiritBack(): string {
  return imageMap.solstis.spiritBack || solstisSpiritBackUrl();
}

export function solstisSpiritsReference(): string {
  return imageMap.solstis.spiritsReference || solstisSpiritsReferenceUrl();
}

export function solstisLandLabel(tileId: SolstisLandTileId | string): string {
  const p = parseLandTileId(tileId);
  if (!p) return tileId;
  const color = SOLSTIS_ROW_COLOR[p.row];
  return `${SOLSTIS_ROW_COLOR_LABEL_TH[color]} ${p.column}`;
}

export function solstisSpiritLabel(id: SolstisSpiritId): string {
  return SOLSTIS_SPIRIT_DEFS[id]?.nameTh ?? id;
}

export function solstisSpiritEffect(id: SolstisSpiritId): string {
  return SOLSTIS_SPIRIT_DEFS[id]?.effectTh ?? '';
}

export function firesOnTile(tileId: string): { full: boolean; half: 'left' | 'right' | null } {
  let full = false;
  let half: 'left' | 'right' | null = null;
  for (const f of SOLSTIS_FIRE_ICONS) {
    if (f.kind === 'full' && f.tileId === tileId) full = true;
    if (f.kind === 'split') {
      if (f.leftHalfTileId === tileId) half = 'left';
      if (f.rightHalfTileId === tileId) half = 'right';
    }
  }
  return { full, half };
}

/** Hide broken img so CSS/SVG fallback behind it shows. */
export function solstisImgOnError(e: { currentTarget: HTMLImageElement }): void {
  e.currentTarget.style.visibility = 'hidden';
}
