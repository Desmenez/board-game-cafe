import { Check, Eye, Lightbulb, Search, X } from 'lucide-react';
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
import type { SimiloSeatInfo } from '../lib/similoSeats';

type Props = {
  seats: SimiloSeatInfo[];
  myId: string;
  /** The clue giver picks whose marks the board shows. */
  onView?: (playerId: string) => void;
  /** What has happened so far; sits under the seats. */
  log: ReactNode;
};

const AVATAR = 36;

/** The role, or how the round stands for this player, as one glyph. */
function SeatMark({ seat, size }: { seat: SimiloSeatInfo; size: number }) {
  if (seat.player.eliminated) return <X size={size} aria-hidden />;
  if (seat.confirmed) return <Check size={size} aria-hidden />;
  if (seat.player.role === 'clue_giver') return <Lightbulb size={size} aria-hidden />;
  return <Search size={size} aria-hidden />;
}

function markTone(seat: SimiloSeatInfo) {
  if (seat.player.eliminated) return 'out';
  if (seat.confirmed) return 'done';
  return seat.player.role === 'clue_giver' ? 'giver' : 'guesser';
}

function SeatPanel({ seat, onView }: { seat: SimiloSeatInfo; onView?: (id: string) => void }) {
  const { player } = seat;
  const deco = usePlayerDecoration(player.id);
  const canView = seat.viewable && Boolean(onView);

  return (
    <article
      className="similo-seat"
      data-active={seat.active}
      data-out={player.eliminated || undefined}
      data-viewing={seat.viewing || undefined}
      aria-current={seat.active ? 'true' : undefined}
      {...flyAnchor(seatAnchor(player.id))}
    >
      <header
        className={cn(
          'similo-seat__head',
          deco.framed && 'similo-seat__head--framed',
          deco.framed && deco.frame.className,
        )}
        style={deco.framed ? deco.frame.style : undefined}
      >
        {deco.framed ? <NameplateFrameVideo nameplateId={deco.nameplateId} /> : null}
        <span className="similo-seat__avatar">
          <PlayerAvatar playerId={player.id} name={player.name} size={AVATAR} decorative />
          <PlayerAvatarIconBadge iconId={deco.iconId} avatarSize={AVATAR} />
        </span>
        <div className="similo-seat__who">
          <h3 className="similo-seat__name">
            <PlayerNameplate
              name={player.name}
              nameplateId={deco.nameplateId}
              titleId={deco.titleId}
              chipId={deco.chipId}
              surface="text"
              className="min-w-0"
            />
            {seat.isMe ? <span className="similo-seat__you">(คุณ)</span> : null}
          </h3>
          <p className="similo-seat__status">{seat.status}</p>
        </div>
        <span
          className="similo-seat__mark"
          data-tone={markTone(seat)}
          title={player.role === 'clue_giver' ? 'คนใบ้' : 'คนทาย'}
        >
          <SeatMark seat={seat} size={18} />
        </span>
      </header>
      {canView ? (
        <button
          type="button"
          className="similo-seat__view"
          aria-pressed={seat.viewing}
          onClick={() => onView?.(player.id)}
        >
          <Eye size={14} aria-hidden />
          {seat.viewing ? 'กำลังดูการ์ดที่เลือก' : 'ดูการ์ดที่เลือก'}
        </button>
      ) : null}
    </article>
  );
}

/**
 * Everyone at the table: who gives the clues, who guesses and where each stands this
 * round. Desktop: a rail. Below that: a strip; tapping it opens a sheet.
 */
export function SimiloSeats({ seats, myId, onView, log }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);

  const panels = (
    <>
      <ul className="similo-seats__list">
        {seats.map((seat) => (
          <li key={seat.player.id}>
            <SeatPanel seat={seat} onView={onView} />
          </li>
        ))}
      </ul>
      <section className="similo-log" aria-label="บันทึก">
        <h2 className="similo-log__title">บันทึก</h2>
        {log}
      </section>
    </>
  );

  return (
    <div className="similo-seats">
      <div className="similo-seats__strip">
        <SeatList
          layout="strip"
          myId={myId}
          ariaLabel="ผู้เล่น — แตะเพื่อดูรายละเอียด"
          seats={seats.map((seat) => ({
            id: seat.player.id,
            name: seat.player.name,
            active: seat.active,
            muted: seat.player.eliminated,
            trailing: (
              <span className="similo-chip" data-tone={markTone(seat)} aria-label={seat.status}>
                <SeatMark seat={seat} size={13} />
              </span>
            ),
            onClick: () => setSheetOpen(true),
          }))}
        />
      </div>
      <div className="similo-seats__rail">{panels}</div>
      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="ผู้เล่น">
        {panels}
      </Sheet>
    </div>
  );
}
