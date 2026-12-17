import type { GameResult } from '../../platform/game.js';

export const CANT_STOP_ID = 'cant-stop';

export const CANT_STOP_MIN_PLAYERS = 2;
export const CANT_STOP_MAX_PLAYERS = 4;
export const CANT_STOP_MAX_RUNNERS = 3;
export const CANT_STOP_WIN_CLAIMS = 3;

/** Columns are dice sums 2…12 left → right on the mountain board. */
export const CANT_STOP_COLUMNS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
export type CantStopColumn = (typeof CANT_STOP_COLUMNS)[number];

/**
 * Spaces per column including the capture (top) space.
 * Index 0 = bottom; `length - 1` = capture.
 */
export const CANT_STOP_COLUMN_LENGTH: Record<CantStopColumn, number> = {
  2: 3,
  3: 5,
  4: 7,
  5: 9,
  6: 11,
  7: 13,
  8: 11,
  9: 9,
  10: 7,
  11: 5,
  12: 3,
};

export const CANT_STOP_COLORS = ['red', 'blue', 'green', 'yellow'] as const;
export type CantStopColor = (typeof CANT_STOP_COLORS)[number];

/** Single source of truth: color id → board marker hex. */
export const CANT_STOP_COLOR_HEX: Record<CantStopColor, string> = {
  red: '#e24b4b',
  blue: '#3d7fd9',
  green: '#2f9e6b',
  yellow: '#e0b12a',
};

/** Single source of truth: color id → Thai label (footer / roster). */
export const CANT_STOP_COLOR_LABEL: Record<CantStopColor, string> = {
  red: 'แดง',
  blue: 'น้ำเงิน',
  green: 'เขียว',
  yellow: 'เหลือง',
};

export const CANT_STOP_LOG_LIMIT = 10;

export type CantStopPhase = 'playing' | 'game_over';

export type CantStopLogKind = 'roll' | 'choose' | 'stop' | 'claim' | 'bust' | 'win' | 'system';

export interface CantStopLogEntry {
  id: string;
  seq: number;
  kind: CantStopLogKind;
  playerId: string | null;
  playerName: string | null;
  color: CantStopColor | null;
  text: string;
  /** Emphasize claim / win lines in the activity panel. */
  highlight?: boolean;
}

/** Persistent bust card until the next roll; also drives the one-shot overlay via `seq`. */
export interface CantStopBustInfo {
  seq: number;
  playerId: string;
  playerName: string;
  color: CantStopColor;
  dice: [number, number, number, number];
  /** Runner column → space lost on bust (for flash overlay). */
  lostRunners: Partial<Record<CantStopColumn, number>>;
}

/**
 * Turn sub-phase derived for the UI (server stores flags + dice).
 * - `roll` — must / may roll
 * - `choose` — pick a legal pairing for the current dice
 * - `decide` — roll again or stop (after at least one successful move)
 */
export type CantStopTurnPhase = 'roll' | 'choose' | 'decide';

export type CantStopAction =
  | { type: 'roll' }
  | { type: 'choose-pairing'; optionId: string }
  | { type: 'stop' };

export interface CantStopPlayer {
  id: string;
  name: string;
  color: CantStopColor;
  /**
   * Permanent marker height per column.
   * Missing key = no marker yet (next runner starts at space 0).
   * Value is space index 0…length-2 while climbing; claimed columns are removed.
   */
  markers: Partial<Record<CantStopColumn, number>>;
}

/** One legal way to resolve the current dice. */
export interface CantStopPairingOption {
  id: string;
  /** The two pairs of face values that form this pairing. */
  pairs: [[number, number], [number, number]];
  /** The two pair sums (order matches `pairs`). */
  sums: [CantStopColumn, CantStopColumn];
  /**
   * Columns advanced by this option, in apply order.
   * Length 1 = only one sum used; length 2 = both (or same column twice).
   */
  moves: CantStopColumn[];
}

export interface CantStopState {
  phase: CantStopPhase;
  playerOrder: string[];
  currentPlayerId: string;
  players: Record<string, CantStopPlayer>;
  /** Closed columns → claiming player id. */
  claimedColumns: Partial<Record<CantStopColumn, string>>;
  /** Neutral runners this turn: column → space index. */
  runners: Partial<Record<CantStopColumn, number>>;
  /** Current roll while choosing; null after choose / before first roll of turn. */
  dice: [number, number, number, number] | null;
  /**
   * Latest four dice faces shown to everyone in the side panel.
   * Updated on every roll (including bust); kept until the next roll.
   */
  lastDice: [number, number, number, number] | null;
  /** Legal options for `dice` (empty when not choosing). */
  pairingOptions: CantStopPairingOption[];
  /** True after the first roll of the turn (bust or success). */
  hasRolledThisTurn: boolean;
  /**
   * True after a successful pairing this turn — player may Stop.
   * Cleared on bust / end of turn.
   */
  canStop: boolean;
  lastEvent: string;
  lastBust: boolean;
  /** Bust card + overlay payload; cleared when the next player rolls. */
  lastBustInfo: CantStopBustInfo | null;
  /** Monotonic id for log / bust sequences. */
  eventSeq: number;
  /** Newest-first activity log (bounded). */
  log: CantStopLogEntry[];
  result: GameResult | null;
}

