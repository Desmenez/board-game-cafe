import { Coins, Layers, Pyramid } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { CamelUpPlayerView, CamelUpPublicPlayer } from 'shared';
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
import { camelUpDesertTileUrl } from '../lib/assetMeta';
import { CAMEL_COLOR_LABEL, DESERT_LABEL } from '../lib/camelMeta';
import { Camel } from './CamelToken';

type Props = {
  gameState: CamelUpPlayerView;
  myId: string;
  /** What has happened so far; sits under the seats. */
  log: ReactNode;
};

const AVATAR = 36;

function Ep({ value }: { value: number }) {
  return (
    <span className="cu-ep" aria-label={`${value} EP`} title="Egyptian Pound">
      <Coins size={13} aria-hidden />
      {value}
    </span>
  );
}

function SeatPanel({
  player,
  isMe,
  active,
  won,
  desert,
}: {
  player: CamelUpPublicPlayer;
  isMe: boolean;
  active: boolean;
  won: boolean | null;
  desert: CamelUpPlayerView['desertTiles'][number] | undefined;
}) {
  const deco = usePlayerDecoration(player.id);
  const overall = player.overallWinnerBetsPlaced + player.overallLoserBetsPlaced;
  const status = won === null ? (active ? 'กำลังเลือก' : 'รอตา') : won ? 'ชนะ' : 'จบเกม';

  return (
    <article
      className="cu-seat"
      data-active={active}
      data-won={won ?? undefined}
      aria-current={active ? 'true' : undefined}
      {...flyAnchor(seatAnchor(player.id))}
    >
      <header
        className={cn(
          'cu-seat__head',
          deco.framed && 'cu-seat__head--framed',
          deco.framed && deco.frame.className,
        )}
        style={deco.framed ? deco.frame.style : undefined}
      >
        {deco.framed ? <NameplateFrameVideo nameplateId={deco.nameplateId} /> : null}
        <span className="cu-seat__avatar">
          <PlayerAvatar playerId={player.id} name={player.name} size={AVATAR} decorative />
          <PlayerAvatarIconBadge iconId={deco.iconId} avatarSize={AVATAR} />
        </span>
        <div className="cu-seat__who">
          <h3 className="cu-seat__name">
            <PlayerNameplate
              name={player.name}
              nameplateId={deco.nameplateId}
              titleId={deco.titleId}
              chipId={deco.chipId}
              surface="text"
              className="min-w-0"
            />
            {isMe ? <span className="cu-seat__you">(คุณ)</span> : null}
          </h3>
          <p className="cu-seat__status">{status}</p>
        </div>
        <Ep value={player.ep} />
      </header>
      <ul className="cu-seat__stats">
        <li
          className="cu-stat"
          data-empty={player.pyramidTiles === 0 || undefined}
          title="ทอย Pyramid ได้อีกใน Leg นี้"
          aria-label={`ทอย Pyramid ได้อีก ${player.pyramidTiles} ครั้ง`}
        >
          <Pyramid size={13} aria-hidden />
          {player.pyramidTiles}
        </li>
        <li
          className="cu-stat"
          data-empty={!player.legBet || undefined}
          title="Leg bet ของ Leg นี้"
          aria-label={
            player.legBet
              ? `Leg bet ${CAMEL_COLOR_LABEL[player.legBet.color]} ${player.legBet.value} EP`
              : 'ยังไม่มี Leg bet'
          }
        >
          {player.legBet ? (
            <>
              <span className="cu-stat__camel">
                <Camel color={player.legBet.color} decorative />
              </span>
              {player.legBet.value}
            </>
          ) : (
            'Leg —'
          )}
        </li>
        {desert ? (
          <li
            className="cu-stat"
            title={`${DESERT_LABEL[desert.effect]} ที่ช่อง ${desert.space}`}
            aria-label={`${DESERT_LABEL[desert.effect]} ที่ช่อง ${desert.space}`}
          >
            <img className="cu-stat__tile" src={camelUpDesertTileUrl(desert.effect)} alt="" />
            ช่อง {desert.space}
          </li>
        ) : null}
        {overall > 0 ? (
          <li
            className="cu-stat"
            title="เดิมพันทั้งเกมที่วางแล้ว"
            aria-label={`เดิมพันทั้งเกม ${overall} ใบ`}
          >
            <Layers size={13} aria-hidden />
            {overall}
          </li>
        ) : null}
      </ul>
    </article>
  );
}

/**
 * Everyone at the table: money, rolls left, this leg's bet and their desert tile.
 * Desktop: a rail. Below that: a strip; tapping it opens a sheet.
 */
export function CamelUpSeats({ gameState: gs, myId, log }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const live = gs.phase !== 'game_over';
  const winners = gs.result?.winners ?? [];

  const panels = (
    <>
      <ul className="cu-seats__list">
        {gs.players.map((player) => (
          <li key={player.id}>
            <SeatPanel
              player={player}
              isMe={player.id === myId}
              active={gs.phase === 'leg_play' && player.id === gs.activePlayerId}
              won={live ? null : winners.includes(player.id)}
              desert={gs.desertTiles.find((tile) => tile.playerId === player.id)}
            />
          </li>
        ))}
      </ul>
      <section className="cu-log" aria-label="บันทึก">
        <h2 className="cu-log__title">บันทึก</h2>
        {log}
      </section>
    </>
  );

  return (
    <div className="cu-seats">
      <div className="cu-seats__strip">
        <SeatList
          layout="strip"
          myId={myId}
          ariaLabel="ผู้เล่น — แตะเพื่อดูรายละเอียด"
          seats={gs.players.map((player) => ({
            id: player.id,
            name: player.name,
            active: gs.phase === 'leg_play' && player.id === gs.activePlayerId,
            trailing: <Ep value={player.ep} />,
            onClick: () => setSheetOpen(true),
          }))}
        />
      </div>
      <div className="cu-seats__rail">{panels}</div>
      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="ผู้เล่น">
        {panels}
      </Sheet>
    </div>
  );
}
