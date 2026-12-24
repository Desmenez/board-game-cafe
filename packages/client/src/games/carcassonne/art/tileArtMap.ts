import type { CarcassonneTileLetter } from 'shared';
import { imageMap } from '../../../imageMap';

/**
 * Single mapping point for tile face art.
 * When Cloudinary URLs are added under `imageMap.carcassonne.tiles[letter]`,
 * the board swaps to photos without changing game logic.
 */
export function carcassonneTileImageUrl(letter: CarcassonneTileLetter): string | null {
  const url = imageMap.carcassonne?.tiles?.[letter]?.trim();
  return url ? url : null;
}

export function carcassonneCoverUrl(): string {
  return imageMap.carcassonne?.cover?.trim() || '';
}
