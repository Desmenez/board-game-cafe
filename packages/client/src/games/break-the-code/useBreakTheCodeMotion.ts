import type { BreakTheCodePlayerView } from 'shared';
import { useGameMotion } from '../../components/game-motion/useGameMotion';

type BtcMotionMove = { kind: string };

export function useBreakTheCodeMotion(view: BreakTheCodePlayerView) {
  return useGameMotion<BtcMotionMove>({
    event: view.motion ?? undefined,
    rootSelector: '.btc-page',
    soundKey: 'break-the-code.sound',
    getCue: (moves) => {
      const kinds = new Set(moves.map((m) => m.kind));
      if (kinds.has('guess_correct') || kinds.has('reveal')) return 'reward';
      if (kinds.has('guess_wrong')) return 'challenge';
      if (kinds.has('ask')) return 'play';
      if (kinds.has('deal')) return 'draw';
      return 'draw';
    },
    resolve: () => null,
  });
}
