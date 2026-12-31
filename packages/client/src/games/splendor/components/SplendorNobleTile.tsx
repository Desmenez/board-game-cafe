import type { SplendorNobleView } from 'shared';
import { splendorNobleImageUrl } from '../cardMeta';
import { GEM_SHORT, SPLENDOR_GEMS } from '../splendorUtils';

type Props = {
  noble: SplendorNobleView;
  onClick?: () => void;
  /** Flight anchor key. */
  anchor?: string;
};

/** The art already shows the prestige and the bonuses required; the label repeats them as text. */
function nobleLabel(noble: SplendorNobleView): string {
  const requires = SPLENDOR_GEMS.filter((g) => noble.requires[g] > 0)
    .map((g) => `${GEM_SHORT[g]} ${noble.requires[g]}`)
    .join(' ');
  return `${noble.name} ${noble.prestige} แต้ม ต้องมีโบนัส ${requires}`;
}

export function SplendorNobleTile({ noble, onClick, anchor }: Props) {
  const image = (
    <img
      src={splendorNobleImageUrl(noble.artKey)}
      alt=""
      className="spl-noble__img"
      loading="lazy"
    />
  );
  const label = nobleLabel(noble);

  if (onClick) {
    return (
      <button type="button" className="spl-noble" onClick={onClick} aria-label={label}>
        {image}
      </button>
    );
  }

  return (
    <div
      className="spl-noble"
      data-fly-anchor={anchor}
      role="img"
      aria-label={label}
      title={noble.name}
    >
      {image}
    </div>
  );
}
