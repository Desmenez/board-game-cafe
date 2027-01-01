/**
 * Percent overlays for the city board (districts + ranking strip).
 * Tune via /dev/dracula-vs-van-helsing-layout → Copy JSON.
 */
export type DvhPct = { left: number; top: number };

export interface DvhBoardLayout {
  /** Card width as % of board width. */
  cardWidthPct: number;
  /** Token diameter as % of board width. */
  tokenSizePct: number;
  /** Color token size on ranking strip. */
  colorTokenSizePct: number;
  /** Centers of the 5 district columns (for token clusters). */
  districtCenters: [DvhPct, DvhPct, DvhPct, DvhPct, DvhPct];
  /** Opponent card slot centers (district 1–5). */
  opponentCardSlots: [DvhPct, DvhPct, DvhPct, DvhPct, DvhPct];
  /** Own card slot centers on the board (ghost / resolution). */
  ownCardSlots: [DvhPct, DvhPct, DvhPct, DvhPct, DvhPct];
  /** Color ranking strip anchors: trump, high, mid, low. */
  rankingSlots: [DvhPct, DvhPct, DvhPct, DvhPct];
  /** HP cluster anchor. */
  hpAnchor: DvhPct;
  /** Round label anchor (text «รอบ n/5» — no boat asset). */
  roundAnchor: DvhPct;
}

export const DEFAULT_DVH_LAYOUT: DvhBoardLayout = {
  cardWidthPct: 14,
  tokenSizePct: 4.5,
  colorTokenSizePct: 6,
  districtCenters: [
    { left: 10, top: 48 },
    { left: 30, top: 48 },
    { left: 50, top: 48 },
    { left: 70, top: 48 },
    { left: 90, top: 48 },
  ],
  opponentCardSlots: [
    { left: 10, top: 22 },
    { left: 30, top: 22 },
    { left: 50, top: 22 },
    { left: 70, top: 22 },
    { left: 90, top: 22 },
  ],
  ownCardSlots: [
    { left: 10, top: 72 },
    { left: 30, top: 72 },
    { left: 50, top: 72 },
    { left: 70, top: 72 },
    { left: 90, top: 72 },
  ],
  rankingSlots: [
    { left: 18, top: 8 },
    { left: 38, top: 8 },
    { left: 58, top: 8 },
    { left: 78, top: 8 },
  ],
  hpAnchor: { left: 92, top: 8 },
  roundAnchor: { left: 8, top: 8 },
};
