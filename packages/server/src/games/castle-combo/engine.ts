import {
  CASTLE_COMBO_ID,
  CASTLE_COMBO_MAX_PLAYERS,
  CASTLE_COMBO_MIN_PLAYERS,
  CASTLE_COMBO_TITLE,
  GAME_THUMBNAIL_BY_ID,
  castleComboCoverUrl,
  type CastleComboAction,
  type CastleComboPlayerView,
  type CastleComboState,
  type GameDefinition,
  type GameResult,
  type Player,
} from 'shared';
import { applyCastleComboAction, createCastleComboState } from './rules.js';
import { awaitingCastleComboPlayerIds, toCastleComboPlayerView } from './view.js';

export const castleComboGame: GameDefinition<CastleComboState, CastleComboAction> = {
  id: CASTLE_COMBO_ID,
  name: CASTLE_COMBO_TITLE,
  description:
    'สร้างคอมโบตัวละคร 3×3 จากปราสาทและหมู่บ้าน — รับเข้าวังหรือคว่ำหน้า ใช้กุญแจย้าย Messenger เก็บคะแนนจากม้วนสกอร์',
  minPlayers: CASTLE_COMBO_MIN_PLAYERS,
  maxPlayers: CASTLE_COMBO_MAX_PLAYERS,
  thumbnail: GAME_THUMBNAIL_BY_ID[CASTLE_COMBO_ID] || castleComboCoverUrl(),

  setup(players: Player[]): CastleComboState {
    return createCastleComboState(players);
  },

  onAction(state: CastleComboState, playerId: string, action: CastleComboAction): CastleComboState {
    return applyCastleComboAction(state, playerId, action);
  },

  getPlayerView(state: CastleComboState, playerId: string): CastleComboPlayerView {
    return toCastleComboPlayerView(state, playerId);
  },

  getAwaitingPlayerIds(state: CastleComboState): string[] {
    return awaitingCastleComboPlayerIds(state);
  },

  isGameOver(state: CastleComboState): GameResult | null {
    return state.phase === 'game_over' ? state.result : null;
  },
};
