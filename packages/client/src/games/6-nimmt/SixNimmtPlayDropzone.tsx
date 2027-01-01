import { useDroppable } from '@dnd-kit/core';
import type { CSSProperties, ReactNode } from 'react';
import { cn } from '../../utils/cn';

export const SN_PLAY_DROP_ID = 'sn-play-zone';

type Props = {
  disabled: boolean;
  active: boolean;
  children: ReactNode;
  style?: CSSProperties;
};

export function SixNimmtPlayDropzone({ disabled, active, children, style }: Props) {
  const { setNodeRef, isOver } = useDroppable({
    id: SN_PLAY_DROP_ID,
    disabled,
  });

  return (
    <div
      ref={setNodeRef}
      data-sn-table
      className={cn(
        'sn-table',
        active && !disabled && 'sn-play-zone--active',
        isOver && !disabled && 'sn-play-zone--over',
      )}
      style={style}
      aria-label={active ? 'ลากการ์ดที่เลือกมาวางที่นี่เพื่อเล่น' : 'โต๊ะ 6 nimmt!'}
    >
      {children}
    </div>
  );
}
