import { getSwdCard, getSwdWonder, type SwdMotionMove, type SwdPlayerView } from 'shared';
import { useGameMotion } from '../../components/game-motion/useGameMotion';
import { swdArtUrl } from './art';

function findTarget(root: Element, selector: string): Element | null {
  return root.querySelector(selector) ?? document.querySelector(selector);
}

function cardImage(cardId: string | undefined): string {
  if (!cardId) return swdArtUrl('backs/age-1', { width: 160 });
  try {
    return swdArtUrl(getSwdCard(cardId).artKey, { width: 160 });
  } catch {
    return swdArtUrl('backs/age-1', { width: 160 });
  }
}

function wonderImage(wonderId: string | undefined): string {
  if (!wonderId) return swdArtUrl('backs/wonder', { width: 240 });
  try {
    return swdArtUrl(getSwdWonder(wonderId).artKey, { width: 240 });
  } catch {
    return swdArtUrl('backs/wonder', { width: 240 });
  }
}

/** Flights use transform / opacity only; reduced-motion is handled inside `useGameMotion`. */
export function useSwdMotion(view: SwdPlayerView) {
  return useGameMotion<SwdMotionMove>({
    event: view.motion ?? undefined,
    rootSelector: '.swd-page',
    soundKey: '7-wonders-duel.sound',
    getCue(moves) {
      const kind = moves[0]?.kind;
      if (kind === 'discard') return 'challenge';
      if (kind === 'draft') return 'draw';
      return 'play';
    },
    resolve(root, m) {
      if (m.kind === 'draft') {
        const target =
          (m.wonderId ? findTarget(root, `[data-swd-draft="${m.wonderId}"]`) : null) ??
          findTarget(root, '[data-swd-draft-offer]') ??
          findTarget(root, '[data-swd-pyramid]');
        if (!target) return null;
        return {
          playerId: m.playerId,
          direction: 'to-player',
          target,
          image: wonderImage(m.wonderId),
          label: 'Wonder',
          sizeFrom: target.querySelector('img') ?? target,
        };
      }

      if (m.kind === 'mausoleum') {
        const target =
          (m.cardId ? findTarget(root, `[data-swd-discard="${m.cardId}"]`) : null) ??
          findTarget(root, '[data-swd-discard-pile]') ??
          findTarget(root, '[data-swd-pyramid]');
        if (!target) return null;
        return {
          playerId: m.playerId,
          direction: 'to-player',
          target,
          image: cardImage(m.cardId),
          label: 'สร้าง',
          sizeFrom: target.querySelector('img') ?? target,
        };
      }

      const slot =
        m.slotIndex != null ? findTarget(root, `[data-swd-slot="${m.slotIndex}"]`) : null;
      const target = slot ?? findTarget(root, '[data-swd-pyramid]');
      if (!target) return null;
      return {
        playerId: m.playerId,
        direction: 'to-player',
        target,
        image: cardImage(m.cardId),
        label: m.kind === 'discard' ? 'ทิ้ง' : m.kind === 'wonder' ? 'Wonder' : 'สร้าง',
        sizeFrom: target.querySelector('img') ?? target,
      };
    },
  });
}
