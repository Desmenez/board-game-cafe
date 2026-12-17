/**
 * Through the Desert hex overlay — tune against printed board art at
 * `/dev/through-the-desert-layout`. Defaults render a pure SVG/CSS grid
 * with no board image until hex size / origin are calibrated.
 */
export type TtdHexOrientation = 'pointy' | 'flat';

export type TtdBoardTheme = 'none' | 'day' | 'night';

export interface ThroughTheDesertBoardLayout {
  /** Flat-to-flat hex size as % of the board box width. */
  hexSize: number;
  /** Axial (0,0) center X as % of board box width. */
  originX: number;
  /** Axial (0,0) center Y as % of board box height. */
  originY: number;
  orientation: TtdHexOrientation;
  /** Extra column shift in hex units (aligns printed grid). */
  colOffset: number;
  /** Extra row shift in hex units. */
  rowOffset: number;
  /**
   * When false (default), ignore board art and draw the procedural desert.
   * Flip on in the layout lab once image size + hex metrics arrive.
   */
  showBoardImage: boolean;
  boardTheme: TtdBoardTheme;
  /** Camel / leader token size as % of hexSize. */
  camelSize: number;
  /** Oasis palm size as % of hexSize. */
  oasisSize: number;
  /** Water-hole token size as % of hexSize. */
  waterSize: number;
}

export const DEFAULT_THROUGH_THE_DESERT_LAYOUT: ThroughTheDesertBoardLayout = {
  hexSize: 5.2,
  originX: 50,
  originY: 50,
  orientation: 'pointy',
  colOffset: 0,
  rowOffset: 0,
  showBoardImage: false,
  boardTheme: 'none',
  camelSize: 72,
  oasisSize: 70,
  waterSize: 42,
};

export type TtdLayoutPoint = { left: number; top: number };

/**
 * Center of an axial hex as % of the board box.
 * Pointy-top: width = size, height = size * √3/2 * 2 / (√3/2 wait) —
 * Using size as the horizontal width (flat-to-flat for flat-top, or vertex width for pointy).
 *
 * Pointy-top (redblobgames):
 *   x = size * √3 * (q + r/2)
 *   y = size * 3/2 * r
 * where size is the hex outer radius (center → vertex).
 *
 * We treat `hexSize` as that radius, expressed as % of board width for x,
 * and scaled by board aspect for y via the same % units (square % box assumed
 * for lab; board CSS keeps aspect).
 */
export function ttdHexCenter(
  layout: ThroughTheDesertBoardLayout,
  q: number,
  r: number,
): TtdLayoutPoint {
  const q2 = q + layout.colOffset;
  const r2 = r + layout.rowOffset;
  const size = layout.hexSize;
  if (layout.orientation === 'pointy') {
    const x = size * Math.sqrt(3) * (q2 + r2 / 2);
    const y = size * (3 / 2) * r2;
    return { left: layout.originX + x, top: layout.originY + y };
  }
  const x = size * (3 / 2) * q2;
  const y = size * Math.sqrt(3) * (r2 + q2 / 2);
  return { left: layout.originX + x, top: layout.originY + y };
}
