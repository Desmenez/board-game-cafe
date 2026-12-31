import type { CSSProperties, ReactNode } from 'react';
import { cn } from '../../utils/cn';
import './game-kit.css';

export type PieceProps = {
  /** `disc`: token, coin, pawn seen from above. `block`: cube, tile, meeple base. */
  shape?: 'disc' | 'block';
  /** Any CSS colour; the darker edge is derived from it. Defaults to the accent. */
  color?: string;
  /** Edge length, e.g. `2rem`. */
  size?: string;
  /** Accessible name. Omit when the piece is decoration next to a text label. */
  label?: string;
  /** A count or icon drawn on the piece. */
  children?: ReactNode;
  className?: string;
};

/** A physical game piece with thickness. For dice use `Dice` from `components/ui`. */
export function Piece({ shape = 'disc', color, size, label, children, className }: PieceProps) {
  const style = {
    ...(color ? { '--gk-piece': color } : null),
    ...(size ? { '--gk-piece-size': size } : null),
  } as CSSProperties;
  return (
    <span
      className={cn('gk-piece', className)}
      data-shape={shape}
      style={style}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {children}
    </span>
  );
}
