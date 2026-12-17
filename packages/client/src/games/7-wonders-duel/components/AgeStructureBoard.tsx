import { useEffect, useState } from 'react';
import type { SwdCardBack, SwdPlayerView } from 'shared';
import { cn } from '../../../utils/cn';
import { swdArtUrl, swdGuildBackStubStyle } from '../art';
import { DEFAULT_SWD_LAYOUT, type SevenWondersDuelBoardLayout } from '../boardLayout';
import { SwdCardFace } from './SwdCardFace';

type Props = {
  view: SwdPlayerView;
  layout?: SevenWondersDuelBoardLayout;
  selectedSlot?: number | null;
  onSelectSlot?: (slotIndex: number) => void;
  showLabels?: boolean;
};

function FaceDownCardBack({
  cardBack,
  canPick,
  selected,
  onSelect,
}: {
  cardBack: SwdCardBack;
  canPick: boolean;
  selected: boolean;
  onSelect?: () => void;
}) {
  const backUrl = swdArtUrl(`backs/${cardBack}`);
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
        'relative flex aspect-[2/3] w-full items-center justify-center overflow-hidden rounded-md border border-white/20 text-[0.5rem] text-white/80',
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
}: Props) {
  const active = view.structure.filter((s) => !s.removed);
  // Use full structure so row spacing stays stable as cards are taken.
  const maxRow = Math.max(0, ...view.structure.map((s) => s.row));

  return (
    <div className="relative mx-auto aspect-[4/3] w-full max-w-3xl overflow-hidden rounded-xl border border-white/10 bg-[radial-gradient(ellipse_at_center,#1e293b_0%,#0f172a_70%)]">
      {view.phase !== 'wonder_draft' && (
        <p className="absolute left-3 top-2 z-10 text-xs text-white/70">ยุค {view.age}</p>
      )}
      {active.map((slot) => {
        const left = layout.structureOrigin.left + (slot.absCol - 6) * (layout.structureColGap / 2);
        const top = layout.structureOrigin.top + (slot.row - maxRow / 2) * layout.structureRowGap;
        const canPick = Boolean(onSelectSlot && slot.accessible && view.canAct);

        return (
          <div
            key={slot.slotIndex}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{
              left: `${left}%`,
              top: `${top}%`,
              width: `${layout.structureCardWidth}%`,
            }}
          >
            {slot.faceUp && slot.card ? (
              <SwdCardFace
                card={slot.card}
                compact
                selected={selectedSlot === slot.slotIndex}
                dimmed={!slot.accessible}
                onClick={canPick ? () => onSelectSlot?.(slot.slotIndex) : undefined}
                className={cn('!h-auto !w-full', slot.accessible && 'brightness-110')}
              />
            ) : (
              <FaceDownCardBack
                cardBack={slot.cardBack}
                canPick={canPick}
                selected={selectedSlot === slot.slotIndex}
                onSelect={() => onSelectSlot?.(slot.slotIndex)}
              />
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
  );
}
