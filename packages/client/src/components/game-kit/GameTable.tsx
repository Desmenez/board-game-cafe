import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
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

/**
 * Publishes two measurements as CSS variables on `<html>`, for things that float over the
 * table from outside it:
 * - `--gk-top-bottom`: where the top bar ends, so the your-turn toast can open under it
 *   on phone instead of over the title, leave button and turn banner.
 * - `--gk-dock-space`: the room under the action bar, so the bar can step above a
 *   `PlayerHand` that is opened over the dock (see `--player-hand-open-height`).
 */
function useTableMeasurements(hasDock: boolean) {
  const topRef = useRef<HTMLElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const measure = () => {
      const top = topRef.current;
      if (top) {
        root.style.setProperty(
          '--gk-top-bottom',
          `${Math.round(top.getBoundingClientRect().bottom)}px`,
        );
      }
      const underActions = dockRef.current
        ? dockRef.current.getBoundingClientRect().top
        : mainRef.current?.getBoundingClientRect().bottom;
      if (underActions != null) {
        root.style.setProperty(
          '--gk-dock-space',
          `${Math.max(0, Math.round(window.innerHeight - underActions))}px`,
        );
      }
    };
    measure();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    for (const el of [topRef.current, mainRef.current, dockRef.current]) {
      if (el) observer?.observe(el);
    }
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
      root.style.removeProperty('--gk-top-bottom');
      root.style.removeProperty('--gk-dock-space');
    };
  }, [hasDock]);

  return { topRef, mainRef, dockRef };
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
  const { topRef, mainRef, dockRef } = useTableMeasurements(dock != null);

  return (
    <div
      className={cn('app-night-page gk-table', className)}
      data-seats={hasSeats}
      data-side={hasSide}
    >
      <header ref={topRef} className="gk-table__top">
        {topBar}
      </header>
      {hasSeats ? <aside className="gk-table__seats">{seats}</aside> : null}
      <main ref={mainRef} className="gk-table__main">
        <div className="gk-table__surface">{children}</div>
        {actions != null || notice != null || (hasSide && !desktop) ? (
          // Tapping the actions must not fold an opened hand away under the finger.
          <div className="gk-table__actions" data-player-hand-keep-open>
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
        {dock != null ? (
          <div ref={dockRef} className="gk-table__dock">
            {dock}
          </div>
        ) : null}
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
