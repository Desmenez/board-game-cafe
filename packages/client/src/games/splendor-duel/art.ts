import type { SdAbility, SdGemColor, SdPhase, SdTokenColor, SdVictoryKind } from 'shared';
import {
  SD_ABILITY_LABEL_TH,
  SD_GEM_LABEL_TH,
  SD_TOKEN_LABEL_TH,
  SPLENDOR_DUEL_TITLE,
  SPLENDOR_DUEL_TITLE_TH,
  sdBoardUrl,
  sdCardBackUrl,
  sdCardUrl,
  sdCoverUrl,
  sdMiscUrl,
  sdTokenUrl,
  sdVictoryTileUrl,
} from 'shared';
import { imageMap } from '../../imageMap';

const sd = imageMap.splendorDuel;

export const SD_TITLE = SPLENDOR_DUEL_TITLE;
export const SD_TITLE_TH = SPLENDOR_DUEL_TITLE_TH;

export function sdCoverImageUrl(): string {
  return sd.cover || sdCoverUrl();
}

export function sdBoardImageUrl(side: 'front' | 'back' = 'front'): string {
  if (side === 'back') return sd.boardBack || sdBoardUrl('back');
  return sd.boardFront || sd.board || sdBoardUrl('front');
}

export function sdCardImageUrl(cardId: string): string {
  const fromMap = sd.cards[cardId];
  if (fromMap) return fromMap;
  return sdCardUrl(cardId);
}

export function sdCardBackImageUrl(level: 1 | 2 | 3 | 'royal'): string {
  const key =
    level === 'royal'
      ? 'royal-back'
      : level === 1
        ? 'level-1-back'
        : level === 2
          ? 'level-2-back'
          : 'level-3-back';
  const fromMap = sd.cards[key];
  if (fromMap) return fromMap;
  return sdCardBackUrl(level);
}

export function sdVictoryTileImageUrl(side: 'front' | 'back' = 'front'): string {
  const key = side === 'front' ? 'victory-tile' : 'victory-tile-back';
  const fromMap = sd.cards[key];
  if (fromMap) return fromMap;
  return sdVictoryTileUrl(side);
}

export function sdTokenImageUrl(color: SdTokenColor): string {
  const fromMap = sd.tokens[color];
  if (fromMap) return fromMap;
  return sdTokenUrl(color);
}

export function sdPrivilegeImageUrl(): string {
  return sd.misc.privilege || sdMiscUrl('privilege');
}

export function sdGemLabel(color: SdGemColor): string {
  return SD_GEM_LABEL_TH[color];
}

export function sdTokenLabel(color: SdTokenColor): string {
  return SD_TOKEN_LABEL_TH[color];
}

export function sdAbilityLabel(ability: SdAbility): string {
  return SD_ABILITY_LABEL_TH[ability];
}

export function sdImgOnError(e: { currentTarget: HTMLImageElement }): void {
  const img = e.currentTarget;
  if (img.dataset.sdFallback === '1') return;
  img.dataset.sdFallback = '1';
  img.style.display = 'none';
}

/** Tiny SVG placeholder for GameCardActionModal when Cloudinary art is unset. */
export function sdPlaceholderCardSrc(label = 'SD'): string {
  const safe = encodeURIComponent(label.slice(0, 8));
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300" viewBox="0 0 200 300"><rect width="200" height="300" rx="12" fill="#2a2418"/><rect x="10" y="10" width="180" height="280" rx="8" fill="none" stroke="#c4a574" stroke-width="3"/><text x="100" y="160" text-anchor="middle" fill="#f5e6c8" font-size="28" font-family="serif">${safe}</text></svg>`,
  )}`;
}

/** CSS chip fill for placeholders when Cloudinary art fails. */
export const SD_TOKEN_CHIP_CLASS: Record<SdTokenColor, string> = {
  white: 'bg-[#f4f4f5] text-zinc-900 ring-1 ring-zinc-300',
  blue: 'bg-[#2563eb] text-white',
  green: 'bg-[#16a34a] text-white',
  red: 'bg-[#dc2626] text-white',
  black: 'bg-[#1f2937] text-white',
  pearl:
    'bg-[linear-gradient(135deg,#faf5ff_0%,#e9d5ff_50%,#fdf4ff_100%)] text-purple-900 ring-1 ring-purple-300',
  gold: 'bg-[linear-gradient(135deg,#fde047_0%,#eab308_50%,#ca8a04_100%)] text-amber-950',
};

/** Card frame accent by bonus gem (or associate / gray) — CSS fallback only. */
export const SD_BONUS_FRAME_CLASS: Record<string, string> = {
  white: 'border-zinc-200 bg-gradient-to-br from-zinc-50 to-zinc-200',
  blue: 'border-blue-400 bg-gradient-to-br from-blue-100 to-blue-300',
  green: 'border-green-500 bg-gradient-to-br from-green-100 to-green-300',
  red: 'border-red-500 bg-gradient-to-br from-red-100 to-red-300',
  black: 'border-zinc-700 bg-gradient-to-br from-zinc-300 to-zinc-500',
  associate: 'border-violet-500 bg-gradient-to-br from-violet-100 to-fuchsia-200',
  none: 'border-[var(--border-1)] bg-gradient-to-br from-[var(--bg-elevated)] to-[var(--bg-surface)]',
};

export const SD_PHASE_LABEL: Record<SdPhase, string> = {
  turn: 'เทิร์นเล่น',
  choose_associate: 'เลือก Associate',
  choose_steal: 'เลือกโทเคนที่ขโมย',
  choose_take_gem: 'เลือกอัญมณีบนกระดาน',
  choose_royal: 'เลือกการ์ดราชวงศ์',
  discard: 'ทิ้งโทเคน',
  game_over: 'จบเกม',
};

export const SD_VICTORY_LABEL: Record<SdVictoryKind, string> = {
  prestige: 'ครบ 20 คะแนนศักดิ์ศรี',
  crowns: 'ครบ 10 มงกุฎ',
  color_prestige: 'ครบ 10 คะแนนในสีเดียวกัน',
};
