import type { ReactNode } from 'react';
import {
  NameplateFrameVideo,
  PlayerAvatar,
  PlayerAvatarIconBadge,
  PlayerNameplate,
} from '../player-avatar';
import { cn } from '../../utils/cn';
import { usePlayerDecoration, type PlayerDecorationOverrides } from './usePlayerDecoration';
import './game-kit.css';

export type StandingsRow = PlayerDecorationOverrides & {
  id: string;
  name: string;
  /**
   * Set when the row is a player (not a team or a faction): shows their avatar and
   * equipped decorations.
   */
  playerId?: string;
  /** The score or result shown on the right. */
  value: ReactNode;
  /** Optional second line (breakdown, tie-break). */
  detail?: ReactNode;
  /** Defaults to position in the list (1-based). Pass it to show ties. */
  rank?: number;
  isMe?: boolean;
};

export type StandingsProps = {
  /** Already sorted, best first. */
  rows: StandingsRow[];
  ariaLabel?: string;
  className?: string;
};

const AVATAR = 32;

function PlayerRow({ row, rank, playerId }: { row: StandingsRow; rank: number; playerId: string }) {
  const deco = usePlayerDecoration(playerId, row);
  return (
    <li
      className={cn(
        'gk-standings__row',
        deco.framed && 'gk-standings__row--framed',
        deco.framed && deco.frame.className,
      )}
      style={deco.framed ? deco.frame.style : undefined}
      data-top={rank === 1}
    >
      {deco.framed ? <NameplateFrameVideo nameplateId={deco.nameplateId} /> : null}
      <span className="gk-standings__rank">{rank}</span>
      <span className="gk-standings__avatar">
        <PlayerAvatar playerId={playerId} name={row.name} size={AVATAR} decorative />
        <PlayerAvatarIconBadge iconId={deco.iconId} avatarSize={AVATAR} />
      </span>
      <span className="gk-standings__who">
        <span className="gk-standings__player">
          <PlayerNameplate
            name={row.name}
            nameplateId={deco.nameplateId}
            titleId={deco.titleId}
            chipId={deco.chipId}
            surface="text"
            className="gk-standings__name"
          />
          {row.isMe ? <span className="gk-standings__you">(คุณ)</span> : null}
        </span>
        {row.detail != null ? (
          <span className="gk-standings__detail block">{row.detail}</span>
        ) : null}
      </span>
      <span className="gk-standings__value">{row.value}</span>
    </li>
  );
}

/** Ranking for round end and game end. */
export function Standings({ rows, ariaLabel = 'อันดับ', className }: StandingsProps) {
  return (
    <ol className={cn('gk-standings', className)} aria-label={ariaLabel}>
      {rows.map((row, index) => {
        const rank = row.rank ?? index + 1;
        if (row.playerId != null) {
          return <PlayerRow key={row.id} row={row} rank={rank} playerId={row.playerId} />;
        }
        return (
          <li key={row.id} className="gk-standings__row" data-top={rank === 1}>
            <span className="gk-standings__rank">{rank}</span>
            <span className="gk-standings__who">
              <span className="gk-standings__name block">
                {row.name}
                {row.isMe ? ' (คุณ)' : ''}
              </span>
              {row.detail != null ? (
                <span className="gk-standings__detail block">{row.detail}</span>
              ) : null}
            </span>
            <span className="gk-standings__value">{row.value}</span>
          </li>
        );
      })}
    </ol>
  );
}
