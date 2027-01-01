import type { CupTheCrabCard, CupTheCrabCupValue } from 'shared';
import { imageMap } from '../../imageMap';

const { cupTheCrab } = imageMap;

export function cupTheCrabCardImage(card: CupTheCrabCard): string {
  switch (card.kind) {
    case 'cup':
      return cupTheCrab.cups[card.value as CupTheCrabCupValue];
    case 'crab':
      return cupTheCrab.crab;
    case 'bottle':
      return cupTheCrab.bottle;
    case 'octopus':
      return cupTheCrab.octopus;
  }
}

export function cupTheCrabCardLabel(card: CupTheCrabCard): string {
  switch (card.kind) {
    case 'cup':
      return `ถ้วย ${card.value ?? ''}`.trim();
    case 'crab':
      return 'ปู';
    case 'bottle':
      return 'ขวด';
    case 'octopus':
      return 'หมึก';
  }
}

export function cupScoreOf(cards: CupTheCrabCard[]): number {
  return cards.filter((c) => c.kind === 'cup').reduce((sum, c) => sum + (c.value ?? 0), 0);
}

export const CUP_THE_CRAB_CARD_BACK = cupTheCrab.cardBack;
