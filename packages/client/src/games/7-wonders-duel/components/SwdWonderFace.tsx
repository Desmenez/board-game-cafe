import type { SwdWonderDef } from 'shared';
import { cn } from '../../../utils/cn';
import { swdArtUrl, swdWonderStubStyle } from '../art';

type Props = {
  wonder: SwdWonderDef;
  selected?: boolean;
  dimmed?: boolean;
  built?: boolean;
  compact?: boolean;
  onClick?: () => void;
  className?: string;
  /** Extra line under the name in the stub (e.g. VP / shields). */
  stubDetail?: string;
};

export function SwdWonderFace({
  wonder,
  selected,
  dimmed,
  built,
  compact,
  onClick,
  className,
  stubDetail,
}: Props) {
  const url = swdArtUrl(`wonders/${wonder.id}`);
  const stub = swdWonderStubStyle(wonder.id);
  const Tag = onClick ? 'button' : 'div';
  const detail =
    stubDetail ??
    [wonder.vp ? `${wonder.vp} VP` : null, wonder.shields ? `⚔${wonder.shields}` : null]
      .filter(Boolean)
      .join(' · ');

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'relative overflow-hidden rounded-md border border-amber-700/50 text-left shadow-sm transition',
        compact ? 'h-14 w-20' : 'h-24 w-32',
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
          src={url}
          alt={wonder.name}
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
        className="flex h-full w-full flex-col justify-between p-1.5 text-[0.6rem] leading-tight text-white"
        style={{ background: stub.background }}
      >
        <span className="font-semibold">
          {wonder.name}
          {built ? ' ✓' : ''}
        </span>
        {detail ? <span className="opacity-90">{detail}</span> : null}
      </div>
    </Tag>
  );
}
