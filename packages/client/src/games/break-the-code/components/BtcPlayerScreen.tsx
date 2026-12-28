import type { BtcTile } from 'shared';
import { cn } from '../../../utils/cn';
import { BTC_COLOR_LABEL_TH, btcGuideUrl, btcImgOnError, btcTileUrl } from '../art';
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

function ColumnLetter({ col }: { col: string }) {
  const src = btcGuideUrl(
    `letter-${col}` as 'letter-a' | 'letter-b' | 'letter-c' | 'letter-d' | 'letter-e',
  );
  if (src) {
    return (
      <img src={src} alt={col} className="h-5 w-auto object-contain sm:h-6" draggable={false} />
    );
  }
  return (
    <span className="text-sm font-bold uppercase tracking-wide text-[var(--text-1)]">{col}</span>
  );
}

/**
 * Own tiles as a single compact a–e (or a–d) labeled row.
 * No privacy-screen artwork — tile faces + column labels only.
 */
export function BtcPlayerScreen({ layout, tiles = [], columns, className, showEmptySlots }: Props) {
  return (
    <div
      className={cn('btc-player-screen-wrap w-full min-w-0 max-w-full', className)}
      role="group"
      aria-label="กระเบื้องของคุณตามตำแหน่ง"
    >
      <div
        className="grid w-full min-w-0 justify-items-center px-0.5"
        style={{
          gap: layout.tileGap,
          gridTemplateColumns: `repeat(${Math.max(columns.length, 1)}, minmax(0, 1fr))`,
        }}
      >
        {columns.map((col, i) => {
          const tile = tiles[i];
          const showGhost = !tile && showEmptySlots;
          if (!tile && !showGhost) return null;
          return (
            <div key={col} className="flex min-w-0 w-full flex-col items-center gap-0.5">
              <ColumnLetter col={col} />
              {tile ? (
                <TileFace
                  tile={tile}
                  col={col}
                  className="h-[4.75rem] w-auto max-h-[18vw] max-w-full sm:h-[5.75rem] md:h-[6.5rem] md:max-h-none"
                />
              ) : (
                <img
                  src={BTC_TILE_BACK_DATA_URL}
                  alt={`${col}: ช่องว่าง`}
                  className="h-[4.75rem] w-auto max-h-[18vw] max-w-full rounded-[0.2rem] object-contain opacity-40 sm:h-[5.75rem] md:h-[6.5rem] md:max-h-none"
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
