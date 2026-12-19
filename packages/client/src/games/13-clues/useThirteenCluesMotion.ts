import type { ThirteenCluesMotionMove, ThirteenCluesPlayerView } from 'shared';
import { useGameMotion } from '../../components/game-motion/useGameMotion';
import { TC_CARD_BACK, TC_TOKEN_13 } from './art';

/** Flights use transform / opacity only; reduced-motion is handled inside `useGameMotion`. */
export function useThirteenCluesMotion(view: ThirteenCluesPlayerView, myId: string) {
  return useGameMotion<ThirteenCluesMotionMove>({
    event: view.motion,
    rootSelector: '.tc-page',
    soundKey: '13-clues.sound',
    getCue(moves) {
      const kind = moves[0]?.kind;
      if (kind === 'accuse') return 'challenge';
      if (kind === 'steal-glass') return 'challenge';
      if (kind === 'consult' || kind === 'mystery-assign') return 'draw';
      if (kind === 'take-glass') return 'reward';
      return 'play';
    },
    resolve(root, m) {
      const mine = m.playerId === myId;
      const board = root.querySelector('[data-tc-board]');
      const supply = root.querySelector('[data-tc-supply]');
      const targetSeat = m.targetId ? root.querySelector(`[data-tc-player="${m.targetId}"]`) : null;
      const glassSize = supply?.querySelector('[data-tc-glass]') ?? supply;
      const cardSize = root.querySelector('.tc-card') ?? board;

      switch (m.kind) {
        case 'pass-glass':
        case 'question': {
          const dest = targetSeat ?? board;
          if (!dest || !glassSize) return null;
          return {
            playerId: m.playerId,
            direction: 'from-player',
            target: dest,
            image: TC_TOKEN_13,
            label: m.kind === 'question' ? '?' : `−${m.count ?? 1}`,
            sizeFrom: glassSize,
            skipFlight: false,
          };
        }
        case 'steal-glass': {
          const from = targetSeat ?? board;
          if (!from || !glassSize) return null;
          return {
            playerId: m.playerId,
            direction: 'to-player',
            target: from,
            image: TC_TOKEN_13,
            label: `+${m.count ?? 1}`,
            sizeFrom: glassSize,
          };
        }
        case 'take-glass': {
          if (!supply || !glassSize) return null;
          return {
            playerId: m.playerId,
            direction: 'to-player',
            target: supply,
            image: TC_TOKEN_13,
            label: `+${m.count ?? 1}`,
            sizeFrom: glassSize,
          };
        }
        case 'consult': {
          const informant = m.letter
            ? root.querySelector(`[data-tc-informant="${m.letter}"]`)
            : null;
          if (!informant) return null;
          return {
            playerId: m.playerId,
            direction: 'to-player',
            target: informant,
            image: TC_CARD_BACK,
            label: m.letter ?? 'ดู',
            sizeFrom: informant.querySelector('.tc-card') ?? informant,
            skipFlight: mine,
          };
        }
        case 'accuse': {
          if (!board || !cardSize) return null;
          return {
            playerId: m.playerId,
            direction: 'from-player',
            target: board,
            image: TC_CARD_BACK,
            label: 'กล่าวหา',
            copies: 3,
            sizeFrom: cardSize,
          };
        }
        case 'mystery-assign': {
          if (!board || !cardSize) return null;
          return {
            playerId: m.playerId,
            direction: 'from-player',
            target: targetSeat ?? board,
            image: TC_CARD_BACK,
            label: 'ปริศนา',
            copies: 3,
            sizeFrom: cardSize,
          };
        }
        default:
          return null;
      }
    },
  });
}
