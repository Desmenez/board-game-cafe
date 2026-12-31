import type { HeyThatsMyFishArtKey, HeyThatsMyFishColor } from 'shared';
import { imageMap } from '../../imageMap';

const htmf = imageMap.heyThatsMyFish;

export function htmfTileSrc(artKey: HeyThatsMyFishArtKey | null, fish: number): string {
  if (fish === 0 || !artKey) return htmf.empty;
  return htmf.tiles[artKey] ?? htmf.empty;
}

export function htmfPenguinSrc(color: HeyThatsMyFishColor): string {
  return htmf.penguins[color];
}

export const HTMF_COLOR_LABEL: Record<HeyThatsMyFishColor, string> = {
  green: 'เขียว',
  orange: 'ส้ม',
  purple: 'ม่วง',
  yellow: 'เหลือง',
};

/** Flight anchor keys for the ice floe and the seats. */
export const htmfAnchor = {
  hex: (hexId: number) => `htmf-hex:${hexId}`,
  penguin: (penguinId: string) => `htmf-penguin:${penguinId}`,
  /** Where a player's penguins wait before they are placed. */
  colony: (playerId: string) => `htmf-colony:${playerId}`,
  /** Where a player's collected tiles go. */
  catch: (playerId: string) => `htmf-catch:${playerId}`,
};
