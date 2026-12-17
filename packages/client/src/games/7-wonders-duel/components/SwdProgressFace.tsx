import type { SwdProgressDef } from 'shared';
import { cn } from '../../../utils/cn';
import { swdArtUrl, swdProgressStubStyle } from '../art';

type Props = {
  token: SwdProgressDef;
  selected?: boolean;
  /** Show the progress token back (e.g. face-down / unrevealed). */
  faceDown?: boolean;
  compact?: boolean;
  onClick?: () => void;
  className?: string;
};

export function SwdProgressFace({ token, selected, faceDown, compact, onClick, className }: Props) {
  const requestWidth = compact ? 96 : 160;
  const faceUrl = swdArtUrl(`progress/${token.id}`, { width: requestWidth });
  const backUrl = swdArtUrl('backs/progress', { width: requestWidth });
  const url = faceDown ? backUrl : faceUrl;
  const stub = swdProgressStubStyle(token.id);
  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'relative overflow-hidden rounded-full border border-teal-700/40 text-left shadow-sm transition',
        compact ? 'h-9 w-9' : 'h-14 w-14',
        selected && 'ring-2 ring-[var(--color-pear)] ring-offset-2',
        onClick && 'cursor-pointer hover:scale-[1.05]',
        className,
      )}
      title={faceDown ? 'Progress token' : token.name}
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
          compact ? 'text-[0.45rem]' : 'text-[0.55rem]',
        )}
        style={{ background: stub.background }}
      >
        <span className="font-semibold">{faceDown ? '?' : token.name}</span>
      </div>
    </Tag>
  );
}
