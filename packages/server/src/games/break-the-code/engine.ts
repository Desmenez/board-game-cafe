import {
  BREAK_THE_CODE_ID,
  BREAK_THE_CODE_MAX_PLAYERS,
  BREAK_THE_CODE_MIN_PLAYERS,
  BREAK_THE_CODE_TITLE,
  BREAK_THE_CODE_TITLE_TH,
  GAME_THUMBNAIL_BY_ID,
  btcCoverPath,
  type BreakTheCodeAction,
  type BreakTheCodePlayerView,
  type BtcState,
  type GameDefinition,
  type GameResult,
  type Player,
} from 'shared';
import {
  applyBreakTheCodeAction,
  awaitingBreakTheCodePlayerIds,
  createBreakTheCodeState,
  toBreakTheCodePlayerView,
} from './rules.js';

const coverFallback = btcCoverPath()
  ? `https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/${btcCoverPath()}`
  : '';

export const breakTheCodeGame: GameDefinition<BtcState, BreakTheCodeAction> = {
  id: BREAK_THE_CODE_ID,
  name: BREAK_THE_CODE_TITLE,
  description: `${BREAK_THE_CODE_TITLE_TH} — ถามคำถามถอดรหัสกระเบื้องตัวเลข 2–4 คน`,
  minPlayers: BREAK_THE_CODE_MIN_PLAYERS,
  maxPlayers: BREAK_THE_CODE_MAX_PLAYERS,
  thumbnail: GAME_THUMBNAIL_BY_ID[BREAK_THE_CODE_ID] || coverFallback,

  setup(players: Player[]): BtcState {
    return createBreakTheCodeState(players);
  },

  onAction(state: BtcState, playerId: string, action: BreakTheCodeAction): BtcState {
    return applyBreakTheCodeAction(state, playerId, action);
  },

  getPlayerView(state: BtcState, playerId: string): BreakTheCodePlayerView {
    return toBreakTheCodePlayerView(state, playerId);
  },

  getAwaitingPlayerIds(state: BtcState): string[] {
    return awaitingBreakTheCodePlayerIds(state);
  },

  isGameOver(state: BtcState): GameResult | null {
    return state.phase === 'game_over' ? state.result : null;
  },
};

export { createBreakTheCodeState, createBreakTheCodeStateForTest } from './rules.js';
