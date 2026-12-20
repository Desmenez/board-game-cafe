import { useDroppable } from '@dnd-kit/core';
import type { ReactNode } from 'react';
import { cn } from '../../../utils/cn';

export const UOD_DISPLAY_DROP_ID = 'uod-display-drop';

type Props = {
  enabled: boolean;
  dragging: boolean;
  children: ReactNode;
};

export function UpOrDownDisplayDrop({ enabled, dragging, children }: Props) {
  const { setNodeRef, isOver } = useDroppable({
    id: UOD_DISPLAY_DROP_ID,
    disabled: !enabled,
  });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'uod-display-drop',
        enabled && dragging && 'uod-display-drop--active',
        enabled && isOver && 'uod-display-drop--over',
      )}
      aria-label={enabled ? 'ลากการ์ดมาวางในวงแสดง' : undefined}
    >
      {children}
    </div>
  );
}
