import type { SixNimmtMotionMove, SixNimmtPlayerView } from 'shared';
import { useGameMotion } from '../../components/game-motion/useGameMotion';
import { SIX_NIMMT_CARD_BACK, sixNimmtCardImage } from './art';

export function useSixNimmtMotion(view: SixNimmtPlayerView) {
  return useGameMotion<SixNimmtMotionMove>({
    event: view.motion ?? undefined,
    rootSelector: '.sn-page',
    soundKey: '6-nimmt.sound',
    getCue(moves) {
      const kind = moves[0]?.kind;
      if (kind === 'take_row') return 'challenge';
      if (kind === 'reveal') return 'draw';
      return 'play';
    },
    resolve(root, m) {
      if (m.kind === 'reveal' || m.kind === 'place') return null;

      const row =
        m.rowIndex != null
          ? root.querySelector(`[data-sn-row="${m.rowIndex}"]`)
          : root.querySelector('[data-sn-table]');
      const image = m.card != null ? sixNimmtCardImage(m.card) : SIX_NIMMT_CARD_BACK;

      if (m.kind === 'take_row') {
        if (!row) return null;
        return {
          playerId: m.playerId,
          direction: 'to-player' as const,
          target: row,
          image,
          label: `+${m.count ?? 0}`,
          copies: Math.min(3, Math.max(1, m.count ?? 1)),
          /* An emptied row still has card-sized slots. */
          sizeFrom: row.querySelector('.sn-card') ?? row.querySelector('.sn-slot') ?? row,
        };
      }

      return null;
    },
  });
}
