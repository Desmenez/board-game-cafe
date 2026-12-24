import type { CarcassonneMotionMove, CarcassonnePlayerView } from 'shared';
import { useGameMotion } from '../../components/game-motion/useGameMotion';
import { CARCASSONNE_COVER_DATA_URL } from './art/carcassonneCoverDataUrl';

const TILE_FLIGHT_IMAGE =
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" rx="3" fill="#c5d86d" stroke="#5a4a32" stroke-width="2"/><rect x="4" y="4" width="32" height="14" fill="#c4a574"/><line x1="0" y1="22" x2="40" y2="22" stroke="#6b5b4a" stroke-width="5"/></svg>`,
  );

export function useCarcassonneMotion(view: CarcassonnePlayerView) {
  return useGameMotion<CarcassonneMotionMove>({
    event: view.motion,
    rootSelector: '.cc-page',
    soundKey: 'carcassonne.sound',
    getCue(moves) {
      const kind = moves[0]?.kind;
      if (kind === 'score') return 'challenge';
      if (kind === 'place_meeple') return 'play';
      if (kind === 'discard') return 'challenge';
      return 'draw';
    },
    resolve(root, m) {
      const board = root.querySelector('[data-cc-board]');
      const dock = root.querySelector('[data-cc-drawn]');
      const target = m.kind === 'draw' ? (dock ?? board) : board;
      if (!target) return null;
      return {
        playerId: m.playerId,
        direction: m.kind === 'draw' ? 'to-player' : 'from-player',
        target,
        image: m.kind === 'score' ? CARCASSONNE_COVER_DATA_URL : TILE_FLIGHT_IMAGE,
        label:
          m.kind === 'score'
            ? `+${m.count ?? ''}`
            : m.kind === 'discard'
              ? 'ทิ้ง'
              : (m.letter ?? ''),
        copies: 1,
        skipFlight: m.kind === 'place_tile' || m.kind === 'place_meeple',
        sizeFrom: target,
      };
    },
  });
}
