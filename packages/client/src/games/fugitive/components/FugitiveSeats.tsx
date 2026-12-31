import { Footprints, Hand, Shield } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import {
  SeatList,
  Sheet,
  flyAnchor,
  seatAnchor,
  usePlayerDecoration,
} from '../../../components/game-kit';
import {
  NameplateFrameVideo,
  PlayerAvatar,
  PlayerAvatarIconBadge,
  PlayerNameplate,
} from '../../../components/player-avatar';
import { cn } from '../../../utils/cn';
import { FUGITIVE_ROLE_LABEL, type FugitiveSeatInfo } from '../lib/fugitiveSeats';

type Props = {
  seats: FugitiveSeatInfo[];
  myId: string;
  /** What has happened so far; sits under the seats. */
  log: ReactNode;
};

const AVATAR = 36;

function RoleMark({ seat, size }: { seat: FugitiveSeatInfo; size: number }) {
  return seat.player.role === 'fugitive' ? (
    <Footprints size={size} aria-hidden />
  ) : (
    <Shield size={size} aria-hidden />
  );
}

function HandCount({ seat }: { seat: FugitiveSeatInfo }) {
  return (
    <span className="fug-count" aria-label={`ในมือ ${seat.hand} ใบ`} title="การ์ดในมือ">
      <Hand size={13} aria-hidden />
      {seat.hand}
    </span>
  );
}

function SeatPanel({ seat }: { seat: FugitiveSeatInfo }) {
  const { player } = seat;
  const deco = usePlayerDecoration(player.id);

  return (
    <article
      className="fug-seat"
      data-active={seat.active}
      data-role={player.role}
      data-won={seat.won ?? undefined}
      aria-current={seat.active ? 'true' : undefined}
      {...flyAnchor(seatAnchor(player.id))}
    >
      <header
        className={cn(
          'fug-seat__head',
          deco.framed && 'fug-seat__head--framed',
          deco.framed && deco.frame.className,
        )}
        style={deco.framed ? deco.frame.style : undefined}
      >
        {deco.framed ? <NameplateFrameVideo nameplateId={deco.nameplateId} /> : null}
        <span className="fug-seat__avatar">
          <PlayerAvatar playerId={player.id} name={player.name} size={AVATAR} decorative />
          <PlayerAvatarIconBadge iconId={deco.iconId} avatarSize={AVATAR} />
        </span>
        <div className="fug-seat__who">
          <h3 className="fug-seat__name">
            <PlayerNameplate
              name={player.name}
              nameplateId={deco.nameplateId}
              titleId={deco.titleId}
              chipId={deco.chipId}
              surface="text"
              className="min-w-0"
            />
            {seat.isMe ? <span className="fug-seat__you">(คุณ)</span> : null}
          </h3>
          <p className="fug-seat__status">{seat.status}</p>
        </div>
        <span className="fug-seat__mark" title={FUGITIVE_ROLE_LABEL[player.role]}>
          <RoleMark seat={seat} size={18} />
        </span>
      </header>
      <HandCount seat={seat} />
    </article>
  );
}

/**
 * The two players: who runs, who hunts, and how many cards each holds.
 * Desktop: a rail. Below that: a strip; tapping it opens a sheet.
 */
export function FugitiveSeats({ seats, myId, log }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);

  const panels = (
    <>
      <ul className="fug-seats__list">
        {seats.map((seat) => (
          <li key={seat.player.id}>
            <SeatPanel seat={seat} />
          </li>
        ))}
      </ul>
      <section className="fug-log" aria-label="บันทึก">
        <h2 className="fug-log__title">บันทึก</h2>
        {log}
      </section>
    </>
  );

  return (
    <div className="fug-seats">
      <div className="fug-seats__strip">
        <SeatList
          layout="strip"
          myId={myId}
          ariaLabel="ผู้เล่น — แตะเพื่อดูรายละเอียด"
          seats={seats.map((seat) => ({
            id: seat.player.id,
            name: seat.player.name,
            active: seat.active,
            trailing: (
              <span className="fug-chip" data-role={seat.player.role}>
                <RoleMark seat={seat} size={13} />
                <HandCount seat={seat} />
              </span>
            ),
            onClick: () => setSheetOpen(true),
          }))}
        />
      </div>
      <div className="fug-seats__rail">{panels}</div>
      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="ผู้เล่น">
        {panels}
      </Sheet>
    </div>
  );
}
