import type { CarcassonneFeatureKind } from './types.js';
import {
  CARCASSONNE_TILE_BY_LETTER,
  type CarcassonneRotation,
  type CarcassonneTileLetter,
  type CarcassonneTileTypeDef,
} from './tiles.js';

/** Minimum center-to-center distance (% of tile) between two clickable slots. */
export const CARCASSONNE_MIN_SLOT_SEPARATION = 20;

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

function clampSlot(left: number, top: number): { left: number; top: number } {
  return {
    left: Math.min(90, Math.max(10, left)),
    top: Math.min(90, Math.max(10, top)),
  };
}

function slotDist(a: { left: number; top: number }, b: { left: number; top: number }): number {
  return Math.hypot(a.left - b.left, a.top - b.top);
}

/** NW / NE / SE / SW field corners and the edges that meet there. */
const FIELD_CORNERS: readonly {
  left: number;
  top: number;
  edges: readonly [number, number];
}[] = [
  { left: 22, top: 22, edges: [0, 3] },
  { left: 78, top: 22, edges: [0, 1] },
  { left: 78, top: 78, edges: [1, 2] },
  { left: 22, top: 78, edges: [2, 3] },
];

/**
 * Farmer on a cloister tile: pick a field corner that is not on a road.
 * Tile A (road south) → NW/NE; tile B (field only) → NW.
 */
function cloisterFieldCorner(def: CarcassonneTileTypeDef): { left: number; top: number } {
  const roadEdges = new Set(def.roads.flatMap((r) => r.edges));
  const ranked = [...FIELD_CORNERS].sort((a, b) => {
    const scoreA = a.edges.filter((e) => roadEdges.has(e)).length;
    const scoreB = b.edges.filter((e) => roadEdges.has(e)).length;
    if (scoreA !== scoreB) return scoreA - scoreB;
    if (a.top !== b.top) return a.top - b.top;
    return a.left - b.left;
  });
  const best = ranked[0]!;
  return { left: best.left, top: best.top };
}

function citySlotUnrotated(
  def: CarcassonneTileTypeDef,
  featureIndex: number,
): { left: number; top: number } {
  const city = def.cities[featureIndex];
  if (!city) return { left: 50, top: 50 };
  const edges = city.edges;
  if (edges.length === 4) return { left: 50, top: 50 };
  if (edges.length === 1) {
    const anchors: Record<number, [number, number]> = {
      0: [50, 18],
      1: [82, 50],
      2: [50, 82],
      3: [18, 50],
    };
    const [left, top] = anchors[edges[0]!]!;
    return { left, top };
  }
  if (edges.length === 2 && Math.abs(edges[0]! - edges[1]!) === 2) {
    return { left: 50, top: 50 };
  }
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
  return { left: sx / edges.length, top: sy / edges.length };
}

function roadSlotUnrotated(
  def: CarcassonneTileTypeDef,
  featureIndex: number,
): { left: number; top: number } {
  const road = def.roads[featureIndex];
  if (!road) return { left: 50, top: 50 };
  if (road.edges.length === 1) {
    const anchors: Record<number, [number, number]> = {
      0: [50, 28],
      1: [72, 50],
      2: [50, 72],
      3: [28, 50],
    };
    const [left, top] = anchors[road.edges[0]!]!;
    return { left, top };
  }
  return { left: 50, top: 50 };
}

function contactFieldBase(
  def: CarcassonneTileTypeDef,
  featureIndex: number,
): { left: number; top: number } {
  const field = def.fields[featureIndex];
  if (!field || !field.contacts.length) return { left: 68, top: 68 };

  const distinctEdges = [...new Set(field.contacts.map((c) => c.edge))];

  // Ring / wrap-around field: averaging contacts collapses toward the center.
  // Prefer a corner whose edges appear in the contact set.
  if (distinctEdges.length >= 3) {
    const edgeSet = new Set(distinctEdges);
    const roadEdges = new Set(def.roads.flatMap((r) => r.edges));
    const ranked = [...FIELD_CORNERS].sort((a, b) => {
      const coverA = a.edges.filter((e) => edgeSet.has(e)).length;
      const coverB = b.edges.filter((e) => edgeSet.has(e)).length;
      if (coverA !== coverB) return coverB - coverA;
      const roadA = a.edges.filter((e) => roadEdges.has(e)).length;
      const roadB = b.edges.filter((e) => roadEdges.has(e)).length;
      if (roadA !== roadB) return roadA - roadB;
      if (a.top !== b.top) return a.top - b.top;
      return a.left - b.left;
    });
    const best = ranked[0]!;
    return { left: best.left, top: best.top };
  }

  // Both sides of a single edge → midline sits on the road; bias to one side.
  if (distinctEdges.length === 1) {
    const edge = distinctEdges[0]!;
    const sides = new Set(field.contacts.filter((c) => c.edge === edge).map((c) => c.side));
    if (sides.size >= 2) {
      const sideAnchors: Record<number, [number, number]> = {
        0: [36, 18],
        1: [82, 36],
        2: [64, 82],
        3: [18, 64],
      };
      const [left, top] = sideAnchors[edge]!;
      return { left, top };
    }
  }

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
  return {
    left: sx / field.contacts.length,
    top: sy / field.contacts.length,
  };
}

