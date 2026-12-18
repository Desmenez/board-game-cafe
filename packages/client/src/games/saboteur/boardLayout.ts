/**
 * Mine grid layout — tune at /dev/saboteur-layout and paste Copy JSON here.
 */
export interface SaboteurBoardLayout {
  cellWidthPx: number;
  cellHeightPx: number;
  gapPx: number;
  minScale: number;
  maxScale: number;
}

export const DEFAULT_SABOTEUR_LAYOUT: SaboteurBoardLayout = {
  cellWidthPx: 72,
  cellHeightPx: 100,
  gapPx: 4,
  minScale: 0.45,
  maxScale: 1.4,
};

export const MOBILE_SABOTEUR_LAYOUT: SaboteurBoardLayout = {
  ...DEFAULT_SABOTEUR_LAYOUT,
  cellWidthPx: 56,
  cellHeightPx: 78,
  gapPx: 3,
};
