import { cn } from '../../../utils/cn';
import { FUGITIVE_CARD_BACK, fugitiveCardImageUrl } from '../lib/cardMeta';
import '../fugitive.css';

type Props = {
  value?: number;
  faceDown?: boolean;
  className?: string;
};

/** One card: its face when `value` is known, otherwise its back. Fills its box's width. */
export function FugitiveCardFace({ value, faceDown = false, className }: Props) {
  const hidden = faceDown || value === undefined;
  const src = hidden ? FUGITIVE_CARD_BACK : fugitiveCardImageUrl(value);
  return (
    <div
      className={cn('fug-card', className)}
      data-back={hidden || undefined}
      role="img"
      aria-label={hidden ? 'การ์ดคว่ำ' : `การ์ด ${value}`}
    >
      {src ? <img src={src} alt="" className="fug-card__img" loading="lazy" /> : null}
    </div>
  );
}
