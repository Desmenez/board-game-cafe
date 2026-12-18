import {
  GAME_THUMBNAIL_BY_ID,
  SPICY_MAX_PLAYERS,
  SPICY_MIN_PLAYERS,
  type GameDefinition,
  type Player,
  type SpicyAction,
  type SpicyMotion,
  type SpicyPlayerView,
  type SpicyState,
} from 'shared';
import { applyAction, createInitialState } from './rules.js';
import { toPlayerView } from './view.js';

export const spicyGame: GameDefinition<SpicyState, SpicyAction> = {
  id: 'spicy',
  name: 'Spicy',
  description: 'เกมบลัฟวางการ์ดเครื่องเทศ — ประกาศเลข/รส ท้าทาย เก็บกอง ชิงถ้วยรางวัล',
  minPlayers: SPICY_MIN_PLAYERS,
  maxPlayers: SPICY_MAX_PLAYERS,
  thumbnail: GAME_THUMBNAIL_BY_ID.spicy ?? '',

  setup(players: Player[], options?: unknown): SpicyState {
    return createInitialState(players, options);
  },

  onAction(state: SpicyState, playerId: string, action: SpicyAction): SpicyState {
    const next = applyAction(state, playerId, action);
    // Only publish counts. A tuck replaces cards in one action, so net hand size alone isn't enough.
    const moves: SpicyMotion['moves'] = [];
    if (action.type === 'challenge' || action.type === 'challenge_copy') {
      moves.push({ playerId, kind: 'challenge', count: 1 });
    }
    for (const id of state.playerOrder) {
      const before = state.seats[id]!;
      const after = next.seats[id]!;
      const played =
        id !== playerId
          ? 0
          : action.type === 'tuck_cards'
            ? action.cardIds.length
            : action.type === 'play_card' || action.type === 'copy_cat'
              ? 1
              : 0;
      const counts = {
        play: played,
        draw: after.hand.length - before.hand.length + played,
        win: after.wonCount - before.wonCount,
        trophy: after.trophies - before.trophies,
      };
      for (const kind of ['play', 'draw', 'win', 'trophy'] as const) {
        if (counts[kind] > 0) moves.push({ playerId: id, kind, count: counts[kind] });
      }
    }
    next.motion = { seq: (state.motion?.seq ?? 0) + 1, moves };
    return next;
  },

  getPlayerView(state: SpicyState, playerId: string): SpicyPlayerView {
    return toPlayerView(state, playerId);
  },

  isGameOver(state: SpicyState) {
    return state.phase === 'game_over' ? state.result : null;
  },
};
