import { Bomb, Layers } from 'lucide-react';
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
import type { EkSeatInfo } from '../lib/ekSeats';

type Props = {
  seats: EkSeatInfo[];
  myId: string;
  /** What has happened so far; sits under the seats. */
  log: ReactNode;
};

const AVATAR = 36;

/** Cards in hand, as a small stack with the count. */
function HandCount({ count }: { count: number }) {
  return (
    <p className="ek-seat__hand" aria-label={`ถือ ${count} ใบ`}>
      <Layers size={14} aria-hidden />
      <span key={count} className="ek-bump">
        {count}
      </span>
    </p>
  );
}

function SeatPanel({ seat }: { seat: EkSeatInfo }) {
  const { player } = seat;
  const deco = usePlayerDecoration(player.id);
  return (
    <article
      className="ek-seat"
      data-active={seat.active}
      data-out={!player.alive || undefined}
      aria-current={seat.active ? 'true' : undefined}
      {...flyAnchor(seatAnchor(player.id))}
    >
      <header
        className={cn(
          'ek-seat__head',
          deco.framed && 'ek-seat__head--framed',
          deco.framed && deco.frame.className,
        )}
        style={deco.framed ? deco.frame.style : undefined}
      >
        {deco.framed ? <NameplateFrameVideo nameplateId={deco.nameplateId} /> : null}
        <span className="ek-seat__order" aria-hidden>
          {seat.order}
        </span>
        <span className="ek-seat__avatar">
          <PlayerAvatar playerId={player.id} name={player.name} size={AVATAR} decorative />
          <PlayerAvatarIconBadge iconId={deco.iconId} avatarSize={AVATAR} />
        </span>
        <div className="ek-seat__who">
          <h3 className="ek-seat__name">
            <PlayerNameplate
              name={player.name}
              nameplateId={deco.nameplateId}
              titleId={deco.titleId}
              chipId={deco.chipId}
              surface="text"
              className="min-w-0"
            />
            {seat.isMe ? <span className="ek-seat__you">(คุณ)</span> : null}
          </h3>
          <p className="ek-seat__status">{seat.status}</p>
        </div>
        {player.alive ? (
          <HandCount count={player.handCount} />
        ) : (
          <p className="ek-seat__dead" aria-hidden>
            <Bomb size={18} />
          </p>
        )}
      </header>
      {seat.badges.length > 0 || (player.alive && player.pendingTurns > 1) ? (
        <ul className="ek-seat__badges">
          {player.alive && player.pendingTurns > 1 ? (
            <li data-tone="turns" title="ต้องเล่นหลายตาติดกัน">
              ×{player.pendingTurns} ตา
            </li>
          ) : null}
          {seat.badges.map((badge) => (
            <li key={badge.key} data-tone={badge.variant} title={badge.title}>
              {badge.label}
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}

/**
 * Everyone at the table in turn order: who is alive, how many cards they hold and what
 * is hanging over them. Desktop: a rail. Below that: a strip; tapping it opens a sheet.
 */
export function EkSeats({ seats, myId, log }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);

  const panels = (
    <>
      <ul className="ek-seats__list">
        {seats.map((seat) => (
          <li key={seat.player.id}>
            <SeatPanel seat={seat} />
          </li>
        ))}
      </ul>
      <section className="ek-log" aria-label="บันทึก">
        <h2 className="ek-log__title">บันทึก</h2>
        {log}
      </section>
    </>
  );

  return (
    <div className="ek-seats">
      <div className="ek-seats__strip">
        <SeatList
          layout="strip"
          myId={myId}
          ariaLabel="ผู้เล่น — แตะเพื่อดูรายละเอียด"
          seats={seats.map((seat) => ({
            id: seat.player.id,
            name: seat.player.name,
            active: seat.active,
            trailing: seat.player.alive ? (
              <span className="ek-chip" aria-label={`ถือ ${seat.player.handCount} ใบ`}>
                <Layers size={12} aria-hidden />
                <span key={seat.player.handCount} className="ek-bump" aria-hidden>
                  {seat.player.handCount}
                </span>
                {seat.player.pendingTurns > 1 ? (
                  <span className="ek-chip__turns" aria-hidden>
                    ×{seat.player.pendingTurns}
                  </span>
                ) : null}
              </span>
            ) : (
              <span className="ek-chip ek-chip--out" aria-label="ระเบิดแล้ว">
                <Bomb size={12} aria-hidden />
              </span>
            ),
            onClick: () => setSheetOpen(true),
          }))}
        />
      </div>
      <div className="ek-seats__rail">{panels}</div>
      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="ผู้เล่น">
        {panels}
      </Sheet>
    </div>
  );
}
