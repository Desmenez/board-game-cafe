import type { SixNimmtMotionMove, SixNimmtPlayerView } from 'shared';
import { useGameMotion } from '../../components/game-motion/useGameMotion';
import { SIX_NIMMT_CARD_BACK, sixNimmtCardImage } from './art';

export function useSixNimmtMotion(view: SixNimmtPlayerView, myId: string) {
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
      const mine = m.playerId === myId;
      const row =
        m.rowIndex != null
          ? root.querySelector(`[data-sn-row="${m.rowIndex}"]`)
          : root.querySelector('[data-sn-table]');
      const image = m.card != null ? sixNimmtCardImage(m.card) : SIX_NIMMT_CARD_BACK;

      if (m.kind === 'reveal') {
        const reveal = root.querySelector('[data-sn-reveal]');
        if (!reveal) return null;
        return {
          playerId: m.playerId,
          direction: 'from-player' as const,
          target: reveal,
          image,
          label: m.card != null ? String(m.card) : 'เปิด',
          fromHand: mine,
          sizeFrom: reveal,
        };
      }

      if (m.kind === 'take_row') {
        if (!row) return null;
        return {
          playerId: m.playerId,
          direction: 'to-player' as const,
          target: row,
          image,
          label: `+${m.count ?? 0}`,
          copies: Math.min(3, Math.max(1, m.count ?? 1)),
          sizeFrom: row.querySelector('.sn-card') ?? row,
        };
      }

      // place
      if (!row) return null;
      return {
        playerId: m.playerId,
        direction: 'from-player' as const,
        target: row,
        image,
        label: m.card != null ? String(m.card) : 'วาง',
        fromHand: mine,
        sizeFrom: row.querySelector('.sn-card') ?? row,
      };
    },
  });
}
