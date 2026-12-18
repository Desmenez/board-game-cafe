/** Active match scope for turn-notification dedupe (set by RoomPage). */
export type TurnNotificationScope = {
  roomCode: string;
  gameId: string;
};

let scope: TurnNotificationScope = { roomCode: '', gameId: '' };
let lastView: unknown = null;

export function setTurnNotificationScope(next: TurnNotificationScope): void {
  scope = {
    roomCode: (next.roomCode || '').toUpperCase().trim(),
    gameId: next.gameId || '',
  };
}

export function getTurnNotificationScope(): TurnNotificationScope {
  return scope;
}

/** Latest player view — used to build a stable turn fingerprint. */
export function setTurnNotificationView(view: unknown): void {
  lastView = view;
}

export function getTurnNotificationView(): unknown {
  return lastView;
}

export function clearTurnNotificationScope(): void {
  scope = { roomCode: '', gameId: '' };
  lastView = null;
}
