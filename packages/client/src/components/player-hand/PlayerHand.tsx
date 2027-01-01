import { DndContext, closestCenter, useDndMonitor, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, horizontalListSortingStrategy } from '@dnd-kit/sortable';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { getFanPose, prefersReducedMotion } from './fanGeometry';
import { HandCardPreviewModal } from './HandCardPreviewModal';
import { PlayerHandDrawGhosts } from './PlayerHandDrawGhosts';
import {
  PlayerHandFanItemDraggable,
  PlayerHandFanItemPlain,
  PlayerHandFanItemSortable,
} from './PlayerHandFanItem';
import { useFanReflow } from './useFanReflow';
import { useHandDrawAnimation } from './useHandDrawAnimation';
import { usePlayPeelSwipe } from './usePlayPeelSwipe';
import {
  PLAYER_HAND_KEEP_OPEN_SELECTOR,
  PLAYER_HAND_OPEN_HEIGHT_VAR,
  type PlayerHandProps,
} from './types';
import { usePlayDragSensors } from './usePlayDragSensors';
import './player-hand.css';

const REVEALED_CLASS = 'player-hand-dock--revealed';

function joinClass(...parts: Array<string | undefined | false>): string {
  return parts.filter(Boolean).join(' ');
}

/** Only mount under a parent <DndContext> when dragMode is `play`. */
function PlayerHandPlayDragMonitor({
  onDrop,
  draggableIdPrefix,
  revealPlayDock,
  onDragFromHandChange,
}: {
  onDrop?: (event: DragEndEvent) => void;
  draggableIdPrefix: string;
  revealPlayDock: () => void;
  onDragFromHandChange: (dragging: boolean) => void;
}) {
  const draggingRef = useRef(false);

  useDndMonitor({
    onDragStart({ active }) {
      const id = String(active.id);
      if (!id.startsWith(`${draggableIdPrefix}-`)) return;
      draggingRef.current = true;
      onDragFromHandChange(true);
      revealPlayDock();
    },
    onDragEnd(event) {
      if (!draggingRef.current) return;
      onDrop?.(event);
      draggingRef.current = false;
      onDragFromHandChange(false);
    },
    onDragCancel() {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      onDragFromHandChange(false);
    },
  });

  return null;
}

