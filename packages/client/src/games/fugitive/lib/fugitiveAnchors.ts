import type { FugitiveDrawPile } from 'shared';

/** The chip that counts face-down hideouts: where a wrong guess ends up. */
export const FUGITIVE_HIDDEN_ANCHOR = 'fugitive:hidden';

export function fugitivePileAnchor(pile: FugitiveDrawPile) {
  return `fugitive:pile:${pile}`;
}

export function fugitiveSlotAnchor(instanceId: string) {
  return `fugitive:slot:${instanceId}`;
}
