import { bullheadsForCard } from 'shared';
import { cn } from '../../utils/cn';
import {
  SIX_NIMMT_BULLHEAD,
  sixNimmtCardAlt,
  sixNimmtCardImage,
  sixNimmtFallbackOnError,
} from './art';

type Props = {
  value: number;
  className?: string;
  highlight?: boolean;
  danger?: boolean;
  compact?: boolean;
  showBullBadge?: boolean;
};

export function SixNimmtCard({
  value,
  className,
  highlight,
  danger,
  compact,
  showBullBadge = true,
}: Props) {
  const bulls = bullheadsForCard(value);
  return (
    <div
      className={cn(
        'sn-card',
        highlight && 'sn-card--highlight',
        danger && 'sn-card--danger',
        compact && 'sn-card--compact',
        className,
      )}
      data-sn-card={value}
    >
      <img
        src={sixNimmtCardImage(value)}
        alt={sixNimmtCardAlt(value)}
        data-card-value={value}
        className="sn-card__img"
        draggable={false}
        onError={sixNimmtFallbackOnError}
      />
      {showBullBadge ? (
        <span className="sn-card__bull" title={`${bulls} หัววัว`}>
          <img src={SIX_NIMMT_BULLHEAD} alt="" aria-hidden className="sn-card__bull-icon" />
          <span>{bulls}</span>
        </span>
      ) : null}
    </div>
  );
}
