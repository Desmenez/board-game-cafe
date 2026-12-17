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

export type SwdArtBackKey = 'age-1' | 'age-2' | 'age-3' | 'guild' | 'wonder' | 'progress';

function lookup(record: Record<string, string>, key: string): string {
  return record[key] ?? '';
}

/** Insert a Cloudinary width transform into a delivery URL built by `cloudinaryImage`. */
export function withCloudinaryWidth(url: string, width: number): string {
  if (!url || !Number.isFinite(width) || width <= 0) return url;
  const marker = '/upload/q_auto/f_auto/';
  const idx = url.indexOf(marker);
  if (idx < 0) return url;
  return `${url.slice(0, idx)}${marker}w_${Math.round(width)}/${url.slice(idx + marker.length)}`;
}

/** Age/guild card backs are ~166×256 — request at most ~2×. */
export const SWD_CARD_BACK_MAX_WIDTH = 332;
/** Progress tokens are 400×400. */
export const SWD_PROGRESS_MAX_WIDTH = 400;
/** Wonder faces are 1476×960. */
export const SWD_WONDER_MAX_WIDTH = 960;
/** Horizontal board strip after a_-90 (~3796×1072 source). */
export const SWD_BOARD_MAX_WIDTH = 1600;

export function swdRequestWidth(displayPx: number, maxWidth: number): number {
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 2;
  return Math.min(maxWidth, Math.ceil(displayPx * Math.min(dpr, 2)));
}

/** Resolve a Cloudinary URL; empty string means use CSS stub. */
export function swdArtUrl(artKey: string, opts?: { width?: number }): string {
  const map = imageMap.sevenWondersDuel;
  if (!map) return '';
  let url = '';
  let maxWidth = Number.POSITIVE_INFINITY;
  if (artKey === 'cover') url = map.cover;
  else if (artKey === 'board') {
    url = map.board;
    maxWidth = SWD_BOARD_MAX_WIDTH;
  }
  else if (artKey.startsWith('backs/')) {
    const key = artKey.replace('backs/', '') as SwdArtBackKey;
    url = map.backs[key] ?? '';
    // Age/guild backs are low-res; wonder/progress backs can be larger.
    if (key === 'age-1' || key === 'age-2' || key === 'age-3' || key === 'guild') {
      maxWidth = SWD_CARD_BACK_MAX_WIDTH;
    } else if (key === 'progress') {
      maxWidth = SWD_PROGRESS_MAX_WIDTH;
    } else if (key === 'wonder') {
      maxWidth = SWD_WONDER_MAX_WIDTH;
    }
  } else if (artKey.startsWith('cards/')) {
    url = lookup(map.cards as Record<string, string>, artKey.replace('cards/', ''));
  } else if (artKey.startsWith('wonders/')) {
    url = lookup(map.wonders as Record<string, string>, artKey.replace('wonders/', ''));
    maxWidth = SWD_WONDER_MAX_WIDTH;
  } else if (artKey.startsWith('progress/')) {
    url = lookup(map.progress as Record<string, string>, artKey.replace('progress/', ''));
    maxWidth = SWD_PROGRESS_MAX_WIDTH;
  }
  if (url && opts?.width) {
    return withCloudinaryWidth(url, Math.min(opts.width, maxWidth));
  }
  return url;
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

/** Darker purple stub for face-down guild card backs. */
export function swdGuildBackStubStyle(): { background: string; label: string } {
  return {
    background: 'linear-gradient(160deg, #4c1d95, #1e1b4b)',
    label: 'Guild',
  };
}

export const SWD_COLOR_HEX = COLOR_HEX;
