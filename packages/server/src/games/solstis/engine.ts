import {
  SOLSTIS_ID,
  SOLSTIS_MAX_PLAYERS,
  SOLSTIS_MIN_PLAYERS,
  SOLSTIS_TITLE,
  GAME_THUMBNAIL_BY_ID,
  solstisCoverUrl,
  type GameDefinition,
  type GameResult,
  type Player,
  type SolstisAction,
  type SolstisPlayerView,
  type SolstisState,
} from 'shared';
import { applySolstisAction, createSolstisState, getSolstisAwaitingPlayerIds } from './rules.js';
import { toSolstisPlayerView } from './view.js';

export const solstisGame: GameDefinition<SolstisState, SolstisAction> = {
  id: SOLSTIS_ID,
  name: SOLSTIS_TITLE,
  description: 'ประกอบพาโนรามาภูเขา จับคู่กระเบื้องทิวทัศน์ จุดไฟยอดเขา และพบวิญญาณแห่งป่า (2 คน)',
  minPlayers: SOLSTIS_MIN_PLAYERS,
  maxPlayers: SOLSTIS_MAX_PLAYERS,
  thumbnail: GAME_THUMBNAIL_BY_ID[SOLSTIS_ID] || solstisCoverUrl(),

  setup(players: Player[], options?: unknown): SolstisState {
    return createSolstisState(players, options);
  },

  onAction(state: SolstisState, playerId: string, action: SolstisAction): SolstisState {
    return applySolstisAction(state, playerId, action);
  },

  getPlayerView(state: SolstisState, playerId: string): SolstisPlayerView {
    return toSolstisPlayerView(state, playerId);
  },

  getAwaitingPlayerIds(state: SolstisState): string[] {
    return getSolstisAwaitingPlayerIds(state);
  },

  isGameOver(state: SolstisState): GameResult | null {
    return state.phase === 'game_over' ? state.result : null;
  },
};
