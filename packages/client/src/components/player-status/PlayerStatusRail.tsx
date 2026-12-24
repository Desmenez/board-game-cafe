import { useRef, useState, useSyncExternalStore, type ReactNode, type Ref } from 'react';
import { flushSync } from 'react-dom';
import { ChevronRight, GripHorizontal, GripVertical } from 'lucide-react';
import {
  NameplateFrameVideo,
  PlayerAvatar,
  PlayerAvatarIconBadge,
  PlayerNameplate,
  nameplateFrameProps,
  usePlayerAvatar,
} from '../player-avatar';
import type { RosterSeat } from '../player-roster';
import { Badge } from '../ui';
import { cn } from '../../utils/cn';
import { useRailDock } from './useRailDock';
import './player-status-rail.css';

const WIDE_QUERY = '(min-width: 1440px)';

function subscribeWide(callback: () => void) {
  if (typeof matchMedia !== 'function') return () => {};
  const wide = matchMedia(WIDE_QUERY);
  wide.addEventListener('change', callback);
  return () => wide.removeEventListener('change', callback);
}

function readWide() {
  return typeof matchMedia === 'function' && matchMedia(WIDE_QUERY).matches;
}

function readCompact(key: string) {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function writeCompact(key: string, compact: boolean) {
  try {
    localStorage.setItem(key, compact ? '1' : '0');
  } catch {
    /* private mode */
  }
}

export type PlayerStatusRailProps = {
  seats: RosterSeat[];
  myId: string;
  ariaLabel?: string;
  /** Extra header controls, such as a mute button. */
  headerActions?: ReactNode;
  /** Short line under the player count. */
  meta?: ReactNode;
  footer?: ReactNode;
  /** localStorage key for the desktop collapsed state. */
  storageKey?: string;
  className?: string;
  ref?: Ref<HTMLElement>;
};

export function PlayerStatusRail({
  seats,
  myId,
  ariaLabel = 'สถานะผู้เล่น',
  headerActions,
  meta,
  footer,
  storageKey = 'player-status.compact',
  className,
  ref,
}: PlayerStatusRailProps) {
  const [open, setOpen] = useState(false);
  const [compact, setCompact] = useState(() => readCompact(storageKey));
  const desktop = useSyncExternalStore(subscribeWide, readWide, () => false);
  const railRef = useRef<HTMLElement | null>(null);
  const dock = useRailDock(desktop, railRef);
  const horizontal = dock.dock.edge === 'top' || dock.dock.edge === 'bottom';

  function toggle() {
    const update = () => {
      if (desktop) {
        setCompact((value) => {
          const next = !value;
          writeCompact(storageKey, next);
          return next;
        });
        return;
      }
      setOpen((value) => !value);
    };
    const reduced =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || reduced) {
      update();
      return;
    }
    document.startViewTransition(() => flushSync(update));
  }

  const expanded = desktop ? !compact : open;
  const activeSeats = seats.filter((seat) => seat.active);
  const turnLabel = activeSeats.length > 0 ? turnCalloutLabel(activeSeats, myId) : null;

  return (
    <aside
      ref={(node) => {
        railRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      }}
      className={cn('player-status-rail', className)}
      data-open={open}
      data-compact={compact}
      data-dragging={dock.dragging ? 'true' : undefined}
      aria-label={ariaLabel}
      onPointerDown={dock.onPointerDown}
      onClickCapture={dock.onClickCapture}
    >
      <header>
        {desktop ? (
          <button
            type="button"
            className="player-status-rail__drag"
            aria-label="ลากเพื่อย้ายแถบผู้เล่นตามขอบจอ"
            title="ลากตามขอบจอ"
            onKeyDown={dock.onHandleKeyDown}
          >
            {horizontal ? <GripHorizontal size={18} /> : <GripVertical size={18} />}
          </button>
        ) : null}
        <div className="player-status-rail__heading">
          <strong>ผู้เล่น · {seats.length}</strong>
          {meta ? <div className="player-status-rail__meta">{meta}</div> : null}
        </div>
        {headerActions}
        <button
          type="button"
          className="player-status-rail__expand"
          aria-label="แสดงรายละเอียดผู้เล่น"
          aria-expanded={expanded}
          onClick={toggle}
        >
          <ChevronRight size={18} />
        </button>
      </header>
      {turnLabel ? (
        <p className="player-status-rail__turn" role="status" aria-live="polite">
          {turnLabel}
        </p>
      ) : null}
      <div className="player-status-rail__seats">
        {seats.map((seat) => (
          <PlayerStatusSeat key={seat.id} seat={seat} myId={myId} />
        ))}
      </div>
      {footer ? <div className="player-status-rail__footer">{footer}</div> : null}
    </aside>
  );
}

