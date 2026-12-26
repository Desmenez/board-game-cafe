import type { DfdEra, DfdPaleoColor, DfdPaleoFace, DfdSpecies } from 'shared';
import { DFD_SPECIES_LABEL_TH, DIGGING_FOR_DINOS_TITLE, DIGGING_FOR_DINOS_TITLE_TH } from 'shared';
import { imageMap } from '../../imageMap';

const dfd = imageMap.diggingForDinos;

export const DFD_TITLE = DIGGING_FOR_DINOS_TITLE;
export const DFD_TITLE_TH = DIGGING_FOR_DINOS_TITLE_TH;

export function dfdCoverUrl(): string {
  return dfd.cover;
}

export function dfdTileUrl(artKey: string): string {
  return dfd.tiles[artKey] ?? '';
}

export function dfdBackUrl(era: DfdEra): string {
  return dfd.backs[era] ?? '';
}

export function dfdDigitUrl(digit: number): string {
  return dfd.digits[digit] ?? '';
}

export function dfdTokenUrl(color: DfdPaleoColor, face: DfdPaleoFace): string {
  const pack = dfd.tokens[color];
  if (!pack) return '';
  return face === 'orthogonal' ? pack.ortho : pack.diag;
}

export function dfdBadgeUrl(species: DfdSpecies): string {
  return dfd.badges[species] ?? '';
}

export function dfdIconUrl(icon: 'hat' | 'pickaxe' | 'compass' | 'trowel'): string {
  return dfd.icons[icon] ?? '';
}

export function dfdSpeciesLabel(species: DfdSpecies): string {
  return DFD_SPECIES_LABEL_TH[species];
}

export function dfdImgOnError(e: { currentTarget: HTMLImageElement }): void {
  const img = e.currentTarget;
  if (img.dataset.dfdFallback === '1') return;
  img.dataset.dfdFallback = '1';
  img.style.visibility = 'hidden';
}

/** Phase labels (Thai). */
export const DFD_PHASE_LABEL: Record<string, string> = {
  setup_place: 'วางนักขุด',
  turn_move: 'เดินนักขุด',
  optional_flip: 'พลิกพิเศษ',
  game_over: 'จบเกม',
};
