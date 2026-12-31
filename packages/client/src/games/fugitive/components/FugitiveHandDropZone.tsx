import { useDroppable } from '@dnd-kit/core';
import type { ReactNode } from 'react';
import { FUGITIVE_DROP_HAND } from '../lib/fugitiveDraw';

type Props = {
  /** A card is being dragged from a pile. */
  active: boolean;
  children?: ReactNode;
};

/** While a pile card is dragged, the bottom of the screen takes it into the hand. */
export function FugitiveHandDropZone({ active, children }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: FUGITIVE_DROP_HAND, disabled: !active });

  return (
    <>
      {active ? (
        <div ref={setNodeRef} className="fug-hand-drop" data-over={isOver || undefined} aria-hidden>
          <span>{isOver ? 'ปล่อยเพื่อจั่ว' : 'ลากมาวางที่นี่เพื่อจั่ว'}</span>
        </div>
      ) : null}
      {children}
    </>
  );
}
