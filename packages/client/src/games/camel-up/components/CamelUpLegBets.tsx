import type { CamelUpColor, CamelUpPlayerView } from 'shared';
import { flyAnchor } from '../../../components/game-kit';
import { camelUpLegBetTileUrl } from '../lib/assetMeta';
import { camelLegStackAnchor } from '../lib/camelUpAnchors';
import { CAMEL_COLOR_LABEL } from '../lib/camelMeta';

type Props = {
  stacks: CamelUpPlayerView['legBetStacks'];
  /** Colours the viewer may take right now. */
  open: ReadonlySet<CamelUpColor>;
  picked: CamelUpColor | null;
  onPick: (color: CamelUpColor) => void;
};

/** The five stacks of leg betting tiles; the top tile is the one taken next. */
export function CamelUpLegBets({ stacks, open, picked, onPick }: Props) {
  return (
    <section className="cu-panel cu-legs" aria-label="Leg bet">
      <header className="cu-panel__head">
        <h2 className="cu-panel__title">Leg bet</h2>
        <span className="cu-panel__note">คนละ 1 แผ่นต่อ Leg · อูฐนำตอนจบ Leg ได้ตามแผ่น</span>
      </header>
      <ul className="cu-legs__row">
        {stacks.map((stack) => {
          const top = stack.values[0];
          const label = CAMEL_COLOR_LABEL[stack.color];
          return (
            <li key={stack.color}>
              {top === undefined ? (
                <span
                  className="cu-tile cu-tile--empty"
                  {...flyAnchor(camelLegStackAnchor(stack.color))}
                >
                  หมด
                </span>
              ) : (
                <button
                  type="button"
                  className="cu-tile"
                  data-depth={stack.values.length}
                  disabled={!open.has(stack.color)}
                  aria-pressed={picked === stack.color}
                  aria-label={`Leg bet ${label} ${top} EP เหลือ ${stack.values.length} แผ่น`}
                  onClick={() => onPick(stack.color)}
                  {...flyAnchor(camelLegStackAnchor(stack.color))}
                >
                  <img src={camelUpLegBetTileUrl(stack.color, top)} alt="" loading="lazy" />
                  <span className="cu-tile__left" aria-hidden>
                    ×{stack.values.length}
                  </span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
