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
 * Notepad table row keys: one row per opponent (keyed by seat id).
 * Center / final-answer drafting is a separate UI — never a table row.
 * 2p → 1 opponent; 3p → 2 opponents; 4p → 3 opponents.
 */
export function btcNotepadRowKeys(
  view: Pick<BreakTheCodePlayerView, 'seats' | 'myPlayerId' | 'playerCount'>,
): string[] {
  return view.seats.filter((s) => s.id !== view.myPlayerId).map((s) => s.id);
}

export function btcNotepadRowLabel(
  rowKey: string,
  seats: readonly BtcPublicSeat[],
  centerLabel = 'ศูนย์กลาง',
): string {
  if (rowKey === 'center') return centerLabel;
  return seats.find((s) => s.id === rowKey)?.name ?? rowKey;
}

/**
 * Align saved table rows to the current opponent seats.
 * Keeps marks only for matching opponent ids — never remaps a legacy
 * `center` table row onto an opponent (avoids mixing notes between rows).
 */
export function btcNotepadAlignRows<TCell>(
  view: Pick<BreakTheCodePlayerView, 'seats' | 'myPlayerId' | 'playerCount' | 'columns'>,
  savedRows: Record<string, Record<string, TCell>> | null | undefined,
  emptyCell: () => TCell,
): Record<string, Record<string, TCell>> {
  const next: Record<string, Record<string, TCell>> = {};
  for (const key of btcNotepadRowKeys(view)) {
    const saved = savedRows?.[key];
    const row: Record<string, TCell> = {};
    for (const col of view.columns) {
      row[col] =
        saved && Object.prototype.hasOwnProperty.call(saved, col) ? saved[col]! : emptyCell();
    }
    next[key] = row;
  }
  return next;
}
