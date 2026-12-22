import {
  coordKey,
  dominoCellsAt,
  type KingdominoLegalPlacement,
  type KingdominoOrientation,
} from 'shared';

const ORIENTATIONS: KingdominoOrientation[] = [0, 90, 180, 270];

export type KingdominoPivotHalf = 'left' | 'right';

export type KingdominoPreview = {
  /** Left-half anchor sent to the server. */
  x: number;
  y: number;
  orientation: KingdominoOrientation;
  pivotX: number;
  pivotY: number;
  pivotHalf: KingdominoPivotHalf;
};

export function samePlacement(
  a: { x: number; y: number; orientation: KingdominoOrientation } | null | undefined,
  b: { x: number; y: number; orientation: KingdominoOrientation } | null | undefined,
): boolean {
  return Boolean(a && b && a.x === b.x && a.y === b.y && a.orientation === b.orientation);
}

export function placementCovers(
  p: { x: number; y: number; orientation: KingdominoOrientation },
  x: number,
  y: number,
): boolean {
  const [a, b] = dominoCellsAt(p.x, p.y, p.orientation);
  return (a.x === x && a.y === y) || (b.x === x && b.y === y);
}

function offsetFor(orientation: KingdominoOrientation): { dx: number; dy: number } {
  switch (orientation) {
    case 0:
      return { dx: 1, dy: 0 };
    case 90:
      return { dx: 0, dy: 1 };
    case 180:
      return { dx: -1, dy: 0 };
    case 270:
      return { dx: 0, dy: -1 };
  }
}

export function previewFromPivot(
  pivotX: number,
  pivotY: number,
  orientation: KingdominoOrientation,
  pivotHalf: KingdominoPivotHalf,
): KingdominoPreview {
  const { dx, dy } = offsetFor(orientation);
  const x = pivotHalf === 'left' ? pivotX : pivotX - dx;
  const y = pivotHalf === 'left' ? pivotY : pivotY - dy;
  return { x, y, orientation, pivotX, pivotY, pivotHalf };
}

export function previewFromLegal(p: KingdominoLegalPlacement): KingdominoPreview {
  return previewFromPivot(p.x, p.y, p.orientation, 'left');
}

export function halfAt(
  preview: KingdominoPreview,
  x: number,
  y: number,
): KingdominoPivotHalf | null {
  const [left, right] = dominoCellsAt(preview.x, preview.y, preview.orientation);
  if (left.x === x && left.y === y) return 'left';
  if (right.x === x && right.y === y) return 'right';
  return null;
}

/** Drop the left half on the pressed cell and keep the current facing. */
export function placePreviewAt(
  current: KingdominoPreview | null,
  x: number,
  y: number,
): KingdominoPreview {
  return previewFromPivot(x, y, current?.orientation ?? 0, 'left');
}

/** Spin 90° around the pressed cell; that cell stays put even if the other half lands illegally. */
export function rotatePreviewAt(
  current: KingdominoPreview,
  pivotX = current.pivotX,
  pivotY = current.pivotY,
): KingdominoPreview {
  const pivotHalf = halfAt(current, pivotX, pivotY) ?? current.pivotHalf;
  const idx = ORIENTATIONS.indexOf(current.orientation);
  const orientation = ORIENTATIONS[(idx + 1) % ORIENTATIONS.length]!;
  return previewFromPivot(pivotX, pivotY, orientation, pivotHalf);
}

export function dragPreviewTo(
  current: KingdominoPreview,
  x: number,
  y: number,
  grabbedHalf: KingdominoPivotHalf,
): KingdominoPreview {
  return previewFromPivot(x, y, current.orientation, grabbedHalf);
}

export function nudgePreview(
  current: KingdominoPreview,
  dx: number,
  dy: number,
): KingdominoPreview {
  return previewFromPivot(
    current.pivotX + dx,
    current.pivotY + dy,
    current.orientation,
    current.pivotHalf,
  );
}

export function defaultLegalPlacement(legal: KingdominoLegalPlacement[]): KingdominoPreview | null {
  if (legal.length === 0) return null;
  const ranked = [...legal].sort((a, b) => {
    const da = a.x * a.x + a.y * a.y;
    const db = b.x * b.x + b.y * b.y;
    if (da !== db) return da - db;
    if (a.orientation !== b.orientation) return a.orientation - b.orientation;
    if (a.x !== b.x) return a.x - b.x;
    return a.y - b.y;
  });
  return previewFromLegal(ranked[0]!);
}

export function isLegalPreview(
  preview: KingdominoPreview | null,
  legal: KingdominoLegalPlacement[],
): preview is KingdominoPreview {
  return Boolean(preview && legal.some((p) => samePlacement(p, preview)));
}

export function previewCoordKeys(preview: KingdominoPreview): [string, string] {
  const [a, b] = dominoCellsAt(preview.x, preview.y, preview.orientation);
  return [coordKey(a.x, a.y), coordKey(b.x, b.y)];
}
