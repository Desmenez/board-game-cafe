import {
  DIGGING_FOR_DINOS_ID,
  DIGGING_FOR_DINOS_MAX_PLAYERS,
  DIGGING_FOR_DINOS_MIN_PLAYERS,
  DIGGING_FOR_DINOS_TITLE,
  DIGGING_FOR_DINOS_TITLE_TH,
  GAME_THUMBNAIL_BY_ID,
  dfdCoverPath,
  type DiggingForDinosAction,
  type DiggingForDinosPlayerView,
  type DiggingForDinosState,
  type GameDefinition,
  type GameResult,
  type Player,
} from 'shared';
import {
  applyDiggingForDinosAction,
  awaitingDiggingForDinosPlayerIds,
  createDiggingForDinosState,
  toDiggingForDinosPlayerView,
} from './rules.js';

const coverFallback = `https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/${dfdCoverPath()}`;

export const diggingForDinosGame: GameDefinition<DiggingForDinosState, DiggingForDinosAction> = {
  id: DIGGING_FOR_DINOS_ID,
  name: DIGGING_FOR_DINOS_TITLE,
  description: `${DIGGING_FOR_DINOS_TITLE_TH} — เดินนักขุดซาก เก็บฟอสซิลประกอบโครงกระดูกไดโนเสาร์ 2–4 คน`,
  minPlayers: DIGGING_FOR_DINOS_MIN_PLAYERS,
  maxPlayers: DIGGING_FOR_DINOS_MAX_PLAYERS,
  thumbnail: GAME_THUMBNAIL_BY_ID[DIGGING_FOR_DINOS_ID] || coverFallback,

  setup(players: Player[]): DiggingForDinosState {
    return createDiggingForDinosState(players);
  },

  onAction(
    state: DiggingForDinosState,
    playerId: string,
    action: DiggingForDinosAction,
  ): DiggingForDinosState {
    return applyDiggingForDinosAction(state, playerId, action);
  },

  getPlayerView(state: DiggingForDinosState, playerId: string): DiggingForDinosPlayerView {
    return toDiggingForDinosPlayerView(state, playerId);
  },

  getAwaitingPlayerIds(state: DiggingForDinosState): string[] {
    return awaitingDiggingForDinosPlayerIds(state);
  },

  isGameOver(state: DiggingForDinosState): GameResult | null {
    return state.phase === 'game_over' ? state.result : null;
  },
};

export {
  createDiggingForDinosState,
  createDiggingForDinosStateForTest,
  dfdSetupOrder,
} from './rules.js';
