import { useState } from 'react';
import { Landmark, Layers, Ticket, Zap } from 'lucide-react';
import { TTR_TRAIN_COLORS, type TtrPublicPlayer } from 'shared';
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
import { ttrAnchor } from '../ttrFlights';
import { TTR_TRAIN_COLOR_LABEL, ttrSeatClass } from '../ttrLabels';

type Props = {
  players: TtrPublicPlayer[];
  myId: string;
  /** Whose seat is lit; null when no single player is acting. */
  activePlayerId: string | null;
  /** Europe-style maps give each player stations. */
  showStations: boolean;
  /** Japan: Bullet Train track position. */
  showBulletTrain: boolean;
};

type PanelProps = {
  player: TtrPublicPlayer;
  order: number;
  isMe: boolean;
  active: boolean;
  showStations: boolean;
  showBulletTrain: boolean;
};

/**
 * What the table knows about a hand: one tag per colour taken from the face-up row, and
 * a grey "?" tag for every card whose colour nobody else saw (deck draws, the opening
 * deal). Renders nothing when the room turned the option off.
 */
function KnownCards({ player }: { player: TtrPublicPlayer }) {
  const known = player.knownCards;
  if (!known || player.handCount === 0) return null;
  const colors = TTR_TRAIN_COLORS.filter((color) => known[color] > 0);
  const knownTotal = colors.reduce((sum, color) => sum + known[color], 0);
  const unknown = Math.max(0, player.handCount - knownTotal);

  return (
    <ul className="ttr-known" aria-label="การ์ดรถไฟบนมือที่ทุกคนรู้">
      {colors.map((color) => (
        <li
          key={color}
          className="ttr-known__tag"
          data-color={color}
          aria-label={`${TTR_TRAIN_COLOR_LABEL[color]} ${known[color]} ใบ`}
        >
          <span aria-hidden>{known[color]}</span>
        </li>
      ))}
      {unknown > 0 ? (
        <li className="ttr-known__tag" data-color="unknown" aria-label={`ไม่รู้สี ${unknown} ใบ`}>
          <span aria-hidden>? {unknown}</span>
        </li>
      ) : null}
    </ul>
  );
}

function SeatPanel({ player, order, isMe, active, showStations, showBulletTrain }: PanelProps) {
  const deco = usePlayerDecoration(player.id);

  return (
    <article
      className={cn('ttr-seat', ttrSeatClass(order - 1))}
      data-active={active}
      aria-current={active ? 'true' : undefined}
      {...flyAnchor(seatAnchor(player.id))}
    >
      <header
        className={cn(
          'ttr-seat__head',
          deco.framed && 'ttr-seat__head--framed',
          deco.framed && deco.frame.className,
        )}
        style={deco.framed ? deco.frame.style : undefined}
      >
        {deco.framed ? <NameplateFrameVideo nameplateId={deco.nameplateId} /> : null}
        <span className="ttr-seat__avatar">
          <PlayerAvatar playerId={player.id} name={player.name} size={36} decorative />
          <PlayerAvatarIconBadge iconId={deco.iconId} avatarSize={36} />
        </span>
        <div className="ttr-seat__who">
          <h3 className="ttr-seat__name">
            <PlayerNameplate
              name={player.name}
              nameplateId={deco.nameplateId}
              titleId={deco.titleId}
              chipId={deco.chipId}
              surface="text"
              className="min-w-0"
            />
            {isMe ? <span className="ttr-seat__you">(คุณ)</span> : null}
          </h3>
          <p className="ttr-seat__meta">
            {active ? <span className="ttr-seat__turn">กำลังเล่น</span> : `ลำดับ ${order}`}
          </p>
        </div>
        <p className="ttr-seat__score" aria-label={`${player.score} แต้ม`}>
          {player.score}
        </p>
      </header>

      <div className="ttr-seat__trains" aria-label={`รถไฟคงเหลือ ${player.trainsLeft} ขบวน`}>
        <span className="ttr-car" {...flyAnchor(ttrAnchor.cars(player.id))} aria-hidden />
        <strong>{player.trainsLeft}</strong>
        <span>ขบวนที่เหลือ</span>
      </div>

      <ul className="ttr-seat__stats">
        <li aria-label={`การ์ดรถไฟบนมือ ${player.handCount} ใบ`}>
          <Layers size={14} aria-hidden />
          {player.handCount}
        </li>
        <li aria-label={`ตั๋วปลายทาง ${player.ticketCount} ใบ`}>
          <Ticket size={14} aria-hidden />
          {player.ticketCount}
        </li>
        {showStations ? (
          <li aria-label={`สถานีคงเหลือ ${player.stationsLeft ?? 0} หลัง`}>
            <Landmark size={14} aria-hidden />
            {player.stationsLeft ?? 0}
          </li>
        ) : null}
        {showBulletTrain ? (
          <li aria-label={`Bullet Train ${player.bulletTrainProgression}`}>
            <Zap size={14} aria-hidden />
            {player.bulletTrainProgression}
          </li>
        ) : null}
      </ul>

      <KnownCards player={player} />
    </article>
  );
}

/**
 * Everyone at the table with their train colour, score and stock. Desktop: a rail of
 * panels. Below that: a strip of names and scores; tapping it opens the panels in a sheet.
 */
export function TtrSeats({ players, myId, activePlayerId, showStations, showBulletTrain }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);

  const panels = (
    <ul className="ttr-seats__list">
      {players.map((p, index) => (
        <li key={p.id}>
          <SeatPanel
            player={p}
            order={index + 1}
            isMe={p.id === myId}
            active={p.id === activePlayerId}
            showStations={showStations}
            showBulletTrain={showBulletTrain}
          />
        </li>
      ))}
    </ul>
  );

  return (
    <div className="ttr-seats">
      <div className="ttr-seats__strip">
        <SeatList
          layout="strip"
          myId={myId}
          ariaLabel="ผู้เล่น — แตะเพื่อดูรายละเอียด"
          seats={players.map((p, index) => ({
            id: p.id,
            name: p.name,
            active: p.id === activePlayerId,
            trailing: (
              <span
                className={cn('ttr-seat-chip', ttrSeatClass(index))}
                aria-label={`${p.score} แต้ม · รถไฟ ${p.trainsLeft} ขบวน`}
              >
                <span className="ttr-car ttr-car--sm" aria-hidden />
                <span aria-hidden>{p.trainsLeft}</span>
                <span className="ttr-seat-chip__score" aria-hidden>
                  {p.score}
                </span>
              </span>
            ),
            onClick: () => setSheetOpen(true),
          }))}
        />
      </div>
      <div className="ttr-seats__rail">{panels}</div>
      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="ผู้เล่น">
        {panels}
      </Sheet>
    </div>
  );
}
