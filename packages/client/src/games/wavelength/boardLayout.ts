export type PercentPos = { left: number; top: number };
export type PercentBox = PercentPos & { width: number; height: number };

/**
 * Percent-based anchors for the Wavelength device (dial, card slot, score track).
 * Tune at /dev/wavelength-layout.
 */
export interface WavelengthBoardLayout {
  dialOrigin: PercentPos;
  /** Radius of the continuum wheel (% of board width). */
  dialRadius: number;
  /** Needle length (% of board height). */
  needleSize: number;
  cardSlot: PercentBox;
  scoreTrack: PercentBox;
}

/** The half dial fills the board; the card sits in its base and the track under it. */
export const DEFAULT_WAVELENGTH_LAYOUT: WavelengthBoardLayout = {
  dialOrigin: { left: 50, top: 63.5 },
  dialRadius: 46,
  needleSize: 43,
  cardSlot: { left: 50, top: 76.4, width: 80, height: 15 },
  scoreTrack: { left: 50, top: 93.4, width: 80, height: 11.6 },
};
