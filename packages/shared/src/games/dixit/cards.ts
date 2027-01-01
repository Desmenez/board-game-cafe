/**
 * Dixit card catalogue — Cloudinary-backed sets.
 *
 * Logical card ids equal Cloudinary public_ids (unique across sets), e.g.
 * `dixit-card-001`, `dixit-quest-card-012`. Each card stores its own upload
 * version. Hands only go to their owner; unrevealed table slots use slot ids.
 */

import {
  DIXIT_BASE_BACK_URL,
  DIXIT_CARD_ASSETS,
  DIXIT_COVER_URL,
  DIXIT_EXPANSION_BACK_URL,
  DIXIT_SET_CARD_IDS,
  DIXIT_UPLOADED_SET_IDS,
  type DixitUploadedSetId,
} from './card-assets.js';

export {
  DIXIT_BASE_BACK_URL,
  DIXIT_CARD_ASSETS,
  DIXIT_COVER_URL,
  DIXIT_EXPANSION_BACK_URL,
  DIXIT_SET_CARD_IDS,
  DIXIT_UPLOADED_SET_IDS,
  type DixitCardAsset,
  type DixitUploadedSetId,
} from './card-assets.js';

export const DIXIT_ID = 'dixit';
export const DIXIT_TITLE = 'Dixit';
export const DIXIT_CLOUD_FOLDER = 'board-game-cafe/dixit';
export const DIXIT_CARDS_PER_SET = 84;

export type DixitCardSetId = DixitUploadedSetId;

export interface DixitCardSetDef {
  id: DixitCardSetId;
  /** English catalogue name (kept in original language). */
  label: string;
  /** Thai short label for lobby checkboxes. */
  labelTh: string;
  /** Whether this set is selectable in the lobby today. */
  available: boolean;
  /** Card count (Libellud expansions are 84). */
  count: number;
}

const SET_META: ReadonlyArray<{ id: DixitCardSetId; label: string; labelTh: string }> = [
  { id: 'base', label: 'Dixit', labelTh: 'ชุดพื้นฐาน' },
  { id: 'quest', label: 'Quest', labelTh: 'ชุด Quest' },
  { id: 'journey', label: 'Journey', labelTh: 'ชุด Journey' },
  { id: 'origins', label: 'Origins', labelTh: 'ชุด Origins' },
  { id: 'daydreams', label: 'Daydreams', labelTh: 'ชุด Daydreams' },
  { id: 'memories', label: 'Memories', labelTh: 'ชุด Memories' },
  { id: 'revelations', label: 'Revelations', labelTh: 'ชุด Revelations' },
  { id: 'harmonies', label: 'Harmonies', labelTh: 'ชุด Harmonies' },
  { id: 'odyssey', label: 'Odyssey', labelTh: 'ชุด Odyssey' },
];

export const DIXIT_CARD_SETS: readonly DixitCardSetDef[] = SET_META.map((s) => ({
  id: s.id,
  label: s.label,
  labelTh: s.labelTh,
  available: true,
  count: DIXIT_SET_CARD_IDS[s.id]?.length ?? DIXIT_CARDS_PER_SET,
}));

export const DIXIT_AVAILABLE_SET_IDS: DixitCardSetId[] = [...DIXIT_UPLOADED_SET_IDS];
export const DIXIT_ALL_SET_IDS: DixitCardSetId[] = DIXIT_CARD_SETS.map((s) => s.id);

export function dixitSetLabel(setId: DixitCardSetId): string {
  const def = DIXIT_CARD_SETS.find((s) => s.id === setId);
  if (!def) return setId;
  return `${def.labelTh} (${def.label})`;
}

export function buildDixitSetCardIds(setId: DixitCardSetId): string[] {
  return [...(DIXIT_SET_CARD_IDS[setId] ?? [])];
}

/** Build a shuffled-ready deck from the chosen sets (not shuffled). */
export function buildDixitDeck(setIds: readonly DixitCardSetId[]): string[] {
  const unique = [...new Set(setIds)];
  const deck: string[] = [];
  for (const setId of unique) {
    deck.push(...buildDixitSetCardIds(setId));
  }
  return deck;
}

export function parseDixitCardId(
  cardId: string,
): { setId: DixitCardSetId | string; key: string; num: number } | null {
  const m = /^dixit-(?:([a-z]+)-)?card-(\d{3})$/.exec(cardId);
  if (!m) return null;
  const setId = (m[1] ?? 'base') as DixitCardSetId | string;
  return { setId, key: cardId, num: Number(m[2]) };
}

const CLOUD_IMAGE = 'https://res.cloudinary.com/dpkqjlk3g/image/upload';

export type DixitCardImageSize = 'table' | 'hand' | 'zoom';

function transformFor(size: DixitCardImageSize): string {
  switch (size) {
    case 'zoom':
      return 'w_900,f_auto,q_auto';
    case 'hand':
      return 'w_400,f_auto,q_auto';
    default:
      return 'w_400,f_auto,q_auto';
  }
}

/** Face URL for a logical card id. */
export function dixitCardImageUrl(
  cardId: string,
  size: DixitCardImageSize = 'table',
): string | null {
  const asset = DIXIT_CARD_ASSETS[cardId];
  if (!asset) return null;
  return `${CLOUD_IMAGE}/${transformFor(size)}/v${asset.version}/${asset.publicId}.webp`;
}

/**
 * Shared card back for the whole table so set membership stays secret.
 * Base-only decks use the base back; any other selection uses the expansion back.
 */
export function dixitCardBackImageUrl(cardSets: readonly DixitCardSetId[]): string {
  const onlyBase = cardSets.length === 1 && cardSets[0] === 'base';
  return onlyBase ? DIXIT_BASE_BACK_URL : DIXIT_EXPANSION_BACK_URL;
}

export function dixitCoverImageUrl(): string {
  return DIXIT_COVER_URL;
}
