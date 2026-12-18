import type { KingdominoMotionMove, KingdominoPlayerView } from 'shared';
import { useGameMotion } from '../../components/game-motion/useGameMotion';
import { kingdominoDominoUrls, kingdominoKingUrl } from './art';

export function useKingdominoMotion(view: KingdominoPlayerView) {
  return useGameMotion<KingdominoMotionMove>({
    event: view.motion,
    rootSelector: '.kd-page',
    soundKey: 'kingdomino.sound',
    getCue(moves) {
      const kind = moves[0]?.kind;
      if (kind === 'place') return 'play';
      if (kind === 'discard') return 'challenge';
      return 'draw';
    },
    resolve(root, m) {
      const king = view.kings.find((k) => k.id === m.kingId);
      const color = king?.color ?? view.players.find((p) => p.id === m.playerId)?.color;
      const urls = kingdominoDominoUrls(m.dominoNumber);
      if (m.kind === 'pick') {
        const target =
          root.querySelector(`[data-kd-line-slot][data-domino="${m.dominoNumber}"]`) ??
          root.querySelector('[data-kd-draft]');
        if (!target || !color) return null;
        return {
          playerId: m.playerId,
          direction: 'from-player',
          target,
          image: kingdominoKingUrl(color),
          label: `#${m.dominoNumber}`,
          sizeFrom: target,
        };
      }
      const target =
        root.querySelector(`[data-kd-kingdom="${m.playerId}"]`) ??
        root.querySelector('[data-kd-kingdoms]');
      if (!target) return null;
      return {
        playerId: m.playerId,
        direction: 'from-player',
        target,
        image: m.kind === 'discard' ? urls.back : urls.front,
        label: m.kind === 'discard' ? 'ทิ้ง' : 'วาง',
        sizeFrom: target.querySelector('img') ?? target,
      };
    },
  });
}
