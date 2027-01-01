import type { DvhMotionMove, DvhPlayerView } from 'shared';
import { useGameMotion } from '../../components/game-motion/useGameMotion';
import { dvhCardBackUrl } from './art';

export function useDvhMotion(view: DvhPlayerView) {
  return useGameMotion<DvhMotionMove>({
    event: view.motion ?? undefined,
    rootSelector: '.dvh-page',
    soundKey: 'dracula-vs-van-helsing.sound',
    getCue(moves) {
      const kind = moves[0]?.kind;
      if (kind === 'damage' || kind === 'vampire') return 'challenge';
      if (kind === 'discard' || kind === 'swap') return 'play';
      if (kind === 'reveal' || kind === 'trump') return 'reward';
      return 'draw';
    },
    resolve(root, m) {
      const district =
        m.district != null
          ? root.querySelector(`[data-dvh-district="${m.district}"]`)
          : root.querySelector('[data-dvh-board]');
      const target = district ?? root.querySelector('[data-dvh-board]');
      if (!target) return null;
      return {
        playerId: m.playerId ?? view.currentPlayerId,
        direction: m.kind === 'draw' ? 'to-player' : 'from-player',
        target,
        image: dvhCardBackUrl(),
        label:
          m.kind === 'vampire'
            ? 'แวมไพร์'
            : m.kind === 'damage'
              ? '−HP'
              : m.kind === 'trump'
                ? 'ทรัมป์'
                : m.kind === 'reveal'
                  ? 'เปิด'
                  : m.kind === 'swap'
                    ? 'สลับ'
                    : m.kind === 'discard'
                      ? 'ทิ้ง'
                      : '+1',
        sizeFrom: target.querySelector('.dvh-card') ?? target,
      };
    },
  });
}
