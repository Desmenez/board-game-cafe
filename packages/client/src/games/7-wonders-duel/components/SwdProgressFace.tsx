import type { SwdProgressDef } from 'shared';
import { cn } from '../../../utils/cn';
import { SWD_PROGRESS_MAX_WIDTH, swdArtUrl, swdProgressStubStyle, swdRequestWidth } from '../art';

type Props = {
  token: SwdProgressDef;
  selected?: boolean;
  /** Show the progress token back (e.g. face-down / unrevealed). */
  faceDown?: boolean;
  size?: 'sm' | 'md' | 'lg';
  compact?: boolean;
  onClick?: () => void;
  className?: string;
};

const SIZE_CLASS: Record<NonNullable<Props['size']>, string> = {
  sm: 'h-11 w-11',
  md: 'h-14 w-14',
  lg: 'h-16 w-16',
};

export function SwdProgressFace({
  token,
  selected,
  faceDown,
  size,
  compact,
  onClick,
  className,
}: Props) {
  const resolvedSize = size ?? (compact ? 'sm' : 'md');
  const requestPx = resolvedSize === 'lg' ? 128 : resolvedSize === 'md' ? 112 : 96;
  const faceUrl = swdArtUrl(`progress/${token.id}`, {
    width: swdRequestWidth(requestPx, SWD_PROGRESS_MAX_WIDTH),
  });
  const backUrl = swdArtUrl('backs/progress', {
    width: swdRequestWidth(requestPx, SWD_PROGRESS_MAX_WIDTH),
  });
  const url = faceDown ? backUrl : faceUrl;
  const stub = swdProgressStubStyle(token.id);
  // Always a button so keyboard focus can open the tooltip wrapper.
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'relative overflow-hidden rounded-full border border-teal-700/40 text-left shadow-sm transition',
        SIZE_CLASS[resolvedSize],
        selected && 'ring-2 ring-[var(--color-pear)] ring-offset-2',
        'cursor-pointer hover:scale-[1.05]',
        className,
      )}
      aria-label={faceDown ? 'Progress token' : token.name}
    >
      {url ? (
        <img
          src={url}
          alt={faceDown ? 'Progress back' : token.name}
          className="absolute inset-0 h-full w-full object-cover"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
            const fallback = e.currentTarget.nextElementSibling as HTMLElement | null;
            if (fallback) fallback.hidden = false;
          }}
        />
      ) : null}
      <div
        hidden={Boolean(url)}
        className={cn(
          'absolute inset-0 flex items-center justify-center p-1 text-center leading-tight text-white',
          resolvedSize === 'sm' ? 'text-[0.45rem]' : 'text-[0.55rem]',
        )}
        style={{ background: stub.background }}
      >
        <span className="font-semibold">{faceDown ? '?' : token.name}</span>
      </div>
    </button>
  );
}
