import type { CSSProperties } from 'react';
import {
  CANT_STOP_COLOR_HEX,
  CANT_STOP_COLOR_LABEL,
  CANT_STOP_WIN_CLAIMS,
  type CantStopPublicPlayer,
} from 'shared';
import { SeatList, flyAnchor, seatAnchor, usePlayerDecoration } from '../../../components/game-kit';
import {
  NameplateFrameVideo,
  PlayerAvatar,
  PlayerAvatarIconBadge,
  PlayerNameplate,
} from '../../../components/player-avatar';
import { cn } from '../../../utils/cn';

type Props = {
  players: CantStopPublicPlayer[];
  myId: string;
  /** Whose seat is lit; null once the game is over. */
  activePlayerId: string | null;
  winners: readonly string[];
};

const CLAIM_SLOTS = Array.from({ length: CANT_STOP_WIN_CLAIMS }, (_, i) => i);

function pawnStyle(player: CantStopPublicPlayer): CSSProperties {
  return { '--cs-color': CANT_STOP_COLOR_HEX[player.color] } as CSSProperties;
}

function SeatPanel({
  player,
  isMe,
  active,
  won,
}: {
  player: CantStopPublicPlayer;
  isMe: boolean;
  active: boolean;
  won: boolean;
}) {
  const deco = usePlayerDecoration(player.id);

  return (
    <article
      className="cs-seat"
      data-active={active}
      aria-current={active ? 'true' : undefined}
      style={pawnStyle(player)}
      {...flyAnchor(seatAnchor(player.id))}
    >
      <header
        className={cn(
          'cs-seat__head',
          deco.framed && 'cs-seat__head--framed',
          deco.framed && deco.frame.className,
        )}
        style={deco.framed ? deco.frame.style : undefined}
      >
        {deco.framed ? <NameplateFrameVideo nameplateId={deco.nameplateId} /> : null}
        <span className="cs-seat__avatar">
          <PlayerAvatar playerId={player.id} name={player.name} size={36} decorative />
          <PlayerAvatarIconBadge iconId={deco.iconId} avatarSize={36} />
        </span>
        <div className="cs-seat__who">
          <h3 className="cs-seat__name">
            <PlayerNameplate
              name={player.name}
              nameplateId={deco.nameplateId}
              titleId={deco.titleId}
              chipId={deco.chipId}
              surface="text"
              className="min-w-0"
            />
            {isMe ? <span className="cs-seat__you">(คุณ)</span> : null}
          </h3>
          <p className="cs-seat__meta">
            {won ? (
              <span className="cs-seat__turn">ชนะ</span>
            ) : active ? (
              <span className="cs-seat__turn">กำลังเล่น</span>
            ) : (
              `สี${CANT_STOP_COLOR_LABEL[player.color]}`
            )}
          </p>
        </div>
      </header>

      <div className="cs-seat__claims">
        <span className="cs-pawn cs-pawn--lg" aria-hidden />
        <p className="cs-seat__count">
          เคลม {player.claimCount}/{CANT_STOP_WIN_CLAIMS}
        </p>
        <div className="cs-seat__slots" aria-hidden>
          {CLAIM_SLOTS.map((i) => (
            <span key={i} className="cs-claim" data-filled={player.claimed[i] != null}>
              {player.claimed[i] ?? ''}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}

/**
 * The players with their marker colour and the columns they have claimed.
 * Desktop: a rail of panels. Below that: a strip with the colour and the claim count.
 */
export function CantStopSeats({ players, myId, activePlayerId, winners }: Props) {
  return (
    <div className="cs-seats">
      <div className="cs-seats__strip">
        <SeatList
          layout="strip"
          myId={myId}
          ariaLabel="ผู้เล่น"
          seats={players.map((player) => ({
            id: player.id,
            name: player.name,
            active: player.id === activePlayerId,
            trailing: (
              <span
                className="cs-seat-chip"
                aria-label={`สี${CANT_STOP_COLOR_LABEL[player.color]} เคลม ${player.claimCount}/${CANT_STOP_WIN_CLAIMS}`}
              >
                <span className="cs-pawn" style={pawnStyle(player)} aria-hidden />
                <span aria-hidden>
                  {player.claimCount}/{CANT_STOP_WIN_CLAIMS}
                </span>
              </span>
            ),
          }))}
        />
      </div>
      <ul className="cs-seats__rail">
        {players.map((player) => (
          <li key={player.id}>
            <SeatPanel
              player={player}
              isMe={player.id === myId}
              active={player.id === activePlayerId}
              won={winners.includes(player.id)}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
