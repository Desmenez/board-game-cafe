/** Flight anchors on the Similo table. */
export const SIMILO_HAND_ANCHOR = 'similo-hand';

/** Where the clue of a round is laid down. */
export function similoClueAnchor(round: number) {
  return `similo-clue-${round}`;
}
