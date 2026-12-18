/**
 * Generic "is the game awaiting MY input?" probe from a player view.
 * Prefer `canAct` / `isMyTurn` (decision windows), not merely currentPlayer === me.
 * Returns `null` when the view shape does not expose a shared signal
 * (those games keep calling `useYourTurnToast` with game-specific logic).
 */
export function extractIsYourTurn(gameState: unknown): boolean | null {
  if (gameState == null || typeof gameState !== 'object') return null;
  const view = gameState as Record<string, unknown>;

  if (typeof view.canAct === 'boolean') return view.canAct;
  if (typeof view.isMyTurn === 'boolean') return view.isMyTurn;

  const you = view.you;
  if (you != null && typeof you === 'object') {
    const seat = you as Record<string, unknown>;
    if (typeof seat.canAct === 'boolean') return seat.canAct;
    if (typeof seat.isMyTurn === 'boolean') return seat.isMyTurn;
  }

  // Fallback: awaitingPlayerIds includes me (if a view exposes it).
  if (Array.isArray(view.awaitingPlayerIds) && typeof view.myPlayerId === 'string') {
    return view.awaitingPlayerIds.includes(view.myPlayerId);
  }

  return null;
}
