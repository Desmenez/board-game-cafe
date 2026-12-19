/**
 * Through the Desert hex overlay — tune against printed board art at
 * `/dev/through-the-desert-layout`. Defaults match the Allplay 2024 mountain
 * side (board-day) grid fit.
 */

import { TTD_BOARD_DAY, TTD_BOARD_NIGHT, type TtdBoardMetrics, type TtdOffsetParity } from 'shared';
import type { TtdBoardSide } from 'shared';

export type TtdHexOrientation = 'flat';

export type TtdBoardTheme = 'day' | 'night';

export interface ThroughTheDesertBoardLayout {
  /** Image pixel width of the printed board art. */
  imageWidth: number;
  /** Image pixel height of the printed board art. */
  imageHeight: number;
  columnSpacing: number;
  rowSpacing: number;
  latticeOriginX: number;
  latticeOriginY: number;
  shiftedParity: TtdOffsetParity;
  /** Printed hex width (point-to-point) in image pixels. */
  hexWidth: number;
  /** Printed hex height (flat-to-flat) in image pixels. */
  hexHeight: number;
  orientation: TtdHexOrientation;
  /**
   * When false, ignore board art and draw a flat desert fill.
   * Defaults on — printed art is the play surface.
   */
  showBoardImage: boolean;
  boardTheme: TtdBoardTheme;
  /** Camel / leader token size as % of hexWidth. */
  camelSize: number;
  /** Oasis palm size as % of hexWidth. */
  oasisSize: number;
  /** Water-hole hex tile size as % of the board hex. 100 fills the cell. */
  waterSize: number;
}

function fromMetrics(metrics: TtdBoardMetrics, theme: TtdBoardTheme): ThroughTheDesertBoardLayout {
  return {
    imageWidth: metrics.imageWidth,
    imageHeight: metrics.imageHeight,
    columnSpacing: metrics.columnSpacing,
    rowSpacing: metrics.rowSpacing,
    latticeOriginX: metrics.latticeOriginX,
    latticeOriginY: metrics.latticeOriginY,
    shiftedParity: metrics.shiftedParity,
    hexWidth: metrics.hexWidth,
    hexHeight: metrics.hexHeight,
    orientation: 'flat',
    showBoardImage: true,
    boardTheme: theme,
    camelSize: 88,
    oasisSize: 84,
    waterSize: 100,
  };
}

export const DEFAULT_THROUGH_THE_DESERT_LAYOUT: ThroughTheDesertBoardLayout = fromMetrics(
  TTD_BOARD_DAY,
  'day',
);

export const NIGHT_THROUGH_THE_DESERT_LAYOUT: ThroughTheDesertBoardLayout = fromMetrics(
  TTD_BOARD_NIGHT,
  'night',
);

export function layoutForBoardSide(side: TtdBoardSide): ThroughTheDesertBoardLayout {
  return side === 'night'
    ? structuredClone(NIGHT_THROUGH_THE_DESERT_LAYOUT)
    : structuredClone(DEFAULT_THROUGH_THE_DESERT_LAYOUT);
}

export type TtdLayoutPoint = { left: number; top: number };

/** Centre of an offset hex as % of the board image box. */
export function ttdHexCenter(
  layout: ThroughTheDesertBoardLayout,
  col: number,
  row: number,
): TtdLayoutPoint {
  const colIsShifted = layout.shiftedParity === 'even' ? (col & 1) === 0 : (col & 1) === 1;
  const originIsShifted = layout.shiftedParity === 'even';
  const x = layout.latticeOriginX + col * layout.columnSpacing;
  const y =
    layout.latticeOriginY +
    row * layout.rowSpacing +
    (colIsShifted ? layout.rowSpacing / 2 : 0) -
    (originIsShifted ? layout.rowSpacing / 2 : 0);
  return {
    left: (x / layout.imageWidth) * 100,
    top: (y / layout.imageHeight) * 100,
  };
}

export function ttdHexWidthPct(layout: ThroughTheDesertBoardLayout): number {
  return (layout.hexWidth / layout.imageWidth) * 100;
}

export function ttdHexHeightPct(layout: ThroughTheDesertBoardLayout): number {
  return (layout.hexHeight / layout.imageHeight) * 100;
}
