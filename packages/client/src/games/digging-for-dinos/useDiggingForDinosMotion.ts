import type { DiggingForDinosPlayerView } from 'shared';
import { useGameMotion } from '../../components/game-motion/useGameMotion';

type DfdMotionMove = { kind: string };

export function useDiggingForDinosMotion(view: DiggingForDinosPlayerView) {
  return useGameMotion<DfdMotionMove>({
    event: view.motion ?? undefined,
    rootSelector: '.dfd-page',
    soundKey: 'digging-for-dinos.sound',
    getCue: (moves) => {
      const kinds = new Set(moves.map((m) => m.kind));
      if (kinds.has('complete') || kinds.has('score')) return 'reward';
      if (kinds.has('collect') || kinds.has('refill')) return 'draw';
      if (kinds.has('move') || kinds.has('place')) return 'play';
      if (kinds.has('flip')) return 'challenge';
      return 'draw';
    },
    resolve: () => null,
  });
}