export function PlayerHand<T>({
  cards: sourceCards,
  displayOrder,
  getCardId,
  renderCard,
  selectedIds = [],
  onSelectToggle,
  disabledCardIds = [],
  onCardDoubleClick,
  dragMode = 'none',
  layout = 'fan',
  onReorder,
  draggableIdPrefix = 'hand',
  drawAnimation,
  getPreview,
  dockPeek,
  dragRequiresSelection = false,
  className,
  'aria-label': ariaLabel = 'การ์ดบนมือ',
}: PlayerHandProps<T>) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const [previewCard, setPreviewCard] = useState<T | null>(null);
  const [playDockExpanded, setPlayDockExpanded] = useState(false);
  const [playDockHovered, setPlayDockHovered] = useState(false);
  const [playDragFromHand, setPlayDragFromHand] = useState(false);
  const peelRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const peelCollapseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playDragFromHandRef = useRef(false);
  const slotRefs = useRef<Map<string, HTMLLIElement>>(new Map());

  const isPlayPeek = dockPeek ?? dragMode === 'play';
  const isPlayDockRevealed = playDockExpanded || playDockHovered || playDragFromHand;

  const cards = useMemo(() => {
    if (!displayOrder?.length) return sourceCards;
    const ranks = new Map(displayOrder.map((id, i) => [id, i]));
    const rank = (card: T) => ranks.get(getCardId(card)) ?? displayOrder.length;
    return [...sourceCards].sort((a, b) => rank(a) - rank(b));
  }, [sourceCards, displayOrder, getCardId]);
  const cardIds = useMemo(() => cards.map(getCardId), [cards, getCardId]);
  const disabledSet = useMemo(() => new Set(disabledCardIds), [disabledCardIds]);
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const isFan = layout === 'fan';

  useFanReflow(cardIds, slotRefs);

  const getSlotElement = useCallback((cardId: string) => slotRefs.current.get(cardId) ?? null, []);

  const registerSlot = useCallback((cardId: string, el: HTMLLIElement | null) => {
    if (el) slotRefs.current.set(cardId, el);
    else slotRefs.current.delete(cardId);
  }, []);

  const getPreviewSrc = useCallback(
    (cardId: string) => {
      const card = cards.find((c) => getCardId(c) === cardId);
      if (!card || !getPreview) return undefined;
      return getPreview(card).src;
    },
    [cards, getCardId, getPreview],
  );

  const { drawingIds, flights, finishCard } = useHandDrawAnimation({
    drawAnimation,
    getSlotElement,
    getPreviewSrc,
  });

  useEffect(() => {
    if (hoveredId && drawingIds.has(hoveredId)) {
      setHoveredId(null);
    }
    if (pinnedId && drawingIds.has(pinnedId)) {
      setPinnedId(null);
    }
  }, [drawingIds, hoveredId, pinnedId]);

  useEffect(() => {
    if (!isPlayPeek) {
      setPlayDockExpanded(false);
      setPlayDockHovered(false);
    }
  }, [isPlayPeek]);

  // Leaving play drag (e.g. Fugitive turn ends) should collapse — keep dockPeek so CSS
  // stays in half-card mode instead of jumping to the full always-open dock.
  useEffect(() => {
    if (dragMode === 'play') return;
    setPlayDockExpanded(false);
    setPlayDockHovered(false);
    setPlayDragFromHand(false);
    playDragFromHandRef.current = false;
    if (peelCollapseTimerRef.current) {
      clearTimeout(peelCollapseTimerRef.current);
      peelCollapseTimerRef.current = null;
    }
  }, [dragMode]);

  useEffect(() => {
    return () => {
      if (peelCollapseTimerRef.current) clearTimeout(peelCollapseTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isPlayPeek || !playDockExpanded) return;
    const onPointerDown = (event: PointerEvent) => {
      if (peelRef.current?.contains(event.target as Node)) return;
      // Controls that act on the open hand (a confirm bar) opt out of "tap outside to fold".
      if (event.target instanceof Element && event.target.closest(PLAYER_HAND_KEEP_OPEN_SELECTOR)) {
        return;
      }
      setPlayDockExpanded(false);
      setPlayDockHovered(false);
      if (peelCollapseTimerRef.current) {
        clearTimeout(peelCollapseTimerRef.current);
        peelCollapseTimerRef.current = null;
      }
    };
    document.addEventListener('pointerdown', onPointerDown, { capture: true });
    return () => document.removeEventListener('pointerdown', onPointerDown, { capture: true });
  }, [isPlayPeek, playDockExpanded]);

  // Tell the page how far the open hand reaches up from the bottom edge, so a layout can
  // move its controls out from under it. Unset while the hand is folded.
  useEffect(() => {
    if (!isPlayPeek || !isPlayDockRevealed) return;
    const inner = innerRef.current;
    if (!inner) return;
    const root = document.documentElement;
    const publish = () => {
      const reach = window.innerHeight - inner.getBoundingClientRect().top;
      root.style.setProperty(PLAYER_HAND_OPEN_HEIGHT_VAR, `${Math.max(0, Math.round(reach))}px`);
    };
    publish();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(publish) : null;
    observer?.observe(inner);
    window.addEventListener('resize', publish);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', publish);
      root.style.removeProperty(PLAYER_HAND_OPEN_HEIGHT_VAR);
    };
  }, [isPlayPeek, isPlayDockRevealed]);

  // Opening the hand changes its layout in one step, so the cards are slid from where the
  // folded hand showed them to where they now sit (FLIP). Without this they drop, then jump.
  useLayoutEffect(() => {
    if (!isPlayPeek || !isPlayDockRevealed || prefersReducedMotion()) return undefined;
    const dock = dockRef.current;
    const fan = dock?.querySelector<HTMLElement>('.player-hand-fan');
    // Measured on a card slot: the fan's own padding differs between the two states.
    const slot = fan?.querySelector<HTMLElement>('.player-hand-fan__item');
    if (!dock || !fan || !slot || typeof fan.animate !== 'function') return undefined;
    dock.classList.remove(REVEALED_CLASS);
    const foldedTop = slot.getBoundingClientRect().top;
    dock.classList.add(REVEALED_CLASS);
    const dy = foldedTop - slot.getBoundingClientRect().top;
    if (Math.abs(dy) < 1) return undefined;
    const slide = fan.animate(
      { translate: [`0 ${dy}px`, '0 0'] },
      { duration: 280, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
    );
    // Folding again mid-slide hands the cards back to the CSS transitions.
    return () => slide.cancel();
  }, [isPlayPeek, isPlayDockRevealed]);

  const cancelPeelCollapse = useCallback(() => {
    if (peelCollapseTimerRef.current) {
      clearTimeout(peelCollapseTimerRef.current);
      peelCollapseTimerRef.current = null;
    }
  }, []);

  const schedulePeelCollapse = useCallback(() => {
    cancelPeelCollapse();
    peelCollapseTimerRef.current = setTimeout(() => {
      setPlayDockHovered(false);
      peelCollapseTimerRef.current = null;
    }, 280);
  }, [cancelPeelCollapse]);

  const onPeelFocusCapture = useCallback(() => {
    if (!isPlayPeek) return;
    cancelPeelCollapse();
    setPlayDockHovered(true);
  }, [cancelPeelCollapse, isPlayPeek]);

  const onPeelPointerEnter = useCallback(
    (event: React.PointerEvent) => {
      if (!isPlayPeek || event.pointerType === 'touch') return;
      cancelPeelCollapse();
      setPlayDockHovered(true);
    },
    [cancelPeelCollapse, isPlayPeek],
  );

  const onPeelPointerLeave = useCallback(
    (event: React.PointerEvent) => {
      if (!isPlayPeek || event.pointerType === 'touch' || playDragFromHandRef.current) return;
      schedulePeelCollapse();
    },
    [isPlayPeek, schedulePeelCollapse],
  );

  const revealPlayDock = useCallback(() => {
    if (isPlayPeek) {
      cancelPeelCollapse();
      setPlayDockExpanded(true);
      setPlayDockHovered(true);
    }
  }, [cancelPeelCollapse, isPlayPeek]);

  const onCardPointerEnter = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>, cardId: string) => {
      setHoveredId(cardId);
      if (isPlayPeek && event.pointerType === 'mouse') {
        cancelPeelCollapse();
        setPlayDockHovered(true);
      }
    },
    [cancelPeelCollapse, isPlayPeek],
  );

  const onPlayDragFromHandChange = useCallback((dragging: boolean) => {
    playDragFromHandRef.current = dragging;
    setPlayDragFromHand(dragging);
  }, []);

  const collapsePlayDock = useCallback(() => {
    cancelPeelCollapse();
    setPlayDockExpanded(false);
    setPlayDockHovered(false);
  }, [cancelPeelCollapse]);

  const peelSwipe = usePlayPeelSwipe({
    enabled: isPlayPeek,
    onSwipeUp: revealPlayDock,
    onSwipeDown: collapsePlayDock,
  });

  const sortInPlay = dragMode === 'play' && !!onReorder;
  const sortableIds = useMemo(
    () => (sortInPlay ? cardIds.map((id) => `${draggableIdPrefix}-${id}`) : cardIds),
    [sortInPlay, cardIds, draggableIdPrefix],
  );
  const sensors = usePlayDragSensors();
  const sortOnly = dragMode !== 'play' && !!onReorder;

  const handleReorderDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;
      const oldIndex = sortableIds.indexOf(String(active.id));
      const newIndex = sortableIds.indexOf(String(over.id));
      if (oldIndex < 0 || newIndex < 0) return;
      onReorder?.(arrayMove(cardIds, oldIndex, newIndex));
    },
    [cardIds, sortableIds, onReorder],
  );

  const previewContent = previewCard && getPreview ? getPreview(previewCard) : null;

  if (cards.length === 0) return null;

  const FanItem =
    sortOnly || sortInPlay
      ? PlayerHandFanItemSortable
      : dragMode === 'play'
        ? PlayerHandFanItemDraggable
        : PlayerHandFanItemPlain;

  const fan = (
    <ul
      className="player-hand-fan"
      role="list"
      aria-label={ariaLabel}
      style={{ '--ph-n': cards.length } as CSSProperties}
    >
      {cards.map((card, index) => {
        const cardId = getCardId(card);
        const isHovered = hoveredId === cardId;
        const isPinned = pinnedId === cardId;
        const isSelected = selectedSet.has(cardId);
        const isDisabled = disabledSet.has(cardId);
        const isDrawing = drawingIds.has(cardId);
        const interactive = Boolean(onSelectToggle) && !isDisabled;

        const face = renderCard({
          card,
          index,
          isHovered,
          isPinned,
          isSelected,
          isDisabled,
          isDrawing,
        });

        return (
          <FanItem
            key={cardId}
            cardId={cardId}
            index={index}
            isHovered={isHovered}
            isPinned={isPinned}
            isSelected={isSelected}
            isDisabled={isDisabled}
            isDrawing={isDrawing}
            pose={getFanPose(isFan ? index : 0, isFan ? cards.length : 1)}
            interactive={interactive}
            dragMode={dragMode}
            dragRequiresSelection={dragRequiresSelection}
            draggableIdPrefix={draggableIdPrefix}
            registerSlot={registerSlot}
            face={face}
            onPointerEnter={(event) => onCardPointerEnter(event, cardId)}
            onPointerLeave={() => setHoveredId((id) => (id === cardId ? null : id))}
            onClick={() => {
              if ('ontouchstart' in window && interactive) {
                setPinnedId((id) => (id === cardId ? null : cardId));
              }
              if (interactive) onSelectToggle?.(cardId);
            }}
            onDoubleClick={() => {
              if (getPreview) {
                setPreviewCard(card);
              }
              onCardDoubleClick?.(cardId, card);
            }}
          />
        );
      })}
    </ul>
  );

  const fanWrapped = sortOnly ? (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={revealPlayDock}
      modifiers={[({ transform }) => ({ ...transform, y: 0 })]}
      onDragEnd={handleReorderDragEnd}
    >
      <SortableContext items={cardIds} strategy={horizontalListSortingStrategy}>
        {fan}
      </SortableContext>
    </DndContext>
  ) : sortInPlay ? (
    <SortableContext items={sortableIds} strategy={horizontalListSortingStrategy}>
      {fan}
    </SortableContext>
  ) : (
    fan
  );

  return (
    <>
      {dragMode === 'play' && (isPlayPeek || sortInPlay) ? (
        <PlayerHandPlayDragMonitor
          onDrop={sortInPlay ? handleReorderDragEnd : undefined}
          draggableIdPrefix={draggableIdPrefix}
          revealPlayDock={revealPlayDock}
          onDragFromHandChange={onPlayDragFromHandChange}
        />
      ) : null}
      <PlayerHandDrawGhosts flights={flights} onFlightComplete={finishCard} />
      <div
        className={joinClass(
          'player-hand-dock',
          isFan ? 'player-hand-dock--fan' : 'player-hand-dock--flat',
          isPlayPeek && 'player-hand-dock--play-peek',
          isPlayPeek && isPlayDockRevealed && REVEALED_CLASS,
          dragMode === 'play' && 'player-hand-dock--play-drag',
          className,
        )}
        ref={dockRef}
        data-player-hand-dock
        aria-expanded={isPlayPeek ? isPlayDockRevealed : undefined}
      >
        <div
          ref={peelRef}
          className="player-hand-dock__peel"
          onPointerEnter={onPeelPointerEnter}
          onPointerLeave={onPeelPointerLeave}
          onFocusCapture={onPeelFocusCapture}
          onBlurCapture={(event) => {
            if (peelRef.current?.contains(event.relatedTarget as Node)) return;
            schedulePeelCollapse();
          }}
          {...peelSwipe}
        >
          <div ref={innerRef} className="player-hand-dock__inner">
            <div className="player-hand-fan-scroll">{fanWrapped}</div>
          </div>
        </div>
      </div>
      <HandCardPreviewModal
        open={previewCard !== null && previewContent !== null}
        preview={previewContent}
        onClose={() => setPreviewCard(null)}
      />
    </>
  );
}
