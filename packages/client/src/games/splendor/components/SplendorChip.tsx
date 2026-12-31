import { type SplendorChipKind, splendorChipImageUrl } from '../cardMeta';
import { GEM_SHORT } from '../splendorUtils';

export type SplendorChipSize = 'xs' | 'sm' | 'md' | 'lg' | 'fluid';

type Props = {
  kind: SplendorChipKind;
  count?: number;
  /** `fluid` fills the width of its parent. */
  size?: SplendorChipSize;
  className?: string;
  title?: string;
};

function chipLabel(kind: SplendorChipKind): string {
  return kind === 'gold' ? 'ทอง' : GEM_SHORT[kind];
}

export function SplendorChip({ kind, count, size = 'sm', className, title }: Props) {
  const label = title ?? chipLabel(kind);

  return (
    <span
      className={['spl-chip', `spl-chip--${size}`, className].filter(Boolean).join(' ')}
      title={label}
      role="img"
      aria-label={count !== undefined ? `${label} ${count}` : label}
    >
      <img
        src={splendorChipImageUrl(kind)}
        alt=""
        className="spl-chip__art"
        loading="lazy"
        draggable={false}
      />
      {count !== undefined && <span className="spl-chip__count">{count}</span>}
    </span>
  );
}
