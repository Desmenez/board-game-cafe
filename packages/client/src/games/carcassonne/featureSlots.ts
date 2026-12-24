import type { CarcassonneFeatureKind, CarcassonneRotation, CarcassonneTileLetter } from 'shared';
import { carcassonneFeatureSlotPos } from 'shared';

/** Anchor % within a tile cell (0–100) for meeple slots — follows logical tile rotation. */
export function featureSlotPos(
  letter: CarcassonneTileLetter,
  kind: CarcassonneFeatureKind,
  featureIndex: number,
  rotation: CarcassonneRotation,
): { left: number; top: number } {
  return carcassonneFeatureSlotPos(letter, kind, featureIndex, rotation);
}
