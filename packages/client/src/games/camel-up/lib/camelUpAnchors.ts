import type { CamelUpColor } from 'shared';

/** Where dice come out and pyramid coins are paid from. */
export const CAMEL_PYRAMID_ANCHOR = 'camel-up:pyramid';

export function camelSpaceAnchor(space: number) {
  return `camel-up:space:${space}`;
}

export function camelDesertAnchor(space: number) {
  return `camel-up:desert:${space}`;
}

export function camelDieAnchor(color: CamelUpColor) {
  return `camel-up:die:${color}`;
}

export function camelLegStackAnchor(color: CamelUpColor) {
  return `camel-up:leg:${color}`;
}

export function camelOverallAnchor(kind: 'winner' | 'loser') {
  return `camel-up:overall:${kind}`;
}
