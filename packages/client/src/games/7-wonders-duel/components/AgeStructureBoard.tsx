import { useEffect, useMemo, useRef, useState } from 'react';
import type { SwdCardBack, SwdPlayerView } from 'shared';
import { cn } from '../../../utils/cn';
import { SWD_CARD_BACK_MAX_WIDTH, swdArtUrl, swdGuildBackStubStyle, swdRequestWidth } from '../art';
import {
  DEFAULT_SWD_LAYOUT,
  SWD_CARD_ASPECT,
  SWD_STRUCTURE_ABS_COL_SPAN,
  swdStructureCardWidthPx,
  swdStructureCenterStepX,
  swdStructureRowStepY,
  type SevenWondersDuelBoardLayout,
} from '../boardLayout';
import { SwdArtPreview } from './SwdArtPreview';
import { SwdCardFace } from './SwdCardFace';
import { SwdCardHoverCaption } from './SwdCardHoverCaption';

type Props = {
  view: SwdPlayerView;
  layout?: SevenWondersDuelBoardLayout;
  selectedSlot?: number | null;
  onSelectSlot?: (slotIndex: number) => void;
  showLabels?: boolean;
  /** When true, omit the age label (parent board chrome shows it). */
  hideAgeLabel?: boolean;
  /** Soft cap for pyramid height (px); trims empty board chrome, not card scale first. */
  maxPyramidHeight?: number;
};

function FaceDownCardBack({
  cardBack,
  canPick,
  selected,
  onSelect,
  widthPx,
}: {
  cardBack: SwdCardBack;
  canPick: boolean;
  selected: boolean;
  onSelect?: () => void;
  widthPx: number;
}) {
  const backUrl = swdArtUrl(`backs/${cardBack}`, {
    width: swdRequestWidth(widthPx, SWD_CARD_BACK_MAX_WIDTH),
  });
  const isGuildBack = cardBack === 'guild';
  const guildStub = swdGuildBackStubStyle();
  const [artOk, setArtOk] = useState(false);

  useEffect(() => {
    setArtOk(false);
  }, [backUrl]);

  const label = isGuildBack ? 'Guild' : cardBack.replace('age-', 'Age ');

  return (
    <button
      type="button"
      disabled={!canPick}
      onClick={canPick ? onSelect : undefined}
      className={cn(
        'relative flex h-full w-full items-center justify-center overflow-hidden rounded-md border border-white/20 text-[0.55rem] text-white/80',
        !isGuildBack && 'bg-slate-800',
        canPick && 'hover:ring-2 hover:ring-[var(--color-pear)]',
        selected && 'ring-2 ring-[var(--color-pear)]',
      )}
      style={isGuildBack ? { background: guildStub.background } : undefined}
    >
      {backUrl ? (
        <img
          key={backUrl}
          src={backUrl}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          onLoad={() => setArtOk(true)}
          onError={(e) => {
            e.currentTarget.style.display = 'none';
            setArtOk(false);
          }}
        />
      ) : null}
      {!artOk ? <span className="relative z-[1]">{label}</span> : null}
    </button>
  );
}

export function AgeStructureBoard({
  view,
  layout = DEFAULT_SWD_LAYOUT,
  selectedSlot,
  onSelectSlot,
  showLabels,
  hideAgeLabel,
  maxPyramidHeight = 520,
}: Props) {
  const maxRow = Math.max(0, ...view.structure.map((s) => s.row));
  const rowCount = maxRow + 1 || 1;

  const hostRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const measure = () => {
      const next = el.getBoundingClientRect().width;
      if (next > 0) setWidth(next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const metrics = useMemo(() => {
    const padX = 8;
    const cardW = swdStructureCardWidthPx({
      availableWidth: Math.max(120, width - padX * 2),
      availableHeight: maxPyramidHeight,
      rowCount,
    });
    const cardH = cardW / SWD_CARD_ASPECT;
    const stepX = swdStructureCenterStepX(cardW);
    const stepY = swdStructureRowStepY(cardH);
    const pyramidW = SWD_STRUCTURE_ABS_COL_SPAN * stepX + cardW;
    const pyramidH = (rowCount - 1) * stepY + cardH;
    return { cardW, cardH, stepX, stepY, pyramidW, pyramidH };
  }, [maxPyramidHeight, rowCount, width]);

  // Percent layout remains the demo-lab fallback contract.
  void layout.structureCardWidth;

  // Always size the pyramid to its true content width and center with that same origin.
  // (Previously Math.min(pyramidW, width) + pyramidW/2 skewed cards right.) overflow-x-auto
  // covers the rare floor-size case where min card width exceeds the container.
  return (
    <div ref={hostRef} className="relative w-full overflow-x-auto">
      {!hideAgeLabel && view.phase !== 'wonder_draft' ? (
        <p className="mb-1 px-1 text-xs text-white/70">ยุค {view.age}</p>
      ) : null}
      <div
        className="relative mx-auto"
        data-swd-pyramid
        style={{
          width: metrics.pyramidW,
          height: metrics.pyramidH,
        }}
      >
        {view.structure.map((slot) => {
          const left = metrics.pyramidW / 2 + (slot.absCol - 6) * metrics.stepX;
          const top = (slot.row - maxRow / 2) * metrics.stepY + metrics.pyramidH / 2;
          if (slot.removed) {
            return (
              <div
                key={slot.slotIndex}
                data-swd-slot={slot.slotIndex}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left, top, width: metrics.cardW, height: metrics.cardH }}
                aria-hidden
              />
            );
          }
          const canPick = Boolean(onSelectSlot && slot.accessible && view.canAct);
          const tile = (
            <div style={{ width: metrics.cardW, height: metrics.cardH }}>
              {slot.faceUp && slot.card ? (
                <SwdCardFace
                  card={slot.card}
                  selected={selectedSlot === slot.slotIndex}
                  dimmed={!slot.accessible}
                  onClick={canPick ? () => onSelectSlot?.(slot.slotIndex) : undefined}
                  className={cn('!h-full !w-full', slot.accessible && 'brightness-110')}
                  imageWidth={metrics.cardW}
                />
              ) : (
                <FaceDownCardBack
                  cardBack={slot.cardBack}
                  canPick={canPick}
                  selected={selectedSlot === slot.slotIndex}
                  onSelect={() => onSelectSlot?.(slot.slotIndex)}
                  widthPx={metrics.cardW}
                />
              )}
            </div>
          );

          return (
            <div
              key={slot.slotIndex}
              data-swd-slot={slot.slotIndex}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left, top }}
            >
              {slot.faceUp && slot.card ? (
                <SwdArtPreview
                  preview={
                    <SwdCardFace card={slot.card} size="preview" className="!h-auto !w-full" />
                  }
                  caption={<SwdCardHoverCaption card={slot.card} />}
                >
                  {tile}
                </SwdArtPreview>
              ) : (
                tile
              )}
              {showLabels ? (
                <span className="mt-0.5 block text-center text-[0.5rem] text-white/50">
                  {slot.slotIndex}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
