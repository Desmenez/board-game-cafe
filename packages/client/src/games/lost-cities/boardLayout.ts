/** Tunable % / rem knobs for the Lost Cities layout lab. */
export type LostCitiesBoardLayout = {
  /** Vertical stack offset per expedition card (rem). */
  expeditionStackRem: number;
  /** Card width (rem). */
  cardWidthRem: number;
  /** Middle-row gap (rem). */
  middleGapRem: number;
};

export const DEFAULT_LOST_CITIES_LAYOUT: LostCitiesBoardLayout = {
  expeditionStackRem: 1.35,
  cardWidthRem: 3.2,
  middleGapRem: 0.4,
};
