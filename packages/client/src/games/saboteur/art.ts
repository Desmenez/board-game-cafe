import { SABOTEUR_ROLE_LABEL_TH, SABOTEUR_TITLE, type SaboteurRole } from 'shared';
import { imageMap } from '../../imageMap';

export const SAB_TITLE = SABOTEUR_TITLE;

export function saboteurCardImage(artId: string): string {
  if (artId === 'goal-back') return imageMap.saboteur.goalBack;
  return imageMap.saboteur.cards[artId] || imageMap.saboteur.drawBack;
}

export function saboteurDrawBack(): string {
  return imageMap.saboteur.drawBack;
}

export function saboteurRoleBack(): string {
  return imageMap.saboteur.roleBack;
}

export function saboteurGoldBack(): string {
  return imageMap.saboteur.goldBack;
}

export function saboteurGoldToken(value: 1 | 2 | 5): string {
  return imageMap.saboteur.goldTokens[value];
}

export function saboteurRoleLabel(role: SaboteurRole | null | undefined): string {
  if (!role) return '???';
  return SABOTEUR_ROLE_LABEL_TH[role] ?? role;
}

export function saboteurCardAlt(artId: string): string {
  return `Saboteur ${artId}`;
}
