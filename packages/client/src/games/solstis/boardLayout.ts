export type SolstisBoardLayout = {
  /** Land / rainbow tile width (rem). Height follows 763∶1140. */
  tileWidthRem: number;
  /** Keep near 0 so adjacent tiles (esp. split fire land-1-5 / land-1-6) abut. */
  tileGapRem: number;
  panoramaPadRem: number;
  spiritSizeRem: number;
  displayTileWidthRem: number;
};

export const DEFAULT_SOLSTIS_LAYOUT: SolstisBoardLayout = {
  tileWidthRem: 3.15,
  tileGapRem: 0,
  panoramaPadRem: 0.4,
  spiritSizeRem: 1.75,
  displayTileWidthRem: 3.0,
};
