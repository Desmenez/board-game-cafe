import type { KingdominoScoreBreakdown } from 'shared';
import { PlayerIdentity } from '../../../components/player-avatar';
import { KINGDOMINO_COLOR_HEX } from '../labels';
import { KingdominoScorePanel } from './KingdominoScorePanel';

type Props = {
  scores: KingdominoScoreBreakdown[];
  winners: Set<string>;
  myId: string;
};

export function KingdominoGameOverBody({ scores, winners, myId }: Props) {
  return (
    <div className="space-y-3">
      {scores.map((s, i) => {
        const won = winners.has(s.playerId);
        return (
          <div
            key={s.playerId}
            className={`rounded-card border border-rule p-3 ${won ? 'bg-paper-3' : 'bg-paper-2'}`}
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="text-sm font-semibold tabular-nums opacity-70">#{i + 1}</span>
                <span
                  className="kd-color-dot"
                  style={{ background: KINGDOMINO_COLOR_HEX[s.color] }}
                  aria-hidden
                />
                <PlayerIdentity playerId={s.playerId} name={s.name} avatarSize={28} />
                {s.playerId === myId ? <span className="text-xs opacity-70">(คุณ)</span> : null}
                {won ? (
                  <span className="text-xs font-semibold text-[var(--color-success)]">ชนะ</span>
                ) : null}
              </div>
              <span className="text-lg font-bold tabular-nums">{s.total}</span>
            </div>
            <KingdominoScorePanel score={s} compact />
          </div>
        );
      })}
    </div>
  );
}
