export type PercentPos = { left: number; top: number };

/**
 * Percent anchors for the military track, progress wells, and age structure.
 * Tune at /dev/7-wonders-duel-layout.
 */
export interface SevenWondersDuelBoardLayout {
  structureOrigin: PercentPos;
  structureCardWidth: number;
  structureRowGap: number;
  structureColGap: number;
  militaryTrack: {
    origin: PercentPos;
    length: number;
    tokenSize: number;
  };
  progressWells: PercentPos[];
  lootTokenSize: number;
}

export const DEFAULT_SWD_LAYOUT: SevenWondersDuelBoardLayout = {
  structureOrigin: { left: 50, top: 42 },
  structureCardWidth: 7.2,
  structureRowGap: 9.5,
  structureColGap: 4.2,
  militaryTrack: {
    origin: { left: 50, top: 8 },
    length: 70,
    tokenSize: 3.2,
  },
  progressWells: [
    { left: 18, top: 18 },
    { left: 28, top: 18 },
    { left: 38, top: 18 },
    { left: 48, top: 18 },
    { left: 58, top: 18 },
  ],
  lootTokenSize: 2.8,
};

/** Conflict pawn left% from my-side perspective (-9..9 → 0..100 along track). */
export function swdConflictLeft(
  layout: SevenWondersDuelBoardLayout,
  conflictFromMySide: number,
): number {
  const t = (conflictFromMySide + 9) / 18;
  const half = layout.militaryTrack.length / 2;
  return layout.militaryTrack.origin.left - half + t * layout.militaryTrack.length;
}
