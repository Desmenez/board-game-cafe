import {
  GAME_THUMBNAIL_BY_ID,
  GOODCRITTERS_COVER_URL,
  GOODCRITTERS_MAX_PLAYERS,
  GOODCRITTERS_MIN_PLAYERS,
  type GameDefinition,
  type GoodCrittersAction,
  type GoodCrittersPlayerView,
  type GoodCrittersState,
  type Player,
} from 'shared';
import { applyAction, createInitialState, getAwaitingPlayerIds } from './rules.js';
import { toPlayerView } from './view.js';

export const goodCrittersGame: GameDefinition<GoodCrittersState, GoodCrittersAction> = {
  id: 'goodcritters',
  name: 'GoodCritters',
  description: 'แก๊งสัตว์เลี้ยงแบ่งของกลาง — ขู่ โหวต Skim Rob Guard ก่อน The Fuzz! มาถึง (4–8 คน)',
  minPlayers: GOODCRITTERS_MIN_PLAYERS,
  maxPlayers: GOODCRITTERS_MAX_PLAYERS,
  thumbnail: GAME_THUMBNAIL_BY_ID.goodcritters ?? GOODCRITTERS_COVER_URL,

  setup(players: Player[], options?: unknown): GoodCrittersState {
    return createInitialState(players, options);
  },

  onAction(
    state: GoodCrittersState,
    playerId: string,
    action: GoodCrittersAction,
  ): GoodCrittersState {
    return applyAction(state, playerId, action);
  },

  getPlayerView(state: GoodCrittersState, playerId: string): GoodCrittersPlayerView {
    return toPlayerView(state, playerId);
  },

  getAwaitingPlayerIds(state: GoodCrittersState): string[] {
    return getAwaitingPlayerIds(state);
  },

  isGameOver(state: GoodCrittersState) {
    return state.phase === 'game_over' ? state.result : null;
  },
};
