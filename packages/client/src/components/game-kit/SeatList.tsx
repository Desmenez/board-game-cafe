import {
  NameplateFrameVideo,
  PlayerAvatar,
  PlayerAvatarIconBadge,
  PlayerNameplate,
} from '../player-avatar';
import type { RosterSeat } from '../player-roster';
import { cn } from '../../utils/cn';
import { flyAnchor, seatAnchor } from './flights';
import { usePlayerDecoration } from './usePlayerDecoration';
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

const AVATAR = 32;

function Seat({ seat, isMe }: { seat: RosterSeat; isMe: boolean }) {
  const deco = usePlayerDecoration(seat.id, seat);
  const status = seat.muted && seat.mutedLabel ? seat.mutedLabel : seat.status;
  const stat = seat.trailing ?? seat.compact;
  const body = (
    <>
      {deco.framed ? <NameplateFrameVideo nameplateId={deco.nameplateId} /> : null}
      <span className="gk-seat__avatar">
        <PlayerAvatar playerId={seat.id} name={seat.name} size={AVATAR} decorative />
        <PlayerAvatarIconBadge iconId={deco.iconId} avatarSize={AVATAR} />
      </span>
      <span className="gk-seat__text">
        <span className="gk-seat__who">
          <PlayerNameplate
            name={seat.name}
            nameplateId={deco.nameplateId}
            titleId={deco.titleId}
            chipId={deco.chipId}
            surface="text"
            className="gk-seat__name"
          />
          {isMe ? <span className="gk-seat__you">(คุณ)</span> : null}
        </span>
        {status != null ? <span className="gk-seat__status">{status}</span> : null}
      </span>
      {stat != null ? <span className="gk-seat__stat">{stat}</span> : null}
    </>
  );
  const shared = {
    className: cn(
      'gk-seat',
      deco.framed && 'gk-seat--framed',
      deco.framed && deco.frame.className,
      seat.className,
    ),
    style: deco.framed ? deco.frame.style : undefined,
    ...flyAnchor(seatAnchor(seat.id)),
    'data-active': seat.active === true,
    'data-muted': seat.muted === true,
    'aria-current': seat.active ? ('true' as const) : undefined,
  };
  return seat.onClick ? (
    <button type="button" {...shared} onClick={seat.onClick}>
      {body}
    </button>
  ) : (
    <div {...shared}>{body}</div>
  );
}

/**
 * Who is at the table. Shows the player with their equipped decorations, a status
 * line, and one number on the right (`seat.trailing`, or `seat.compact` when set).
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
      {seats.map((seat) => (
        <li key={seat.id} className="contents">
          <Seat seat={seat} isMe={seat.id === myId} />
        </li>
      ))}
    </ul>
  );
}
