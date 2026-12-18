/** Tunable knobs for the 13 Clues table (layout lab: /dev/13-clues-layout). */
export type ThirteenCluesBoardLayout = {
  /** Card width in rem for mysteries / screen cards. */
  cardWidthRem: number;
  /** Gap between cards in a mystery row (rem). */
  cardGapRem: number;
  /** Gap between the two screen cards (rem). */
  screenGapRem: number;
  /** Informant card width in rem. */
  informantWidthRem: number;
  /** Minimum width of an opponent column in rem. */
  seatMinWidthRem: number;
};

export const DEFAULT_THIRTEEN_CLUES_LAYOUT: ThirteenCluesBoardLayout = {
  cardWidthRem: 4.6,
  cardGapRem: 0.45,
  screenGapRem: 0.9,
  informantWidthRem: 3.6,
  seatMinWidthRem: 17,
};

export const MOBILE_THIRTEEN_CLUES_LAYOUT: ThirteenCluesBoardLayout = {
  cardWidthRem: 3.6,
  cardGapRem: 0.35,
  screenGapRem: 0.6,
  informantWidthRem: 2.9,
  seatMinWidthRem: 14,
};
