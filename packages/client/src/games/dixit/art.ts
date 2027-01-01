import {
  dixitCardBackImageUrl,
  dixitCardImageUrl,
  parseDixitCardId,
  type DixitCardImageSize,
  type DixitCardSetId,
} from 'shared';

export const DIXIT_UI_TITLE = 'Dixit';

export function dixitCardFaceSrc(cardId: string, size: DixitCardImageSize = 'table'): string {
  return dixitCardImageUrl(cardId, size) ?? '';
}

export function dixitCardBackSrc(cardSets: readonly DixitCardSetId[]): string {
  return dixitCardBackImageUrl(cardSets);
}

export function dixitCardAlt(cardId: string): string {
  const parsed = parseDixitCardId(cardId);
  if (!parsed) return 'ไพ่ Dixit';
  return `ไพ่ Dixit ${parsed.setId} หมายเลข ${parsed.num}`;
}
