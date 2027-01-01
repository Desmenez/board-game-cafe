import { Coins } from 'lucide-react';
import type { CamelUpColor } from 'shared';
import { CAMEL_COLOR_LABEL } from '../lib/camelMeta';

const CAMEL_PATH =
  'M5 23V15Q4 10 9 10Q11 2.5 14.5 2.5Q18 2.5 20 10H21.5L23.5 4.5Q24.5 1.5 27.5 2L30.5 3.5Q31.5 4.5 30.5 6L27 6.5L25.5 14Q25 17 23 17.5V23H19.5V18H9V23Z';

/** One camel, in its racing colour. Fills the width of its box. */
export function Camel({
  color,
  decorative = false,
}: {
  color: CamelUpColor;
  decorative?: boolean;
}) {
  return (
    <svg
      className="cu-camel"
      data-color={color}
      viewBox="0 0 32 24"
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : `อูฐ${CAMEL_COLOR_LABEL[color]}`}
    >
      <path d={CAMEL_PATH} />
    </svg>
  );
}

/** Camels riding on each other; `colors` runs bottom to top. */
export function CamelStack({ colors }: { colors: readonly CamelUpColor[] }) {
  if (colors.length === 0) return null;
  return (
    <span className="cu-stack">
      {colors.map((color) => (
        <Camel key={color} color={color} />
      ))}
    </span>
  );
}

/** A pyramid die showing its roll. */
export function CamelDie({ color, value }: { color: CamelUpColor; value: number }) {
  return (
    <span
      className="cu-die"
      data-color={color}
      aria-label={`ลูกเต๋า${CAMEL_COLOR_LABEL[color]} ออก ${value}`}
    >
      {value}
    </span>
  );
}

/** One Egyptian Pound on its way to a player. */
export function CamelCoin() {
  return (
    <span className="cu-coin">
      <Coins size={14} aria-hidden />
      +1
    </span>
  );
}
