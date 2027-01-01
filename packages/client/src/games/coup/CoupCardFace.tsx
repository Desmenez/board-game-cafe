import type { CoupCard } from 'shared';
import { cn } from '../../utils/cn';
import { coupCardBackUrl, coupCardImage, coupCardLabel } from './art';

type Props = {
  card?: CoupCard | null;
  faceDown?: boolean;
  className?: string;
  size?: 'hand' | 'seat' | 'table';
};

export function CoupCardFace({ card, faceDown = false, className, size = 'hand' }: Props) {
  const showBack = faceDown || !card;
  const src = showBack ? coupCardBackUrl : coupCardImage(card);
  const alt = showBack ? 'การ์ดคว่ำ' : coupCardLabel(card);

  return (
    <div className={cn('coup-card', `coup-card--${size}`, className)} aria-label={alt}>
      <img className="coup-card__img" src={src} alt="" draggable={false} />
    </div>
  );
}
