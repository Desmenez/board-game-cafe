import { useDraggable } from '@dnd-kit/core';
import type { SplendorGem } from 'shared';
import { cn } from '../../../utils/cn';
import { SplendorChip, type SplendorChipSize } from './SplendorChip';

type Props = {
  dragId: string;
  kind: SplendorGem | 'gold';
  size?: SplendorChipSize;
  count?: number;
  disabled?: boolean;
  /** Accessible name of the button; the chip inside is then decorative. */
  label?: string;
  onClick?: () => void;
};

export function SplendorDraggableChip({
  dragId,
  kind,
  size = 'sm',
  count,
  disabled,
  label,
  onClick,
}: Props) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: dragId,
    disabled,
  });

  return (
    <button
      type="button"
      ref={setNodeRef}
      disabled={disabled}
      className={cn(
        'spl-drag-chip',
        size === 'fluid' && 'spl-drag-chip--fluid',
        isDragging && 'spl-drag-chip--dragging',
      )}
      onClick={onClick}
      {...listeners}
      {...attributes}
      aria-label={label}
    >
      <SplendorChip kind={kind} size={size} count={count} />
    </button>
  );
}
