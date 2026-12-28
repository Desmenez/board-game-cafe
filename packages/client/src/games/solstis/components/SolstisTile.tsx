import type { CSSProperties } from 'react';
import {
  SOLSTIS_ROW_COLOR,
  parseLandTileId,
  type SolstisLandTileId,
  type SolstisPanoramaCell,
} from 'shared';
import { cn } from '../../../utils/cn';
import {
  SOLSTIS_ROW_BG,
  firesOnTile,
  solstisImgOnError,
  solstisLandLabel,
  solstisLandUrl,
  solstisRainbowUrl,
} from '../art';

type Props = {
  cell?: SolstisPanoramaCell | null;
  /** Empty slot placeholder (row/col for mountain shape). */
  row?: number;
  column?: number;
  /** Preview a land tile id (hand / display). */
  tileId?: SolstisLandTileId | string;
  selected?: boolean;
  eligible?: boolean;
  validTarget?: boolean;
  litFire?: boolean;
  compact?: boolean;
  onClick?: () => void;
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
  compact,
  onClick,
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
  const fires = tileId && !isRainbow ? firesOnTile(String(tileId)) : { full: false, half: null };
  const img = isRainbow
    ? solstisRainbowUrl()
    : tileId && cell?.kind === 'land'
      ? solstisLandUrl(String(tileId))
      : previewId
        ? solstisLandUrl(String(previewId))
        : '';

  const empty = !cell && !previewId;

  return (
    <button
      type="button"
      disabled={!onClick}
      onClick={onClick}
      style={{ ...style, ['--solstis-row' as string]: bg }}
      className={cn(
        'relative flex aspect-square flex-col items-center justify-center overflow-hidden rounded-md border text-[0.65rem] font-medium transition',
        empty
          ? 'border-dashed border-[var(--border-subtle)] bg-[color-mix(in_srgb,var(--solstis-row)_18%,transparent)] text-[var(--text-muted)]'
          : 'border-[color-mix(in_srgb,var(--solstis-row)_55%,#000)] text-white shadow-sm',
        selected && 'ring-2 ring-amber-400 ring-offset-1 ring-offset-[var(--bg-elevated)]',
        eligible && 'ring-2 ring-emerald-400',
        validTarget && 'ring-2 ring-sky-400 animate-pulse',
        compact ? 'min-w-0' : '',
        onClick ? 'cursor-pointer hover:brightness-110' : 'cursor-default',
        className,
      )}
      aria-label={
        isRainbow
          ? 'สายรุ้ง'
          : tileId
            ? solstisLandLabel(String(tileId) as SolstisLandTileId)
            : pos
              ? `ว่าง ${pos.row}-${pos.column}`
              : 'ช่องว่าง'
      }
    >
      {!empty && (
        <div
          className="absolute inset-0"
          style={{
            background: isRainbow
              ? 'linear-gradient(135deg,#f472b6,#f9a8d4,#93c5fd,#86efac,#fde68a)'
              : `linear-gradient(160deg, ${bg}, color-mix(in srgb, ${bg} 60%, #1a1a1a))`,
          }}
        />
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
      <span className="relative z-[1] drop-shadow-sm">
        {isRainbow ? 'รุ้ง' : pos ? `${pos.column}` : ''}
      </span>
      {(fires.full || fires.half) && !empty && !isRainbow ? (
        <span
          className={cn(
            'absolute bottom-0.5 z-[1] h-2 w-2 rounded-sm',
            fires.half === 'left' && 'right-0 rounded-l-none',
            fires.half === 'right' && 'left-0 rounded-r-none',
            !fires.half && 'right-0.5',
            litFire ? 'bg-amber-300 shadow-[0_0_4px_#fbbf24]' : 'bg-stone-400/70',
          )}
          title={litFire ? 'ไฟติด' : 'ไฟยังไม่ติด'}
        />
      ) : null}
    </button>
  );
}
