import { imageMap } from '../../imageMap';
import type { Nmbr9Number } from 'shared';

const art = imageMap.nmbr9;

export function nmbr9CardUrl(n: Nmbr9Number): string {
  return art.cards[n];
}

export function nmbr9TileUrl(n: Nmbr9Number): string {
  return art.tiles[n];
}

export function nmbr9BackCardUrl(): string {
  return art.baseBack;
}

export function nmbr9CoverUrl(): string {
  return art.cover;
}

export const NMBR9_NUMBER_COLORS: Record<Nmbr9Number, string> = {
  0: '#848589',
  1: '#715f47',
  2: '#f47f21',
  3: '#feca0f',
  4: '#2e963f',
  5: '#26b5ae',
  6: '#01609f',
  7: '#81398c',
  8: '#ea61a1',
  9: '#d11921',
};
