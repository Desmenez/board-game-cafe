import { useEffect, useMemo } from 'react';
import { useYourTurnToast } from '../hooks/useYourTurnToast';
import { extractIsYourTurn } from './extractIsYourTurn';
import { setTurnNotificationScope, setTurnNotificationView } from './turnScope';

type Options = {
  roomCode?: string | null;
  gameId?: string | null;
  playing: boolean;
};

/**
 * Shared room/game-state layer: when the player view exposes `canAct` / `isMyTurn`
 * (awaiting my decision), detect not-awaiting → awaiting without per-game wiring.
 * Games that already call `useYourTurnToast` stay accurate for custom phases;
 * turn-key + delivery dedupe prevent double-fire / reconnect re-fire.
 */
export function useGenericTurnNotifications(
  gameState: unknown,
  { roomCode, gameId, playing }: Options,
) {
  useEffect(() => {
    if (roomCode && gameId) {
      setTurnNotificationScope({ roomCode, gameId });
    }
    setTurnNotificationView(gameState);
  }, [roomCode, gameId, gameState]);

  const extracted = useMemo(() => extractIsYourTurn(gameState), [gameState]);
  const isYourTurn = extracted === true;
  const enabled = playing && extracted != null;
  useYourTurnToast(isYourTurn, enabled);
}
