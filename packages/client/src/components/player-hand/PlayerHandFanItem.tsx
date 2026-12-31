import {
  useDraggable,
  type DraggableAttributes,
  type DraggableSyntheticListeners,
} from '@dnd-kit/core';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { CSSProperties, ReactNode, PointerEvent as ReactPointerEvent } from 'react';
import type { FanPose } from './fanGeometry';
import type { PlayerHandDragMode } from './types';

/** Lean the card face toward the cursor and move the gloss highlight with it (mouse only). */
function trackTilt(event: ReactPointerEvent<HTMLButtonElement>) {
  if (event.pointerType !== 'mouse') return;
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const px = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
  const py = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
  el.style.setProperty('--ph-tilt-x', `${((0.5 - py) * 12).toFixed(2)}deg`);
  el.style.setProperty('--ph-tilt-y', `${((px - 0.5) * 14).toFixed(2)}deg`);
  el.style.setProperty('--ph-mx', `${(px * 100).toFixed(1)}%`);
  el.style.setProperty('--ph-my', `${(py * 100).toFixed(1)}%`);
}

function clearTilt(el: HTMLElement) {
  for (const name of ['--ph-tilt-x', '--ph-tilt-y', '--ph-mx', '--ph-my']) {
    el.style.removeProperty(name);
  }
}

type FanItemShellProps = {
  cardId: string;
  index: number;
  isLifted: boolean;
  isDrawing: boolean;
  pose: FanPose;
  slotRef: (el: HTMLLIElement | null) => void;
  className?: string;
  style?: React.CSSProperties;
  children: ReactNode;
  dragAttributes?: DraggableAttributes;
  dragListeners?: DraggableSyntheticListeners;
};

function FanItemShell({
  index,
  isLifted,
  isDrawing,
  pose,
  slotRef,
  className,
  style,
  children,
  dragAttributes,
  dragListeners,
}: FanItemShellProps) {
  const poseVars = {
    '--ph-fan-rot': `${pose.rotate}deg`,
    '--ph-fan-lift': pose.lift,
  } as CSSProperties;
  return (
    <li
      ref={slotRef}
      className={[
        'player-hand-fan__item',
        isLifted ? 'player-hand-fan__item--lifted' : '',
        isDrawing ? 'player-hand-fan__item--drawing' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ zIndex: isLifted ? 200 : index + 1, ...poseVars, ...style }}
      {...dragAttributes}
      {...dragListeners}
    >
      {children}
    </li>
  );
}

export type PlayerHandFanItemContentProps = {
  cardId: string;
  index: number;
  isHovered: boolean;
  isPinned: boolean;
  isSelected: boolean;
  isDisabled: boolean;
  isDrawing: boolean;
  pose: FanPose;
  interactive: boolean;
  onPointerEnter: (event: ReactPointerEvent<HTMLButtonElement>) => void;
  onPointerLeave: () => void;
  onClick: () => void;
  onDoubleClick: () => void;
  face: ReactNode;
  dragMode: PlayerHandDragMode;
  dragRequiresSelection?: boolean;
  draggableIdPrefix: string;
  registerSlot: (cardId: string, el: HTMLLIElement | null) => void;
};

type PlayerHandCardButtonProps = Pick<
  PlayerHandFanItemContentProps,
  | 'interactive'
  | 'isSelected'
  | 'isDisabled'
  | 'isDrawing'
  | 'onPointerEnter'
  | 'onPointerLeave'
  | 'onClick'
  | 'onDoubleClick'
  | 'face'
> & {
  isLifted: boolean;
  isPlayDragging?: boolean;
  dragAttributes?: DraggableAttributes;
  dragListeners?: DraggableSyntheticListeners;
  activatorRef?: (element: HTMLButtonElement | null) => void;
};

