import type { BtcTile } from 'shared';
import { cn } from '../../../utils/cn';
import { BTC_COLOR_LABEL_TH, btcImgOnError, btcScreenUrl, btcTileUrl } from '../art';
import type { BreakTheCodeBoardLayout } from '../boardLayout';
import { BTC_TILE_BACK_DATA_URL, btcTilePlaceholderDataUrl } from '../placeholders';

/** Native art size — keep full image visible (do not crop with max-height). */
export const BTC_SCREEN_ASPECT = '1812 / 444';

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

/**
 * Player privacy screen (1812×444) with cipher tiles seated in the printed a–e wells.
 * Only the local player's tiles belong here — never overlay hidden opponent info.
 */
export function BtcPlayerScreen({ layout, tiles = [], columns, className, showEmptySlots }: Props) {
  const src = btcScreenUrl();
  if (!src) return null;

  const slotCount = columns.length;
  const centers = slotCount <= 4 ? layout.tileSlotCenters4 : layout.tileSlotCenters5;

  return (
    <div
      className={cn('btc-player-screen relative w-full min-w-0 max-w-full', className)}
      style={{ aspectRatio: BTC_SCREEN_ASPECT }}
      role="group"
      aria-label="ฉากกั้นผู้เล่นและกระเบื้องของคุณ"
    >
      <img
        src={src}
        alt="ฉากกั้นผู้เล่น a–e"
        className="pointer-events-none block h-full w-full object-contain object-center"
        draggable={false}
      />
      <div className="pointer-events-none absolute inset-0">
        {columns.map((col, i) => {
          const tile = tiles[i];
          const left = centers[i] ?? centers[centers.length - 1]!;
          const showGhost = !tile && showEmptySlots;
          if (!tile && !showGhost) return null;

          return (
            <div
              key={col}
              className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center"
              style={{
                left: `${left}%`,
                top: `${layout.tileSlotTopPct}%`,
                width: `${layout.tileSlotWidthPct}%`,
                height: `${layout.tileSlotHeightPct}%`,
              }}
            >
              {tile ? (
                <img
                  src={btcTileUrl(tile)}
                  alt={`${col}: ${BTC_COLOR_LABEL_TH[tile.color]} ${tile.value}`}
                  className="h-full w-auto max-w-full rounded-[0.2rem] object-contain drop-shadow-md"
                  draggable={false}
                  onError={(e) =>
                    btcImgOnError(e, btcTilePlaceholderDataUrl(tile.color, tile.value))
                  }
                />
              ) : (
                <img
                  src={BTC_TILE_BACK_DATA_URL}
                  alt={`${col}: ช่องว่าง`}
                  className="h-full w-auto max-w-full rounded-[0.2rem] object-contain opacity-35"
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