function turnCalloutLabel(seats: RosterSeat[], myId: string) {
  if (seats.length === 1) {
    const seat = seats[0]!;
    return seat.id === myId ? 'ตาของคุณ' : `ตาของ ${seat.name}`;
  }
  return `กำลังเล่น · ${seats.map((seat) => seat.name).join(', ')}`;
}

function PlayerStatusSeat({ seat, myId }: { seat: RosterSeat; myId: string }) {
  const isMe = seat.id === myId;
  const mutedLabel = seat.muted && seat.mutedLabel ? seat.mutedLabel : null;
  const interactive = typeof seat.onClick === 'function';
  const roomSeat = usePlayerAvatar(seat.id);
  const nameplateId = seat.equippedNameplateId ?? roomSeat?.equippedNameplateId;
  const titleId = seat.equippedTitleId ?? roomSeat?.equippedTitleId;
  const iconId = seat.equippedIconId ?? roomSeat?.equippedIconId;
  const chipId = seat.equippedChipId ?? roomSeat?.equippedChipId;
  const frame = nameplateFrameProps(nameplateId);
  const statusContent =
    seat.status == null ? null : typeof seat.status === 'string' ? (
      <Badge size="sm" variant="default">
        {seat.status}
      </Badge>
    ) : (
      seat.status
    );
  const label = `${seat.name}${seat.active ? ' กำลังเล่น' : ''}${isMe ? ' คุณ' : ''}`;
  const seatClassName = cn('player-status-rail__seat', frame.className, seat.className);

  const body = (
    <>
      <NameplateFrameVideo nameplateId={nameplateId} />
      {seat.leading != null ? (
        <span className="player-status-rail__leading">{seat.leading}</span>
      ) : null}
      <span className="player-status-rail__avatar" data-seat={seat.id}>
        <PlayerAvatar playerId={seat.id} name={seat.name} size={40} decorative />
        <PlayerAvatarIconBadge iconId={iconId} avatarSize={40} />
      </span>
      <div className="player-status-rail__details">
        <div className="player-status-rail__name">
          <PlayerNameplate
            name={seat.name}
            nameplateId={nameplateId}
            titleId={titleId}
            chipId={chipId}
            surface="text"
            className="player-status-rail__nameplate"
            nameClassName="font-bold"
          />
          {isMe ? <small>คุณ</small> : null}
          {mutedLabel ? <small className="player-status-rail__muted">{mutedLabel}</small> : null}
          {seat.skipped ? <small>ข้าม</small> : null}
        </div>
        {seat.trailing}
        {seat.badges}
        {statusContent}
        {seat.extra}
        {seat.aside}
      </div>
      {seat.compact != null ? (
        <span className="player-status-rail__mini">{seat.compact}</span>
      ) : null}
    </>
  );

  if (interactive) {
    return (
      <button
        type="button"
        className={seatClassName}
        style={frame.style}
        data-active={seat.active ? 'true' : 'false'}
        data-muted={seat.muted ? 'true' : 'false'}
        aria-current={seat.active ? 'true' : undefined}
        title={seat.name}
        aria-label={label}
        onClick={seat.onClick}
      >
        {body}
      </button>
    );
  }

  return (
    <div
      className={seatClassName}
      style={frame.style}
      data-active={seat.active ? 'true' : 'false'}
      data-muted={seat.muted ? 'true' : 'false'}
      aria-current={seat.active ? 'true' : undefined}
      title={seat.name}
      aria-label={label}
    >
      {body}
    </div>
  );
}
