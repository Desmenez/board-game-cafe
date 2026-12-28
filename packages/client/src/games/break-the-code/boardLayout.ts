export type BreakTheCodeBoardLayout = {
  /** Question card width as % of market row. */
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
  /** Player screen strip height (px). */
  screenHeight: number;
};

export const DEFAULT_BREAK_THE_CODE_LAYOUT: BreakTheCodeBoardLayout = {
  questionCardWidth: 18,
  questionTextHeightPct: 48,
  questionTextPad: 7,
  questionTextMaxWidthPct: 78,
  questionFontVw: 1.15,
  tileWidth: 11,
  questionGap: 10,
  tileGap: 6,
  notepadCell: 36,
  screenHeight: 72,
};
