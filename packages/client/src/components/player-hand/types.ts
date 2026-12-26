import type { ReactNode, RefObject } from 'react';

export type PlayerHandDragMode = 'none' | 'reorder' | 'play';

export type PlayerHandCardRenderProps<T> = {
  card: T;
  index: number;
  isHovered: boolean;
  isPinned: boolean;
  isSelected: boolean;
  isDisabled: boolean;
  /** True while draw-in animation is running for this card */
  isDrawing: boolean;
};

export type PlayerHandPreviewContent = {
  src: string;
  alt: string;
  caption?: ReactNode;
};

export type PlayerHandDrawAnimation = {
  /** Card ids that just entered the hand (e.g. from useNewlyDrawnCardIds) */
  newlyDrawnIds?: string[];
  drawFromRef?: RefObject<HTMLElement | null>;
  drawFromRect?: DOMRect | null;
  flightMs?: number;
};

export type PlayerHandProps<T> = {
  cards: T[];
  getCardId: (card: T) => string;
  renderCard: (props: PlayerHandCardRenderProps<T>) => ReactNode;
  selectedIds?: string[];
  onSelectToggle?: (id: string) => void;
  disabledCardIds?: readonly string[];
  onCardDoubleClick?: (id: string, card: T) => void;
  dragMode?: PlayerHandDragMode;
  onReorder?: (orderedIds: string[]) => void;
  displayOrder?: readonly string[];
  /** Prefix for @dnd-kit ids in play mode, e.g. `hand` → `hand-${cardId}` */
  draggableIdPrefix?: string;
  drawAnimation?: PlayerHandDrawAnimation;
  getPreview?: (card: T) => PlayerHandPreviewContent;
  /** Half-card peek dock; defaults to true when dragMode is `play`. */
  dockPeek?: boolean;
  /** In play mode, only a selected card can be dragged. */
  dragRequiresSelection?: boolean;
  className?: string;
  'aria-label'?: string;
};

/** Suggested bottom padding when the full hand dock is visible */
export const PLAYER_HAND_DOCK_RESERVE_PX = 168;

/** Smaller reserve when play mode uses the half-card peek dock */
export const PLAYER_HAND_DOCK_PEEK_RESERVE_PX = 96;
