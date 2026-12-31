import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';
import './game-kit.css';

export type StandingsRow = {
  id: string;
  name: string;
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

/** Ranking for round end and game end. */
export function Standings({ rows, ariaLabel = 'อันดับ', className }: StandingsProps) {
  return (
    <ol className={cn('gk-standings', className)} aria-label={ariaLabel}>
      {rows.map((row, index) => {
        const rank = row.rank ?? index + 1;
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
