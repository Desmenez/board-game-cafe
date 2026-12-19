import type { CSSProperties } from 'react';
import type { SsapCard } from 'shared';
import { SSAP_COLOR_HEX, SSAP_COLOR_LABEL_TH } from 'shared';
import { cn } from '../../../utils/cn';
import { ssapCardAlt, ssapCardBack, ssapCardImage, ssapFallbackOnError } from '../art';

type Props = {
  card: SsapCard;
  className?: string;
  style?: CSSProperties;
  selected?: boolean;
  dimmed?: boolean;
  onClick?: () => void;
  faceDown?: boolean;
  horizontal?: boolean;
};

export function SsapCardFace({
  card,
  className,
  style,
  selected,
  dimmed,
  onClick,
  faceDown,
  horizontal,
}: Props) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      className={cn(
        'ssap-card relative overflow-hidden rounded-md border border-black/20 bg-black/20 p-0 shadow-sm transition',
        horizontal ? 'aspect-[832/596]' : 'aspect-[596/832]',
        selected && 'ring-2 ring-[var(--accent)] ring-offset-1 ring-offset-transparent',
        dimmed && 'opacity-50',
        onClick && 'cursor-pointer hover:brightness-110',
        className,
      )}
      style={style}
      onClick={onClick}
      aria-label={ssapCardAlt(card)}
    >
      <img
        src={faceDown ? undefined : ssapCardImage(card.artId)}
        alt={ssapCardAlt(card)}
        className="h-full w-full object-cover"
        draggable={false}
        onError={ssapFallbackOnError}
        style={faceDown ? { display: 'none' } : undefined}
      />
      {faceDown ? (
        <img
          src={ssapCardBack()}
          alt="คว่ำหน้า"
          className="h-full w-full object-cover"
          onError={ssapFallbackOnError}
          draggable={false}
        />
      ) : null}
      {card.color && !faceDown ? (
        <span
          className="pointer-events-none absolute bottom-0.5 left-0.5 rounded-sm px-1 text-[0.55rem] font-semibold text-white shadow"
          style={{ background: SSAP_COLOR_HEX[card.color] }}
          title={SSAP_COLOR_LABEL_TH[card.color]}
        >
          {SSAP_COLOR_LABEL_TH[card.color]}
        </span>
      ) : null}
    </Tag>
  );
}
