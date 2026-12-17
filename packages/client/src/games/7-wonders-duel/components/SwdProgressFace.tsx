import type { SwdProgressDef } from 'shared';
import { cn } from '../../../utils/cn';
import { swdArtUrl, swdProgressStubStyle } from '../art';

type Props = {
  token: SwdProgressDef;
  selected?: boolean;
  compact?: boolean;
  onClick?: () => void;
  className?: string;
};

export function SwdProgressFace({ token, selected, compact, onClick, className }: Props) {
  const url = swdArtUrl(`progress/${token.id}`);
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
      title={token.name}
    >
      {url ? (
        <img
          src={url}
          alt={token.name}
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
        className={cn(
          'flex h-full w-full items-center justify-center p-1 text-center leading-tight text-white',
          compact ? 'text-[0.45rem]' : 'text-[0.55rem]',
        )}
        style={{ background: stub.background }}
      >
        <span className="font-semibold">{token.name}</span>
      </div>
    </Tag>
  );
}
