import { deliverTurnNotification } from './deliver';
import { getNotificationSettings } from './settings';
import {
  buildTurnNotificationKey,
  extractTurnFingerprint,
  getLastNotifiedTurnKey,
  rememberNotifiedTurnKey,
} from './turnKey';
import { getTurnNotificationScope, getTurnNotificationView } from './turnScope';

export type AwaitingTransitionResult = 'delivered' | 'skipped' | 'seeded' | 'idle';

/**
 * Rising-edge gate + persistent turn-key dedupe.
 *
 * Call from a hook that keeps its own `prev` (`boolean | null`):
 * - `null` = first observation after mount → seed key, do not notify
 * - `false → true` = notify only if this turn key was not already recorded
 *   (reconnect / resync / refresh of the same decision window)
 * - `true → true` = consecutive same-player steps → never notify
 */
export function applyAwaitingMeTransition(
  awaitingMe: boolean,
  prev: boolean | null,
  options?: { fingerprint?: string },
): { nextPrev: boolean; result: AwaitingTransitionResult } {
  const { roomCode, gameId } = getTurnNotificationScope();
  const fingerprint =
    options?.fingerprint ??
    extractTurnFingerprint(getTurnNotificationView()) ??
    (awaitingMe ? 'awaiting' : 'idle');
  const fullKey =
    roomCode && gameId ? buildTurnNotificationKey(roomCode, gameId, fingerprint) : fingerprint;

  if (!awaitingMe) {
    return { nextPrev: false, result: 'idle' };
  }

  const last = roomCode && gameId ? getLastNotifiedTurnKey(roomCode, gameId) : null;

  if (prev === null) {
    if (roomCode && gameId) rememberNotifiedTurnKey(fullKey, roomCode, gameId);
    return { nextPrev: true, result: 'seeded' };
  }

  if (prev === true) {
    if (roomCode && gameId) rememberNotifiedTurnKey(fullKey, roomCode, gameId);
    return { nextPrev: true, result: 'skipped' };
  }

  // Rising edge not-awaiting → awaiting
  if (last === fullKey) {
    return { nextPrev: true, result: 'skipped' };
  }

  if (getNotificationSettings().enabled) {
    deliverTurnNotification({ turnKey: fullKey });
    if (roomCode && gameId) rememberNotifiedTurnKey(fullKey, roomCode, gameId);
    return { nextPrev: true, result: 'delivered' };
  }

  if (roomCode && gameId) rememberNotifiedTurnKey(fullKey, roomCode, gameId);
  return { nextPrev: true, result: 'skipped' };
}
