import { useState } from 'react';
import type { MarrakechPublicPlayer } from 'shared';
import { SeatList, Sheet, seatAnchor, usePlayerDecoration } from '../../../components/game-kit';
import {
  NameplateFrameVideo,
  PlayerAvatar,
  PlayerAvatarIconBadge,
  PlayerNameplate,
} from '../../../components/player-avatar';
import { imageMap } from '../../../imageMap';
import { cn } from '../../../utils/cn';
import { MARRAKECH_COLOR_LABEL } from '../labels';
import { DirhamPurse } from './DirhamPurse';

type Props = {
  players: MarrakechPublicPlayer[];
  myId: string;
  activePlayerId: string;
  /** No one is "playing" once the game is over. */
  gameOver: boolean;
};

function SeatPanel({
  player,
  order,
  isMe,
  active,
}: {
  player: MarrakechPublicPlayer;
  order: number;
  isMe: boolean;
  active: boolean;
}) {
  const deco = usePlayerDecoration(player.id);

  return (
    <article
      className="mk-seat"
      data-active={active}
      data-out={player.eliminated}
      aria-current={active ? 'true' : undefined}
      data-fly-anchor={seatAnchor(player.id)}
    >
      <header
        className={cn(
          'mk-seat__head',
          deco.framed && 'mk-seat__head--framed',
          deco.framed && deco.frame.className,
        )}
        style={deco.framed ? deco.frame.style : undefined}
      >
        {deco.framed ? <NameplateFrameVideo nameplateId={deco.nameplateId} /> : null}
        <span className="mk-seat__avatar">
          <PlayerAvatar playerId={player.id} name={player.name} size={36} decorative />
          <PlayerAvatarIconBadge iconId={deco.iconId} avatarSize={36} />
        </span>
        <div className="mk-seat__who">
          <h3 className="mk-seat__name">
            <PlayerNameplate
              name={player.name}
              nameplateId={deco.nameplateId}
              titleId={deco.titleId}
              chipId={deco.chipId}
              surface="text"
              className="min-w-0"
            />
            {isMe ? <span className="mk-seat__you">(คุณ)</span> : null}
          </h3>
          <p className="mk-seat__meta">
            {player.eliminated ? (
              'ตกรอบ'
            ) : active ? (
              <span className="mk-seat__turn">กำลังเล่น</span>
            ) : (
              `ลำดับ ${order}`
            )}
          </p>
        </div>
      </header>

      <div className="mk-seat__stock">
        <DirhamPurse dirhams={player.dirhams} playerId={player.id} size="lg" />
        <p
          className="mk-seat__rugs"
          aria-label={`พรมเหลือ ${player.rugsRemaining} ผืน (${player.colors
            .map((c) => MARRAKECH_COLOR_LABEL[c])
            .join(', ')})`}
        >
          {player.colors.map((c) => (
            <img
              key={c}
              src={imageMap.marrakech.rugs[c]}
              alt=""
              className="mk-swatch"
              data-next={player.colors.length > 1 && player.nextColor === c}
              draggable={false}
            />
          ))}
          <span aria-hidden>×{player.rugsRemaining}</span>
        </p>
      </div>
    </article>
  );
}

/**
 * Everyone at the table with their purse and rug stock. Desktop: a rail of panels.
 * Below that: a strip of names and purses; tapping it opens the panels in a sheet.
 */
export function MarrakechSeats({ players, myId, activePlayerId, gameOver }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const isActive = (p: MarrakechPublicPlayer) =>
    !gameOver && !p.eliminated && p.id === activePlayerId;

  const panels = (
    <ul className="mk-seats__list">
      {players.map((p, index) => (
        <li key={p.id}>
          <SeatPanel player={p} order={index + 1} isMe={p.id === myId} active={isActive(p)} />
        </li>
      ))}
    </ul>
  );

  return (
    <div className="mk-seats">
      <div className="mk-seats__strip">
        <SeatList
          layout="strip"
          myId={myId}
          ariaLabel="ผู้เล่น — แตะเพื่อดูรายละเอียด"
          seats={players.map((p) => ({
            id: p.id,
            name: p.name,
            active: isActive(p),
            muted: p.eliminated,
            mutedLabel: p.eliminated ? 'ตกรอบ' : undefined,
            trailing: <DirhamPurse dirhams={p.dirhams} playerId={p.id} />,
            onClick: () => setSheetOpen(true),
          }))}
        />
      </div>
      <div className="mk-seats__rail">{panels}</div>
      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="ผู้เล่น">
        {panels}
      </Sheet>
    </div>
  );
}
