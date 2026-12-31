export type SolstisBoardLayout = {
  /** Land / rainbow tile width (rem). Empty and filled cells share this for column alignment. */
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
  /** Draw / rainbow pile card width (rem). ~100px so 3 fit on a 390px phone. */
  pileWidthRem: number;
};

/** Mobile-first defaults — uniform panorama grid; tiles stay readable when filled. */
export const DEFAULT_SOLSTIS_LAYOUT: SolstisBoardLayout = {
  tileWidthRem: 3.75,
  tileGapRem: 0,
  panoramaPadRem: 0.35,
  spiritSizeRem: 2.35,
  displayTileWidthRem: 11,
  pileWidthRem: 6.1,
};
