import { pointerWithin, type CollisionDetection } from '@dnd-kit/core';
import { useState } from 'react';

// Some games remount the hand on turn changes. Keep the order in the game.
export function useHandOrder() {
  const [displayOrder, onReorder] = useState<string[]>([]);
  return { displayOrder, onReorder };
}

export function withHandSorting(board: CollisionDetection = pointerWithin): CollisionDetection {
  return (args) => {
    const { active, droppableContainers, pointerCoordinates: point, droppableRects } = args;
    const group = active.data.current?.handGroup;
    const slot = droppableRects.get(active.id);
    if (group && point && slot && point.y >= window.innerHeight - slot.height - 28) {
      let closest = active.id;
      let distance = Infinity;
      for (const { id, data } of droppableContainers) {
        if (data.current?.handGroup !== group) continue;
        const rect = droppableRects.get(id);
        if (!rect) continue;
        const dx = Math.abs(point.x - rect.left - rect.width / 2);
        if (dx < distance) {
          closest = id;
          distance = dx;
        }
      }
      return [{ id: closest }];
    }
    // Draw piles, staged cards and board pieces must never land on a sortable slot.
    return board({
      ...args,
      droppableContainers: droppableContainers.filter((c) => !c.data.current?.handGroup),
    });
  };
}
