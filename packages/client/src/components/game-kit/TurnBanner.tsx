import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { CountdownChip } from './CountdownChip';
import './game-kit.css';

export type TurnBannerTone = 'you' | 'other' | 'waiting';

export type TurnBannerProps = {
  /** `you` = the viewer must act; `other` = someone else's turn; `waiting` = several people / no one. */
  tone?: TurnBannerTone;
  /** What is expected, in a few words: "ตาของคุณ — เล่นการ์ด 1 ใบ". */
  children: ReactNode;
  /** Server deadline for this turn, if the game has one. */
  endsAtMs?: number | null;
  className?: string;
};

/** The one place on screen that says who acts and what they should do. */
export function TurnBanner({ tone = 'other', children, endsAtMs, className }: TurnBannerProps) {
  return (
    <div className={cn('gk-turn', className)} data-tone={tone}>
      {/* The timer sits outside the live region so ticks are not announced. */}
      <span className="gk-turn__label" role="status" aria-live="polite">
        {children}
      </span>
      <CountdownChip endsAtMs={endsAtMs} />
    </div>
  );
}
