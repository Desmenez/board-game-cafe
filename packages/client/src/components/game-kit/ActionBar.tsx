import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';
import './game-kit.css';

export type ActionBarProps = {
  /** One line saying what the buttons will do or why they are disabled. */
  hint?: ReactNode;
  /** `Button`s. At most one `variant="primary"`; put it last. */
  children: ReactNode;
  ariaLabel?: string;
  className?: string;
};

/** The viewer's actions for this turn. Buttons share the row equally on phone. */
export function ActionBar({ hint, children, ariaLabel = 'การกระทำ', className }: ActionBarProps) {
  return (
    <div className={cn('gk-actions', className)} role="group" aria-label={ariaLabel}>
      {hint != null ? <p className="gk-actions__hint">{hint}</p> : null}
      <div className="gk-actions__buttons">{children}</div>
    </div>
  );
}
