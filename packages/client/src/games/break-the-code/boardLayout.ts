export type BreakTheCodeBoardLayout = {
  /** Question card width hint (lab / Copy JSON). Grid cells own layout width. */
  questionCardWidth: number;
  /**
   * How tall the HTML text zone is (% of card height).
   * Gear divider starts ~75% down the blank front — keep this below that.
   */
  questionTextHeightPct: number;
  /** Horizontal / top padding for question text (% of card). */
  questionTextPad: number;
  /** Max width of question text block (% of card). */
  questionTextMaxWidthPct: number;
  /** Font size via container-query inline size (cqi). */
  questionFontCqi: number;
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
  /** Vertical center of desktop overlay tiles (% of screen) — below printed letters. */
  tileSlotTopPct: number;
  /** Desktop overlay tile width (% of screen box width). */
  tileSlotWidthPct: number;
  /** Desktop overlay tile height (% of screen box height). */
  tileSlotHeightPct: number;
  /** Printed letter badge top (% of screen) — kept clear of overlay tiles. */
  letterLabelTopPct: number;
};

export const DEFAULT_BREAK_THE_CODE_LAYOUT: BreakTheCodeBoardLayout = {
  questionCardWidth: 28,
  questionTextHeightPct: 68,
  questionTextPad: 4,
  questionTextMaxWidthPct: 92,
  questionFontCqi: 5.2,
  tileWidth: 11,
  questionGap: 12,
  tileGap: 8,
  notepadCell: 36,
  tileSlotCenters5: [34.0, 40.5, 47.0, 53.5, 60.0],
  tileSlotCenters4: [34.0, 40.5, 47.0, 53.5],
  // Letters sit mid-column (~50%); seat tiles lower so printed a–e stay clear.
  tileSlotTopPct: 80,
  tileSlotWidthPct: 5.2,
  tileSlotHeightPct: 24,
  letterLabelTopPct: 40,
};
