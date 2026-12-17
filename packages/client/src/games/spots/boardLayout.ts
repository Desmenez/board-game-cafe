export type PercentPos = { left: number; top: number };

/**
 * Percent overlays for a player yard board (treats / buried dice wells).
 * Tune at /dev/spots-layout.
 */
export interface SpotsBoardLayout {
  yardOrigin: PercentPos;
  yardWidth: number;
  treatSlot: PercentPos;
  treatSize: number;
  dieSlotOrigin: PercentPos;
  dieSlotPitch: number;
  dieSize: number;
  dogRowTop: number;
  dogWidth: number;
  dogGap: number;
}

export const DEFAULT_SPOTS_LAYOUT: SpotsBoardLayout = {
  yardOrigin: { left: 50, top: 78 },
  yardWidth: 42,
  treatSlot: { left: 18, top: 78 },
  treatSize: 6,
  dieSlotOrigin: { left: 38, top: 78 },
  dieSlotPitch: 7,
  dieSize: 5.5,
  dogRowTop: 28,
  dogWidth: 14,
  dogGap: 2.5,
};
