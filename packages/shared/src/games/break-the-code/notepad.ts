import type { BreakTheCodePlayerView, BtcPublicSeat } from './types.js';

/** Prefix for deal-scoped notepad keys. Old `…notepad.local…` keys are never read. */
export const BTC_NOTEPAD_STORAGE_PREFIX = 'break-the-code.notepad.deal.';

/**
 * Per-deal, per-player localStorage key. Changes on restart (new dealId);
 * stable across reconnect/reload within the same deal.
 */
export function btcNotepadStorageKey(dealId: string, playerId: string): string {
  return `${BTC_NOTEPAD_STORAGE_PREFIX}${dealId}.${playerId}`;
}

/** True only for legacy unscoped keys that must not be loaded into new games. */
export function isLegacyBtcNotepadKey(key: string): boolean {
  return key.startsWith('break-the-code.notepad.') && !key.startsWith(BTC_NOTEPAD_STORAGE_PREFIX);
}

/**
 * Notepad row keys: 2p → opponent id; 3p → center + one opponent; 4p → center + two opponents.
 */
export function btcNotepadRowKeys(
  view: Pick<BreakTheCodePlayerView, 'seats' | 'myPlayerId' | 'playerCount'>,
): string[] {
  const opponents = view.seats.filter((s) => s.id !== view.myPlayerId);
  if (view.playerCount === 2) {
    return [opponents[0]?.id ?? 'opp'];
  }
  if (view.playerCount === 3) {
    return ['center', opponents[0]?.id ?? 'opp'].slice(0, 2);
  }
  return ['center', ...opponents.map((s) => s.id)].slice(0, 3);
}

export function btcNotepadRowLabel(
  rowKey: string,
  seats: readonly BtcPublicSeat[],
  centerLabel = 'ศูนย์กลาง',
): string {
  if (rowKey === 'center') return centerLabel;
  return seats.find((s) => s.id === rowKey)?.name ?? rowKey;
}
