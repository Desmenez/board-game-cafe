import { Crown } from 'lucide-react';
import type { KingdominoScoreBreakdown } from 'shared';
import { KINGDOMINO_TERRAIN_LABEL_TH } from '../labels';

type Props = {
  score: KingdominoScoreBreakdown;
  /** Heading above the list; omit inside a panel that already names the player. */
  title?: string;
};

/** Where a kingdom's points come from: each territory is squares × crowns. */
export function KingdominoScorePanel({ score, title }: Props) {
  const scoring = score.territories.filter((t) => t.points > 0);
  return (
    <div className="kd-score">
      {title ? (
        <p className="kd-score__head">
          <span>{title}</span>
          <span className="kd-score__total">{score.total}</span>
        </p>
      ) : null}
      {scoring.length === 0 && score.middleKingdomBonus === 0 && score.harmonyBonus === 0 ? (
        <p className="kd-score__none">ยังไม่มีอาณาเขตที่มีมงกุฎ</p>
      ) : (
        <ul className="kd-score__list">
          {scoring.map((t, i) => (
            <li key={`${t.terrain}-${i}`}>
              <span>{KINGDOMINO_TERRAIN_LABEL_TH[t.terrain]}</span>
              <span className="kd-score__math">
                {t.squares} × {t.crowns}
                <Crown size={11} aria-label="มงกุฎ" />
              </span>
              <span className="kd-score__pts">{t.points}</span>
            </li>
          ))}
          {score.middleKingdomBonus > 0 ? (
            <li data-bonus>
              <span>Middle Kingdom</span>
              <span className="kd-score__pts">+{score.middleKingdomBonus}</span>
            </li>
          ) : null}
          {score.harmonyBonus > 0 ? (
            <li data-bonus>
              <span>Harmony</span>
              <span className="kd-score__pts">+{score.harmonyBonus}</span>
            </li>
          ) : null}
        </ul>
      )}
    </div>
  );
}
