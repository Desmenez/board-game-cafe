import type { GameResult } from '../../platform/game.js';
import type { BtcColumn, BtcTile, BtcTileColor, BtcTileValue } from './catalog.js';

export type BtcPhase = 'playing' | 'final_chance' | 'game_over';

/** 3–4 player guess outcome; null = has not guessed yet. */
export type BtcGuessStatus = 'correct' | 'incorrect' | null;

export interface BtcSeat {
  id: string;
  name: string;
  /** Sorted ascending. Hidden from others via getPlayerView. */
  tiles: BtcTile[];
  /** 3–4p only. */
  guessStatus: BtcGuessStatus;
}

export interface BtcAnswerEntry {
  playerId: string;
  playerName: string;
  answer: string;
}

export interface BtcHistoryEntry {
  id: number;
  askerId: string;
  askerName: string;
  questionId: number;
  choice?: number;
  answers: BtcAnswerEntry[];
}

export interface BtcGuessHistoryEntry {
  id: number;
  playerId: string;
  playerName: string;
  correct: boolean;
  /**
   * 2p: announced aloud — included.
   * 3–4p wrong/correct: omitted from public view (guesser saw center privately).
   */
  tiles?: BtcTile[];
}

export interface BtcMotionMove {
  kind: 'ask' | 'guess_correct' | 'guess_wrong' | 'deal' | 'reveal' | 'decline';
  playerId?: string;
  questionId?: number;
}

export interface BtcMotionEvent {
  seq: number;
  moves: BtcMotionMove[];
  message: string;
}

export interface BtcState {
  phase: BtcPhase;
  playerCount: 2 | 3 | 4;
  tilesPerPlayer: 4 | 5;
  /**
   * Unique per dealt game (new on restart). Clients scope private notepad
   * storage to this id so notes do not leak across matches.
   */
  dealId: string;
  playerOrder: string[];
  firstPlayerId: string;
  currentPlayerId: string | null;
  seats: Record<string, BtcSeat>;
  /** 3–4p central tiles (sorted). Hidden until guesser / game over. */
  centerTiles: BtcTile[];
  /** 2p unused tiles (sorted). Hidden until game over. */
  unusedTiles: BtcTile[];
  /** Remaining draw pile (order secret). */
  questionDrawPile: number[];
  /** Face-up market (up to 6). */
  faceUpQuestions: number[];
  history: BtcHistoryEntry[];
  guessHistory: BtcGuessHistoryEntry[];
  nextHistoryId: number;
  /** 3–4p: true after the first correct guess until the equal-turns round ends. */
  finalRound: boolean;
  /**
   * After first correct guess in 3–4p: players who still owe a turn this round
   * (in order, not including the current player once their turn has started).
   */
  finalRoundRemainingIds: string[];
  /** 2p: second player id who may take a final guess after first player scored. */
  finalChancePlayerId: string | null;
  lastEvent: string;
  motion: BtcMotionEvent | null;
  motionSeq: number;
  result: GameResult | null;
  /** Set at game over — all hands + center for reveal UI. */
  revealedTiles: Record<string, BtcTile[]> | null;
  revealedCenter: BtcTile[] | null;
}

export type BreakTheCodeAction =
  | { type: 'ask_question'; questionId: number; choice?: number }
  | { type: 'submit_guess'; tiles: Array<{ value: BtcTileValue; color: BtcTileColor }> }
  | { type: 'decline_final_chance' };

export interface BtcPublicSeat {
  id: string;
  name: string;
  tileCount: number;
  guessStatus: BtcGuessStatus;
  /** Whether this seat still takes turns. */
  takingTurns: boolean;
}

export interface BreakTheCodePlayerView {
  phase: BtcPhase;
  playerCount: 2 | 3 | 4;
  tilesPerPlayer: 4 | 5;
  /** Same as state.dealId — scopes client notepad localStorage. */
  dealId: string;
  columns: readonly BtcColumn[];
  playerOrder: string[];
  firstPlayerId: string;
  currentPlayerId: string | null;
  seats: BtcPublicSeat[];
  faceUpQuestions: number[];
  drawPileCount: number;
  history: BtcHistoryEntry[];
  guessHistory: BtcGuessHistoryEntry[];
  finalRound: boolean;
  finalChancePlayerId: string | null;
  lastEvent: string;
  motion: BtcMotionEvent | null;
  result: GameResult | null;
  myPlayerId: string;
  myTiles: BtcTile[];
  /**
   * Center tiles only if this player has already guessed (3–4p) or game over.
   * Spectators / others get null.
   */
  centerTiles: BtcTile[] | null;
  /** Game-over reveal of every seat (and unused in 2p via unusedTiles). */
  revealedTiles: Record<string, BtcTile[]> | null;
  revealedCenter: BtcTile[] | null;
  unusedTiles: BtcTile[] | null;
  awaitingPlayerIds: string[];
  canAct: boolean;
  canAsk: boolean;
  canGuess: boolean;
  canDeclineFinalChance: boolean;
}
