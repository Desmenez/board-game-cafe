import type { CarcassonneArtKey, CarcassonneColor } from 'shared';
import { imageMap } from '../../../imageMap';

/** Per-physical-tile Cloudinary face URL. */
export function carcassonneTileImageUrl(artKey: CarcassonneArtKey | string): string | null {
  const url = imageMap.carcassonne?.tiles?.[artKey]?.trim();
  return url ? url : null;
}

export function carcassonneCoverUrl(): string {
  return imageMap.carcassonne?.cover?.trim() || '';
}

export function carcassonneMeepleImageUrl(color: CarcassonneColor, farmer: boolean): string | null {
  const entry = imageMap.carcassonne?.meeples?.[color];
  const url = (farmer ? entry?.farmer : entry?.standing)?.trim();
  return url ? url : null;
}
