export type SolstisBoardLayout = {
  /** Land / rainbow tile width (rem). Height follows 763∶1140. */
  tileWidthRem: number;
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
  /** Draw / rainbow pile card width (rem). */
  pileWidthRem: number;
};

/** Mobile-first defaults — tiles/piles large enough to read art, icons, and numbers. */
export const DEFAULT_SOLSTIS_LAYOUT: SolstisBoardLayout = {
  tileWidthRem: 4.5,
  tileGapRem: 0,
  panoramaPadRem: 0.5,
  spiritSizeRem: 2.6,
  displayTileWidthRem: 11,
  pileWidthRem: 6.75,
};
