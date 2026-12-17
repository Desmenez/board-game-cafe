import { useEffect, useState } from 'react';
import type { SwdWonderDef } from 'shared';
import { cn } from '../../../utils/cn';
import { swdArtUrl, swdWonderStubStyle } from '../art';

type Props = {
  wonder: SwdWonderDef;
  selected?: boolean;
  dimmed?: boolean;
  built?: boolean;
  /** Show the wonder card back instead of the face. */
  faceDown?: boolean;
  compact?: boolean;
  onClick?: () => void;
  className?: string;
  /** Extra line under the name in the stub (e.g. VP / shields). */
  stubDetail?: string;
};

/** Native wonder art is 1476×960 (369:240). Request ~2× display width. */
const WONDER_ASPECT = 'aspect-[369/240]';

export function SwdWonderFace({
  wonder,
  selected,
  dimmed,
  built,
  faceDown,
  compact,
  onClick,
  className,
  stubDetail,
}: Props) {
  const requestWidth = compact ? 320 : 480;
  const faceUrl = swdArtUrl(`wonders/${wonder.id}`, { width: requestWidth });
  const backUrl = swdArtUrl('backs/wonder', { width: requestWidth });
  const url = faceDown ? backUrl : faceUrl;
  const stub = swdWonderStubStyle(wonder.id);
  const [artOk, setArtOk] = useState(false);
  useEffect(() => {
    setArtOk(false);
  }, [url]);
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
        WONDER_ASPECT,
        compact ? 'w-20' : 'w-32',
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
          className="absolute inset-0 flex flex-col justify-between p-1.5 text-[0.6rem] leading-tight text-white"
          style={{ background: stub.background }}
        >
          {!faceDown ? (
            <>
              <span className="font-semibold">{wonder.name}</span>
              {detail ? <span className="opacity-90">{detail}</span> : null}
            </>
          ) : (
            <span className="font-semibold opacity-80">Wonder</span>
          )}
        </div>
      ) : null}
      {/* Name strip over real face art (printed name area on the asset is blank). */}
      {artOk && !faceDown ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] bg-gradient-to-t from-black/80 via-black/45 to-transparent px-1.5 pb-1 pt-4">
          <span
            className={cn(
              'block truncate font-semibold leading-tight text-white drop-shadow',
              compact ? 'text-[0.55rem]' : 'text-[0.65rem]',
            )}
          >
            {wonder.name}
          </span>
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
