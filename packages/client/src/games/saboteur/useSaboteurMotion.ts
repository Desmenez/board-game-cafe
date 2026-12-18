import type { SaboteurMotionMove, SaboteurPlayerView } from 'shared';
import { useGameMotion } from '../../components/game-motion/useGameMotion';
import { saboteurCardImage, saboteurDrawBack } from './art';

export function useSaboteurMotion(view: SaboteurPlayerView, myId: string) {
  return useGameMotion<SaboteurMotionMove>({
    event: view.motion ?? undefined,
    rootSelector: '.saboteur-page',
    soundKey: 'saboteur.sound',
    getCue(moves) {
      const kind = moves[0]?.kind;
      if (kind === 'place-path') return 'play';
      if (kind === 'reveal-goal') return 'reward';
      if (kind === 'game-over') return 'challenge';
      return 'draw';
    },
    resolve(root, m) {
      const board = root.querySelector('[data-saboteur-board]');
      if (!board) return null;
      if (m.kind === 'place-path') {
        const artId = typeof m.artId === 'string' ? m.artId : '';
        return {
          playerId: myId,
          direction: 'from-player',
          target: board,
          image: artId ? saboteurCardImage(artId) : saboteurDrawBack(),
          label: 'วางทาง',
          fromHand: true,
          sizeFrom: board.querySelector('img') ?? board,
        };
      }
      if (m.kind === 'reveal-goal') {
        return {
          playerId: myId,
          direction: 'to-player',
          target: board,
          image: saboteurDrawBack(),
          label: 'เปิดโกล',
          skipFlight: true,
          sizeFrom: board,
        };
      }
      return null;
    },
  });
}
