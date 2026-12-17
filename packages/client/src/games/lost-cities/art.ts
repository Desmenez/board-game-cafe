import {
  LOST_CITIES_COLOUR_HEX,
  LOST_CITIES_COLOUR_LABEL,
  LOST_CITIES_COLOUR_SHORT,
  LOST_CITIES_THAI_TITLE,
  type LostCitiesCard,
} from 'shared';
import { imageMap } from '../../imageMap';

export { LOST_CITIES_COLOUR_HEX, LOST_CITIES_COLOUR_LABEL, LOST_CITIES_COLOUR_SHORT };
export const LC_TITLE = LOST_CITIES_THAI_TITLE;

export const LOST_CITIES_CARD_BACK = imageMap.lostCities.cardBack;

export function lostCitiesPileUrl(colour: string): string {
  const piles = imageMap.lostCities.piles as Record<string, string>;
  return piles[colour] ?? '';
}

export function lostCitiesCardImage(card: LostCitiesCard): string {
  if (card.kind === 'wager') {
    const wagers = imageMap.lostCities.wagers as Record<string, string>;
    return wagers[card.colour] ?? LOST_CITIES_CARD_BACK;
  }
  const faces = imageMap.lostCities.faces as Record<string, Record<number, string>>;
  const value = card.value ?? 0;
  return faces[card.colour]?.[value] ?? LOST_CITIES_CARD_BACK;
}

export function lostCitiesCardAlt(card: LostCitiesCard): string {
  const name = LOST_CITIES_COLOUR_LABEL[card.colour] ?? card.colour;
  if (card.kind === 'wager') return `ลงทุน · ${name}`;
  return `${card.value} · ${name}`;
}
