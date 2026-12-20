/** Tunable knobs for the Up or Down? display ring (layout lab). */
export type UpOrDownBoardLayout = {
  /** Circle radius as % of the square ring box. */
  ringRadiusPct: number;
  /** Card width in rem. */
  cardWidthRem: number;
  /** Gap between center draw piles (rem). */
  pileGapRem: number;
  /** Kept for the layout lab. 1 = circle. */
  ovalRatio: number;
};

export const DEFAULT_UP_OR_DOWN_LAYOUT: UpOrDownBoardLayout = {
  ringRadiusPct: 38,
  cardWidthRem: 5.15,
  pileGapRem: 0.9,
  ovalRatio: 1,
};

/** Compact ring for narrow portrait so 6–7 display cards clear the stacked piles. */
export const MOBILE_UP_OR_DOWN_LAYOUT: UpOrDownBoardLayout = {
  ringRadiusPct: 38,
  cardWidthRem: 3.2,
  pileGapRem: 0.85,
  ovalRatio: 1,
};
