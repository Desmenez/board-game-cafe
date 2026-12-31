import { useDroppable } from '@dnd-kit/core';
import type { ReactNode } from 'react';
import { SPLENDOR_PLAYER_DROP_ID } from '../splendorDragUtils';

type Props = {
  active: boolean;
  children: ReactNode;
};

/** The viewer's dock as the drop target for gems dragged from the bank. */
export function SplendorPlayerDropZone({ active, children }: Props) {
  const { setNodeRef, isOver } = useDroppable({
    id: SPLENDOR_PLAYER_DROP_ID,
    disabled: !active,
  });

  return (
    <div ref={setNodeRef} className="spl-dock" data-active={active} data-over={active && isOver}>
      {active && isOver ? (
        <p className="sr-only" role="status">
          ปล่อยเพื่อหยิบโทเคน
        </p>
      ) : null}
      {children}
    </div>
  );
}
