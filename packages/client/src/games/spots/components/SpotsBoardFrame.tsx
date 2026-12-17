import type { ReactNode } from 'react';
import { cn } from '../../../utils/cn';
import { spotsYardImgOnError, spotsYardUrl } from '../art';
import type { SpotsBoardLayout } from '../boardLayout';

type Props = {
  layout: SpotsBoardLayout;
  className?: string;
  children?: ReactNode;
  /** Ghost overlays for layout lab. */
  showGuides?: boolean;
  dogCount?: number;
  buriedCount?: number;
  /** Seat index for yard-1…yard-4 preview. */
  seatIndex?: number;
};

/**
 * Percent-layout frame for a player tableau (dogs + yard wells).
 * Used by play UI stubs and `/dev/spots-layout`.
 */
export function SpotsBoardFrame({
  layout,
  className,
  children,
  showGuides,
  dogCount = 3,
  buriedCount = 3,
  seatIndex = 0,
}: Props) {
  const yardUrl = spotsYardUrl(seatIndex);
  const dogs = Array.from({ length: dogCount }, (_, i) => i);
  const dice = Array.from({ length: buriedCount }, (_, i) => i);
  const dogRowWidth = dogCount * layout.dogWidth + Math.max(0, dogCount - 1) * layout.dogGap;
  const dogStartLeft = 50 - dogRowWidth / 2;

  return (
    <div
      className={cn(
        'relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-white/15 bg-[#1c2420]',
        className,
      )}
    >
      {yardUrl ? (
        <img
          src={yardUrl}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-40"
          onError={spotsYardImgOnError}
        />
      ) : null}
      <div
        hidden={Boolean(yardUrl)}
        className="absolute inset-0 bg-gradient-to-b from-emerald-950/80 via-stone-900 to-stone-950"
      />

      {dogs.map((i) => {
        const left =
          dogStartLeft + layout.dogWidth / 2 + i * (layout.dogWidth + layout.dogGap);
        return (
          <div
            key={`dog-${i}`}
            className={cn(
              'absolute -translate-x-1/2 -translate-y-1/2 rounded-md border border-dashed border-sky-300/50 bg-sky-500/20',
              showGuides && 'outline outline-1 outline-sky-200/80',
            )}
            style={{
              left: `${left}%`,
              top: `${layout.dogRowTop}%`,
              width: `${layout.dogWidth}%`,
              // Match live Cloudinary dog faces (342×243).
              aspectRatio: '342 / 243',
            }}
          />
        );
      })}

      <div
        className={cn(
          'absolute -translate-x-1/2 -translate-y-1/2 rounded-lg border border-dashed border-amber-300/40 bg-amber-600/20',
          showGuides && 'outline outline-1 outline-amber-200/80',
        )}
        style={{
          left: `${layout.yardOrigin.left}%`,
          top: `${layout.yardOrigin.top}%`,
          width: `${layout.yardWidth}%`,
          height: `${layout.dieSize * 2.2}%`,
        }}
      />

      <div
        className={cn(
          'absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-yellow-300/50 bg-yellow-500/30',
          showGuides && 'outline outline-1 outline-yellow-100/80',
        )}
        style={{
          left: `${layout.treatSlot.left}%`,
          top: `${layout.treatSlot.top}%`,
          width: `${layout.treatSize}%`,
          height: `${layout.treatSize}%`,
        }}
      />

      {dice.map((i) => (
        <div
          key={`die-${i}`}
          className={cn(
            'absolute -translate-x-1/2 -translate-y-1/2 rounded-md border border-dashed border-white/40 bg-white/20',
            showGuides && 'outline outline-1 outline-white/70',
          )}
          style={{
            left: `${layout.dieSlotOrigin.left + i * layout.dieSlotPitch}%`,
            top: `${layout.dieSlotOrigin.top}%`,
            width: `${layout.dieSize}%`,
            height: `${layout.dieSize}%`,
          }}
        />
      ))}

      {children}
    </div>
  );
}
