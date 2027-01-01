/** Flight anchor keys: spots a card can leave from or land on. */
export const uodAnchor = {
  /** A card lying in the display ring. */
  display: (card: number) => `uod:display:${card}`,
  /** A card lying in a player's column. */
  column: (card: number) => `uod:column:${card}`,
  /** A player's whole tableau (when it is the one on screen). */
  tableau: (playerId: string) => `uod:tableau:${playerId}`,
  /** The card the viewer took and has not placed yet. */
  pending: 'uod:pending',
  faceDown: 'uod:pile:down',
  faceUp: 'uod:pile:up',
};
