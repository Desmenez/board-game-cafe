// ============================================================
// 6 nimmt! — deck, bullheads, Cloudinary versions
// ============================================================

export const SIX_NIMMT_ID = '6-nimmt';
export const SIX_NIMMT_TITLE = '6 nimmt!';
export const SIX_NIMMT_ACHIEVEMENT_TITLE = 'เจ้าพ่อหลบหัววัว!';

export const SIX_NIMMT_MIN_PLAYERS = 2;
export const SIX_NIMMT_MAX_PLAYERS = 10;
export const SIX_NIMMT_HAND_SIZE = 10;
export const SIX_NIMMT_ROW_COUNT = 4;
export const SIX_NIMMT_ROW_MAX_BEFORE_TAKE = 5;
export const SIX_NIMMT_FULL_DECK_MAX = 104;
export const SIX_NIMMT_TOTAL_BULLHEADS = 171;

export const SIX_NIMMT_CLOUD_FOLDER = 'board-game-cafe/6-nimmt';
export const SIX_NIMMT_COVER_VERSION = 1797734609;
export const SIX_NIMMT_BULLHEAD_VERSION = 1797734609;
export const SIX_NIMMT_CARD_BACK_VERSION = 1797733869;
export const SIX_NIMMT_TABLE_BG_VERSION = 1797733871;

export const SIX_NIMMT_CARD_VERSIONS: Record<number, number> = {
  1: 1797734609,
  2: 1797734609,
  3: 1797734609,
  4: 1797734609,
  5: 1797734609,
  6: 1797734609,
  7: 1797734611,
  8: 1797734611,
  9: 1797734611,
  10: 1797734611,
  11: 1797734611,
  12: 1797734612,
  13: 1797734611,
  14: 1797734611,
  15: 1797734613,
  16: 1797734613,
  17: 1797734614,
  18: 1797734613,
  19: 1797734613,
  20: 1797734614,
  21: 1797734614,
  22: 1797734614,
  23: 1797734615,
  24: 1797734615,
  25: 1797734616,
  26: 1797734616,
  27: 1797734616,
  28: 1797734616,
  29: 1797734616,
  30: 1797734616,
  31: 1797734617,
  32: 1797734617,
  33: 1797734618,
  34: 1797734618,
  35: 1797734618,
  36: 1797734619,
  37: 1797734618,
  38: 1797734619,
  39: 1797734619,
  40: 1797734620,
  41: 1797734620,
  42: 1797734620,
  43: 1797734620,
  44: 1797734620,
  45: 1797734621,
  46: 1797734621,
  47: 1797734621,
  48: 1797734622,
  49: 1797734622,
  50: 1797734622,
  51: 1797734623,
  52: 1797734622,
  53: 1797734623,
  54: 1797734624,
  55: 1797734624,
  56: 1797734624,
  57: 1797734624,
  58: 1797734625,
  59: 1797734625,
  60: 1797734625,
  61: 1797734625,
  62: 1797734626,
  63: 1797734626,
  64: 1797734626,
  65: 1797734627,
  66: 1797734627,
  67: 1797734627,
  68: 1797734628,
  69: 1797734628,
  70: 1797734628,
  71: 1797734628,
  72: 1797734628,
  73: 1797734629,
  74: 1797734629,
  75: 1797734630,
  76: 1797734630,
  77: 1797734630,
  78: 1797734630,
  79: 1797734630,
  80: 1797734630,
  81: 1797734631,
  82: 1797734632,
  83: 1797734632,
  84: 1797734632,
  85: 1797734632,
  86: 1797734632,
  87: 1797734632,
  88: 1797734632,
  89: 1797734633,
  90: 1797734634,
  91: 1797734634,
  92: 1797734634,
  93: 1797734635,
  94: 1797734634,
  95: 1797734635,
  96: 1797734635,
  97: 1797734635,
  98: 1797734636,
  99: 1797734636,
  100: 1797734637,
  101: 1797734637,
  102: 1797734637,
  103: 1797734637,
  104: 1797734637,
};

/** Official AMIGO bullhead values. */
export function bullheadsForCard(value: number): number {
  if (value === 55) return 7;
  if (value % 11 === 0) return 5; // 11, 22, 33, 44, 66, 77, 88, 99
  if (value % 10 === 0) return 3; // 10, 20, ..., 100
  if (value % 5 === 0) return 2; // 5, 15, ..., 95
  return 1;
}

export function bullheadsForCards(cards: readonly number[]): number {
  return cards.reduce((sum, c) => sum + bullheadsForCard(c), 0);
}

/** Tactics deck max = 10 * playerCount + 4 (every card dealt). */
export function sixNimmtDeckMax(playerCount: number, deckMode: 'standard' | 'tactics'): number {
  if (deckMode === 'tactics') return 10 * playerCount + 4;
  return SIX_NIMMT_FULL_DECK_MAX;
}

export function createSixNimmtDeck(maxCard: number): number[] {
  const deck: number[] = [];
  for (let n = 1; n <= maxCard; n += 1) deck.push(n);
  return deck;
}

export function shuffleSixNimmtDeck(
  deck: readonly number[],
  random: () => number = Math.random,
): number[] {
  const a = [...deck];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export function sixNimmtCardPublicId(n: number): string {
  const padded = String(n).padStart(3, '0');
  const version = SIX_NIMMT_CARD_VERSIONS[n];
  if (version == null) {
    throw new Error(`Missing Cloudinary version for 6 nimmt! card ${n}`);
  }
  return `v${version}/${SIX_NIMMT_CLOUD_FOLDER}/cards/card-${padded}`;
}

/** Tier color for CSS fallback when card image fails to load. */
export function sixNimmtCardTier(
  value: number,
): 'legendary' | 'epic' | 'rare' | 'uncommon' | 'common' {
  const b = bullheadsForCard(value);
  if (b >= 7) return 'legendary';
  if (b >= 5) return 'epic';
  if (b >= 3) return 'rare';
  if (b >= 2) return 'uncommon';
  return 'common';
}

/**
 * Among rows whose last card is < `card`, pick the one with smallest difference
 * (highest last card still below `card`). Returns null if no eligible row (low card).
 */
export function findSixNimmtTargetRow(
  rows: readonly (readonly number[])[],
  card: number,
): number | null {
  let bestIndex: number | null = null;
  let bestLast = -Infinity;
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i]!;
    const last = row[row.length - 1];
    if (last == null) continue;
    if (last < card && last > bestLast) {
      bestLast = last;
      bestIndex = i;
    }
  }
  return bestIndex;
}

export function isSixNimmtLowCard(rows: readonly (readonly number[])[], card: number): boolean {
  return findSixNimmtTargetRow(rows, card) === null;
}
