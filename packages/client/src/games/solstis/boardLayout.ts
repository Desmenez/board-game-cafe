export type SolstisBoardLayout = {
  /** Filled land / rainbow tile width (rem). Height follows 763∶1140. */
  tileWidthRem: number;
  /** Empty panorama placeholder width (rem) — keeps empty boards short. */
  emptyTileWidthRem: number;
  /** Keep near 0 so adjacent tiles (esp. split fire land-1-5 / land-1-6) abut. */
  tileGapRem: number;
  panoramaPadRem: number;
  spiritSizeRem: number;
  /**
   * Preferred max width for a display-row tile (rem).
   * The display row uses a responsive grid that fills available width;
   * this caps tile size on wide screens (~120–150px).
   */
  displayTileWidthRem: number;
  /** Draw / rainbow pile card width (rem). ~100px so 3 fit on a 390px phone. */
  pileWidthRem: number;
};

/** Mobile-first defaults — tiles/piles large enough to read art, icons, and numbers. */
export const DEFAULT_SOLSTIS_LAYOUT: SolstisBoardLayout = {
  tileWidthRem: 4.25,
  emptyTileWidthRem: 1.55,
  tileGapRem: 0,
  panoramaPadRem: 0.35,
  spiritSizeRem: 2.4,
  displayTileWidthRem: 11,
  pileWidthRem: 6.1,
};
