import { Gem, LifeBuoy, Skull } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import type { SurviveTheIslandColor, SurviveTheIslandPublicPlayer } from 'shared';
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
import { stiAdventurerSrc, stiArt } from '../art';

export type StiSeatInfo = {
  player: SurviveTheIslandPublicPlayer;
  isMe: boolean;
  active: boolean;
  /** One line: what this player is doing. */
  status: string;
  /** Adventurer colours this player owns, with how many are still in play. */
  crews: Array<{ color: SurviveTheIslandColor; left: number }>;
  rescued: number;
  lost: number;
};

type Props = {
  seats: StiSeatInfo[];
  myId: string;
  /** What has happened so far; sits under the seats. */
  log: ReactNode;
};

const AVATAR = 36;
const GAIN_MS = 2600;

/** The treasure score, with a "+N" beside it for a moment after it goes up. */
function Score({ total }: { total: number }) {
  const [last, setLast] = useState(total);
  const [gain, setGain] = useState<number | null>(null);
  if (total !== last) {
    setLast(total);
    setGain(total > last ? total - last : null);
  }
  useEffect(() => {
    if (gain == null) return;
    const timer = window.setTimeout(() => setGain(null), GAIN_MS);
    return () => window.clearTimeout(timer);
  }, [gain, last]);

  return (
    <p className="sti-seat__score" aria-label={`สมบัติ ${total} แต้ม`}>
      {gain != null ? (
        <span key={`gain-${last}`} className="sti-seat__gain" aria-hidden>
          +{gain}
        </span>
      ) : null}
      <Gem size={14} aria-hidden />
      <span key={`total-${total}`} className="sti-bump">
        {total}
      </span>
    </p>
  );
}

function SeatPanel({ seat }: { seat: StiSeatInfo }) {
  const { player } = seat;
  const deco = usePlayerDecoration(player.id);
  return (
    <article
      className="sti-seat"
      data-active={seat.active}
      aria-current={seat.active ? 'true' : undefined}
      {...flyAnchor(seatAnchor(player.id))}
    >
      <header
        className={cn(
          'sti-seat__head',
          deco.framed && 'sti-seat__head--framed',
          deco.framed && deco.frame.className,
        )}
        style={deco.framed ? deco.frame.style : undefined}
      >
        {deco.framed ? <NameplateFrameVideo nameplateId={deco.nameplateId} /> : null}
        <span className="sti-seat__avatar">
          <PlayerAvatar playerId={player.id} name={player.name} size={AVATAR} decorative />
          <PlayerAvatarIconBadge iconId={deco.iconId} avatarSize={AVATAR} />
        </span>
        <div className="sti-seat__who">
          <h3 className="sti-seat__name">
            <PlayerNameplate
              name={player.name}
              nameplateId={deco.nameplateId}
              titleId={deco.titleId}
              chipId={deco.chipId}
              surface="text"
              className="min-w-0"
            />
            {seat.isMe ? <span className="sti-seat__you">(คุณ)</span> : null}
          </h3>
          <p className="sti-seat__status">{seat.status}</p>
        </div>
        <Score total={player.rescuedTreasure} />
      </header>
      <ul className="sti-seat__stats">
        {seat.crews.map((crew) => (
          <li
            key={crew.color}
            title="ผจญภัยที่ยังอยู่ในเกม"
            aria-label={`ยังอยู่ในเกม ${crew.left} ตัว`}
          >
            <img src={stiAdventurerSrc(crew.color)} alt="" draggable={false} />
            {crew.left}
          </li>
        ))}
        <li title="ขึ้นฝั่งแล้ว" aria-label={`ขึ้นฝั่งแล้ว ${seat.rescued} ตัว`} data-tone="good">
          <LifeBuoy size={14} aria-hidden />
          {seat.rescued}
        </li>
        <li title="สูญหาย" aria-label={`สูญหาย ${seat.lost} ตัว`} data-tone="bad">
          <Skull size={14} aria-hidden />
          {seat.lost}
        </li>
        <li title="ความสามารถในมือ" aria-label={`ความสามารถในมือ ${player.abilityCount} ใบ`}>
          <img
            className="sti-seat__hex"
            src={stiArt.abilities.paddle}
            alt=""
            draggable={false}
            data-empty={player.abilityCount === 0 || undefined}
          />
          {player.abilityCount}
        </li>
      </ul>
    </article>
  );
}

/**
 * Everyone at the table: who they are, their treasure, and how their adventurers
 * are doing. Desktop: a rail. Below that: a strip; tapping it opens the panels in a sheet.
 */
export function StiSeats({ seats, myId, log }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);

  const panels = (
    <>
      <ul className="sti-seats__list">
        {seats.map((seat) => (
          <li key={seat.player.id}>
            <SeatPanel seat={seat} />
          </li>
        ))}
      </ul>
      <section className="sti-log" aria-label="บันทึก">
        <h2 className="sti-log__title">บันทึก</h2>
        {log}
      </section>
    </>
  );

  return (
    <div className="sti-seats">
      <div className="sti-seats__strip">
        <SeatList
          layout="strip"
          myId={myId}
          ariaLabel="ผู้เล่น — แตะเพื่อดูรายละเอียด"
          seats={seats.map((seat) => {
            const left = seat.crews.reduce((total, crew) => total + crew.left, 0);
            return {
              id: seat.player.id,
              name: seat.player.name,
              active: seat.active,
              trailing: (
                <span
                  className="sti-chip"
                  aria-label={`เหลือ ${left} ตัว · สมบัติ ${seat.player.rescuedTreasure} แต้ม`}
                >
                  <img src={stiAdventurerSrc(seat.player.color)} alt="" draggable={false} />
                  <span aria-hidden>{left}</span>
                  <Gem size={12} aria-hidden />
                  <span key={seat.player.rescuedTreasure} className="sti-bump" aria-hidden>
                    {seat.player.rescuedTreasure}
                  </span>
                </span>
              ),
              onClick: () => setSheetOpen(true),
            };
          })}
        />
      </div>
      <div className="sti-seats__rail">{panels}</div>
      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="ผู้เล่น">
        {panels}
      </Sheet>
    </div>
  );
}
