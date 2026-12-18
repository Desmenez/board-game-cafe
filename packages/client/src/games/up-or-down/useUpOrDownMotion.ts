import type { UpOrDownMotionMove, UpOrDownPlayerView } from 'shared';
import { useGameMotion } from '../../components/game-motion/useGameMotion';
import { UP_OR_DOWN_CARD_BACK, upOrDownCardImage } from './art';

export function useUpOrDownMotion(view: UpOrDownPlayerView, myId: string) {
  return useGameMotion<UpOrDownMotionMove>({
    event: view.motion,
    rootSelector: '.uod-page',
    soundKey: 'up-or-down.sound',
    getCue(moves) {
      const kind = moves[0]?.kind;
      if (kind === 'discard') return 'challenge';
      if (kind === 'play' || kind === 'place') return 'play';
      if (kind === 'take') return 'reward';
      return 'draw';
    },
    resolve(root, m) {
      const mine = m.playerId === myId;
      const display = root.querySelector('[data-uod-display]');
      const columns =
        root.querySelector(`[data-uod-columns="${m.playerId}"]`) ??
        root.querySelector('[data-uod-my-columns]');
      const faceDown = root.querySelector('[data-uod-pile="face-down"]');
      const faceUp = root.querySelector('[data-uod-pile="face-up"]');
      const image = m.card != null ? upOrDownCardImage(m.card) : UP_OR_DOWN_CARD_BACK;

      if (m.kind === 'play') {
        if (!display) return null;
        return {
          playerId: m.playerId,
          direction: 'from-player',
          target: display,
          image,
          label: m.card != null ? String(m.card) : 'เล่น',
          fromHand: mine,
          sizeFrom: display.querySelector('.uod-card') ?? display,
        };
      }

      if (m.kind === 'take') {
        if (!display) return null;
        return {
          playerId: m.playerId,
          direction: 'to-player',
          target: display,
          image,
          label: m.card != null ? `+${m.card}` : '+1',
          sizeFrom: display.querySelector('.uod-card') ?? display,
        };
      }

      if (m.kind === 'place') {
        if (!columns) return null;
        return {
          playerId: m.playerId,
          direction: 'from-player',
          target: columns,
          image,
          label: m.card != null ? String(m.card) : 'วาง',
          sizeFrom: columns.querySelector('.uod-card') ?? columns,
        };
      }

      if (m.kind === 'discard') {
        if (!columns) return null;
        return {
          playerId: m.playerId,
          direction: 'from-player',
          target: columns,
          image: UP_OR_DOWN_CARD_BACK,
          label: `ทิ้ง ${m.count ?? 0}`,
          copies: Math.min(3, Math.max(1, m.count ?? 1)),
          sizeFrom: columns.querySelector('.uod-card') ?? columns,
        };
      }

      // draw
      const pile = m.faceDown ? faceDown : faceUp;
      if (!pile) return null;
      return {
        playerId: m.playerId,
        direction: 'to-player',
        target: pile,
        image: m.faceDown || m.card == null ? UP_OR_DOWN_CARD_BACK : upOrDownCardImage(m.card),
        label: '+1',
        skipFlight: mine,
        sizeFrom: pile.querySelector('.uod-card') ?? pile,
      };
    },
  });
}
