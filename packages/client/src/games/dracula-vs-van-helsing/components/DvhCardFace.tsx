import type { DvhViewCard } from 'shared';
import { cn } from '../../../utils/cn';
import { dvhCardAlt, dvhCardImgOnError, dvhViewCardImage } from '../art';

type Props = {
  card: DvhViewCard;
  selected?: boolean;
  disabled?: boolean;
  dimmed?: boolean;
  /** `fill` — stretch to parent (PlayerHand slot). `board` — district column size via CSS vars. */
  size?: 'sm' | 'md' | 'lg' | 'fill' | 'board';
  onClick?: () => void;
  className?: string;
  'aria-label'?: string;
};

const SIZE: Record<NonNullable<Props['size']>, string> = {
  sm: 'h-[4.25rem] w-[3rem] sm:h-[4.75rem] sm:w-[3.35rem]',
  md: 'h-[5.5rem] w-[3.9rem] sm:h-[6.25rem] sm:w-[4.4rem]',
  lg: 'h-[6.75rem] w-[4.75rem] sm:h-[7.5rem] sm:w-[5.25rem]',
  fill: 'dvh-card--fill h-full w-full',
  board: 'dvh-card--board',
};

export function DvhCardFace({
  card,
  selected,
  disabled,
  dimmed,
  size = 'md',
  onClick,
  className,
  'aria-label': ariaLabel,
}: Props) {
  const color = 'color' in card ? card.color : undefined;
  const value = 'value' in card ? card.value : undefined;
  const revealed = card.revealed || ('hidden' in card ? false : true);
  const interactive = Boolean(onClick) && !disabled;
  const sharedClass = cn(
    'dvh-card relative shrink-0 overflow-hidden rounded-md border-2 shadow-sm transition',
    SIZE[size],
    revealed ? 'border-[var(--border-1)]' : 'border-[#6b3a4a]',
    selected && 'ring-2 ring-[var(--color-pear)] ring-offset-2 ring-offset-[var(--bg-page)]',
    dimmed && 'opacity-45',
    interactive ? 'cursor-pointer active:scale-[0.98]' : 'cursor-default',
    className,
  );

  const body = (
    <>
      <img
        src={dvhViewCardImage(card)}
        alt=""
        className="h-full w-full object-cover"
        draggable={false}
        onError={dvhCardImgOnError(color, value)}
      />
      {/* Real Cloudinary faces already print the value — overlay only on small pile stubs. */}
      {revealed && color && value != null && (size === 'sm' || size === 'md') ? (
        <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/45 px-0.5 py-0.5 text-center text-[0.65rem] font-semibold text-white sm:text-xs">
          {value}
        </span>
      ) : null}
    </>
  );

  // Avoid nested <button> inside PlayerHand's card button — use a div when not clickable.
  if (!onClick) {
    return (
      <div className={sharedClass} aria-label={ariaLabel ?? dvhCardAlt(card)} role="img">
        {body}
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel ?? dvhCardAlt(card)}
      aria-pressed={selected}
      className={sharedClass}
    >
      {body}
    </button>
  );
}
