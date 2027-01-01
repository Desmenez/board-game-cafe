import { useDraggable } from '@dnd-kit/core';
import { flyAnchor } from '../../../components/game-kit';
import { cn } from '../../../utils/cn';
import { uodAnchor } from '../labels';
import { UOD_PENDING_DRAG_ID } from '../placeDropIds';
import { UpOrDownCardFace } from './UpOrDownCardFace';

type Props = {
  card: number;
};

export function UpOrDownPendingDrag({ card }: Props) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: UOD_PENDING_DRAG_ID,
  });

  return (
    <button
      ref={setNodeRef}
      type="button"
      className={cn('uod-pending-drag', isDragging && 'uod-pending-drag--dragging')}
      aria-label={`ลากใบ ${card} ไปวางในคอลัมน์`}
      {...flyAnchor(uodAnchor.pending)}
      {...listeners}
      {...attributes}
    >
      <UpOrDownCardFace n={card} />
    </button>
  );
}
