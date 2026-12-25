import type { CastleComboMotionEvent, CastleComboPlayerView } from 'shared';
import { useGameMotion } from '../../components/game-motion/useGameMotion';
import { ccCardBackUrl } from './art';

type CcMove = { kind: string };

export function useCastleComboMotion(view: CastleComboPlayerView) {
  const event = view.motion
    ? ({
        seq: view.motion.seq,
        moves: [{ kind: view.motion.kind || 'event' }] as CcMove[],
      } satisfies { seq: number; moves: CcMove[] })
    : undefined;

  return useGameMotion<CcMove>({
    event,
    rootSelector: '.cc-page',
    soundKey: 'castle-combo.sound',
    getCue() {
      return 'draw';
    },
    resolve(root) {
      const table = root.querySelector('[data-cc-table]');
      if (!table) return null;
      return {
        playerId: view.myId,
        direction: 'to-player',
        target: table,
        image: ccCardBackUrl(view.messengerAt),
        label: view.lastEvent,
        skipFlight: true,
        sizeFrom: table.querySelector('img') ?? table,
      };
    },
  });
}

void null as unknown as CastleComboMotionEvent;
