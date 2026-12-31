import { PlayerAvatar } from '../player-avatar';
import type { RosterSeat } from '../player-roster';
import { cn } from '../../utils/cn';
import './game-kit.css';

export type SeatListProps = {
  /** Same seat objects games already build for `PlayerStatusRail`. */
  seats: RosterSeat[];
  myId: string;
  /** `auto`: vertical rail on desktop, horizontal strip below. */
  layout?: 'auto' | 'rail' | 'strip';
  ariaLabel?: string;
  className?: string;
};

/**
 * Who is at the table. Shows name, a status line, and one number on the right
 * (`seat.trailing`, or `seat.compact` when set).
 */
export function SeatList({
  seats,
  myId,
  layout = 'auto',
  ariaLabel = 'ผู้เล่น',
  className,
}: SeatListProps) {
  return (
    <ul className={cn('gk-seats', className)} data-layout={layout} aria-label={ariaLabel}>
      {seats.map((seat) => {
        const isMe = seat.id === myId;
        const status = seat.muted && seat.mutedLabel ? seat.mutedLabel : seat.status;
        const stat = seat.trailing ?? seat.compact;
        const body = (
          <>
            <span className="gk-seat__avatar">
              <PlayerAvatar playerId={seat.id} name={seat.name} size={32} decorative />
            </span>
            <span className="gk-seat__text">
              <span className="gk-seat__name block">
                {seat.name}
                {isMe ? ' (คุณ)' : ''}
              </span>
              {status != null ? <span className="gk-seat__status">{status}</span> : null}
            </span>
            {stat != null ? <span className="gk-seat__stat">{stat}</span> : null}
          </>
        );
        const shared = {
          className: cn('gk-seat', seat.className),
          'data-active': seat.active === true,
          'data-muted': seat.muted === true,
          'aria-current': seat.active ? ('true' as const) : undefined,
        };
        return (
          <li key={seat.id} className="contents">
            {seat.onClick ? (
              <button type="button" {...shared} onClick={seat.onClick}>
                {body}
              </button>
            ) : (
              <div {...shared}>{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
