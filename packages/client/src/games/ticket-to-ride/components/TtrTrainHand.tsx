import { useDroppable } from '@dnd-kit/core';
import type { TtrTrainColor } from 'shared';
import { TTR_TRAIN_COLORS } from 'shared';
import { flyAnchor } from '../../../components/game-kit';
import { imageMap } from '../../../imageMap';
import { cn } from '../../../utils/cn';
import { ttrAnchor } from '../ttrFlights';
import { TTR_TRAIN_COLOR_LABEL } from '../ttrLabels';

type Props = {
  dropId: string;
  hand: Record<TtrTrainColor, number>;
  canDrop: boolean;
  /** When set, only these colours are shown (the ones that can pay for the route). */
  visibleColors?: ReadonlySet<TtrTrainColor>;
  /** How many of each colour are picked to pay. */
  selectedCounts?: Partial<Record<TtrTrainColor, number>>;
  /** Tap a stack to change the payment. */
  onCardTap?: (color: TtrTrainColor) => void;
  emptyHint?: string;
};

/** Train cards on hand as one stack per colour. Also the drop target for drag-to-draw. */
export function TtrTrainHand({
  dropId,
  hand,
  canDrop,
  visibleColors,
  selectedCounts,
  onCardTap,
  emptyHint = 'ยังไม่มีการ์ดรถไฟ — แตะหรือลากการ์ดจากกองมาที่นี่',
}: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: dropId, disabled: !canDrop });
  const owned = TTR_TRAIN_COLORS.filter(
    (c) => hand[c] > 0 && (visibleColors == null || visibleColors.has(c)),
  );

  return (
    <div
      ref={setNodeRef}
      className="ttr-hand__cards"
      data-over={isOver}
      aria-label="การ์ดรถไฟบนมือ — วางการ์ดที่นี่เพื่อจั่ว"
    >
      {owned.length === 0 ? <p className="ttr-hand__empty">{emptyHint}</p> : null}
      {owned.map((c) => {
        const selected = selectedCounts?.[c] ?? 0;
        const body = (
          <>
            <img src={imageMap.ticketToRide.trainCards[c]} alt="" draggable={false} />
            <span className="ttr-hand-card__count" aria-hidden>
              {selected > 0 ? `${selected}/${hand[c]}` : `×${hand[c]}`}
            </span>
          </>
        );
        const shared = {
          className: cn('ttr-hand-card', hand[c] > 1 && 'ttr-hand-card--stack'),
          'data-selected': selected > 0,
          ...flyAnchor(ttrAnchor.handColor(c)),
        };
        return onCardTap ? (
          <button
            key={c}
            type="button"
            {...shared}
            aria-pressed={selected > 0}
            aria-label={`${TTR_TRAIN_COLOR_LABEL[c]} บนมือ ${hand[c]} ใบ${selected > 0 ? ` · เลือก ${selected}` : ''}`}
            onClick={() => onCardTap(c)}
          >
            {body}
          </button>
        ) : (
          <div
            key={c}
            {...shared}
            role="img"
            aria-label={`${TTR_TRAIN_COLOR_LABEL[c]} ${hand[c]} ใบ`}
          >
            {body}
          </div>
        );
      })}
    </div>
  );
}
