import { Heart, Trophy } from 'lucide-react';
import { WTTD_DUNGEON_LOSSES_TO_ELIMINATE, type WttdPlayerView } from 'shared';
import { SeatList, flyAnchor, seatAnchor, usePlayerDecoration } from '../../../components/game-kit';
import {
  NameplateFrameVideo,
  PlayerAvatar,
  PlayerAvatarIconBadge,
  PlayerNameplate,
} from '../../../components/player-avatar';
import { cn } from '../../../utils/cn';
import { WTTD_HERO_TITLE } from '../wttdView';

type Player = WttdPlayerView['players'][number];

type Props = {
  view: WttdPlayerView;
  /** Players in table order. */
  players: Player[];
  myId: string;
  /** Whose seat is lit: the bidder on turn, or the player in the dungeon. */
  activePlayerId: string | null;
};

const LIFE_SLOTS = Array.from({ length: WTTD_DUNGEON_LOSSES_TO_ELIMINATE }, (_, i) => i);

function livesLeft(player: Player): number {
  return Math.max(0, WTTD_DUNGEON_LOSSES_TO_ELIMINATE - (player.dungeonLosses ?? 0));
}

function SeatPanel({
  view,
  player,
  isMe,
  active,
}: {
  view: WttdPlayerView;
  player: Player;
  isMe: boolean;
  active: boolean;
}) {
  const deco = usePlayerDecoration(player.id);
  const hero = view.playerHero[player.id];
  const lives = livesLeft(player);
  const inAuction = view.bidding?.inAuction;
  const out = lives === 0 || (inAuction != null && !inAuction.includes(player.id));
  const isExplorer = view.explorerId === player.id;
  const eqLeft = view.phase === 'bidding' ? view.biddingEquipmentLeft?.[player.id] : undefined;
  const inDungeon = view.phase === 'dungeon';
  const hpPct =
    inDungeon && isExplorer && view.hero.hpMax > 0 ? (100 * view.hero.hp) / view.hero.hpMax : 0;
  const trophySlots = Array.from({ length: view.trophiesToWin }, (_, i) => i);

  return (
    <article
      className="wd-seat"
      data-active={active}
      data-out={out}
      aria-current={active ? 'true' : undefined}
      {...flyAnchor(seatAnchor(player.id))}
    >
      <header
        className={cn(
          'wd-seat__head',
          deco.framed && 'wd-seat__head--framed',
          deco.framed && deco.frame.className,
        )}
        style={deco.framed ? deco.frame.style : undefined}
      >
        {deco.framed ? <NameplateFrameVideo nameplateId={deco.nameplateId} /> : null}
        <span className="wd-seat__avatar">
          <PlayerAvatar playerId={player.id} name={player.name} size={36} decorative />
          <PlayerAvatarIconBadge iconId={deco.iconId} avatarSize={36} />
        </span>
        <div className="wd-seat__who">
          <h3 className="wd-seat__name">
            <PlayerNameplate
              name={player.name}
              nameplateId={deco.nameplateId}
              titleId={deco.titleId}
              chipId={deco.chipId}
              surface="text"
              className="min-w-0"
            />
            {isMe ? <span className="wd-seat__you">(คุณ)</span> : null}
          </h3>
          <p className="wd-seat__meta">
            {active && view.phase === 'bidding' && !view.awaitingDungeonEntry ? (
              <span className="wd-seat__turn">คิว</span>
            ) : isExplorer && (inDungeon || view.awaitingDungeonEntry) ? (
              <span className="wd-seat__turn">ผู้เข้า</span>
            ) : hero ? (
              WTTD_HERO_TITLE[hero]
            ) : view.heroPick?.ready[player.id] ? (
              'พร้อม'
            ) : (
              '\u00a0'
            )}
          </p>
        </div>
      </header>

      <div className="wd-seat__stats">
        <span
          className="wd-pips"
          role="img"
          aria-label={`ชนะ ${player.trophies}/${view.trophiesToWin}`}
          title="ชัยชนะที่เก็บได้แล้ว"
        >
          {trophySlots.map((i) => (
            <Trophy
              key={i}
              size={16}
              className="wd-pip"
              data-on={i < player.trophies}
              aria-hidden
            />
          ))}
        </span>
        <span
          className="wd-pips"
          role="img"
          aria-label={`แพ้ในดันเจี้ยน ${player.dungeonLosses ?? 0}/${WTTD_DUNGEON_LOSSES_TO_ELIMINATE}`}
          title={`แพ้ในดันเจี้ยน ${WTTD_DUNGEON_LOSSES_TO_ELIMINATE} ครั้งจะออกจากเกม`}
        >
          {LIFE_SLOTS.map((i) => (
            <Heart
              key={i}
              size={16}
              className="wd-pip wd-pip--life"
              data-on={i < lives}
              fill={i < lives ? 'currentColor' : 'none'}
              aria-hidden
            />
          ))}
        </span>
      </div>

      {eqLeft != null ? <p className="wd-seat__line">อุปกรณ์เหลือ {eqLeft} ใบ</p> : null}
      {inDungeon ? (
        isExplorer ? (
          <div className="wd-seat__hp">
            <p className="wd-seat__line">
              HP ผู้เข้า{' '}
              <strong>
                {view.hero.hp}/{view.hero.hpMax}
              </strong>
            </p>
            <div className="wd-hp-bar" aria-hidden>
              <div className="wd-hp-bar__fill" style={{ width: `${hpPct}%` }} />
            </div>
          </div>
        ) : (
          <p className="wd-seat__line">รออยู่นอกดันเจี้ยน</p>
        )
      ) : null}
    </article>
  );
}

/**
 * Who is at the table, in play order, with trophies won and dungeon losses left.
 * Desktop: a rail of panels. Below that: a strip with the two counts.
 */
export function WttdSeats({ view, players, myId, activePlayerId }: Props) {
  const inAuction = view.bidding?.inAuction;
  return (
    <div className="wd-seats">
      <div className="wd-seats__strip">
        <SeatList
          layout="strip"
          myId={myId}
          ariaLabel="ผู้เล่น"
          seats={players.map((player) => ({
            id: player.id,
            name: player.name,
            active: player.id === activePlayerId,
            muted: livesLeft(player) === 0 || (inAuction != null && !inAuction.includes(player.id)),
            trailing: (
              <span
                className="wd-seat-chip"
                aria-label={`ชนะ ${player.trophies}/${view.trophiesToWin} · แพ้ในดันเจี้ยน ${player.dungeonLosses ?? 0}/${WTTD_DUNGEON_LOSSES_TO_ELIMINATE}`}
              >
                <Trophy size={14} className="wd-pip" data-on aria-hidden />
                <span aria-hidden>{player.trophies}</span>
                <Heart
                  size={14}
                  className="wd-pip wd-pip--life"
                  data-on
                  fill="currentColor"
                  aria-hidden
                />
                <span aria-hidden>{livesLeft(player)}</span>
              </span>
            ),
          }))}
        />
      </div>
      <ul className="wd-seats__rail">
        {players.map((player) => (
          <li key={player.id}>
            <SeatPanel
              view={view}
              player={player}
              isMe={player.id === myId}
              active={player.id === activePlayerId}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
