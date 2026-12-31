import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { PanelRightOpen } from 'lucide-react';
import { Button } from '../ui';
import { cn } from '../../utils/cn';
import { FlightLayer } from './FlightLayer';
import { Sheet } from './Sheet';
import './game-kit.css';

const DESKTOP_QUERY = '(min-width: 64rem)';

function subscribeDesktop(callback: () => void) {
  if (typeof matchMedia !== 'function') return () => {};
  const query = matchMedia(DESKTOP_QUERY);
  query.addEventListener('change', callback);
  return () => query.removeEventListener('change', callback);
}

function readDesktop() {
  return typeof matchMedia === 'function' && matchMedia(DESKTOP_QUERY).matches;
}

export type GameTableProps = {
  /** `GameTopBar`. */
  topBar: ReactNode;
  /** `SeatList`. Left rail on desktop, strip under the top bar on phone. */
  seats?: ReactNode;
  /** The table or board. The largest zone; scrolls inside itself if the game overflows. */
  children: ReactNode;
  /** Log, rules, scores. Right panel on desktop, bottom sheet on phone. */
  side?: ReactNode;
  /** Title of the sheet and label of the button that opens it on phone. */
  sideLabel?: string;
  /** `ActionBar`. Sits directly under the table, within thumb reach on phone. */
  actions?: ReactNode;
  /**
   * A `Notice` for a rejected move. Floats over the bottom edge of the table,
   * just above the actions, so showing it never moves the layout.
   */
  notice?: ReactNode;
  /** Optional: a hand, a piece tray, or nothing. Not every game has cards. */
  dock?: ReactNode;
  className?: string;
};

/**
 * Page layout for an in-game view: top bar, seats, table, side panel,
 * action bar and an optional dock. Fills the viewport; the table takes
 * whatever is left.
 */
export function GameTable({
  topBar,
  seats,
  children,
  side,
  sideLabel = 'บันทึก',
  actions,
  notice,
  dock,
  className,
}: GameTableProps) {
  const desktop = useSyncExternalStore(subscribeDesktop, readDesktop, () => false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const hasSide = side != null;
  const hasSeats = seats != null;

  return (
    <div
      className={cn('app-night-page gk-table', className)}
      data-seats={hasSeats}
      data-side={hasSide}
    >
      <header className="gk-table__top">{topBar}</header>
      {hasSeats ? <aside className="gk-table__seats">{seats}</aside> : null}
      <main className="gk-table__main">
        <div className="gk-table__surface">{children}</div>
        {actions != null || notice != null || (hasSide && !desktop) ? (
          <div className="gk-table__actions">
            {notice != null ? <div className="gk-table__notice">{notice}</div> : null}
            {hasSide ? (
              <Button
                className="gk-table__side-toggle"
                variant="secondary"
                size="lg"
                aria-haspopup="dialog"
                onClick={() => setSheetOpen(true)}
              >
                <PanelRightOpen size={18} aria-hidden />
                {sideLabel}
              </Button>
            ) : null}
            {actions}
          </div>
        ) : null}
        {dock != null ? <div className="gk-table__dock">{dock}</div> : null}
      </main>
      {hasSide && desktop ? (
        <aside className="gk-table__side" aria-label={sideLabel}>
          <h2 className="gk-table__side-title">{sideLabel}</h2>
          {side}
        </aside>
      ) : null}
      {hasSide && !desktop ? (
        <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title={sideLabel}>
          {side}
        </Sheet>
      ) : null}
      <FlightLayer />
    </div>
  );
}
