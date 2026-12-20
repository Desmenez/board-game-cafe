import type { AbracaMotionMove, AbracaPlayerView } from 'shared';
import { useGameMotion } from '../../components/game-motion/useGameMotion';
import { imageMap } from '../../imageMap';

export function useAbracawhatMotion(view: AbracaPlayerView, myId: string) {
  return useGameMotion<AbracaMotionMove>({
    event: view.motion,
    rootSelector: '.aw-page',
    soundKey: 'abracawhat.sound',
    getCue(moves) {
      const kind = moves[0]?.kind;
      if (kind === 'fail') return 'challenge';
      if (kind === 'cast') return 'play';
      return 'draw';
    },
    resolve(root, m) {
      const board = root.querySelector('[data-aw-board]');
      const handDock = root.querySelector('[data-aw-hand-zone]');
      const target = m.kind === 'draw' ? (handDock ?? board) : board;
      if (!target) return null;

      const rank = m.spellRank;
      const image = rank != null ? imageMap.abracawhat.spell[rank] : imageMap.abracawhat.spell[8];

      return {
        playerId: m.playerId,
        direction: m.kind === 'draw' ? 'to-player' : 'from-player',
        target,
        image,
        label:
          m.kind === 'draw' ? `+${m.count ?? 1}` : m.kind === 'fail' ? '✗' : String(rank ?? ''),
        copies: m.kind === 'draw' ? Math.min(3, Math.max(1, m.count ?? 1)) : 1,
        fromHand: m.playerId === myId && m.kind === 'cast',
        skipFlight: m.playerId === myId && m.kind === 'draw',
        sizeFrom: target.querySelector('img') ?? target,
      };
    },
  });
}
