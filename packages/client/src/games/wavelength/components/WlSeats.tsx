import { useState } from 'react';
import { ArrowLeftRight, Eye, Gauge, Hourglass } from 'lucide-react';
import type { WavelengthPlayMode, WavelengthTeam } from 'shared';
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
import { Icon } from '../../../components/ui';
import { cn } from '../../../utils/cn';
import { WL_TEAM_LABEL, type WlRoleIcon, type WlSeatInfo } from '../wavelengthView';

type Props = {
  seats: WlSeatInfo[];
  mode: WavelengthPlayMode;
  myId: string;
  /** The team whose needle is in play; null when the game is over. */
  activeTeam: WavelengthTeam | null;
  teamScores: Record<WavelengthTeam, number>;
};

const AVATAR = 36;

function RoleGlyph({ icon }: { icon: WlRoleIcon }) {
  if (icon === 'psychic') return <Eye size={14} aria-hidden />;
  if (icon === 'dial') return <Gauge size={14} aria-hidden />;
  if (icon === 'side') return <ArrowLeftRight size={14} aria-hidden />;
  if (icon === 'lock') return <Icon name="lock" size={14} />;
  return <Hourglass size={14} aria-hidden />;
}

function SeatPanel({ seat }: { seat: WlSeatInfo }) {
  const deco = usePlayerDecoration(seat.id);
  return (
    <article
      className="wl-seat"
      data-active={seat.acting}
      data-team={seat.team ?? undefined}
      data-psychic={seat.isPsychic || undefined}
      aria-current={seat.acting ? 'true' : undefined}
      {...flyAnchor(seatAnchor(seat.id))}
    >
      <header
        className={cn(
          'wl-seat__head',
          deco.framed && 'wl-seat__head--framed',
          deco.framed && deco.frame.className,
        )}
        style={deco.framed ? deco.frame.style : undefined}
      >
        {deco.framed ? <NameplateFrameVideo nameplateId={deco.nameplateId} /> : null}
        <span className="wl-seat__avatar">
          <PlayerAvatar playerId={seat.id} name={seat.name} size={AVATAR} decorative />
          <PlayerAvatarIconBadge iconId={deco.iconId} avatarSize={AVATAR} />
        </span>
        <div className="wl-seat__who">
          <h3 className="wl-seat__name">
            <PlayerNameplate
              name={seat.name}
              nameplateId={deco.nameplateId}
              titleId={deco.titleId}
              chipId={deco.chipId}
              surface="text"
              className="min-w-0"
            />
            {seat.isMe ? <span className="wl-seat__you">(คุณ)</span> : null}
          </h3>
        </div>
        {seat.needleColor != null ? (
          <p className="wl-seat__score" aria-label={`${seat.score} แต้ม`}>
            {seat.score}
          </p>
        ) : null}
      </header>
      <p className="wl-seat__role">
        {seat.needleColor != null ? (
          <span
            className="wl-needle-dot"
            style={{ background: seat.needleColor }}
            title="สีเข็มของผู้เล่นนี้"
            aria-hidden
          />
        ) : null}
        <span className="wl-role" data-icon={seat.roleIcon} data-active={seat.acting}>
          <RoleGlyph icon={seat.roleIcon} />
          {seat.role}
        </span>
        {seat.roundPoints != null ? (
          <span className="wl-seat__gain" data-zero={seat.roundPoints === 0}>
            +{seat.roundPoints}
          </span>
        ) : null}
      </p>
    </article>
  );
}

function TeamGroup({
  team,
  seats,
  score,
  playing,
}: {
  team: WavelengthTeam;
  seats: WlSeatInfo[];
  score: number;
  playing: boolean;
}) {
  return (
    <section className="wl-team" data-team={team} data-playing={playing}>
      <header className="wl-team__head">
        <span className="wl-team__pawn" aria-hidden />
        <h3 className="wl-team__name">{WL_TEAM_LABEL[team]}</h3>
        {playing ? <span className="wl-team__tag">กำลังเล่น</span> : null}
        <p className="wl-team__score" aria-label={`${score} จาก 10 แต้ม`}>
          {score}
          <span>/10</span>
        </p>
      </header>
      <ul className="wl-team__list">
        {seats.map((seat) => (
          <li key={seat.id}>
            <SeatPanel seat={seat} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Everyone at the table with what they are doing this round. Desktop: a rail of
 * decorated panels, grouped by team in team play. Below that: a strip of names;
 * tapping it opens the panels in a sheet.
 */
export function WlSeats({ seats, mode, myId, activeTeam, teamScores }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);

  const panels =
    mode === 'teams' ? (
      <div className="wl-seats__groups">
        {(['orange', 'purple'] as const).map((team) => (
          <TeamGroup
            key={team}
            team={team}
            seats={seats.filter((seat) => seat.team === team)}
            score={teamScores[team]}
            playing={activeTeam === team}
          />
        ))}
      </div>
    ) : (
      <ul className="wl-seats__list">
        {seats.map((seat) => (
          <li key={seat.id}>
            <SeatPanel seat={seat} />
          </li>
        ))}
      </ul>
    );

  return (
    <div className="wl-seats">
      <div className="wl-seats__strip">
        <SeatList
          layout="strip"
          myId={myId}
          ariaLabel="ผู้เล่น — แตะเพื่อดูรายละเอียด"
          seats={seats.map((seat) => ({
            id: seat.id,
            name: seat.name,
            active: seat.acting,
            trailing: (
              <span
                className="wl-seat-chip"
                data-team={seat.team ?? undefined}
                aria-label={`${seat.role} · ${
                  seat.team ? `${WL_TEAM_LABEL[seat.team]} ` : ''
                }${seat.score} แต้ม`}
              >
                {seat.roleIcon !== 'wait' ? (
                  <span
                    className="wl-seat-chip__role"
                    data-icon={seat.roleIcon}
                    data-active={seat.acting}
                  >
                    <RoleGlyph icon={seat.roleIcon} />
                  </span>
                ) : null}
                {seat.needleColor != null ? (
                  <span
                    className="wl-needle-dot"
                    style={{ background: seat.needleColor }}
                    aria-hidden
                  />
                ) : (
                  <span className="wl-seat-chip__pawn" aria-hidden />
                )}
                <span aria-hidden>{seat.score}</span>
              </span>
            ),
            onClick: () => setSheetOpen(true),
          }))}
        />
      </div>
      <div className="wl-seats__rail">{panels}</div>
      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="ผู้เล่น"
        className="wl-art"
      >
        {panels}
      </Sheet>
    </div>
  );
}
