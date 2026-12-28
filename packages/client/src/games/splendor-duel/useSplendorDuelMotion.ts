import type { SplendorDuelPlayerView } from 'shared';
import { useGameMotion } from '../../components/game-motion/useGameMotion';

type SdMotionMove = { kind: string };

export function useSplendorDuelMotion(view: SplendorDuelPlayerView) {
  return useGameMotion<SdMotionMove>({
    event: view.motion ?? undefined,
    rootSelector: '.sd-page',
    soundKey: 'splendor-duel.sound',
    getCue: (moves) => {
      const kinds = new Set(moves.map((m) => m.kind));
      if (kinds.has('victory')) return 'reward';
      if (kinds.has('purchase') || kinds.has('reserve')) return 'play';
      if (kinds.has('take_tokens') || kinds.has('replenish') || kinds.has('privilege'))
        return 'draw';
      if (kinds.has('steal') || kinds.has('ability')) return 'challenge';
      return 'draw';
    },
    resolve: () => null,
  });
}
