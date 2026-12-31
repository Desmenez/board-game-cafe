import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';
import './game-kit.css';

export type ActionBarProps = {
  /** One line saying what the buttons will do or why they are disabled. */
  hint?: ReactNode;
  /**
   * What is about to be confirmed, as pieces: tokens being taken, cards picked, a
   * progress count. Sits beside the buttons, so it stays next to the thing that commits it.
   */
  tray?: ReactNode;
  /** `Button`s. At most one `variant="primary"`; put it last. Omit when there is nothing to press. */
  children?: ReactNode;
  /** Keeps hint, tray and buttons on one row on phone too. Use with a short hint or a tray. */
  inline?: boolean;
  /** Keeps the bar as tall as its buttons when it has none, so the table above never resizes. */
  steady?: boolean;
  ariaLabel?: string;
  className?: string;
};

/** The viewer's actions for this turn. Buttons share the row equally on phone. */
export function ActionBar({
  hint,
  tray,
  children,
  inline = false,
  steady = false,
  ariaLabel = 'การกระทำ',
  className,
}: ActionBarProps) {
  const hasButtons = children != null && children !== false;
  return (
    <div
      className={cn('gk-actions', className)}
      role="group"
      aria-label={ariaLabel}
      data-inline={inline || undefined}
      data-steady={steady || undefined}
      data-tray={tray != null || undefined}
    >
      {hint != null ? <p className="gk-actions__hint">{hint}</p> : null}
      {tray != null ? <div className="gk-actions__tray">{tray}</div> : null}
      {hasButtons ? <div className="gk-actions__buttons">{children}</div> : null}
    </div>
  );
}
