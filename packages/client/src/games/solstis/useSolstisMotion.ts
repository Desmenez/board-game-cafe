import { useGameMotion } from '../../components/game-motion/useGameMotion';
import type { SolstisPlayerView } from 'shared';

type SolstisMotionMove = { kind: string };

export function useSolstisMotion(view: SolstisPlayerView) {
  const event = view.motion
    ? { seq: view.motion.seq, moves: [{ kind: view.motion.kind }] as const }
    : undefined;
  return useGameMotion<SolstisMotionMove>({
    event,
    rootSelector: '.solstis-page',
    soundKey: 'solstis.sound',
    getCue: (moves) => {
      const kinds = new Set(moves.map((m) => m.kind));
      if (kinds.has('game_over')) return 'reward';
      return 'draw';
    },
    resolve: () => null,
  });
}
