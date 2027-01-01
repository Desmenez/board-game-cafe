import { Pyramid } from 'lucide-react';
import { useMemo } from 'react';
import { CAMEL_UP_COLORS, type CamelUpPlayerView } from 'shared';
import { flyAnchor } from '../../../components/game-kit';
import { CAMEL_PYRAMID_ANCHOR, camelDieAnchor } from '../lib/camelUpAnchors';
import { CAMEL_COLOR_LABEL } from '../lib/camelMeta';
import { buildCamelStandings } from '../lib/camelUpStandings';
import type { CamelTrackView } from '../lib/camelUpTrackMove';
import { Camel, CamelDie } from './CamelToken';

type Props = {
  leg: number;
  /** Every camel's position, the walking stack included. */
  track: CamelTrackView;
  rolledDice: CamelUpPlayerView['rolledDice'];
};

/** Who is ahead right now, and which dice have already left the pyramid this leg. */
export function CamelUpRace({ leg, track, rolledDice }: Props) {
  const standings = useMemo(() => buildCamelStandings(track), [track]);
  const rolled = useMemo(() => new Map(rolledDice.map((die) => [die.color, die])), [rolledDice]);
  const left = CAMEL_UP_COLORS.length - rolledDice.length;

  return (
    <section className="cu-panel cu-race" aria-label="อันดับอูฐและลูกเต๋า">
      <header className="cu-panel__head">
        <h2 className="cu-panel__title">อันดับ · Leg {leg}</h2>
        <span
          className="cu-pyramid"
          title="ลูกเต๋าที่ยังอยู่ใน Pyramid"
          {...flyAnchor(CAMEL_PYRAMID_ANCHOR)}
        >
          <Pyramid size={16} aria-hidden />
          <span aria-label={`เหลือ ${left} ลูกใน Pyramid`}>เหลือ {left} ลูก</span>
        </span>
      </header>
      <ol className="cu-race__list">
        {standings.map((row) => {
          const die = rolled.get(row.color);
          return (
            <li key={row.color} className="cu-lane" data-leader={row.isLeader || undefined}>
              <span className="cu-lane__rank" aria-label={`อันดับ ${row.rank}`}>
                {row.rank}
              </span>
              <span className="cu-lane__camel">
                <Camel color={row.color} decorative />
              </span>
              <span className="cu-lane__name">{CAMEL_COLOR_LABEL[row.color]}</span>
              <span className="cu-lane__space" aria-label={`ช่อง ${row.space}`}>
                ช่อง {row.space}
              </span>
              <span
                className="cu-lane__die"
                data-rolled={die != null || undefined}
                {...flyAnchor(camelDieAnchor(row.color))}
              >
                {die ? (
                  <CamelDie color={die.color} value={die.value} />
                ) : (
                  <span className="cu-lane__wait" title="ยังไม่ออกจาก Pyramid" aria-hidden />
                )}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
