import type { BtcTile } from 'shared';
import { cn } from '../../../utils/cn';
import { BTC_COLOR_LABEL_TH, btcImgOnError, btcTileUrl } from '../art';
import type { BreakTheCodeBoardLayout } from '../boardLayout';
import { BTC_TILE_BACK_DATA_URL, btcTilePlaceholderDataUrl } from '../placeholders';

type Props = {
  layout: BreakTheCodeBoardLayout;
  /** Own tiles left→right matching columns a… — never pass opponents' tiles. */
  tiles?: readonly BtcTile[];
  /** Column letters for this seat (length matches tilesPerPlayer). */
  columns: readonly string[];
  className?: string;
  /** Layout-lab / empty slots: show ghost placeholders under letters. */
  showEmptySlots?: boolean;
};

function TileFace({ tile, col, className }: { tile: BtcTile; col: string; className?: string }) {
  return (
    <img
      src={btcTileUrl(tile)}
      alt={`${col}: ${BTC_COLOR_LABEL_TH[tile.color]} ${tile.value}`}
      className={cn('rounded-[0.2rem] object-contain drop-shadow-md', className)}
      draggable={false}
      onError={(e) => btcImgOnError(e, btcTilePlaceholderDataUrl(tile.color, tile.value))}
    />
  );
}

/**
 * Own tiles as a single compact a–e (or a–d) labeled row.
 * Plain HTML column letters — no guide letter images.
 */
export function BtcPlayerScreen({ layout, tiles = [], columns, className, showEmptySlots }: Props) {
  return (
    <div
      className={cn('btc-player-screen-wrap w-full min-w-0 max-w-full', className)}
      role="group"
      aria-label="กระเบื้องของคุณตามตำแหน่ง"
    >
      <div
        className="mx-auto grid w-max max-w-full min-w-0 justify-items-center px-0.5"
        style={{
          gap: layout.tileGap,
          gridTemplateColumns: `repeat(${Math.max(columns.length, 1)}, auto)`,
        }}
      >
        {columns.map((col, i) => {
          const tile = tiles[i];
          const showGhost = !tile && showEmptySlots;
          if (!tile && !showGhost) return null;
          return (
            <div key={col} className="flex min-w-0 flex-col items-center gap-0.5">
              <span className="text-xs font-bold lowercase tracking-wide text-[var(--text-1)] sm:text-sm">
                {col}
              </span>
              {tile ? (
                <TileFace
                  tile={tile}
                  col={col}
                  className="h-[4.25rem] w-auto max-h-[16vw] max-w-full sm:h-[5.5rem] md:h-[6.25rem] md:max-h-none"
                />
              ) : (
                <img
                  src={BTC_TILE_BACK_DATA_URL}
                  alt={`${col}: ช่องว่าง`}
                  className="h-[4.25rem] w-auto max-h-[16vw] max-w-full rounded-[0.2rem] object-contain opacity-40 sm:h-[5.5rem] md:h-[6.25rem] md:max-h-none"
                  draggable={false}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
