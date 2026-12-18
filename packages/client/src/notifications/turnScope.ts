/** Active match scope for turn-notification dedupe (set by RoomPage). */
export type TurnNotificationScope = {
  roomCode: string;
  gameId: string;
};

let scope: TurnNotificationScope = { roomCode: '', gameId: '' };
let lastView: unknown = null;

/**
 * Per-game hooks report awaiting-me during render (before parent effects).
 * `useGenericTurnNotifications` consumes this so a single owner delivers.
 */
let reportedAwaitingMe: boolean | null = null;

export function setTurnNotificationScope(next: TurnNotificationScope): void {
  scope = {
    roomCode: (next.roomCode || '').toUpperCase().trim(),
    gameId: next.gameId || '',
  };
}

export function getTurnNotificationScope(): TurnNotificationScope {
  return scope;
}

/** Latest player view — used to build a stable turn fingerprint (demo / fallback). */
export function setTurnNotificationView(view: unknown): void {
  lastView = view;
}

export function getTurnNotificationView(): unknown {
  return lastView;
}

/** Called from `useYourTurnToast` during render — not an effect. */
export function reportAwaitingMe(awaitingMe: boolean): void {
  reportedAwaitingMe = awaitingMe;
}

/** Read + clear the per-game awaiting signal for this commit. */
export function takeReportedAwaitingMe(): boolean | null {
  const value = reportedAwaitingMe;
  reportedAwaitingMe = null;
  return value;
}

export function clearTurnNotificationScope(): void {
  scope = { roomCode: '', gameId: '' };
  lastView = null;
  reportedAwaitingMe = null;
}
