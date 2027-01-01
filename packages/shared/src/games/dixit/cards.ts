/**
 * Dixit card catalogue.
 *
 * Real Cloudinary public_ids / versions will be dropped into
 * `DIXIT_CARD_PUBLIC_IDS`, `DIXIT_CARD_BACK_PUBLIC_ID`, and
 * `DIXIT_CLOUD_VERSION` once Assets finishes uploading. Until then every
 * helper returns null and the client draws a numbered placeholder face.
 */

export const DIXIT_ID = 'dixit';
export const DIXIT_TITLE = 'Dixit';
export const DIXIT_CLOUD_FOLDER = 'board-game-cafe/dixit';

/** Pin once a batch of card fronts is uploaded. Example: `'v1800000000'`. */
export const DIXIT_CLOUD_VERSION: string | null = null;

/**
 * Map of logical card id → Cloudinary public_id (without version).
 * Example key: `'base:dixit-card-001'` → `'board-game-cafe/dixit/base-001_abcd'`.
 */
export const DIXIT_CARD_PUBLIC_IDS: Readonly<Record<string, string>> = {
  // PLACEHOLDER — Assets bot will fill these in a follow-up.
};

/** Single card-back public_id once uploaded. */
export const DIXIT_CARD_BACK_PUBLIC_ID: string | null = null;

export type DixitCardSetId =
  | 'base'
  | 'quest'
  | 'journey'
  | 'origins'
  | 'daydreams'
  | 'memories'
  | 'revelations'
  | 'harmonies'
  | 'anniversary'
  | 'mirrors'
  | 'odyssey'
  | 'disney';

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

const SET_META: ReadonlyArray<Omit<DixitCardSetDef, 'count'> & { count?: number }> = [
  { id: 'base', label: 'Dixit', labelTh: 'ชุดพื้นฐาน', available: true },
  { id: 'quest', label: 'Quest', labelTh: 'Quest', available: true },
  { id: 'journey', label: 'Journey', labelTh: 'Journey', available: false },
  { id: 'origins', label: 'Origins', labelTh: 'Origins', available: false },
  { id: 'daydreams', label: 'Daydreams', labelTh: 'Daydreams', available: false },
  { id: 'memories', label: 'Memories', labelTh: 'Memories', available: false },
  { id: 'revelations', label: 'Revelations', labelTh: 'Revelations', available: false },
  { id: 'harmonies', label: 'Harmonies', labelTh: 'Harmonies', available: false },
  { id: 'anniversary', label: 'Anniversary', labelTh: 'Anniversary', available: false },
  { id: 'mirrors', label: 'Mirrors', labelTh: 'Mirrors', available: false },
  { id: 'odyssey', label: 'Odyssey', labelTh: 'Odyssey', available: false },
  { id: 'disney', label: 'Disney', labelTh: 'Disney', available: false },
];

export const DIXIT_CARDS_PER_SET = 84;

function padCardNum(n: number): string {
  return String(n).padStart(3, '0');
}

/** Logical card key inside a set, e.g. `dixit-card-001`. */
export function dixitCardKey(n: number): string {
  return `dixit-card-${padCardNum(n)}`;
}

/** Full card id used in state, e.g. `base:dixit-card-001`. */
export function dixitCardId(setId: DixitCardSetId, n: number): string {
  return `${setId}:${dixitCardKey(n)}`;
}

export function parseDixitCardId(
  cardId: string,
): { setId: string; key: string; num: number } | null {
  const m = /^([a-z0-9-]+):dixit-card-(\d{3})$/.exec(cardId);
  if (!m) return null;
  return { setId: m[1]!, key: `dixit-card-${m[2]}`, num: Number(m[2]) };
}

export const DIXIT_CARD_SETS: readonly DixitCardSetDef[] = SET_META.map((s) => ({
  id: s.id,
  label: s.label,
  labelTh: s.labelTh,
  available: s.available,
  count: s.count ?? DIXIT_CARDS_PER_SET,
}));

export const DIXIT_AVAILABLE_SET_IDS: DixitCardSetId[] = DIXIT_CARD_SETS.filter(
  (s) => s.available,
).map((s) => s.id);

export const DIXIT_ALL_SET_IDS: DixitCardSetId[] = DIXIT_CARD_SETS.map((s) => s.id);

export function dixitSetLabel(setId: DixitCardSetId): string {
  return DIXIT_CARD_SETS.find((s) => s.id === setId)?.labelTh ?? setId;
}

export function buildDixitSetCardIds(setId: DixitCardSetId, count = DIXIT_CARDS_PER_SET): string[] {
  const ids: string[] = [];
  for (let n = 1; n <= count; n += 1) ids.push(dixitCardId(setId, n));
  return ids;
}

/** Build a shuffled-ready deck from the chosen sets (not shuffled). */
export function buildDixitDeck(setIds: readonly DixitCardSetId[]): string[] {
  const unique = [...new Set(setIds)];
  const deck: string[] = [];
  for (const setId of unique) {
    const def = DIXIT_CARD_SETS.find((s) => s.id === setId);
    if (!def) continue;
    deck.push(...buildDixitSetCardIds(setId, def.count));
  }
  return deck;
}

const CLOUD_BASE = 'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto';

/**
 * Resolve a face URL when Cloudinary mapping exists; otherwise null
 * (client should render a numbered placeholder).
 */
export function dixitCardImageUrl(cardId: string): string | null {
  const publicId = DIXIT_CARD_PUBLIC_IDS[cardId];
  if (!publicId) return null;
  if (DIXIT_CLOUD_VERSION) return `${CLOUD_BASE}/${DIXIT_CLOUD_VERSION}/${publicId}`;
  return `${CLOUD_BASE}/${publicId}`;
}

export function dixitCardBackImageUrl(): string | null {
  if (!DIXIT_CARD_BACK_PUBLIC_ID) return null;
  if (DIXIT_CLOUD_VERSION) {
    return `${CLOUD_BASE}/${DIXIT_CLOUD_VERSION}/${DIXIT_CARD_BACK_PUBLIC_ID}`;
  }
  return `${CLOUD_BASE}/${DIXIT_CARD_BACK_PUBLIC_ID}`;
}
