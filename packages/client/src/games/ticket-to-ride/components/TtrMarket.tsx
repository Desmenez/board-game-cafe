import type { ReactNode } from 'react';
import { useDraggable } from '@dnd-kit/core';
import type { TtrTrainColor } from 'shared';
import { flyAnchor } from '../../../components/game-kit';
import { imageMap } from '../../../imageMap';
import { cn } from '../../../utils/cn';
import type { TtrDrawPick } from '../ttrDrawDrag';
import { ttrAnchor } from '../ttrFlights';
import { TTR_TRAIN_COLOR_LABEL } from '../ttrLabels';

function DrawCard({
  dragId,
  anchor,
  label,
  disabled,
  onDraw,
  className,
  children,
}: {
  dragId: string;
  anchor: string;
  label: string;
  disabled: boolean;
  onDraw: () => void;
  className?: string;
  children: ReactNode;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: dragId, disabled });
  return (
    <button
      ref={setNodeRef}
      type="button"
      className={cn('ttr-mk-card', className)}
      data-dragging={isDragging}
      aria-label={label}
      {...attributes}
      {...listeners}
      {...flyAnchor(anchor)}
      disabled={disabled}
      onClick={onDraw}
    >
      {children}
    </button>
  );
}

type Props = {
  faceUpTrainCards: TtrTrainColor[];
  deckTrainRemaining: number;
  ticketsRemaining: number;
  /** The viewer may draw train cards right now. */
  canDraw: boolean;
  /** Second card of the turn: a face-up locomotive is not allowed. */
  secondDraw: boolean;
  /** The viewer may draw destination tickets right now. */
  canDrawTickets: boolean;
  onDraw: (pick: TtrDrawPick) => void;
  onDrawTickets: () => void;
};

/** The shared card supply: train deck, the face-up row, and the ticket deck. */
export function TtrMarket({
  faceUpTrainCards,
  deckTrainRemaining,
  ticketsRemaining,
  canDraw,
  secondDraw,
  canDrawTickets,
  onDraw,
  onDrawTickets,
}: Props) {
  return (
    <section className="ttr-market" aria-label="กองการ์ด" data-live={canDraw}>
      <DrawCard
        dragId="draw:deck"
        anchor={ttrAnchor.deck}
        label={`จั่วการ์ดรถไฟจากกอง (เหลือ ${deckTrainRemaining} ใบ)`}
        disabled={!canDraw || deckTrainRemaining === 0}
        onDraw={() => onDraw({ source: 'deck' })}
        className="ttr-mk-card--pile"
      >
        <img src={imageMap.ticketToRide.trainCardBack} alt="" draggable={false} />
        <span className="ttr-mk-card__count">{deckTrainRemaining}</span>
      </DrawCard>

      {faceUpTrainCards.map((color, index) => (
        <DrawCard
          key={`${index}-${color}`}
          dragId={`draw:faceup:${index}`}
          anchor={ttrAnchor.faceUp(index)}
          label={`หยิบการ์ด${TTR_TRAIN_COLOR_LABEL[color]}`}
          disabled={!canDraw || (secondDraw && color === 'locomotive')}
          onDraw={() => onDraw({ source: 'face_up', index })}
          className="ttr-mk-card--face"
        >
          <img src={imageMap.ticketToRide.trainCards[color]} alt="" draggable={false} />
        </DrawCard>
      ))}

      <button
        type="button"
        className="ttr-mk-card ttr-mk-card--pile ttr-mk-card--tickets"
        aria-label={`จั่วตั๋วปลายทาง (เหลือ ${ticketsRemaining} ใบ)`}
        disabled={!canDrawTickets || ticketsRemaining === 0}
        onClick={onDrawTickets}
        {...flyAnchor(ttrAnchor.ticketDeck)}
      >
        <img src={imageMap.ticketToRide.destinationCardBack} alt="" draggable={false} />
        <span className="ttr-mk-card__count">{ticketsRemaining}</span>
        <span className="ttr-mk-card__tag">ตั๋ว</span>
      </button>
    </section>
  );
}
