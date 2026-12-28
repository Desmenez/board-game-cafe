import {
  GAME_THUMBNAIL_BY_ID,
  SPLENDOR_DUEL_ID,
  SPLENDOR_DUEL_MAX_PLAYERS,
  SPLENDOR_DUEL_MIN_PLAYERS,
  SPLENDOR_DUEL_TITLE,
  SPLENDOR_DUEL_TITLE_TH,
  sdCoverUrl,
  type GameDefinition,
  type GameResult,
  type Player,
  type SplendorDuelAction,
  type SplendorDuelPlayerView,
  type SplendorDuelState,
} from 'shared';
import {
  applySplendorDuelAction,
  awaitingSplendorDuelPlayerIds,
  createSplendorDuelState,
} from './rules.js';
import { toSplendorDuelPlayerView } from './view.js';

const coverFallback =
  sdCoverUrl() ||
  'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/board-game-cafe/splendor-duel/cover';

export const splendorDuelGame: GameDefinition<SplendorDuelState, SplendorDuelAction> = {
  id: SPLENDOR_DUEL_ID,
  name: SPLENDOR_DUEL_TITLE,
  description: `${SPLENDOR_DUEL_TITLE_TH} — ประลองอัญมณี 2 คน เก็บแต้ม มงกุฎ หรือสีเดียวกัน`,
  minPlayers: SPLENDOR_DUEL_MIN_PLAYERS,
  maxPlayers: SPLENDOR_DUEL_MAX_PLAYERS,
  thumbnail: GAME_THUMBNAIL_BY_ID[SPLENDOR_DUEL_ID] || coverFallback,

  setup(players: Player[]): SplendorDuelState {
    return createSplendorDuelState(players);
  },

  onAction(
    state: SplendorDuelState,
    playerId: string,
    action: SplendorDuelAction,
  ): SplendorDuelState {
    return applySplendorDuelAction(state, playerId, action);
  },

  getPlayerView(state: SplendorDuelState, playerId: string): SplendorDuelPlayerView {
    return toSplendorDuelPlayerView(state, playerId);
  },

  getAwaitingPlayerIds(state: SplendorDuelState): string[] {
    return awaitingSplendorDuelPlayerIds(state);
  },

  isGameOver(state: SplendorDuelState): GameResult | null {
    return state.phase === 'game_over' ? state.result : null;
  },
};

export {
  createSplendorDuelState,
  createSplendorDuelStateForTest,
  applySplendorDuelAction,
  grantPrivilege,
  sdCanMandatory,
} from './rules.js';

export { toSplendorDuelPlayerView, assertSdViewNoLeak } from './view.js';
