import { useState } from 'react';
import type { SplendorCardView, SplendorPlayerRowView } from 'shared';
import { SeatList, Sheet, seatAnchor, usePlayerDecoration } from '../../../components/game-kit';
import { cn } from '../../../utils/cn';
import {
  NameplateFrameVideo,
  PlayerAvatar,
  PlayerAvatarIconBadge,
  PlayerNameplate,
} from '../../../components/player-avatar';

import { HoverCard, HoverCardContent, HoverCardTrigger, Icon } from '../../../components/ui';
import { reservedCount, totalHeld } from '../splendorUtils';
import { SplendorCardFace } from './SplendorCardFace';
import { SplendorNobleTile } from './SplendorNobleTile';
import { SplendorTableau } from './SplendorTableau';

type Props = {
  players: SplendorPlayerRowView[];
  myId: string;
  currentPlayerId: string;
  /** No one is "playing" once the game is over. */
  gameOver: boolean;
};

function reservedEntries(p: SplendorPlayerRowView) {
  return p.reservedSlots.filter(
    (entry): entry is SplendorCardView | { hidden: true } => entry !== null,
  );
}

function SeatPanel({
  player,
  order,
  isMe,
  active,
}: {
  player: SplendorPlayerRowView;
  order: number;
  isMe: boolean;
  active: boolean;
}) {
  const reserves = reservedEntries(player);
  const held = totalHeld(player.gems, player.gold);
  const deco = usePlayerDecoration(player.id);

  return (
    <article
      className="spl-seat"
      data-active={active}
      aria-current={active ? 'true' : undefined}
      data-fly-anchor={seatAnchor(player.id)}
    >
      <header
        className={cn(
          'spl-seat__head',
          deco.framed && 'spl-seat__head--framed',
          deco.framed && deco.frame.className,
        )}
        style={deco.framed ? deco.frame.style : undefined}
      >
        {deco.framed ? <NameplateFrameVideo nameplateId={deco.nameplateId} /> : null}
        <span className="spl-seat__avatar">
          <PlayerAvatar playerId={player.id} name={player.name} size={36} decorative />
          <PlayerAvatarIconBadge iconId={deco.iconId} avatarSize={36} />
        </span>
        <div className="spl-seat__who">
          <h3 className="spl-seat__name">
            <PlayerNameplate
              name={player.name}
              nameplateId={deco.nameplateId}
              titleId={deco.titleId}
              chipId={deco.chipId}
              surface="text"
              className="min-w-0"
            />
            {isMe ? <span className="spl-seat__you">(คุณ)</span> : null}
          </h3>
          <p className="spl-seat__meta">
            {active ? <span className="spl-seat__turn">กำลังเล่น</span> : `ลำดับ ${order}`}
            {` · ${held}/10 เม็ด`}
          </p>
        </div>
        <p className="spl-seat__prestige" aria-label={`${player.prestige} แต้ม`}>
          {player.prestige}
          <span aria-hidden>แต้ม</span>
        </p>
      </header>

      <SplendorTableau player={player} size="sm" />

      {reserves.length > 0 || player.nobles.length > 0 ? (
        <footer className="spl-seat__foot">
          {reserves.length > 0 ? (
            <div
              className="spl-seat__reserved"
              role="group"
              aria-label={`การ์ดจอง ${reservedCount(player.reservedSlots)} ใบ`}
            >
              <span className="spl-seat__foot-label" aria-hidden>
                จอง
              </span>
              {reserves.map((entry, i) =>
                'hidden' in entry ? (
                  <SplendorCardFace key={`hidden-${i}`} level={1} faceDown size="mini" />
                ) : (
                  <HoverCard key={entry.id}>
                    <HoverCardTrigger asChild>
                      <span className="spl-seat__peek" role="button" aria-label="ดูการ์ดที่จอง">
                        <SplendorCardFace card={entry} size="mini" />
                      </span>
                    </HoverCardTrigger>
                    <HoverCardContent side="right" align="center">
                      <SplendorCardFace card={entry} size="dialog" />
                    </HoverCardContent>
                  </HoverCard>
                ),
              )}
            </div>
          ) : null}
          {player.nobles.length > 0 ? (
            <HoverCard>
              <HoverCardTrigger asChild>
                <span
                  className="spl-seat__nobles"
                  role="button"
                  aria-label={`โนเบิล ${player.nobles.length} คน — ดู`}
                >
                  <Icon name="crown" size={14} animated={false} />
                  {player.nobles.length}
                </span>
              </HoverCardTrigger>
              <HoverCardContent side="right" align="center">
                <div className="spl-peek">
                  <p className="spl-peek__title">โนเบิล {player.nobles.length} คน</p>
                  <div className="spl-peek__cards">
                    {player.nobles.map((noble) => (
                      <SplendorNobleTile key={noble.id} noble={noble} />
                    ))}
                  </div>
                </div>
              </HoverCardContent>
            </HoverCard>
          ) : null}
        </footer>
      ) : null}
    </article>
  );
}

/**
 * Everyone at the table. Desktop: a rail of full panels. Below that: a strip of
 * names and prestige; tapping it opens the same panels in a sheet.
 */
export function SplendorSeats({ players, myId, currentPlayerId, gameOver }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);

  const panels = (
    <ul className="spl-seats__list">
      {players.map((p, index) => (
        <li key={p.id}>
          <SeatPanel
            player={p}
            order={index + 1}
            isMe={p.id === myId}
            active={!gameOver && p.id === currentPlayerId}
          />
        </li>
      ))}
    </ul>
  );

  return (
    <div className="spl-seats">
      <div className="spl-seats__strip">
        <SeatList
          layout="strip"
          myId={myId}
          ariaLabel="ผู้เล่น — แตะเพื่อดูรายละเอียด"
          seats={players.map((p) => ({
            id: p.id,
            name: p.name,
            active: !gameOver && p.id === currentPlayerId,
            trailing: (
              <span className="spl-seats__stat" aria-label={`${p.prestige} แต้ม`}>
                <Icon name="trophy" size={14} animated={false} />
                {p.prestige}
              </span>
            ),
            onClick: () => setSheetOpen(true),
          }))}
        />
      </div>
      <div className="spl-seats__rail">{panels}</div>
      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="ผู้เล่น">
        {panels}
      </Sheet>
    </div>
  );
}
