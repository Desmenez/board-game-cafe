import { Microscope, ShieldOff } from 'lucide-react';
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
import { CS_FILES_KNOWN_LABEL, type CsFilesSeatInfo } from '../lib/csFilesSeats';
import { CS_FILES_BADGE_URL } from '../lib/roleMeta';

type Props = {
  seats: CsFilesSeatInfo[];
  myId: string;
  /** Hide badges until roles are dealt. */
  showBadges: boolean;
  /** Accusations so far; sits under the seats. */
  log: ReactNode;
};

const AVATAR = 36;

/** Forensic scientist, a badge still in hand, or a badge spent. */
function SeatMark({ seat, size }: { seat: CsFilesSeatInfo; size: number }) {
  if (seat.isForensic) return <Microscope size={size} aria-hidden />;
  if (seat.hasBadge) {
    return (
      <img className="csf-mark__badge" src={CS_FILES_BADGE_URL} alt="" style={{ height: size }} />
    );
  }
  return <ShieldOff size={size} aria-hidden />;
}

function markTone(seat: CsFilesSeatInfo) {
  if (seat.isForensic) return 'forensic';
  return seat.hasBadge ? 'badge' : 'spent';
}

function markLabel(seat: CsFilesSeatInfo) {
  if (seat.isForensic) return 'นักนิติวิทยาศาสตร์';
  return seat.hasBadge ? 'มีสิทธิ์ไขคดี' : 'หมดสิทธิ์ไขคดี';
}

function SeatPanel({ seat, showBadges }: { seat: CsFilesSeatInfo; showBadges: boolean }) {
  const deco = usePlayerDecoration(seat.id);

  return (
    <article
      className="csf-seat"
      data-active={seat.active}
      data-known={seat.known ?? undefined}
      aria-current={seat.active ? 'true' : undefined}
      {...flyAnchor(seatAnchor(seat.id))}
    >
      <header
        className={cn(
          'csf-seat__head',
          deco.framed && 'csf-seat__head--framed',
          deco.framed && deco.frame.className,
        )}
        style={deco.framed ? deco.frame.style : undefined}
      >
        {deco.framed ? <NameplateFrameVideo nameplateId={deco.nameplateId} /> : null}
        <span className="csf-seat__avatar">
          <PlayerAvatar playerId={seat.id} name={seat.name} size={AVATAR} decorative />
          <PlayerAvatarIconBadge iconId={deco.iconId} avatarSize={AVATAR} />
        </span>
        <div className="csf-seat__who">
          <h3 className="csf-seat__name">
            <PlayerNameplate
              name={seat.name}
              nameplateId={deco.nameplateId}
              titleId={deco.titleId}
              chipId={deco.chipId}
              surface="text"
              className="min-w-0"
            />
            {seat.isMe ? <span className="csf-seat__you">(คุณ)</span> : null}
          </h3>
          <p className="csf-seat__status">
            {seat.known ? (
              <span className="csf-tag" data-tone={seat.known === 'witness' ? 'good' : 'evil'}>
                {CS_FILES_KNOWN_LABEL[seat.known]}
              </span>
            ) : null}
            <span className="csf-seat__status-text">{seat.status}</span>
          </p>
        </div>
        {showBadges || seat.isForensic ? (
          <span className="csf-seat__mark" data-tone={markTone(seat)} title={markLabel(seat)}>
            <SeatMark seat={seat} size={22} />
          </span>
        ) : null}
      </header>
    </article>
  );
}

/**
 * Everyone at the table: the forensic scientist, who can still accuse, and whose turn
 * it is. Desktop: a rail. Below that: a strip; tapping it opens a sheet.
 */
export function CsFilesSeats({ seats, myId, showBadges, log }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);

  const panels = (
    <>
      <ul className="csf-seats__list">
        {seats.map((seat) => (
          <li key={seat.id}>
            <SeatPanel seat={seat} showBadges={showBadges} />
          </li>
        ))}
      </ul>
      <section className="csf-log" aria-label="บันทึกการไขคดี">
        <h2 className="csf-log__title">การไขคดี</h2>
        {log}
      </section>
    </>
  );

  return (
    <div className="csf-seats">
      <div className="csf-seats__strip">
        <SeatList
          layout="strip"
          myId={myId}
          ariaLabel="ผู้เล่น — แตะเพื่อดูรายละเอียด"
          seats={seats.map((seat) => ({
            id: seat.id,
            name: seat.name,
            active: seat.active,
            muted: showBadges && !seat.isForensic && !seat.hasBadge,
            trailing:
              showBadges || seat.isForensic ? (
                <span className="csf-chip" data-tone={markTone(seat)} aria-label={markLabel(seat)}>
                  <SeatMark seat={seat} size={14} />
                </span>
              ) : undefined,
            onClick: () => setSheetOpen(true),
          }))}
        />
      </div>
      <div className="csf-seats__rail">{panels}</div>
      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="ผู้เล่น">
        {panels}
      </Sheet>
    </div>
  );
}
