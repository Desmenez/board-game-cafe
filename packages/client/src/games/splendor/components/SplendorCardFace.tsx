import type { SplendorCardView } from 'shared';
import { cn } from '../../../utils/cn';
import { splendorDeckBackUrl, splendorDevCardImageUrl } from '../cardMeta';
import { GEM_SHORT } from '../splendorUtils';

type Props = {
  card?: SplendorCardView;
  level?: 1 | 2 | 3;
  faceDown?: boolean;
  className?: string;
  onClick?: () => void;
  disabled?: boolean;
  /** Board cards the current player can buy. */
  affordable?: boolean;
  selected?: boolean;
  /** `board` follows the board's fitted card width; the others are fixed. */
  size?: 'board' | 'dock' | 'mini' | 'dialog' | 'fluid';
  /** Flight anchor key, so the card can travel from or to this spot. */
  anchor?: string;
};

function cardName(card: SplendorCardView): string {
  const prestige = card.prestige > 0 ? ` ${card.prestige} แต้ม` : '';
  return `การ์ดระดับ ${card.level} โบนัส${GEM_SHORT[card.bonus]}${prestige}`;
}

export function SplendorCardFace({
  card,
  level = 1,
  faceDown = false,
  className,
  onClick,
  disabled,
  affordable,
  selected,
  size = 'board',
  anchor,
}: Props) {
  const src = faceDown
    ? splendorDeckBackUrl(level)
    : card
      ? splendorDevCardImageUrl(card.artKey)
      : '';
  const label = card && !faceDown ? cardName(card) : 'การ์ดคว่ำ';
  const classes = cn('spl-card', `spl-card--${size}`, className);
  const image = src ? <img src={src} alt="" className="spl-card__img" loading="lazy" /> : null;

  if (onClick) {
    return (
      <button
        type="button"
        className={classes}
        data-fly-anchor={anchor}
        data-affordable={affordable || undefined}
        data-selected={selected || undefined}
        aria-pressed={selected}
        aria-label={affordable ? `${label} (ซื้อได้)` : label}
        onClick={onClick}
        disabled={disabled}
      >
        {image}
      </button>
    );
  }

  return (
    <div className={classes} data-fly-anchor={anchor} role="img" aria-label={label}>
      {image}
    </div>
  );
}