export interface CantStopPublicPlayer {
  id: string;
  name: string;
  color: CantStopColor;
  markers: Partial<Record<CantStopColumn, number>>;
  claimed: CantStopColumn[];
  claimCount: number;
}

export interface CantStopPlayerView {
  phase: CantStopPhase;
  turnPhase: CantStopTurnPhase;
  playerOrder: string[];
  currentPlayerId: string;
  canAct: boolean;
  players: CantStopPublicPlayer[];
  claimedColumns: Partial<Record<CantStopColumn, string>>;
  runners: Partial<Record<CantStopColumn, number>>;
  /** Active player's runner count this turn (0…3). */
  runnerCount: number;
  dice: [number, number, number, number] | null;
  /** Latest dice for the side panel (everyone). */
  lastDice: [number, number, number, number] | null;
  /**
   * Pairing options while `turnPhase === 'choose'` — visible to everyone
   * (interactive only when `canAct`).
   */
  pairingOptions: CantStopPairingOption[];
  hasRolledThisTurn: boolean;
  canStop: boolean;
  canRoll: boolean;
  lastEvent: string;
  lastBust: boolean;
  lastBustInfo: CantStopBustInfo | null;
  log: CantStopLogEntry[];
  result: GameResult | null;
}

export function cantStopFormatMoves(moves: readonly CantStopColumn[]): string {
  if (moves.length === 2 && moves[0] === moves[1]) {
    return `เดิน ${moves[0]} สองช่อง`;
  }
  if (moves.length === 2) {
    return `เดิน ${moves[0]} และ ${moves[1]}`;
  }
  return `เดิน ${moves[0]}`;
}

export function cantStopFormatPairSums(sums: readonly [CantStopColumn, CantStopColumn]): string {
  return `${sums[0]} + ${sums[1]}`;
}

export function isCantStopColumn(value: number): value is CantStopColumn {
  return (CANT_STOP_COLUMNS as readonly number[]).includes(value);
}

export function cantStopColumnLength(column: CantStopColumn): number {
  return CANT_STOP_COLUMN_LENGTH[column];
}

export function cantStopTopSpace(column: CantStopColumn): number {
  return CANT_STOP_COLUMN_LENGTH[column] - 1;
}

/** Next space if placing/moving a runner from permanent marker (or bottom). */
export function cantStopNextFromMarker(
  column: CantStopColumn,
  markerPos: number | undefined,
): number {
  if (markerPos == null) return 0;
  return Math.min(markerPos + 1, cantStopTopSpace(column));
}

/**
 * Three ways to split four dice into two pairs (by index).
 * Returns face-value pairs; caller sums them.
 */
export function cantStopRawPairings(
  dice: readonly [number, number, number, number],
): Array<[[number, number], [number, number]]> {
  const [a, b, c, d] = dice;
  return [
    [
      [a, b],
      [c, d],
    ],
    [
      [a, c],
      [b, d],
    ],
    [
      [a, d],
      [b, c],
    ],
  ];
}

function sumKey(sums: readonly [number, number]): string {
  const [x, y] = sums[0] <= sums[1] ? sums : [sums[1], sums[0]];
  return `${x}+${y}`;
}

/**
 * Build unique pairings (dedupe identical sum multisets).
 * Keeps the first raw pairing that produces each sum multiset.
 */
export function cantStopUniquePairings(dice: readonly [number, number, number, number]): Array<{
  pairs: [[number, number], [number, number]];
  sums: [CantStopColumn, CantStopColumn];
}> {
  const seen = new Set<string>();
  const out: Array<{
    pairs: [[number, number], [number, number]];
    sums: [CantStopColumn, CantStopColumn];
  }> = [];
  for (const pairs of cantStopRawPairings(dice)) {
    const s0 = pairs[0][0] + pairs[0][1];
    const s1 = pairs[1][0] + pairs[1][1];
    if (!isCantStopColumn(s0) || !isCantStopColumn(s1)) continue;
    const sums: [CantStopColumn, CantStopColumn] = [s0, s1];
    const key = sumKey(sums);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ pairs, sums });
  }
  return out;
}

export interface CantStopRunnerSnapshot {
  runners: Partial<Record<CantStopColumn, number>>;
  claimedColumns: Partial<Record<CantStopColumn, string>>;
  markers: Partial<Record<CantStopColumn, number>>;
}

function runnerCount(runners: Partial<Record<CantStopColumn, number>>): number {
  return Object.keys(runners).length;
}

/**
 * Whether `column` can take one advance given current runners/markers/claims.
 * Closed = claimed by anyone, or own runner already on the capture space.
 */
