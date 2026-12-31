export type FanPose = {
  /** Degrees; negative leans left. */
  rotate: number;
  /** Upward offset as a fraction of the card width (centre cards sit highest). */
  lift: number;
};

const FLAT: FanPose = { rotate: 0, lift: 0 };

/** Where a card sits in a held fan: edges lean outward, the centre rides highest. */
export function getFanPose(index: number, count: number): FanPose {
  if (count <= 1) return FLAT;
  const half = (count - 1) / 2;
  const t = (index - half) / half;
  const spread = Math.min(count * 1.6, 10);
  const arc = Math.min(count * 0.018, 0.12);
  return {
    rotate: Math.round(t * spread * 100) / 100,
    lift: Math.round((1 - t * t) * arc * 1000) / 1000,
  };
}

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
  );
}
