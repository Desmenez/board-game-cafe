import type { SwdCardDef } from 'shared';
import { cn } from '../../../utils/cn';
import { swdArtUrl, swdCardStubStyle, swdRequestWidth, SWD_COLOR_HEX } from '../art';

type Props = {
  card: SwdCardDef;
  selected?: boolean;
  dimmed?: boolean;
  /** Preset sizes; ignored when className sets width. */
  size?: 'sm' | 'md' | 'lg' | 'preview';
  compact?: boolean;
  onClick?: () => void;
  className?: string;
  /** Display width hint for Cloudinary `w_` (px). */
  imageWidth?: number;
};

const SIZE_CLASS: Record<NonNullable<Props['size']>, string> = {
  sm: 'h-[4.5rem] w-12',
  md: 'h-24 w-16',
  lg: 'h-36 w-24',
  // Fill the preview chrome; aspect keeps 2:3 without overflowing the portal.
  preview: 'aspect-[2/3] h-auto w-full',
};

export function SwdCardFace({
  card,
  selected,
  dimmed,
  size,
  compact,
  onClick,
  className,
  imageWidth,
}: Props) {
  const resolvedSize = size ?? (compact ? 'sm' : 'md');
  const requestPx =
    imageWidth ?? (resolvedSize === 'preview' ? 360 : resolvedSize === 'lg' ? 240 : 160);
  const url = swdArtUrl(card.artKey, { width: swdRequestWidth(requestPx, 720) });
  const stub = swdCardStubStyle(card.id);
  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'relative overflow-hidden rounded-md border text-left shadow-sm transition',
        SIZE_CLASS[resolvedSize],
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
