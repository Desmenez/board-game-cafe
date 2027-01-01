import type { LostCitiesRoundScore } from 'shared';
import { LOST_CITIES_COLOUR_HEX, LOST_CITIES_COLOUR_SHORT } from '../art';
import { cn } from '../../../utils/cn';

type Props = {
  score: LostCitiesRoundScore;
  myId: string;
  colours: readonly string[];
  showCumulative?: boolean;
};

function formatScore(n: number): string {
  return `${n >= 0 ? '+' : ''}${n}`;
}

export function LostCitiesScoreBreakdown({ score, myId, colours, showCumulative = true }: Props) {
  return (
    <div className="space-y-3">
      <p className="m-0 text-center text-sm text-[var(--text-muted)]">
        สรุปรอบ {score.roundNumber}
      </p>
      <div className="overflow-x-auto">
        <table className="lc-score-table">
          <thead>
            <tr>
              <th>ผู้เล่น</th>
              {colours.map((c) => (
                <th key={c}>
                  <span
                    className="lc-roster-dot mr-1 inline-block"
                    style={{ background: LOST_CITIES_COLOUR_HEX[c] }}
                    aria-hidden
                  />
                  <span className="lc-score-table__name">{LOST_CITIES_COLOUR_SHORT[c] ?? c}</span>
                </th>
              ))}
              <th>รอบนี้</th>
              {showCumulative ? <th>รวม</th> : null}
            </tr>
          </thead>
          <tbody>
            {score.players.map((p) => {
              const byColour = Object.fromEntries(p.byColour.map((b) => [b.colour, b]));
              return (
                <tr key={p.playerId} className={p.playerId === myId ? 'font-semibold' : undefined}>
                  <td>{p.name}</td>
                  {colours.map((c) => {
                    const cell = byColour[c];
                    const n = cell?.score ?? 0;
                    return (
                      <td
                        key={c}
                        className={cn(n < 0 && 'lc-score-neg', n > 0 && 'lc-score-pos')}
                        title={cell ? `${cell.cardCount} ใบ` : 'ไม่เริ่ม'}
                      >
                        {cell && cell.cardCount > 0 ? formatScore(n) : '—'}
                      </td>
                    );
                  })}
                  <td
                    className={cn(
                      p.roundTotal < 0 && 'lc-score-neg',
                      p.roundTotal > 0 && 'lc-score-pos',
                    )}
                  >
                    {formatScore(p.roundTotal)}
                  </td>
                  {showCumulative ? <td>{p.cumulativeTotal}</td> : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
