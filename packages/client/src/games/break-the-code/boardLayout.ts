export type BreakTheCodeBoardLayout = {
  /** Question card width as % of market row (desktop). */
  questionCardWidth: number;
  /** How tall the HTML text zone is (% of card height) — upper half above gear. */
  questionTextHeightPct: number;
  /** Horizontal / top padding for question text (% of card). */
  questionTextPad: number;
  /** Max width of question text block (% of card). */
  questionTextMaxWidthPct: number;
  /** Font size hint via vw for responsive Thai text. */
  questionFontVw: number;
  /** Cipher tile width hint (%). */
  tileWidth: number;
  /** Gap between face-up questions (px). */
  questionGap: number;
  /** Center / opponent tile strip gap. */
  tileGap: number;
  /** Notepad grid cell size. */
  notepadCell: number;
  /**
   * Horizontal centers (%) of printed a–e wells on screens/screen.webp (1812×444).
   * Measured from green column midpoints.
   */
  tileSlotCenters5: readonly [number, number, number, number, number];
  /** a–d wells when the seat has four tiles. */
  tileSlotCenters4: readonly [number, number, number, number];
  /** Vertical center of tile overlays (% of screen box). */
  tileSlotTopPct: number;
  /** Tile overlay width (% of screen box width). */
  tileSlotWidthPct: number;
  /** Tile overlay height (% of screen box height). */
  tileSlotHeightPct: number;
};

export const DEFAULT_BREAK_THE_CODE_LAYOUT: BreakTheCodeBoardLayout = {
  questionCardWidth: 24,
  questionTextHeightPct: 56,
  questionTextPad: 4.5,
  questionTextMaxWidthPct: 90,
  questionFontVw: 1.45,
  tileWidth: 11,
  questionGap: 10,
  tileGap: 6,
  notepadCell: 36,
  // Tuned so overlays sit on printed a–e wells (screen.webp 1812×444).
  tileSlotCenters5: [34.0, 40.5, 47.0, 53.5, 60.0],
  tileSlotCenters4: [34.0, 40.5, 47.0, 53.5],
  tileSlotTopPct: 50,
  tileSlotWidthPct: 5.6,
  tileSlotHeightPct: 38,
};
