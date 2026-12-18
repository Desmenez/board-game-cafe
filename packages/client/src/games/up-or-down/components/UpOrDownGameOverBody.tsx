import type { UpOrDownPlayerView } from 'shared';
import { directionLabelTh } from '../art';

type Props = {
  view: UpOrDownPlayerView;
  myId: string;
};

export function UpOrDownGameOverBody({ view, myId }: Props) {
  const winners = new Set(view.result?.winners ?? []);
  const scores = view.finalScores ?? [];

  return (
    <div className="space-y-4">
      <p className="m-0 text-center text-sm text-[var(--text-muted)]">{view.result?.reason}</p>
      <ul className="m-0 list-none space-y-3 p-0">
        {scores.map((s) => (
          <li
            key={s.playerId}
            className={
              winners.has(s.playerId)
                ? 'rounded-md border border-[color-mix(in_srgb,#e4ac23_45%,transparent)] p-2'
                : 'p-1'
            }
          >
            <div className="flex items-baseline justify-between gap-2 font-medium">
              <span>
                {s.name}
                {s.playerId === myId ? ' (คุณ)' : ''}
                {winners.has(s.playerId) ? (winners.size > 1 ? ' · เสมอ' : ' · ชนะ') : ''}
              </span>
              <span>{s.total} แต้ม</span>
            </div>
            <ul className="mt-1 space-y-0.5 text-xs text-[var(--text-muted)]">
              {s.columns.map((col, i) => (
                <li key={i}>
                  คอลัมน์ {i + 1} ({directionLabelTh(col.direction)}): {col.cardCount} × สี{' '}
                  {col.topColorCount} = {col.score}
                </li>
              ))}
              <li>
                กองทิ้ง: {s.discardCount} ใบ = +{s.discardScore}
              </li>
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}