export function cantStopCanUseColumn(
  snap: CantStopRunnerSnapshot,
  column: CantStopColumn,
): boolean {
  if (snap.claimedColumns[column]) return false;
  const runnerPos = snap.runners[column];
  if (runnerPos != null) {
    return runnerPos < cantStopTopSpace(column);
  }
  if (runnerCount(snap.runners) >= CANT_STOP_MAX_RUNNERS) return false;
  const next = cantStopNextFromMarker(column, snap.markers[column]);
  // Marker should never sit on top without a claim; still guard.
  if (snap.markers[column] != null && snap.markers[column]! >= cantStopTopSpace(column)) {
    return false;
  }
  return next <= cantStopTopSpace(column);
}

export function cantStopApplyColumn(
  snap: CantStopRunnerSnapshot,
  column: CantStopColumn,
): CantStopRunnerSnapshot {
  const runners = { ...snap.runners };
  const existing = runners[column];
  if (existing != null) {
    runners[column] = Math.min(existing + 1, cantStopTopSpace(column));
  } else {
    runners[column] = cantStopNextFromMarker(column, snap.markers[column]);
  }
  return { ...snap, runners };
}

/**
 * Legal resolve options for one pairing.
 * - If both sums can be applied in sequence → one option that plays both.
 * - Else offer each individually playable sum (only-A / only-B).
 * - Same sum twice advances twice when possible (stops at top).
 */
export function cantStopOptionsForPairing(
  snap: CantStopRunnerSnapshot,
  pairs: [[number, number], [number, number]],
  sums: [CantStopColumn, CantStopColumn],
  idPrefix: string,
): CantStopPairingOption[] {
  const [sumA, sumB] = sums;

  if (sumA === sumB) {
    if (!cantStopCanUseColumn(snap, sumA)) return [];
    const afterOne = cantStopApplyColumn(snap, sumA);
    const moves: CantStopColumn[] = [sumA];
    if (cantStopCanUseColumn(afterOne, sumA)) moves.push(sumA);
    return [
      {
        id: `${idPrefix}:${sumA}x${moves.length}`,
        pairs,
        sums,
        moves,
      },
    ];
  }

  const canA = cantStopCanUseColumn(snap, sumA);
  const canB = cantStopCanUseColumn(snap, sumB);

  let bothOrder: CantStopColumn[] | null = null;
  if (canA) {
    const afterA = cantStopApplyColumn(snap, sumA);
    if (cantStopCanUseColumn(afterA, sumB)) bothOrder = [sumA, sumB];
  }
  if (!bothOrder && canB) {
    const afterB = cantStopApplyColumn(snap, sumB);
    if (cantStopCanUseColumn(afterB, sumA)) bothOrder = [sumB, sumA];
  }

  if (bothOrder) {
    return [
      {
        id: `${idPrefix}:both:${bothOrder[0]}-${bothOrder[1]}`,
        pairs,
        sums,
        moves: bothOrder,
      },
    ];
  }

  const options: CantStopPairingOption[] = [];
  if (canA) {
    options.push({
      id: `${idPrefix}:only:${sumA}`,
      pairs,
      sums,
      moves: [sumA],
    });
  }
  if (canB) {
    options.push({
      id: `${idPrefix}:only:${sumB}`,
      pairs,
      sums,
      moves: [sumB],
    });
  }
  return options;
}

/**
 * All legal UI options for a dice roll.
 * Any pairing with ≥1 playable sum is offered — even if another pairing plays both.
 */
export function cantStopLegalPairingOptions(
  snap: CantStopRunnerSnapshot,
  dice: readonly [number, number, number, number],
): CantStopPairingOption[] {
  const options: CantStopPairingOption[] = [];
  const seenIds = new Set<string>();
  cantStopUniquePairings(dice).forEach((pairing, index) => {
    const built = cantStopOptionsForPairing(snap, pairing.pairs, pairing.sums, `p${index}`);
    for (const opt of built) {
      // Dedupe identical move results from mirror only-A / only-B with same sum.
      const dedupeKey = `${opt.sums[0]}-${opt.sums[1]}|${opt.moves.join(',')}`;
      if (seenIds.has(dedupeKey)) continue;
      seenIds.add(dedupeKey);
      options.push(opt);
    }
  });
  return options;
}

export function cantStopTurnPhase(state: {
  dice: CantStopState['dice'];
  canStop: boolean;
  phase: CantStopPhase;
}): CantStopTurnPhase {
  if (state.phase === 'game_over') return 'decide';
  if (state.dice != null) return 'choose';
  if (state.canStop) return 'decide';
  return 'roll';
}

export function cantStopClaimedList(
  claimedColumns: Partial<Record<CantStopColumn, string>>,
  playerId: string,
): CantStopColumn[] {
  return CANT_STOP_COLUMNS.filter((col) => claimedColumns[col] === playerId);
}
