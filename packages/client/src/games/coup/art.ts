import type { CoupArtVariant, CoupCard, CoupRole } from 'shared';
import {
  COUP_CARD_BACK_COLOR_URL,
  COUP_COVER_URL,
  COUP_ROLE_ART_URLS,
  COUP_ROLE_LABEL_TH,
} from 'shared';

export const coupCoverUrl = COUP_COVER_URL;
export const coupCardBackUrl = COUP_CARD_BACK_COLOR_URL;

export function coupRoleArtUrl(role: CoupRole, artVariant: CoupArtVariant): string {
  return COUP_ROLE_ART_URLS[role][artVariant];
}

export function coupCardImage(card: CoupCard): string {
  return coupRoleArtUrl(card.role, card.artVariant);
}

export function coupCardLabel(card: CoupCard): string {
  return COUP_ROLE_LABEL_TH[card.role];
}
