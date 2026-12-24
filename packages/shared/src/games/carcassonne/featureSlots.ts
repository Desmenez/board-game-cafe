import type { CarcassonneFeatureKind } from './types.js';
import {
  CARCASSONNE_TILE_BY_LETTER,
  type CarcassonneRotation,
  type CarcassonneTileLetter,
} from './tiles.js';

/**
 * Rotate a %-point around the tile center (50,50) by `rotation` CW quarter-turns.
 * Matches CSS `rotate()` with y-down coordinates: (dx,dy) → (−dy, dx) per step.
 */
export function rotateCarcassonneSlotPoint(
  left: number,
  top: number,
  rotation: CarcassonneRotation,
): { left: number; top: number } {
  let dx = left - 50;
  let dy = top - 50;
  const steps = ((rotation % 4) + 4) % 4;
  for (let i = 0; i < steps; i += 1) {
    const nextDx = -dy;
    const nextDy = dx;
    dx = nextDx;
    dy = nextDy;
  }
  return { left: 50 + dx, top: 50 + dy };
}

/** Unrotated (canonical) meeple anchor % within a tile. */
export function carcassonneFeatureSlotPosUnrotated(
  letter: CarcassonneTileLetter,
  kind: CarcassonneFeatureKind,
  featureIndex: number,
): { left: number; top: number } {
  const def = CARCASSONNE_TILE_BY_LETTER[letter];
  let left = 50;
  let top = 50;

  if (kind === 'cloister') {
    left = 50;
    top = 50;
  } else if (kind === 'city') {
    const city = def.cities[featureIndex];
    if (city) {
      const edges = city.edges;
      if (edges.length === 4) {
        left = 50;
        top = 50;
      } else if (edges.length === 1) {
        const anchors: Record<number, [number, number]> = {
          0: [50, 18],
          1: [82, 50],
          2: [50, 82],
          3: [18, 50],
        };
        [left, top] = anchors[edges[0]!]!;
      } else if (edges.length === 2 && Math.abs(edges[0]! - edges[1]!) === 2) {
        left = 50;
        top = 50;
      } else {
        const mids: Record<number, [number, number]> = {
          0: [50, 20],
          1: [80, 50],
          2: [50, 80],
          3: [20, 50],
        };
        let sx = 0;
        let sy = 0;
        for (const e of edges) {
          sx += mids[e]![0];
          sy += mids[e]![1];
        }
        left = sx / edges.length;
        top = sy / edges.length;
      }
    }
  } else if (kind === 'road') {
    const road = def.roads[featureIndex];
    if (road) {
      if (road.edges.length === 1) {
        const anchors: Record<number, [number, number]> = {
          0: [50, 28],
          1: [72, 50],
          2: [50, 72],
          3: [28, 50],
        };
        [left, top] = anchors[road.edges[0]!]!;
      } else {
        left = 50;
        top = 50;
      }
    }
  } else if (kind === 'field') {
    const field = def.fields[featureIndex];
    if (field && field.contacts.length) {
      let sx = 0;
      let sy = 0;
      for (const c of field.contacts) {
        const edgeAnchors: Record<number, [number, number]> = {
          0: [50, 8],
          1: [92, 50],
          2: [50, 92],
          3: [8, 50],
        };
        const [ex, ey] = edgeAnchors[c.edge]!;
        const inward: Record<number, [number, number]> = {
          0: [0, 12],
          1: [-12, 0],
          2: [0, -12],
          3: [12, 0],
        };
        const sideBias: Record<number, [number, number]> = {
          0: [c.side === 0 ? -10 : 10, 0],
          1: [0, c.side === 0 ? -10 : 10],
          2: [c.side === 0 ? 10 : -10, 0],
          3: [0, c.side === 0 ? 10 : -10],
        };
        sx += ex + inward[c.edge]![0] + sideBias[c.edge]![0];
        sy += ey + inward[c.edge]![1] + sideBias[c.edge]![1];
      }
      left = sx / field.contacts.length;
      top = sy / field.contacts.length;
    } else {
      left = 68;
      top = 68;
    }
  }

  return {
    left: Math.min(90, Math.max(10, left)),
    top: Math.min(90, Math.max(10, top)),
  };
}

/**
 * Meeple / slot anchor in tile-cell % space for a placed tile.
 *
 * Positions are rotated by the tile's **logical** placement rotation so they
 * stay siblings of the CSS-rotated face (farmers do not spin with the art).
 * Image `artBaseRotation` is handled by the face's display rotation — after
 * that transform, features appear at logical edges, matching these slots.
 */
export function carcassonneFeatureSlotPos(
  letter: CarcassonneTileLetter,
  kind: CarcassonneFeatureKind,
  featureIndex: number,
  rotation: CarcassonneRotation,
): { left: number; top: number } {
  const unrotated = carcassonneFeatureSlotPosUnrotated(letter, kind, featureIndex);
  const rotated = rotateCarcassonneSlotPoint(unrotated.left, unrotated.top, rotation);
  return {
    left: Math.min(90, Math.max(10, rotated.left)),
    top: Math.min(90, Math.max(10, rotated.top)),
  };
}
