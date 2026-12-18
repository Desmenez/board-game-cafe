const STORAGE_KEY = 'bgc.notifications.turnKeys';

/**
 * Stable fingerprint for the current "awaiting input" window.
 * Same logical decision after reconnect/resync/refresh → same key.
 * Mid-turn state churn (dice, camel placements) may change peripheral
 * fields; callers still gate on not-awaiting → awaiting transitions so
 * consecutive same-player steps do not re-notify.
 */
export function extractTurnFingerprint(gameState: unknown): string {
  if (gameState == null || typeof gameState !== 'object') return 'unknown';
  const view = gameState as Record<string, unknown>;
  const parts: string[] = [];

  if (typeof view.phase === 'string') parts.push(`phase:${view.phase}`);

  for (const key of [
    'turnIndex',
    'turnNumber',
    'moveCount',
    'roundNumber',
    'turnCount',
    'age',
    'draftPickIndex',
    'currentPlayerIndex',
  ] as const) {
    const value = view[key];
    if (typeof value === 'number' && Number.isFinite(value)) {
      parts.push(`${key}:${value}`);
    }
  }

  for (const key of [
    'currentPlayerId',
    'activePlayerId',
    'ageStarterChooserId',
    'myPlayerId',
  ] as const) {
    const value = view[key];
    if (typeof value === 'string' && value) parts.push(`${key}:${value}`);
  }

  if (view.pendingDestroy) parts.push('pending:destroy');
  if (view.pendingLibrary) parts.push('pending:library');
  if (view.pendingTunnel) parts.push('pending:tunnel');
  if (view.pendingExtraTurn != null) parts.push(`pendingExtra:${String(view.pendingExtraTurn)}`);

  const event = view.event;
  if (event != null && typeof event === 'object') {
    const seq = (event as { seq?: unknown }).seq;
    if (typeof seq === 'number' && Number.isFinite(seq)) parts.push(`eventSeq:${seq}`);
  }

  const you = view.you;
  if (you != null && typeof you === 'object') {
    const seat = you as Record<string, unknown>;
    if (typeof seat.canAct === 'boolean') parts.push(`youAct:${seat.canAct}`);
  }

  return parts.length > 0 ? parts.join('|') : 'awaiting';
}

export function buildTurnNotificationKey(
  roomCode: string,
  gameId: string,
  fingerprint: string,
): string {
  return `${roomCode.toUpperCase().trim()}|${gameId}|${fingerprint}`;
}

function readMap(): Record<string, string> {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Record<string, string>;
  } catch {
    return {};
  }
}

function writeMap(map: Record<string, string>): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    /* sessionStorage may be unavailable */
  }
}

/** Scope key without fingerprint — one entry per live room/game. */
function scopeKey(roomCode: string, gameId: string): string {
  return `${roomCode.toUpperCase().trim()}|${gameId}`;
}

export function getLastNotifiedTurnKey(roomCode: string, gameId: string): string | null {
  if (!roomCode || !gameId) return null;
  return readMap()[scopeKey(roomCode, gameId)] ?? null;
}

export function rememberNotifiedTurnKey(fullKey: string, roomCode: string, gameId: string): void {
  if (!roomCode || !gameId || !fullKey) return;
  const map = readMap();
  map[scopeKey(roomCode, gameId)] = fullKey;
  writeMap(map);
}

export function clearNotifiedTurnKey(roomCode: string, gameId: string): void {
  if (!roomCode || !gameId) return;
  const map = readMap();
  delete map[scopeKey(roomCode, gameId)];
  writeMap(map);
}