function PlayerHandCardButton({
  interactive,
  isSelected,
  isDisabled,
  isDrawing,
  isLifted,
  isPlayDragging = false,
  onPointerEnter,
  onPointerLeave,
  onClick,
  onDoubleClick,
  face,
  dragAttributes,
  dragListeners,
  activatorRef,
}: PlayerHandCardButtonProps) {
  return (
    <button
      ref={activatorRef}
      type="button"
      className={[
        'player-hand-card',
        interactive ? 'player-hand-card--interactive' : '',
        dragListeners ? 'player-hand-card--draggable' : '',
        isSelected ? 'player-hand-card--selected' : '',
        isDisabled ? 'player-hand-card--disabled' : '',
        isDrawing ? 'player-hand-card--drawing' : '',
        isLifted ? 'player-hand-card--lifted' : '',
        isPlayDragging ? 'player-hand-card--play-dragging' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      disabled={isDisabled && interactive}
      onPointerEnter={onPointerEnter}
      onPointerMove={trackTilt}
      onPointerLeave={(event) => {
        clearTilt(event.currentTarget);
        onPointerLeave();
      }}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      {...dragAttributes}
      {...dragListeners}
    >
      <span className="player-hand-card__face">{face}</span>
    </button>
  );
}

export function PlayerHandFanItemPlain(props: PlayerHandFanItemContentProps) {
  const isLifted = (props.isHovered || props.isPinned) && !props.isDrawing;
  const slotRef = (el: HTMLLIElement | null) => props.registerSlot(props.cardId, el);

  return (
    <FanItemShell
      cardId={props.cardId}
      index={props.index}
      isLifted={isLifted}
      isDrawing={props.isDrawing}
      pose={props.pose}
      slotRef={slotRef}
    >
      <PlayerHandCardButton {...props} isLifted={isLifted} face={props.face} />
    </FanItemShell>
  );
}

export function PlayerHandFanItemSortable(props: PlayerHandFanItemContentProps) {
  const play = props.dragMode === 'play';
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: play ? `${props.draggableIdPrefix}-${props.cardId}` : props.cardId,
    data: { handGroup: props.draggableIdPrefix },
  });
  const isLifted =
    (props.isHovered || props.isPinned || isDragging) && !props.isDrawing && !(play && isDragging);
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };
  const slotRef = (el: HTMLLIElement | null) => {
    setNodeRef(el);
    props.registerSlot(props.cardId, el);
  };

  return (
    <FanItemShell
      cardId={props.cardId}
      index={props.index}
      isLifted={isLifted}
      isDrawing={props.isDrawing}
      pose={props.pose}
      slotRef={slotRef}
      style={style}
      dragAttributes={play ? undefined : attributes}
      dragListeners={play ? undefined : listeners}
      className={isDragging ? 'player-hand-fan__item--dragging' : undefined}
    >
      <PlayerHandCardButton
        {...props}
        isLifted={isLifted}
        isPlayDragging={play && isDragging}
        dragAttributes={play ? attributes : undefined}
        dragListeners={play ? listeners : undefined}
        activatorRef={play ? setActivatorNodeRef : undefined}
      />
    </FanItemShell>
  );
}

export function PlayerHandFanItemDraggable(props: PlayerHandFanItemContentProps) {
  const dndId = `${props.draggableIdPrefix}-${props.cardId}`;
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, isDragging } =
    useDraggable({
      id: dndId,
      disabled: props.isDisabled || (props.dragRequiresSelection === true && !props.isSelected),
    });
  const isLifted = (props.isHovered || props.isPinned) && !props.isDrawing && !isDragging;
  const style =
    transform && !isDragging
      ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
      : undefined;
  const slotRef = (el: HTMLLIElement | null) => {
    setNodeRef(el);
    props.registerSlot(props.cardId, el);
  };

  return (
    <FanItemShell
      cardId={props.cardId}
      index={props.index}
      isLifted={isLifted}
      isDrawing={props.isDrawing}
      pose={props.pose}
      slotRef={slotRef}
      style={style}
      className={isDragging ? 'player-hand-fan__item--dragging' : undefined}
    >
      <PlayerHandCardButton
        {...props}
        isLifted={isLifted}
        face={props.face}
        isPlayDragging={isDragging}
        dragAttributes={attributes}
        dragListeners={listeners}
        activatorRef={setActivatorNodeRef}
      />
    </FanItemShell>
  );
}
