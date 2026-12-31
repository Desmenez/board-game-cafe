import type { Connect4Color } from 'shared';
import { cn } from '../../../utils/cn';
import { C4_COLOR_LABEL } from '../connect4View';

type Props = {
  color: Connect4Color;
  /** Accessible name. Omit when the disc sits next to a text label. */
  labelled?: boolean;
  className?: string;
};

/** One disc. Fills its box; the box decides the size. */
export function Connect4Disc({ color, labelled = false, className }: Props) {
  return (
    <span
      className={cn('c4-disc', `c4-disc--${color}`, className)}
      role={labelled ? 'img' : undefined}
      aria-label={labelled ? `สี${C4_COLOR_LABEL[color]}` : undefined}
      aria-hidden={labelled ? undefined : true}
    />
  );
}
