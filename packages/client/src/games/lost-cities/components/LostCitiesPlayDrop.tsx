import { useDroppable } from '@dnd-kit/core';
import type { ReactNode } from 'react';
import { cn } from '../../../utils/cn';

type Props = {
  id: string;
  /** Accepts the card currently being dragged. */
  enabled: boolean;
  /** Play step, before a card is picked up — show the target is available. */
  ready?: boolean;
  /** Drag in progress and this target cannot take the card. */
  muted?: boolean;
  className?: string;
  children: ReactNode;
};

/** Drop target for a hand card. Must render inside the board `DndContext`. */
export function LostCitiesPlayDrop({
  id,
  enabled,
  ready = false,
  muted = false,
  className,
  children,
}: Props) {
  const { setNodeRef, isOver } = useDroppable({ id, disabled: !enabled });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'lc-drop',
        className,
        ready && !enabled && 'lc-drop--ready',
        enabled && 'lc-drop--armed',
        enabled && isOver && 'lc-drop--over',
        muted && 'lc-drop--muted',
      )}
    >
      {children}
    </div>
  );
}
