import type { KingdominoScoreBreakdown } from 'shared';
import { KINGDOMINO_TERRAIN_LABEL_TH } from '../labels';

type Props = {
  score: KingdominoScoreBreakdown;
  compact?: boolean;
};

export function KingdominoScorePanel({ score, compact }: Props) {
  return (
    <div className="kd-score space-y-1.5">
      {!compact ? (
        <div className="flex items-baseline justify-between gap-2">
          <h4 className="m-0 text-sm font-semibold">คะแนนสด</h4>
          <span className="text-base font-bold tabular-nums">{score.total}</span>
        </div>
      ) : null}
      <ul className="m-0 list-none space-y-1 p-0 text-xs">
        {score.territories
          .filter((t) => t.points > 0 || t.crowns > 0)
          .map((t, i) => (
            <li key={`${t.terrain}-${i}`} className="flex justify-between gap-2">
              <span>
                {KINGDOMINO_TERRAIN_LABEL_TH[t.terrain]} {t.squares}×{t.crowns}
              </span>
              <span className="tabular-nums">{t.points}</span>
            </li>
          ))}
        {score.middleKingdomBonus > 0 ? (
          <li className="flex justify-between gap-2 text-[var(--color-success)]">
            <span>Middle Kingdom</span>
            <span className="tabular-nums">+{score.middleKingdomBonus}</span>
          </li>
        ) : null}
        {score.harmonyBonus > 0 ? (
          <li className="flex justify-between gap-2 text-[var(--color-success)]">
            <span>Harmony</span>
            <span className="tabular-nums">+{score.harmonyBonus}</span>
          </li>
        ) : null}
      </ul>
      {compact ? (
        <p className="m-0 text-right text-sm font-semibold tabular-nums">{score.total} แต้ม</p>
      ) : null}
    </div>
  );
}
