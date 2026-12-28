import {
  BTC_COLUMNS_4,
  BTC_COLUMNS_5,
  btcQuestionById,
  type BtcColumn,
  type BtcTile,
} from './catalog.js';

function columnsFor(tiles: readonly BtcTile[]): readonly BtcColumn[] {
  return tiles.length === 4 ? BTC_COLUMNS_4 : BTC_COLUMNS_5;
}

function positionLabel(tiles: readonly BtcTile[], index: number): string {
  return columnsFor(tiles)[index] ?? String(index);
}

function formatPositions(tiles: readonly BtcTile[], indices: number[]): string {
  if (indices.length === 0) return 'ไม่มี';
  return indices.map((i) => positionLabel(tiles, i)).join(', ');
}

/** Format groups like "a and b; c, d and e" (Thai: "a และ b; c, d และ e"). */
export function btcFormatGroups(tiles: readonly BtcTile[], groups: number[][]): string {
  if (groups.length === 0) return 'ไม่มี';
  return groups
    .map((g) => {
      const labels = g.map((i) => positionLabel(tiles, i));
      if (labels.length === 1) return labels[0]!;
      if (labels.length === 2) return `${labels[0]} และ ${labels[1]}`;
      const head = labels.slice(0, -1).join(', ');
      return `${head} และ ${labels[labels.length - 1]}`;
    })
    .join('; ');
}

/** Adjacent same-color runs of length ≥ 2. Green 5s count as the same color. */
export function btcSameColorGroups(tiles: readonly BtcTile[]): number[][] {
  const groups: number[][] = [];
  let start = 0;
  for (let i = 1; i <= tiles.length; i += 1) {
    const ended = i === tiles.length || tiles[i]!.color !== tiles[start]!.color;
    if (ended) {
      if (i - start >= 2) {
        groups.push(Array.from({ length: i - start }, (_, k) => start + k));
      }
      start = i;
    }
  }
  return groups;
}

/**
 * Adjacent consecutive-number runs of length ≥ 2.
 * Implementation decision (section 10): join only when next === prev + 1
 * (so 3,3,4 splits between the duplicate 3s).
 */
export function btcConsecutiveGroups(tiles: readonly BtcTile[]): number[][] {
  const groups: number[][] = [];
  let run: number[] = [0];
  for (let i = 1; i < tiles.length; i += 1) {
    if (tiles[i]!.value === tiles[i - 1]!.value + 1) {
      run.push(i);
    } else {
      if (run.length >= 2) groups.push(run);
      run = [i];
    }
  }
  if (run.length >= 2) groups.push(run);
  return groups;
}

/** Count of equal-number pairs (each duplicated value = 1 pair). */
export function btcCountPairs(tiles: readonly BtcTile[]): number {
  const counts = new Map<number, number>();
  for (const t of tiles) {
    counts.set(t.value, (counts.get(t.value) ?? 0) + 1);
  }
  let pairs = 0;
  for (const c of counts.values()) {
    pairs += Math.floor(c / 2);
  }
  return pairs;
}

export function btcAnswerQuestion(
  tiles: readonly BtcTile[],
  questionId: number,
  choice?: number,
): string {
  const def = btcQuestionById(questionId);
  if (!def) throw new Error(`Unknown question ${questionId}`);
  if (def.choices) {
    if (choice == null || !def.choices.includes(choice)) {
      throw new Error(`Question ${questionId} requires choice ${def.choices.join(' or ')}`);
    }
  }

  switch (def.kind) {
    case 'sum_left3': {
      if (tiles.length < 3) return '0';
      return String(tiles[0]!.value + tiles[1]!.value + tiles[2]!.value);
    }
    case 'sum_mid3': {
      // b+c+d for 5 tiles
      if (tiles.length < 5) return '0';
      return String(tiles[1]!.value + tiles[2]!.value + tiles[3]!.value);
    }
    case 'sum_right3': {
      if (tiles.length < 3) return '0';
      const n = tiles.length;
      return String(tiles[n - 3]!.value + tiles[n - 2]!.value + tiles[n - 1]!.value);
    }
    case 'sum_all':
      return String(tiles.reduce((s, t) => s + t.value, 0));
    case 'count_black':
      return String(tiles.filter((t) => t.color === 'black').length);
    case 'count_white':
      return String(tiles.filter((t) => t.color === 'white').length);
    case 'same_color_groups':
      return btcFormatGroups(tiles, btcSameColorGroups(tiles));
    case 'sum_black':
      return String(tiles.filter((t) => t.color === 'black').reduce((s, t) => s + t.value, 0));
    case 'sum_white':
      return String(tiles.filter((t) => t.color === 'white').reduce((s, t) => s + t.value, 0));
    case 'consecutive_groups':
      return btcFormatGroups(tiles, btcConsecutiveGroups(tiles));
    case 'where_0':
      return formatPositions(
        tiles,
        tiles.map((t, i) => (t.value === 0 ? i : -1)).filter((i) => i >= 0),
      );
    case 'where_1_or_2':
    case 'where_3_or_4':
    case 'where_6_or_7':
    case 'where_8_or_9':
      return formatPositions(
        tiles,
        tiles.map((t, i) => (t.value === choice ? i : -1)).filter((i) => i >= 0),
      );
    case 'where_5':
      return formatPositions(
        tiles,
        tiles.map((t, i) => (t.value === 5 ? i : -1)).filter((i) => i >= 0),
      );
    case 'middle_gt_4': {
      if (tiles.length < 5) return 'ไม่';
      const mid = tiles[2]!;
      return mid.value > 4 ? 'ใช่' : 'ไม่';
    }
    case 'diff_hi_lo': {
      if (tiles.length === 0) return '0';
      return String(tiles[tiles.length - 1]!.value - tiles[0]!.value);
    }
    case 'count_pairs':
      return String(btcCountPairs(tiles));
    case 'count_even':
      return String(tiles.filter((t) => t.value % 2 === 0).length);
    case 'count_odd':
      return String(tiles.filter((t) => t.value % 2 === 1).length);
    default: {
      const _exhaustive: never = def.kind;
      return _exhaustive;
    }
  }
}
