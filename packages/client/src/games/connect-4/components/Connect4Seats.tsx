import type { Connect4Cell, Connect4Player } from 'shared';
import { SeatList, flyAnchor, seatAnchor, usePlayerDecoration } from '../../../components/game-kit';
import {
  NameplateFrameVideo,
  PlayerAvatar,
  PlayerAvatarIconBadge,
  PlayerNameplate,
} from '../../../components/player-avatar';
import { cn } from '../../../utils/cn';
import { C4_COLOR_LABEL, C4_DISCS_EACH, c4Anchor, c4CountDiscs } from '../connect4View';
import { Connect4Disc } from './Connect4Disc';

type Props = {
  players: Connect4Player[];
  board: Connect4Cell[][];
  myId: string;
  /** Whose seat is lit; null once the game is over. */
  activePlayerId: string | null;
  winners: readonly string[];
};

const RACK = Array.from({ length: C4_DISCS_EACH }, (_, i) => i);

function SeatPanel({
  player,
  left,
  isMe,
  active,
  won,
}: {
  player: Connect4Player;
  left: number;
  isMe: boolean;
  active: boolean;
  won: boolean;
}) {
  const deco = usePlayerDecoration(player.id);

  return (
    <article
      className="c4-seat"
      data-active={active}
      data-color={player.color}
      aria-current={active ? 'true' : undefined}
      {...flyAnchor(seatAnchor(player.id))}
    >
      <header
        className={cn(
          'c4-seat__head',
          deco.framed && 'c4-seat__head--framed',
          deco.framed && deco.frame.className,
        )}
        style={deco.framed ? deco.frame.style : undefined}
      >
        {deco.framed ? <NameplateFrameVideo nameplateId={deco.nameplateId} /> : null}
        <span className="c4-seat__avatar">
          <PlayerAvatar playerId={player.id} name={player.name} size={36} decorative />
          <PlayerAvatarIconBadge iconId={deco.iconId} avatarSize={36} />
        </span>
        <div className="c4-seat__who">
          <h3 className="c4-seat__name">
            <PlayerNameplate
              name={player.name}
              nameplateId={deco.nameplateId}
              titleId={deco.titleId}
              chipId={deco.chipId}
              surface="text"
              className="min-w-0"
            />
            {isMe ? <span className="c4-seat__you">(คุณ)</span> : null}
          </h3>
          <p className="c4-seat__meta">
            {won ? (
              <span className="c4-seat__turn">ชนะ</span>
            ) : active ? (
              <span className="c4-seat__turn">กำลังเล่น</span>
            ) : (
              `สี${C4_COLOR_LABEL[player.color]}`
            )}
          </p>
        </div>
      </header>

      <div className="c4-seat__stock">
        <span className="c4-seat__disc" {...flyAnchor(c4Anchor.stock(player.id))}>
          <Connect4Disc color={player.color} />
        </span>
        <p className="c4-seat__count">
          <strong>{left}</strong>
          <span>เม็ดที่เหลือ</span>
        </p>
      </div>
      <div
        className="c4-rack"
        role="img"
        aria-label={`สี${C4_COLOR_LABEL[player.color]} เหลือ ${left} จาก ${C4_DISCS_EACH} เม็ด`}
      >
        {RACK.map((i) => (
          <span key={i} className="c4-rack__pip" data-spent={i >= left} />
        ))}
      </div>
    </article>
  );
}

/**
 * The two players with their disc colour and how many discs they have left.
 * Desktop: a rail of panels. Below that: a strip with the disc and the count.
 */
export function Connect4Seats({ players, board, myId, activePlayerId, winners }: Props) {
  const leftOf = (p: Connect4Player) => C4_DISCS_EACH - c4CountDiscs(board, p.color);

  return (
    <div className="c4-seats">
      <div className="c4-seats__strip">
        <SeatList
          layout="strip"
          myId={myId}
          ariaLabel="ผู้เล่น"
          seats={players.map((p) => ({
            id: p.id,
            name: p.name,
            active: p.id === activePlayerId,
            status: `สี${C4_COLOR_LABEL[p.color]}`,
            trailing: (
              <span
                className="c4-seat-chip"
                aria-label={`สี${C4_COLOR_LABEL[p.color]} เหลือ ${leftOf(p)} เม็ด`}
              >
                <span className="c4-seat-chip__disc" {...flyAnchor(c4Anchor.stock(p.id))}>
                  <Connect4Disc color={p.color} />
                </span>
                <span aria-hidden>{leftOf(p)}</span>
              </span>
            ),
          }))}
        />
      </div>
      <ul className="c4-seats__rail">
        {players.map((p) => (
          <li key={p.id}>
            <SeatPanel
              player={p}
              left={leftOf(p)}
              isMe={p.id === myId}
              active={p.id === activePlayerId}
              won={winners.includes(p.id)}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
