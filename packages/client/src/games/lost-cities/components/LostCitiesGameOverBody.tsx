import type { LostCitiesPlayerView } from 'shared';
import { LostCitiesScoreBreakdown } from './LostCitiesScoreBreakdown';

type Props = {
  view: LostCitiesPlayerView;
  myId: string;
};

export function LostCitiesGameOverBody({ view, myId }: Props) {
  const winners = new Set(view.result?.winners ?? []);
  return (
    <div className="space-y-4">
      <p className="m-0 text-center text-sm text-[var(--text-muted)]">{view.result?.reason}</p>
      <ul className="m-0 list-none space-y-1 p-0 text-center">
        {view.players.map((p) => (
          <li
            key={p.id}
            className={winners.has(p.id) ? 'font-semibold text-[var(--lc-accent)]' : ''}
          >
            {p.name}: {p.totalScore} แต้ม
            {winners.has(p.id) ? (winners.size > 1 ? ' · เสมอ' : ' · ชนะ') : ''}
          </li>
        ))}
      </ul>
      {view.roundScores.map((round) => (
        <LostCitiesScoreBreakdown
          key={round.roundNumber}
          score={round}
          myId={myId}
          colours={view.colours}
        />
      ))}
    </div>
  );
}
