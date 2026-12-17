import { DndContext, DragOverlay, pointerWithin, useDraggable, useDroppable } from '@dnd-kit/core';
import { createPortal } from 'react-dom';
import type { ReactNode } from 'react';
import { useLockBodyScroll } from './useLockBodyScroll';
import { usePlayDragSensors } from './usePlayDragSensors';
import './player-hand.css';

type Props = {
  children: ReactNode;
  src: string;
  label: string;
  onDraw?: (origin: DOMRect) => void;
  className?: string;
};

function Pile({ children, src, label, onDraw, className }: Props) {
  const drag = useDraggable({ id: 'draw-pile', disabled: !onDraw });
  const target = useDroppable({ id: 'draw-hand' });
  useLockBodyScroll(drag.isDragging);
  return (
    <>
      <div
        className={`hand-draw-source ${className ?? ''}`}
        ref={drag.setNodeRef}
        {...(onDraw && { ...drag.listeners, ...drag.attributes })}
        aria-label={label}
        title={onDraw ? `${label} · แตะหรือลากลงมือ` : undefined}
        onClick={(e) => onDraw?.(e.currentTarget.getBoundingClientRect())}
        onKeyDown={(event) => {
          if (onDraw && !event.repeat && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            onDraw(event.currentTarget.getBoundingClientRect());
          }
        }}
      >
        {children}
      </div>
      {createPortal(
        <>
          <div
            ref={target.setNodeRef}
            className="hand-draw-target"
            data-over={target.isOver}
            aria-live="polite"
          >
            {drag.isDragging && <span>{target.isOver ? `ปล่อยเพื่อ${label}` : 'ลากมาที่มือ'}</span>}
          </div>
          <DragOverlay dropAnimation={null}>
            {drag.isDragging && <img className="hand-draw-overlay" src={src} alt="" />}
          </DragOverlay>
        </>,
        document.body,
      )}
    </>
  );
}

// Keep draw gestures out of the board's play, discard and bag drop handlers.
export function DrawToHand(props: Props) {
  const sensors = usePlayDragSensors();
  return (
    <DndContext
      sensors={sensors}
      autoScroll={false}
      collisionDetection={pointerWithin}
      onDragEnd={({ active, over }) => {
        const rect = active.rect.current.translated ?? active.rect.current.initial;
        if (over?.id === 'draw-hand' && rect) {
          props.onDraw?.(new DOMRect(rect.left, rect.top, rect.width, rect.height));
        }
      }}
    >
      <Pile {...props} />
    </DndContext>
  );
}