/** Push `pos` away from obstacles until min separation (or iterations exhaust). */
function separateFromObstacles(
  pos: { left: number; top: number },
  obstacles: readonly { left: number; top: number }[],
  minDist: number,
): { left: number; top: number } {
  let { left, top } = pos;
  for (let iter = 0; iter < 28; iter += 1) {
    const violators = obstacles.filter((o) => slotDist({ left, top }, o) < minDist);
    if (!violators.length) break;

    // If we sit between two violators, step sideways first — repulsion along
    // the line cancels and a thin field (tile D) can never clear both.
    if (violators.length >= 2) {
      const a = violators[0]!;
      const b = violators[1]!;
      const abx = b.left - a.left;
      const aby = b.top - a.top;
      const abLen2 = abx * abx + aby * aby;
      if (abLen2 > 0.01) {
        const t = ((left - a.left) * abx + (top - a.top) * aby) / abLen2;
        if (t > 0.12 && t < 0.88) {
          let px = -aby;
          let py = abx;
          const pl = Math.hypot(px, py) || 1;
          px /= pl;
          py /= pl;
          const step = 5;
          const c1 = clampSlot(left + px * step, top + py * step);
          const c2 = clampSlot(left - px * step, top - py * step);
          const score = (p: { left: number; top: number }) =>
            Math.min(...violators.map((o) => slotDist(p, o)));
          const best = score(c1) >= score(c2) ? c1 : c2;
          left = best.left;
          top = best.top;
          continue;
        }
      }
    }

    let fx = 0;
    let fy = 0;
    for (const o of violators) {
      let dx = left - o.left;
      let dy = top - o.top;
      let d = Math.hypot(dx, dy);
      if (d < 0.01) {
        dx = 1;
        dy = -1;
        d = Math.SQRT2;
      }
      const strength = (minDist - d + 1) / d;
      fx += dx * strength;
      fy += dy * strength;
    }
    const fl = Math.hypot(fx, fy) || 1;
    ({ left, top } = clampSlot(left + (fx / fl) * 4, top + (fy / fl) * 4));
  }
  return { left, top };
}

function nonFieldSlotsUnrotated(def: CarcassonneTileTypeDef): { left: number; top: number }[] {
  const out: { left: number; top: number }[] = [];
  for (let i = 0; i < def.cities.length; i += 1) {
    out.push(citySlotUnrotated(def, i));
  }
  for (let i = 0; i < def.roads.length; i += 1) {
    out.push(roadSlotUnrotated(def, i));
  }
  if (def.cloister) out.push({ left: 50, top: 50 });
  return out;
}

function fieldSlotAgainstObstacles(
  def: CarcassonneTileTypeDef,
  featureIndex: number,
  obstacles: readonly { left: number; top: number }[],
): { left: number; top: number } {
  const base = def.cloister ? cloisterFieldCorner(def) : contactFieldBase(def, featureIndex);
  return separateFromObstacles(base, obstacles, CARCASSONNE_MIN_SLOT_SEPARATION);
}

/** Unrotated (canonical) meeple anchor % within a tile. */
export function carcassonneFeatureSlotPosUnrotated(
  letter: CarcassonneTileLetter,
  kind: CarcassonneFeatureKind,
  featureIndex: number,
): { left: number; top: number } {
  const def = CARCASSONNE_TILE_BY_LETTER[letter];
  let pos: { left: number; top: number };

  if (kind === 'cloister') {
    pos = { left: 50, top: 50 };
  } else if (kind === 'city') {
    pos = citySlotUnrotated(def, featureIndex);
  } else if (kind === 'road') {
    pos = roadSlotUnrotated(def, featureIndex);
  } else {
    // field — may need separation from cities/roads/cloister/other fields
    const obstacles = [...nonFieldSlotsUnrotated(def)];
    for (let i = 0; i < featureIndex; i += 1) {
      obstacles.push(fieldSlotAgainstObstacles(def, i, obstacles));
    }
    pos = fieldSlotAgainstObstacles(def, featureIndex, obstacles);
  }

  return clampSlot(pos.left, pos.top);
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
  return clampSlot(rotated.left, rotated.top);
}

export interface CarcassonneTileSlotRef {
  kind: CarcassonneFeatureKind;
  featureIndex: number;
  left: number;
  top: number;
}

/** All meeple anchors on a tile type at a given logical rotation. */
export function carcassonneAllFeatureSlots(
  letter: CarcassonneTileLetter,
  rotation: CarcassonneRotation = 0,
): CarcassonneTileSlotRef[] {
  const def = CARCASSONNE_TILE_BY_LETTER[letter];
  const out: CarcassonneTileSlotRef[] = [];
  for (let i = 0; i < def.cities.length; i += 1) {
    const pos = carcassonneFeatureSlotPos(letter, 'city', i, rotation);
    out.push({ kind: 'city', featureIndex: i, ...pos });
  }
  for (let i = 0; i < def.roads.length; i += 1) {
    const pos = carcassonneFeatureSlotPos(letter, 'road', i, rotation);
    out.push({ kind: 'road', featureIndex: i, ...pos });
  }
  if (def.cloister) {
    const pos = carcassonneFeatureSlotPos(letter, 'cloister', 0, rotation);
    out.push({ kind: 'cloister', featureIndex: 0, ...pos });
  }
  for (let i = 0; i < def.fields.length; i += 1) {
    const pos = carcassonneFeatureSlotPos(letter, 'field', i, rotation);
    out.push({ kind: 'field', featureIndex: i, ...pos });
  }
  return out;
}
