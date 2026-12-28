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
 * Player privacy screen (1812×444).
 * Desktop: tiles sit in the lower a–e wells with letter badges kept visible.
 * Mobile: screen only + a larger labeled tile row underneath.
 */
export function BtcPlayerScreen({ layout, tiles = [], columns, className, showEmptySlots }: Props) {
  const src = btcScreenUrl();
  if (!src) return null;

  const slotCount = columns.length;
  const centers = slotCount <= 4 ? layout.tileSlotCenters4 : layout.tileSlotCenters5;

  return (
    <div className={cn('btc-player-screen-wrap w-full min-w-0 max-w-full', className)}>
      <div
        className="btc-player-screen relative w-full min-w-0 max-w-full"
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

        {/* Desktop overlays: letter badge + tile seated below the printed letter. */}
        <div className="pointer-events-none absolute inset-0 hidden md:block" aria-hidden={false}>
          {columns.map((col, i) => {
            const tile = tiles[i];
            const left = centers[i] ?? centers[centers.length - 1]!;
            const showGhost = !tile && showEmptySlots;
            if (!tile && !showGhost) return null;

            return (
              <div key={col}>
                <span
                  className="absolute -translate-x-1/2 -translate-y-1/2 rounded bg-black/55 px-1.5 py-0.5 text-[0.7rem] font-bold uppercase tracking-wide text-white shadow"
                  style={{
                    left: `${left}%`,
                    top: `${layout.letterLabelTopPct}%`,
                  }}
                >
                  {col}
                </span>
                <div
                  className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center"
                  style={{
                    left: `${left}%`,
                    top: `${layout.tileSlotTopPct}%`,
                    width: `${layout.tileSlotWidthPct}%`,
                    height: `${layout.tileSlotHeightPct}%`,
                  }}
                >
                  {tile ? (
                    <TileFace tile={tile} col={col} className="h-full w-auto max-w-full" />
                  ) : (
                    <img
                      src={BTC_TILE_BACK_DATA_URL}
                      alt={`${col}: ช่องว่าง`}
                      className="h-full w-auto max-w-full rounded-[0.2rem] object-contain opacity-35"
                      draggable={false}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Mobile: larger labeled tiles under the full screen art. */}
      <div
        className="mt-2 grid grid-cols-4 justify-items-center gap-2 px-1 md:hidden"
        style={{
          gap: layout.tileGap,
          gridTemplateColumns: `repeat(${Math.max(columns.length, 1)}, minmax(0, 1fr))`,
        }}
        aria-label="กระเบื้องของคุณตามตำแหน่ง"
      >
        {columns.map((col, i) => {
          const tile = tiles[i];
          const showGhost = !tile && showEmptySlots;
          if (!tile && !showGhost) return null;
          return (
            <div key={col} className="flex min-w-0 w-full flex-col items-center gap-1">
              <span className="text-sm font-bold uppercase tracking-wide text-[var(--text-1)]">
                {col}
              </span>
              {tile ? (
                <TileFace
                  tile={tile}
                  col={col}
                  className="h-[6.5rem] w-auto max-h-[22vw] max-w-full"
                />
              ) : (
                <img
                  src={BTC_TILE_BACK_DATA_URL}
                  alt={`${col}: ช่องว่าง`}
                  className="h-[6.5rem] w-auto max-h-[22vw] max-w-full rounded-[0.2rem] object-contain opacity-40"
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
