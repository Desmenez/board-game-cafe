import { useEffect, useState, type CSSProperties } from 'react';
import type { KingdominoPublicPlayer } from 'shared';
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
import { KINGDOMINO_COLOR_HEX, KINGDOMINO_COLOR_LABEL_TH, kdAnchor } from '../labels';
import { KingdominoKingdomGrid } from './KingdominoKingdomGrid';
import { KingdominoScorePanel } from './KingdominoScorePanel';

export type KdSeatInfo = {
  player: KingdominoPublicPlayer;
  isMe: boolean;
  active: boolean;
  /** One line: what this player is doing. */
  status: string;
  /** The score with only landed dominoes counted. */
  total: number;
  /** Shown as the main kingdom right now. */
  viewed: boolean;
};

type Props = {
  seats: KdSeatInfo[];
  myId: string;
  gridSize: 5 | 7;
  hiddenDominoes: ReadonlySet<number>;
  onView: (playerId: string) => void;
};

const AVATAR = 36;
const GAIN_MS = 2600;

/** The score, with a "+N" beside it for a moment after it goes up. */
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
    <p className="kd-seat__score" aria-label={`${total} แต้ม`}>
      {gain != null ? (
        <span key={last} className="kd-seat__gain" aria-hidden>
          +{gain}
        </span>
      ) : null}
      <span key={total} className="kd-bump">
        {total}
      </span>
    </p>
  );
}

function SeatPanel({
  seat,
  gridSize,
  hiddenDominoes,
  detail,
  onView,
}: {
  seat: KdSeatInfo;
  gridSize: 5 | 7;
  hiddenDominoes: ReadonlySet<number>;
  /** Show where the points come from (the sheet has room for it). */
  detail: boolean;
  onView: (playerId: string) => void;
}) {
  const { player } = seat;
  const deco = usePlayerDecoration(player.id);
  const colour = KINGDOMINO_COLOR_LABEL_TH[player.color];
  return (
    <article
      className="kd-seat"
      data-active={seat.active}
      data-viewed={seat.viewed || undefined}
      aria-current={seat.active ? 'true' : undefined}
      style={{ '--kd-color': KINGDOMINO_COLOR_HEX[player.color] } as CSSProperties}
      {...flyAnchor(seatAnchor(player.id))}
    >
      <header
        className={cn(
          'kd-seat__head',
          deco.framed && 'kd-seat__head--framed',
          deco.framed && deco.frame.className,
        )}
        style={deco.framed ? deco.frame.style : undefined}
      >
        {deco.framed ? <NameplateFrameVideo nameplateId={deco.nameplateId} /> : null}
        <span className="kd-seat__avatar">
          <PlayerAvatar playerId={player.id} name={player.name} size={AVATAR} decorative />
          <PlayerAvatarIconBadge iconId={deco.iconId} avatarSize={AVATAR} />
        </span>
        <div className="kd-seat__who">
          <h3 className="kd-seat__name">
            <PlayerNameplate
              name={player.name}
              nameplateId={deco.nameplateId}
              titleId={deco.titleId}
              chipId={deco.chipId}
              surface="text"
              className="min-w-0"
            />
            {seat.isMe ? <span className="kd-seat__you">(คุณ)</span> : null}
          </h3>
          <p className="kd-seat__status">
            <span className="kd-dot" title={`สี${colour}`} aria-hidden />
            {seat.status}
          </p>
        </div>
      </header>
      <div className="kd-seat__row">
        <button
          type="button"
          className="kd-seat__mini"
          aria-pressed={seat.viewed}
          aria-label={`ดูอาณาจักรของ ${seat.isMe ? 'คุณ' : player.name}`}
          onClick={() => onView(player.id)}
          {...flyAnchor(kdAnchor.mini(player.id))}
        >
          <KingdominoKingdomGrid
            variant="mini"
            playerId={player.id}
            name={player.name}
            color={player.color}
            kingdom={player.kingdom}
            gridSize={gridSize}
            hiddenDominoes={hiddenDominoes}
          />
        </button>
        <div className="kd-seat__tally">
          <Score total={seat.total} />
          <p className="kd-seat__unit">แต้ม</p>
          {player.discardedCount > 0 ? (
            <p className="kd-seat__lost">ทิ้ง {player.discardedCount} ใบ</p>
          ) : null}
        </div>
      </div>
      {detail ? <KingdominoScorePanel score={player.scoreLive} /> : null}
    </article>
  );
}

/**
 * Everyone at the table with a small picture of their kingdom; tapping it shows that
 * kingdom on the table. Desktop: a rail. Below that: a strip; tapping it opens the
 * panels in a sheet.
 */
export function KdSeats({ seats, myId, gridSize, hiddenDominoes, onView }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);

  const panels = (detail: boolean) => (
    <ul className="kd-seats__list">
      {seats.map((seat) => (
        <li key={seat.player.id}>
          <SeatPanel
            seat={seat}
            gridSize={gridSize}
            hiddenDominoes={hiddenDominoes}
            detail={detail}
            onView={(playerId) => {
              onView(playerId);
              setSheetOpen(false);
            }}
          />
        </li>
      ))}
    </ul>
  );

  return (
    <div className="kd-seats kd-art">
      <div className="kd-seats__strip">
        <SeatList
          layout="strip"
          myId={myId}
          ariaLabel="ผู้เล่น — แตะเพื่อดูอาณาจักรและคะแนน"
          seats={seats.map((seat) => ({
            id: seat.player.id,
            name: seat.player.name,
            active: seat.active,
            trailing: (
              <span
                className="kd-chip"
                style={{ '--kd-color': KINGDOMINO_COLOR_HEX[seat.player.color] } as CSSProperties}
                aria-label={`สี${KINGDOMINO_COLOR_LABEL_TH[seat.player.color]} · ${seat.total} แต้ม`}
              >
                <span className="kd-dot" aria-hidden />
                <span key={seat.total} className="kd-bump" aria-hidden>
                  {seat.total}
                </span>
              </span>
            ),
            onClick: () => setSheetOpen(true),
          }))}
        />
      </div>
      <div className="kd-seats__rail">{panels(false)}</div>
      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="ผู้เล่น"
        className="kd-art"
      >
        {panels(true)}
      </Sheet>
    </div>
  );
}
