import { useEffect, useState } from 'react';
import type { SwdWonderDef } from 'shared';
import { cn } from '../../../utils/cn';
import { SWD_WONDER_MAX_WIDTH, swdArtUrl, swdRequestWidth, swdWonderStubStyle } from '../art';

type Props = {
  wonder: SwdWonderDef;
  selected?: boolean;
  dimmed?: boolean;
  built?: boolean;
  /** Show the wonder card back instead of the face. */
  faceDown?: boolean;
  /** Preset widths; prefer className for fluid grids. */
  size?: 'sm' | 'md' | 'lg' | 'preview';
  compact?: boolean;
  onClick?: () => void;
  className?: string;
  /** Display width hint for Cloudinary `w_` (px). */
  imageWidth?: number;
  /** Show compact cost + effect strip under the title. */
  showCostStrip?: boolean;
  costStrip?: string;
  effectBadges?: string[];
};

/** Native wonder art is 1476×960 (369:240). */
const WONDER_ASPECT = 'aspect-[369/240]';

const SIZE_CLASS: Record<NonNullable<Props['size']>, string> = {
  sm: 'w-28',
  md: 'w-40',
  lg: 'w-48',
  preview: 'w-full max-w-[14rem]',
};

export function SwdWonderFace({
  wonder,
  selected,
  dimmed,
  built,
  faceDown,
  size,
  compact,
  onClick,
  className,
  imageWidth,
  showCostStrip,
  costStrip,
  effectBadges,
}: Props) {
  const resolvedSize = size ?? (compact ? 'sm' : 'md');
  const requestPx =
    imageWidth ??
    (resolvedSize === 'preview'
      ? 560
      : resolvedSize === 'lg'
        ? 400
        : resolvedSize === 'md'
          ? 320
          : 240);
  const faceUrl = swdArtUrl(`wonders/${wonder.id}`, {
    width: swdRequestWidth(requestPx, SWD_WONDER_MAX_WIDTH),
  });
  const backUrl = swdArtUrl('backs/wonder', {
    width: swdRequestWidth(requestPx, SWD_WONDER_MAX_WIDTH),
  });
  const url = faceDown ? backUrl : faceUrl;
  const stub = swdWonderStubStyle(wonder.id);
  const [artOk, setArtOk] = useState(false);
  useEffect(() => {
    setArtOk(false);
  }, [url]);
  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'relative overflow-hidden rounded-md border border-amber-700/50 text-left shadow-sm transition',
        WONDER_ASPECT,
        SIZE_CLASS[resolvedSize],
        selected && 'ring-2 ring-[var(--color-pear)] ring-offset-2',
        dimmed && 'opacity-50',
        built === false && 'outline outline-dashed outline-white/40',
        onClick && 'cursor-pointer hover:scale-[1.03]',
        className,
      )}
      title={wonder.name}
    >
      {url ? (
        <img
          key={url}
          src={url}
          alt={faceDown ? 'Wonder back' : wonder.name}
          className="absolute inset-0 h-full w-full object-cover"
          onLoad={() => setArtOk(true)}
          onError={(e) => {
            e.currentTarget.style.display = 'none';
            setArtOk(false);
          }}
        />
      ) : null}
      {!artOk ? (
        <div
          className="absolute inset-0 flex flex-col justify-end p-1.5 text-[0.65rem] leading-tight text-white"
          style={{ background: stub.background }}
        >
          <span className="font-semibold">{faceDown ? 'Wonder' : wonder.name}</span>
        </div>
      ) : null}
      {artOk && !faceDown ? (
        <div
          className={cn(
            'pointer-events-none absolute inset-x-0 bottom-0 z-[1] bg-gradient-to-t from-black/85 via-black/50 to-transparent',
            resolvedSize === 'lg' || resolvedSize === 'preview'
              ? 'px-2.5 pb-1.5 pt-6'
              : 'px-1.5 pb-1 pt-4',
          )}
        >
          <span
            className={cn(
              'block font-semibold leading-snug text-white drop-shadow',
              resolvedSize === 'sm'
                ? 'text-[0.58rem]'
                : resolvedSize === 'lg' || resolvedSize === 'preview'
                  ? 'text-sm'
                  : 'text-[0.68rem]',
              showCostStrip ? 'whitespace-normal break-words' : 'truncate',
            )}
          >
            {wonder.name}
          </span>
          {showCostStrip ? (
            <div className="mt-0.5 flex flex-wrap items-center gap-x-1 gap-y-0.5 text-[0.5rem] leading-none text-amber-100/95">
              {costStrip ? <span className="font-semibold tracking-wide">{costStrip}</span> : null}
              {effectBadges?.map((badge) => (
                <span
                  key={badge}
                  className="rounded bg-black/45 px-0.5 py-px font-medium text-white/95"
                >
                  {badge}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
      {built ? (
        <span className="absolute right-0.5 top-0.5 z-[2] rounded bg-emerald-700/90 px-1 text-[0.55rem] font-bold leading-none text-white shadow">
          ✓
        </span>
      ) : null}
    </Tag>
  );
}
