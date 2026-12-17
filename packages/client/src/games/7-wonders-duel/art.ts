import { SWD_CARDS, SWD_PROGRESS_TOKENS, SWD_WONDERS } from 'shared';
import { imageMap } from '../../imageMap';

const COLOR_HEX: Record<string, string> = {
  brown: '#8B5A2B',
  grey: '#9CA3AF',
  blue: '#3B82F6',
  green: '#16A34A',
  yellow: '#EAB308',
  red: '#DC2626',
  purple: '#7C3AED',
};

function lookup(record: Record<string, string>, key: string): string {
  return record[key] ?? '';
}

/** Resolve a Cloudinary URL; empty string means use CSS stub. */
export function swdArtUrl(artKey: string): string {
  const map = imageMap.sevenWondersDuel;
  if (!map) return '';
  if (artKey === 'cover') return map.cover;
  if (artKey === 'board') return map.board;
  if (artKey.startsWith('backs/')) {
    const age = artKey.replace('backs/', '') as 'age-1' | 'age-2' | 'age-3';
    return map.backs[age] ?? '';
  }
  if (artKey.startsWith('cards/')) {
    return lookup(map.cards as Record<string, string>, artKey.replace('cards/', ''));
  }
  if (artKey.startsWith('wonders/')) {
    return lookup(map.wonders as Record<string, string>, artKey.replace('wonders/', ''));
  }
  if (artKey.startsWith('progress/')) {
    return lookup(map.progress as Record<string, string>, artKey.replace('progress/', ''));
  }
  return '';
}

export function swdCardStubStyle(cardId: string): { background: string; label: string } {
  const card = SWD_CARDS.find((c) => c.id === cardId);
  const color = card?.color ?? 'grey';
  return {
    background: `linear-gradient(160deg, ${COLOR_HEX[color]}cc, ${COLOR_HEX[color]}66)`,
    label: card?.name ?? cardId,
  };
}

export function swdWonderStubStyle(wonderId: string): { background: string; label: string } {
  const wonder = SWD_WONDERS.find((w) => w.id === wonderId);
  return {
    background: 'linear-gradient(160deg, #b45309cc, #78350f88)',
    label: wonder?.name ?? wonderId,
  };
}

export function swdProgressStubStyle(tokenId: string): { background: string; label: string } {
  const token = SWD_PROGRESS_TOKENS.find((t) => t.id === tokenId);
  return {
    background: 'linear-gradient(160deg, #0f766ecc, #134e4a88)',
    label: token?.name ?? tokenId,
  };
}

export const SWD_COLOR_HEX = COLOR_HEX;
