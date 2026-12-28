import type { SolstisPending, SolstisPhase } from './types.js';

/**
 * Hand interaction mode for Solstis UI.
 * Deer must accept clicks during `spirit_effect` (not only `turn`).
 */
export type SolstisHandSelectMode = 'none' | 'select' | 'deer_play';

export function solstisHandSelectMode(
  phase: SolstisPhase,
  pending: SolstisPending | null,
): SolstisHandSelectMode {
  if (pending?.kind === 'spirit_effect' && pending.effect.type === 'deer') {
    return 'deer_play';
  }
  if (phase === 'turn') return 'select';
  return 'none';
}

/** Prompt when a hand tile is selected but cannot capture. */
export function solstisUnmatchedHandPrompt(landDrawCount: number): string {
  if (landDrawCount === 0) {
    return 'จับคู่ไม่ได้ — เลือกกระเบื้องอื่นที่จับคู่ได้ หรือข้ามเทิร์น';
  }
  return 'จับคู่ไม่ได้ — กด «เล่น» เพื่อใช้โอกาสที่สอง';
}
