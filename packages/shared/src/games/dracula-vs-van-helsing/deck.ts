import {
  DVH_COLORS,
  DVH_VALUES,
  type DvhCard,
  type DvhColor,
  type DvhColorRanking,
  type DvhValue,
} from './types.js';

export function createDvhDeck(): DvhCard[] {
  const deck: DvhCard[] = [];
  for (const color of DVH_COLORS) {
    for (const value of DVH_VALUES) {
      deck.push({
        id: `${color}-${value}`,
        color,
        value: value as DvhValue,
        revealed: false,
      });
    }
  }
  return deck;
}

export function shuffleDvhCards<T>(cards: readonly T[], random: () => number = Math.random): T[] {
  const a = [...cards];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export function createRandomDvhColorRanking(random: () => number = Math.random): DvhColorRanking {
  const colors = shuffleDvhCards([...DVH_COLORS], random) as DvhColor[];
  return [colors[0]!, colors[1]!, colors[2]!, colors[3]!];
}

/** Reset revealed flags when gathering for a new round. */
export function resetDvhCardRevealed(card: DvhCard): DvhCard {
  return { ...card, revealed: false };
}

export function gatherAllDvhCards(parts: {
  deck: readonly DvhCard[];
  discard: readonly DvhCard[];
  slotsA: readonly DvhCard[];
  slotsB: readonly DvhCard[];
  drawnCard: DvhCard | null;
}): DvhCard[] {
  const all = [
    ...parts.deck,
    ...parts.discard,
    ...parts.slotsA,
    ...parts.slotsB,
    ...(parts.drawnCard ? [parts.drawnCard] : []),
  ].map(resetDvhCardRevealed);
  return all;
}
