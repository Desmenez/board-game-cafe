import { useDroppable } from '@dnd-kit/core';
import type { ReactNode } from 'react';

export const EK_DISCARD_PLAY_DROP_ID = 'ek-discard-play-zone';

export function EkDiscardPlayDropzone({
  disabled,
  active,
  children,
}: {
  disabled: boolean;
  active: boolean;
  children: ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: EK_DISCARD_PLAY_DROP_ID,
    disabled,
  });
  return (
    <section
      ref={setNodeRef}
      className="ek-pile ek-pile--discard"
      aria-label="กองทิ้ง"
      data-drop={active && !disabled ? (isOver ? 'over' : 'ready') : undefined}
    >
      {children}
    </section>
  );
}
