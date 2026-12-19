import type { SeaSaltAndPaperPlayerView, SsapMotionMove } from 'shared';
import { useGameMotion } from '../../components/game-motion/useGameMotion';
import { ssapCardBack } from './art';

export function useSeaSaltAndPaperMotion(view: SeaSaltAndPaperPlayerView, myId: string) {
  return useGameMotion<SsapMotionMove>({
    event: view.motion ?? undefined,
    rootSelector: '.ssap-page',
    soundKey: 'sea-salt-and-paper.sound',
    getCue(moves) {
      const kind = moves[0]?.kind;
      if (kind === 'play-duo') return 'play';
      if (kind === 'steal') return 'challenge';
      if (kind === 'round-end' || kind === 'game-over') return 'reward';
      return 'draw';
    },
    resolve(root, m) {
      const table = root.querySelector('[data-ssap-table]');
      if (!table) return null;
      if (
        m.kind === 'draw' ||
        m.kind === 'discard' ||
        m.kind === 'play-duo' ||
        m.kind === 'steal'
      ) {
        return {
          playerId: myId,
          direction: m.kind === 'discard' ? 'from-player' : 'to-player',
          target: table,
          image: ssapCardBack(),
          label:
            m.kind === 'draw'
              ? 'จั่ว'
              : m.kind === 'discard'
                ? 'ทิ้ง'
                : m.kind === 'play-duo'
                  ? 'เล่นดูโอ'
                  : 'ขโมย',
          skipFlight: m.kind === 'play-duo',
          sizeFrom: table.querySelector('img') ?? table,
        };
      }
      return null;
    },
  });
}
