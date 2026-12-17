import type { SwdCardDef } from 'shared';
import { cn } from '../../../utils/cn';
import { swdArtUrl, swdCardStubStyle, SWD_COLOR_HEX } from '../art';

type Props = {
  card: SwdCardDef;
  selected?: boolean;
  dimmed?: boolean;
  compact?: boolean;
  onClick?: () => void;
  className?: string;
};

export function SwdCardFace({ card, selected, dimmed, compact, onClick, className }: Props) {
  const url = swdArtUrl(card.artKey);
  const stub = swdCardStubStyle(card.id);
  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'relative overflow-hidden rounded-md border text-left shadow-sm transition',
        compact ? 'h-20 w-14' : 'h-28 w-20',
        selected && 'ring-2 ring-[var(--color-pear)] ring-offset-2',
        dimmed && 'opacity-40',
        onClick && 'cursor-pointer hover:scale-[1.03]',
        className,
      )}
      style={{ borderColor: SWD_COLOR_HEX[card.color] }}
    >
      {url ? (
        <img
          src={url}
          alt={card.name}
          className="h-full w-full object-cover"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
            const fallback = e.currentTarget.nextElementSibling as HTMLElement | null;
            if (fallback) fallback.hidden = false;
          }}
        />
      ) : null}
      <div
        hidden={Boolean(url)}
        className="flex h-full w-full flex-col justify-between p-1 text-[0.55rem] leading-tight text-white"
        style={{ background: stub.background }}
      >
        <span className="font-semibold">{card.name}</span>
        <span className="opacity-90">
          {card.vp ? `${card.vp}VP ` : ''}
          {card.shields ? `⚔${card.shields} ` : ''}
          {card.science ?? ''}
        </span>
      </div>
    </Tag>
  );
}
