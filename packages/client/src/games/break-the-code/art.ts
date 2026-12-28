import {
  BREAK_THE_CODE_QUESTION_CARD_ASPECT,
  BREAK_THE_CODE_TITLE,
  BREAK_THE_CODE_TITLE_TH,
  btcTileArtKey,
  type BtcGuideKey,
  type BtcTile,
  type BtcTileColor,
} from 'shared';
import { imageMap } from '../../imageMap';
import {
  BTC_COVER_DATA_URL,
  BTC_QUESTION_BACK_DATA_URL,
  BTC_QUESTION_BLANK_DATA_URL,
  BTC_TILE_BACK_DATA_URL,
  btcTilePlaceholderDataUrl,
} from './placeholders';

export const BTC_TITLE = BREAK_THE_CODE_TITLE;
export const BTC_TITLE_TH = BREAK_THE_CODE_TITLE_TH;
export const BTC_QUESTION_ASPECT = BREAK_THE_CODE_QUESTION_CARD_ASPECT;

const btc = imageMap.breakTheCode;

export function btcCoverUrl(): string {
  return btc.cover || BTC_COVER_DATA_URL;
}

/** Blank light-green question front — HTML text overlays this. */
export function btcQuestionFrontUrl(): string {
  return btc.questionFront || BTC_QUESTION_BLANK_DATA_URL;
}

export function btcQuestionBackUrl(): string {
  return btc.questionBack || BTC_QUESTION_BACK_DATA_URL;
}

export function btcTileBackUrl(): string {
  return btc.tileBack || BTC_TILE_BACK_DATA_URL;
}

export function btcScreenUrl(): string {
  return btc.screen;
}

export function btcNotepadUrl(): string {
  return btc.notepad;
}

export function btcReferenceGuideUrl(): string {
  return btc.referenceGuide;
}

export function btcGuideUrl(key: BtcGuideKey): string {
  return btc.guide[key] ?? '';
}

export function btcTileUrl(tile: Pick<BtcTile, 'color' | 'value'>): string {
  const key = btcTileArtKey(tile);
  return btc.tiles[key] || btcTilePlaceholderDataUrl(tile.color, tile.value);
}

export function btcTileUrlByParts(color: BtcTileColor, value: number): string {
  return btcTileUrl({ color, value: value as BtcTile['value'] });
}

/** Prefer real art; swap to SVG/CSS placeholder only after load failure. */
export function btcImgOnError(e: { currentTarget: HTMLImageElement }, fallback: string): void {
  const img = e.currentTarget;
  if (img.dataset.btcFallback === '1') return;
  img.dataset.btcFallback = '1';
  if (fallback) {
    img.src = fallback;
    img.style.visibility = '';
  } else {
    img.style.visibility = 'hidden';
  }
}

export const BTC_PHASE_LABEL: Record<string, string> = {
  playing: 'กำลังเล่น',
  final_chance: 'โอกาสสุดท้าย',
  game_over: 'จบเกม',
};

export const BTC_COLOR_LABEL_TH: Record<BtcTileColor, string> = {
  black: 'ดำ',
  white: 'ขาว',
  green: 'เขียว',
};
