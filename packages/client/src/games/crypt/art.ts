import type { CryptPlayerColor, CryptTreasureType } from 'shared';
import { imageMap } from '../../imageMap';

const art = imageMap.crypt;

export const CRYPT_CARD_RATIO = 482 / 721;
export const CRYPT_TURN_RATIO = 481 / 724;

export function cryptTreasureUrl(publicId: string): string {
  return art.treasures[publicId] ?? '';
}

export function cryptBackUrl(type: CryptTreasureType): string {
  return art.backs[type] ?? '';
}

export function cryptCollectorUrl(publicId: string): string {
  return art.collectors[publicId] ?? '';
}

export function cryptTokenUrl(color: CryptPlayerColor): string {
  return art.tokens[color] ?? '';
}

export function cryptImageForKey(imageKey: string): string {
  if (imageKey.startsWith('crypt-back-')) {
    const type = imageKey.replace('crypt-back-', '') as CryptTreasureType;
    return cryptBackUrl(type);
  }
  if (imageKey.startsWith('crypt-collector-')) return cryptCollectorUrl(imageKey);
  if (imageKey.startsWith('crypt-treasure-')) return cryptTreasureUrl(imageKey);
  return '';
}

export const cryptCoverUrl = art.cover;
export const cryptFirstPlayerUrl = art.firstPlayer;
export const cryptLastPlayerUrl = art.lastPlayer;
