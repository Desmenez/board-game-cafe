import { useRef, type ReactNode } from 'react';
import type { GameMeta } from 'shared';
import { catalogCoverImgOnError, getCatalogThumb } from '../../gameCatalogDisplay';
import { cn } from '../../utils/cn';
import { Icon } from '../ui/Icon';

interface TileProps {
  game: GameMeta;
  onPick: (game: GameMeta) => void;
  disabled?: boolean;
  busy?: boolean;
  /** Extra line under the name, e.g. a link to the leaderboard. */
  footer?: ReactNode;
  className?: string;
}

/** A game cover that opens a room. Used in rows on the home page and in the catalog grid. */
export function GameTile({ game, onPick, disabled, busy, footer, className }: TileProps) {
  const thumb = getCatalogThumb(game);
  return (
    <div className={cn('game-tile', className)}>
      <button
        type="button"
        className="game-tile-cover"
        onClick={() => onPick(game)}
        disabled={disabled}
        aria-busy={busy}
        aria-label={`สร้างห้อง ${game.name}`}
      >
        {thumb ? (
          <img
            src={thumb}
            alt=""
            loading="lazy"
            draggable={false}
            onError={(e) => catalogCoverImgOnError(game.id, e)}
          />
        ) : (
          <Icon name="gamepad" size={40} />
        )}
        <span className="game-tile-cta" aria-hidden>
          <Icon name={busy ? 'loading' : 'play'} size={16} spin={busy} />
          {busy ? 'กำลังเปิดห้อง…' : 'สร้างห้อง'}
        </span>
      </button>
      <div className="game-tile-meta">
        <strong>{game.name}</strong>
        <span>
          {game.minPlayers === game.maxPlayers
            ? `${game.minPlayers} คน`
            : `${game.minPlayers}–${game.maxPlayers} คน`}
        </span>
      </div>
      {footer}
    </div>
  );
}

interface RowProps {
  id: string;
  title: string;
  hint?: string;
  action?: ReactNode;
  children: ReactNode;
}

/** A titled strip that scrolls sideways (native scroll + snap, arrow buttons on desktop). */
export function BrowseRow({ id, title, hint, action, children }: RowProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const scrollBy = (direction: 1 | -1) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: 'smooth' });
  };
  return (
    <section className="browse-row" aria-labelledby={id}>
      <div className="browse-row-head">
        <h2 id={id}>{title}</h2>
        {hint ? <span>{hint}</span> : null}
        <div className="browse-row-tools">
          {action}
          <button
            type="button"
            className="browse-row-arrow"
            aria-label={`เลื่อน ${title} ไปทางซ้าย`}
            onClick={() => scrollBy(-1)}
          >
            <Icon name="chevronLeft" size={20} />
          </button>
          <button
            type="button"
            className="browse-row-arrow"
            aria-label={`เลื่อน ${title} ไปทางขวา`}
            onClick={() => scrollBy(1)}
          >
            <Icon name="chevronRight" size={20} />
          </button>
        </div>
      </div>
      <div className="browse-row-strip" ref={scroller}>
        {children}
      </div>
    </section>
  );
}
