import { useEffect, useMemo, useRef } from 'react';
import { applyAwaitingMeTransition } from './awaitingTransition';
import { extractIsYourTurn } from './extractIsYourTurn';
import { extractTurnFingerprint } from './turnKey';
import {
  setTurnNotificationScope,
  setTurnNotificationView,
  takeReportedAwaitingMe,
} from './turnScope';

type Options = {
  roomCode?: string | null;
  gameId?: string | null;
  playing: boolean;
};

/**
 * Single owner of turn-notification delivery for the active room.
 *
 * - Fingerprint is built from the current `gameState` (not a stale module view).
 * - Prefer per-game `reportAwaitingMe` from `useYourTurnToast` (phase-accurate);
 *   fall back to `canAct` / `isMyTurn` via `extractIsYourTurn`.
 * - Rising-edge + turn-key dedupe: no fire on mount/reconnect/resync of the same
 *   window; clear key when leaving awaiting so the next round-trip notifies.
 */
export function useGenericTurnNotifications(
  gameState: unknown,
  { roomCode, gameId, playing }: Options,
) {
  const prevRef = useRef<boolean | null>(null);
  const extracted = useMemo(() => extractIsYourTurn(gameState), [gameState]);
  const fingerprint = useMemo(() => extractTurnFingerprint(gameState), [gameState]);

  useEffect(() => {
    if (roomCode && gameId) {
      setTurnNotificationScope({ roomCode, gameId });
    }
    setTurnNotificationView(gameState);
  }, [roomCode, gameId, gameState]);

  useEffect(() => {
    // Resync / not playing: drain any leftover report and do not call apply —
    // preserves the turn key so reconnect of the same window stays deduped.
    if (!playing || gameState == null) {
      takeReportedAwaitingMe();
      return;
    }

    const reported = takeReportedAwaitingMe();
    const hasSignal = reported !== null || extracted !== null;
    if (!hasSignal) {
      return;
    }

    const awaitingMe = reported !== null ? reported : extracted === true;
    const { nextPrev } = applyAwaitingMeTransition(awaitingMe, prevRef.current, {
      fingerprint,
    });
    prevRef.current = nextPrev;
  }, [playing, gameState, extracted, fingerprint]);
}
