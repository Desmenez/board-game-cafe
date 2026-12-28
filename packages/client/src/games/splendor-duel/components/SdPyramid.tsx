import { useState } from 'react';
import type { SdCardDef, SdCardLevel } from 'shared';
import { cn } from '../../../utils/cn';
import { sdCardBackImageUrl } from '../art';
import type { SplendorDuelBoardLayout } from '../boardLayout';
import { SdCard } from './SdCard';

type Props = {
  pyramid: {
    3: (SdCardDef | null)[];
    2: (SdCardDef | null)[];
    1: (SdCardDef | null)[];
  };
  deckCounts: Record<SdCardLevel, number>;
  layout: SplendorDuelBoardLayout;
  reserveMode?: boolean;
  purchaseMode?: boolean;
  selectedSlot?: { level: SdCardLevel; index: number } | null;
  selectedDeckLevel?: SdCardLevel | null;
  onPyramidClick?: (level: SdCardLevel, index: number, def: SdCardDef) => void;
  onDeckClick?: (level: SdCardLevel) => void;
  affordableCardIds?: ReadonlySet<string>;
};

const LEVELS: SdCardLevel[] = [3, 2, 1];

function DeckStack({
  level,
  count,
  selected,
  onClick,
}: {
  level: SdCardLevel;
  count: number;
  selected?: boolean;
  onClick?: () => void;
}) {
  const backUrl = sdCardBackImageUrl(level);
  const [artFailed, setArtFailed] = useState(false);
  const showArt = Boolean(backUrl) && !artFailed;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick || count === 0}
      className={cn(
        'relative flex h-[4.5rem] w-8 flex-col items-center justify-center overflow-hidden rounded-md border border-[var(--border-1)] text-xs font-bold shadow-sm',
        !showArt && 'bg-[var(--bg-elevated)]',
        selected && 'ring-2 ring-[var(--accent)]',
        onClick && count > 0 && 'hover:scale-105',
        count === 0 && 'opacity-40',
      )}
      title={`กองระดับ ${level}`}
    >
      {showArt ? (
        <img
          src={backUrl}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          onError={() => setArtFailed(true)}
          draggable={false}
        />
      ) : null}
      <span
        className={cn(
          'relative z-[1] tabular-nums',
          showArt && 'rounded bg-black/55 px-0.5 text-white',
        )}
      >
        {count}
      </span>
      <span
        className={cn(
          'relative z-[1] text-[0.55rem]',
          showArt ? 'rounded bg-black/55 px-0.5 text-white/90' : 'text-[var(--text-muted)]',
        )}
      >
        L{level}
      </span>
    </button>
  );
}

export function SdPyramid({
  pyramid,
  deckCounts,
  layout,
  reserveMode,
  purchaseMode,
  selectedSlot,
  selectedDeckLevel,
  onPyramidClick,
  onDeckClick,
  affordableCardIds,
}: Props) {
  return (
    <div className="flex flex-col items-center gap-2" style={{ gap: `${layout.pyramidGap}px` }}>
      {LEVELS.map((level) => {
        const row = pyramid[level];
        const widthRem = level === 3 ? 4 : level === 2 ? 3.75 : 3.5;
        return (
          <div key={level} className="flex items-end justify-center gap-2">
            <DeckStack
              level={level}
              count={deckCounts[level]}
              selected={selectedDeckLevel === level}
              onClick={
                (reserveMode || purchaseMode) && onDeckClick ? () => onDeckClick(level) : undefined
              }
            />
            <div className="flex flex-wrap justify-center gap-1.5">
              {row.map((def, index) => {
                const slotSelected = selectedSlot?.level === level && selectedSlot.index === index;
                const canInteract = Boolean(def && (reserveMode || purchaseMode));
                if (!def) {
                  return (
                    <div
                      key={`${level}-${index}`}
                      className="rounded-md border border-dashed border-[var(--border-1)] opacity-30"
                      style={{ width: `${widthRem}rem`, aspectRatio: '2.5/3.5' }}
                      aria-hidden
                    />
                  );
                }
                const afford = affordableCardIds?.has(def.id);
                return (
                  <SdCard
                    key={`${level}-${index}`}
                    def={def}
                    widthRem={widthRem}
                    dimmed={purchaseMode && affordableCardIds != null && !afford}
                    selected={slotSelected}
                    onClick={canInteract ? () => onPyramidClick?.(level, index, def) : undefined}
                  />
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
