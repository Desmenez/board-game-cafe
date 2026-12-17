import type { SpotsDieValue, SpotsDogDef, SpotsDogInstance } from 'shared';
import { Dice } from '../../../components/ui';
import { cn } from '../../../utils/cn';
import {
  spotsDogBlueUrl,
  spotsDogGreyUrl,
  spotsDogStubStyle,
  spotsImgOnError,
} from '../art';

type Props = {
  dog: SpotsDogInstance;
  def: SpotsDogDef;
  /** Highlight empty spots that match this face (during placement). */
  highlightValue?: SpotsDieValue | null;
  selectedSpot?: number | null;
  onSpotClick?: (spotIndex: number) => void;
  compact?: boolean;
};

export function SpotsDogCard({
  dog,
  def,
  highlightValue,
  selectedSpot,
  onSpotClick,
  compact,
}: Props) {
  const url = dog.scored ? spotsDogBlueUrl(dog.dogId) : spotsDogGreyUrl(dog.dogId);
  const stub = spotsDogStubStyle(dog.scored);

  return (
    <div
      className={cn(
        'relative flex flex-col overflow-hidden rounded-lg border border-white/15 shadow-sm',
        compact ? 'w-[5.5rem]' : 'w-28 sm:w-32',
      )}
    >
      <div className={cn('relative w-full', compact ? 'h-16' : 'h-20 sm:h-24')} style={stub}>
        {url ? (
          <img
            src={url}
            alt={def.name}
            className="absolute inset-0 h-full w-full object-cover"
            onError={spotsImgOnError}
          />
        ) : null}
        <div
          hidden={Boolean(url)}
          className="absolute inset-0 flex flex-col justify-between p-1.5 text-[0.65rem] text-white"
        >
          <span className="font-semibold leading-tight">{def.name.replace(' (placeholder)', '')}</span>
          <span className="opacity-80">{dog.scored ? 'scored' : 'grey'} · PLACEHOLDER</span>
        </div>
        {!dog.scored && def.pawprints > 0 ? (
          <span className="absolute right-1 top-1 rounded bg-black/50 px-1.5 text-[0.65rem] font-medium text-amber-200">
            paw×{def.pawprints}
          </span>
        ) : null}
      </div>

      {!dog.scored ? (
        <div className="flex flex-wrap items-center justify-center gap-1 bg-[var(--bg-elevated)] p-1.5">
          {def.spots.map((need, spotIndex) => {
            const placed = dog.placedDice[spotIndex];
            const match = highlightValue != null && placed == null && need === highlightValue;
            const selected = selectedSpot === spotIndex;
            const clickable = Boolean(onSpotClick) && placed == null && match;

            return (
              <button
                key={spotIndex}
                type="button"
                disabled={!clickable}
                onClick={() => onSpotClick?.(spotIndex)}
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-md border text-xs transition',
                  placed != null
                    ? 'border-transparent bg-transparent'
                    : 'border-dashed border-white/30 bg-black/20',
                  match && 'border-[var(--color-pear)] bg-[var(--color-pear)]/20',
                  selected && 'ring-2 ring-[var(--color-pear)]',
                  clickable && 'cursor-pointer hover:scale-105',
                )}
                aria-label={
                  placed != null ? `วางแล้ว ${placed}` : `ช่องว่างแต้ม ${need}`
                }
              >
                {placed != null ? (
                  <Dice value={placed} size="sm" aria-label={`${placed}`} />
                ) : (
                  <span className="font-mono text-ink-2">{need}</span>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="bg-[#2a4a72] px-2 py-1 text-center text-[0.65rem] font-medium text-sky-100">
          scored
        </div>
      )}
    </div>
  );
}
