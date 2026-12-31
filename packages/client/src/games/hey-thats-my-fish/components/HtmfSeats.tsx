import { useState } from 'react';
import { Fish, Hexagon } from 'lucide-react';
import type { HeyThatsMyFishColor } from 'shared';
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
import { HTMF_COLOR_LABEL, htmfAnchor, htmfPenguinSrc } from '../art';

export type HtmfSeatInfo = {
  id: string;
  name: string;
  color: HeyThatsMyFishColor;
  isMe: boolean;
  active: boolean;
  eliminated: boolean;
  /** Penguins not yet on the ice (placement only). */
  waiting: number;
  /** Penguins standing on the ice. */
  onIce: number;
  fish: number;
  tiles: number;
  /** One line: what this player is doing. */
  status: string;
};

type Props = {
  seats: HtmfSeatInfo[];
  myId: string;
};

const AVATAR = 36;

function Penguins({ seat }: { seat: HtmfSeatInfo }) {
  const total = seat.waiting + seat.onIce;
  return (
    <span
      className="htmf-colony"
      aria-label={
        seat.waiting > 0
          ? `เพนกวินสี${HTMF_COLOR_LABEL[seat.color]} รอวาง ${seat.waiting} ตัว`
          : `เพนกวินสี${HTMF_COLOR_LABEL[seat.color]} อยู่บนน้ำแข็ง ${seat.onIce} ตัว`
      }
      {...flyAnchor(htmfAnchor.colony(seat.id))}
    >
      {Array.from({ length: Math.max(total, 1) }, (_, index) => (
        <img
          key={index}
          className="htmf-colony__penguin"
          // Penguins already on the ice step back while the rest wait to be placed.
          data-away={(seat.waiting > 0 ? index >= seat.waiting : total === 0) || undefined}
          src={htmfPenguinSrc(seat.color)}
          alt=""
          draggable={false}
        />
      ))}
    </span>
  );
}

function SeatPanel({ seat }: { seat: HtmfSeatInfo }) {
  const deco = usePlayerDecoration(seat.id);
  return (
    <article
      className="htmf-seat"
      data-active={seat.active}
      data-out={seat.eliminated || undefined}
      aria-current={seat.active ? 'true' : undefined}
      {...flyAnchor(seatAnchor(seat.id))}
    >
      <header
        className={cn(
          'htmf-seat__head',
          deco.framed && 'htmf-seat__head--framed',
          deco.framed && deco.frame.className,
        )}
        style={deco.framed ? deco.frame.style : undefined}
      >
        {deco.framed ? <NameplateFrameVideo nameplateId={deco.nameplateId} /> : null}
        <span className="htmf-seat__avatar">
          <PlayerAvatar playerId={seat.id} name={seat.name} size={AVATAR} decorative />
          <PlayerAvatarIconBadge iconId={deco.iconId} avatarSize={AVATAR} />
        </span>
        <div className="htmf-seat__who">
          <h3 className="htmf-seat__name">
            <PlayerNameplate
              name={seat.name}
              nameplateId={deco.nameplateId}
              titleId={deco.titleId}
              chipId={deco.chipId}
              surface="text"
              className="min-w-0"
            />
            {seat.isMe ? <span className="htmf-seat__you">(คุณ)</span> : null}
          </h3>
          <p className="htmf-seat__status">{seat.status}</p>
        </div>
      </header>
      <div className="htmf-seat__row">
        <Penguins seat={seat} />
        <p className="htmf-seat__catch" {...flyAnchor(htmfAnchor.catch(seat.id))}>
          <span className="htmf-seat__fish" aria-label={`${seat.fish} ปลา`}>
            <Fish size={18} aria-hidden />
            {/* Remounted when it changes so the bump plays. */}
            <span key={seat.fish} className="htmf-bump">
              {seat.fish}
            </span>
          </span>
          <span className="htmf-seat__tiles" aria-label={`${seat.tiles} แผ่น`}>
            <Hexagon size={13} aria-hidden />
            {seat.tiles}
          </span>
        </p>
      </div>
    </article>
  );
}

/**
 * Everyone at the table: their penguin colour, penguins left and catch so far.
 * Desktop: a rail of decorated panels. Below that: a strip; tapping it opens the
 * panels in a sheet.
 */
export function HtmfSeats({ seats, myId }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);

  const panels = (
    <ul className="htmf-seats__list">
      {seats.map((seat) => (
        <li key={seat.id}>
          <SeatPanel seat={seat} />
        </li>
      ))}
    </ul>
  );

  return (
    <div className="htmf-seats htmf-art">
      <div className="htmf-seats__strip">
        <SeatList
          layout="strip"
          myId={myId}
          ariaLabel="ผู้เล่น — แตะเพื่อดูรายละเอียด"
          seats={seats.map((seat) => ({
            id: seat.id,
            name: seat.name,
            active: seat.active,
            muted: seat.eliminated,
            mutedLabel: seat.eliminated ? 'ออกจากเกม' : undefined,
            trailing: (
              <span
                className="htmf-chip"
                aria-label={`สี${HTMF_COLOR_LABEL[seat.color]} · ${seat.fish} ปลา`}
              >
                <img src={htmfPenguinSrc(seat.color)} alt="" draggable={false} />
                <span key={seat.fish} className="htmf-bump" aria-hidden>
                  {seat.fish}
                </span>
              </span>
            ),
            onClick: () => setSheetOpen(true),
          }))}
        />
      </div>
      <div className="htmf-seats__rail">{panels}</div>
      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="ผู้เล่น"
        className="htmf-art"
      >
        {panels}
      </Sheet>
    </div>
  );
}
