import type { SpicyPlayerView } from 'shared';
import { useGameMotion } from '../../components/game-motion/useGameMotion';
import { spicyCardBackUrl, spicyTrophyUrl } from './art';

export function useSpicyMotion(view: SpicyPlayerView, myId: string) {
  return useGameMotion({
    event: view.motion,
    rootSelector: '.spicy-page',
    soundKey: 'spicy.sound',
    getCue(moves) {
      if (moves.some((m) => m.kind === 'trophy')) return 'reward';
      const kind = moves[0]!.kind;
      return kind === 'win' || kind === 'trophy' ? 'reward' : kind;
    },
    resolve(root, m) {
      const mine = m.playerId === myId;
      const outgoing = m.kind === 'play' || m.kind === 'challenge';
      const deck = root.querySelector('.hand-draw-source');
      const stack = root.querySelector('.spicy-play-zone .spicy-card-slot');
      const trophy = m.kind === 'trophy';
      const target =
        m.kind === 'draw'
          ? deck
          : trophy
            ? (root.querySelector('[aria-label^="ถ้วยรางวัลเหลือ"]') ?? stack)
            : stack;
      if (!target) return null;
      return {
        playerId: m.playerId,
        direction: outgoing ? 'from-player' : 'to-player',
        target,
        sizeFrom: (trophy ? target.querySelector('img') : null) ?? deck ?? target,
        image: trophy ? spicyTrophyUrl() : spicyCardBackUrl(),
        copies: m.kind === 'draw' || m.kind === 'play' ? m.count : 1,
        fromHand: mine && m.kind === 'play',
        skipFlight: mine && m.kind === 'draw',
        label:
          m.kind === 'challenge'
            ? 'ท้า!'
            : (outgoing ? '−' : '+') +
              m.count +
              (m.kind === 'win' ? ' คะแนน' : m.kind === 'trophy' ? ' ถ้วย' : ''),
      };
    },
  });
}
