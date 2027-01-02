import type { CSSProperties } from 'react';
import {
  SOLSTIS_LAND_ASPECT,
  SOLSTIS_ROW_COLOR,
  parseLandTileId,
  type SolstisLandTileId,
  type SolstisPanoramaCell,
} from 'shared';
import { cn } from '../../../utils/cn';
import {
  SOLSTIS_ROW_BG,
  solstisImgOnError,
  solstisLandLabel,
  solstisLandUrl,
  solstisRainbowUrl,
} from '../art';

type Props = {
  cell?: SolstisPanoramaCell | null;
  row?: number;
  column?: number;
  tileId?: SolstisLandTileId | string;
  selected?: boolean;
  eligible?: boolean;
  validTarget?: boolean;
  /** Soft ring for lit fire path — art already shows fires; keep subtle. */
  litFire?: boolean;
  onClick?: () => void;
  onZoom?: () => void;
  style?: CSSProperties;
  className?: string;
};

export function SolstisTile({
  cell,
  row,
  column,
  tileId: previewId,
  selected,
  eligible,
  validTarget,
  litFire,
  onClick,
  onZoom,
  style,
  className,
}: Props) {
  const tileId =
    previewId ??
    (cell?.kind === 'land' ? cell.tileId : undefined) ??
    (row && column ? `land-${row}-${column}` : undefined);
  const isRainbow = cell?.kind === 'rainbow';
  const pos = tileId ? parseLandTileId(String(tileId)) : row && column ? { row, column } : null;
  const color = pos ? SOLSTIS_ROW_COLOR[pos.row as 1 | 2 | 3 | 4 | 5 | 6] : 'green';
  const bg = SOLSTIS_ROW_BG[color];
  const img = isRainbow
    ? solstisRainbowUrl()
    : tileId && (cell?.kind === 'land' || previewId)
      ? solstisLandUrl(String(tileId))
      : '';

  const empty = !cell && !previewId;
  const label = isRainbow
    ? 'สายรุ้ง'
    : tileId
      ? solstisLandLabel(String(tileId) as SolstisLandTileId)
      : pos
        ? `ว่าง ${pos.row}-${pos.column}`
        : 'ช่องว่าง';

  const handleClick = () => {
    if (onClick) onClick();
    else if (onZoom && !empty) onZoom();
  };

  const interactive = Boolean(onClick || onZoom);
  const Comp = interactive ? 'button' : 'div';

  return (
    <Comp
      {...(interactive
        ? { type: 'button' as const, onClick: handleClick }
        : { role: 'img' as const })}
      style={{
        ...style,
        aspectRatio: String(SOLSTIS_LAND_ASPECT),
        ['--solstis-row' as string]: bg,
      }}
      className={cn(
        'relative w-full overflow-hidden rounded-[0.2rem] border transition',
        empty
          ? 'border border-dashed border-[var(--border-subtle)]/55 bg-[color-mix(in_srgb,var(--solstis-row)_7%,transparent)] opacity-55'
          : 'border-transparent',
        selected && 'ring-2 ring-amber-400 ring-offset-1 ring-offset-[var(--bg-elevated)]',
        eligible && 'ring-2 ring-emerald-400',
        validTarget && 'ring-2 ring-sky-400',
        litFire && !empty && 'ring-1 ring-amber-300/60',
        interactive ? 'cursor-pointer hover:brightness-110' : 'cursor-default',
        className,
      )}
      aria-label={label}
    >
      {/* CSS fallback under the image — visible only if img fails (visibility:hidden). */}
      {!empty && (
        <div
          className="absolute inset-0 flex items-end justify-center pb-1 text-[0.55rem] font-medium text-white/90"
          style={{
            background: isRainbow
              ? 'linear-gradient(135deg,#f472b6,#f9a8d4,#93c5fd,#86efac,#fde68a)'
              : `linear-gradient(160deg, ${bg}, color-mix(in srgb, ${bg} 55%, #1a1a1a))`,
          }}
          aria-hidden
        >
          {isRainbow ? 'รุ้ง' : pos ? pos.column : ''}
        </div>
      )}
      {img ? (
        <img
          src={img}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          onError={solstisImgOnError}
          draggable={false}
        />
      ) : null}
    </Comp>
  );
}
