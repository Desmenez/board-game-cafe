import type { TtdPlayerView } from 'shared';
import { ThroughTheDesertScoreBreakdown } from './ThroughTheDesertScoreBreakdown';

type Props = {
  view: TtdPlayerView;
  myId: string;
};

export function ThroughTheDesertGameOverBody({ view, myId }: Props) {
  const winners = new Set(view.result?.winners ?? []);
  return (
    <div className="space-y-4">
      <p className="m-0 text-center text-sm text-[var(--text-muted)]">{view.result?.reason}</p>
      <ul className="m-0 list-none space-y-1 p-0 text-center">
        {view.players.map((p) => {
          const row = view.scoreBreakdown?.find((b) => b.playerId === p.id);
          return (
            <li
              key={p.id}
              className={winners.has(p.id) ? 'font-semibold text-[var(--accent)]' : undefined}
            >
              {p.name}: {row?.total ?? p.visibleScore} แต้ม
              {winners.has(p.id) ? (winners.size > 1 ? ' · เสมอ' : ' · ชนะ') : ''}
            </li>
          );
        })}
      </ul>
      {view.scoreBreakdown ? (
        <ThroughTheDesertScoreBreakdown
          rows={view.scoreBreakdown}
          myId={myId}
          riderByPlayer={Object.fromEntries(view.players.map((p) => [p.id, p.riderColour]))}
        />
      ) : null}
    </div>
  );
}
