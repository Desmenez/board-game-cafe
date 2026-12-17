import { useCallback, useMemo, useRef, useState, type RefObject } from 'react';
import {
  DndContext,
  DragOverlay,
  pointerWithin,
  useDraggable,
  useDroppable,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { Link } from 'react-router-dom';
import {
  PlayerHand,
  withHandSorting,
  PLAYER_HAND_DOCK_PEEK_RESERVE_PX,
  PLAYER_HAND_DOCK_RESERVE_PX,
  useNewlyDrawnCardIds,
  useLockBodyScroll,
  usePlayDragSensors,
  type PlayerHandDragMode,
} from '../components/player-hand';
import { Button } from '../components/ui';
import './player-hand-demo.css';

type DemoCard = {
  id: string;
  label: string;
  src: string;
};

const DEMO_DECK_IMAGE =
  'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1777557982/cover_v1euj7.jpg';

const CARD_IMAGES = [
  'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1778991655/cover_cvy1xh.webp',
  'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1774628592/cover_pkoxtl.jpg',
  'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1776344821/cover_uj4rum.png',
];

let nextCardNum = 1;

function makeCard(): DemoCard {
  const n = nextCardNum++;
  const src = CARD_IMAGES[n % CARD_IMAGES.length] ?? DEMO_DECK_IMAGE;
  // Unlike randomUUID, getRandomValues also works over HTTP on a LAN.
  const nonce = crypto.getRandomValues(new Uint32Array(2)).join('-');
  return { id: `demo-${n}-${nonce}`, label: `การ์ด ${n}`, src };
}

const DECK = 'demo-deck';
const HAND = 'demo-hand-zone';

const detectDrop: CollisionDetection = withHandSorting((args) =>
  pointerWithin(args).filter(
    ({ id }) => id === (args.active.id === DECK ? HAND : 'demo-play-zone'),
  ),
);

function HandTarget({ active }: { active: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: HAND });
  return (
    <div ref={setNodeRef} className="ph-demo-target" data-over={isOver} aria-live="polite">
      {active && <span>{isOver ? 'ปล่อยเพื่อจั่ว' : 'ลากมาที่มือ'}</span>}
    </div>
  );
}

function PlayDropBoard({
  dragging,
  tableCards,
  onClearTable,
  deckRef,
  deckRemaining,
  onDraw,
  lastPlay,
}: {
  dragging: boolean;
  tableCards: DemoCard[];
  onClearTable: () => void;
  deckRef: RefObject<HTMLSpanElement | null>;
  deckRemaining: number;
  onDraw: () => void;
  lastPlay: string | null;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: 'demo-play-zone' });
  const deck = useDraggable({ id: DECK, disabled: deckRemaining === 0 });

  return (
    <section className="ph-demo-table" aria-label="โต๊ะเล่น">
      <div
        ref={setNodeRef}
        className={[
          'ph-demo-table__board',
          dragging ? 'ph-demo-table__board--active' : '',
          isOver ? 'ph-demo-table__board--over' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <header className="ph-demo-table__header">
          <div>
            <p className="ph-demo-table__eyebrow">ตาของคุณ</p>
            <p className="ph-demo-table__label">
              {isOver
                ? 'ปล่อยเพื่อเล่นการ์ด'
                : dragging
                  ? 'ลากซ้ายขวาเพื่อจัดมือ'
                  : 'เลือกการ์ดจากมือ'}
            </p>
          </div>
          <p className="ph-demo-table__count">บนโต๊ะ {tableCards.length} ใบ</p>
        </header>

        <div className="ph-demo-table__stage">
          <button
            {...deck.attributes}
            {...deck.listeners}
            ref={deck.setNodeRef}
            type="button"
            className="ph-demo-deck"
            onClick={onDraw}
            disabled={deckRemaining === 0}
            aria-label={
              deckRemaining === 0 ? 'กองจั่วหมดแล้ว' : `จั่วการ์ด เหลือ ${deckRemaining} ใบ`
            }
          >
            <span ref={deckRef} className="ph-demo-deck__stack" aria-hidden="true">
              <img draggable={false} src={DEMO_DECK_IMAGE} alt="" />
            </span>
            <span className="ph-demo-deck__label">
              {deckRemaining === 0 ? 'กองหมดแล้ว' : 'จั่วการ์ด'}
            </span>
            <span className="ph-demo-deck__count">{deckRemaining} ใบ</span>
          </button>

          <div className="ph-demo-table__played" aria-label="การ์ดบนโต๊ะ" aria-live="polite">
            {tableCards.length === 0 ? (
              <p className="ph-demo-table__played-empty">
                {dragging ? 'วางการ์ดที่นี่' : 'ลากการ์ดจากมือมาวางที่นี่'}
              </p>
            ) : (
              tableCards.map((card) => (
                <figure key={card.id} className="ph-demo-played-card">
                  <img src={card.src} alt={card.label} />
                  <figcaption className="ph-demo-played-card__cap">{card.label}</figcaption>
                </figure>
              ))
            )}
          </div>
        </div>

        <p className="ph-demo-table__hint">
          {dragging
            ? 'ปล่อยในมือเพื่อจัดเรียง · ปล่อยบนโต๊ะเพื่อเล่น'
            : lastPlay
              ? `เล่น ${lastPlay} แล้ว · จั่วเพิ่มหรือเลือกใบถัดไป`
              : 'แตะหรือลากเพื่อจั่ว · กดค้างแล้วลากซ้ายขวาเพื่อจัดมือ · ลากขึ้นโต๊ะเพื่อเล่น'}
        </p>
      </div>

      {tableCards.length > 0 ? (
        <Button type="button" size="sm" variant="secondary" onClick={onClearTable}>
          ล้างการ์ดบนโต๊ะ
        </Button>
      ) : null}
    </section>
  );
}

export function PlayerHandDemoPage() {
  const deckRef = useRef<HTMLSpanElement>(null);
  const [drawFromRect, setDrawFromRect] = useState<DOMRect | null>(null);
  const [cards, setCards] = useState<DemoCard[]>(() => [makeCard(), makeCard(), makeCard()]);
  const [tableCards, setTableCards] = useState<DemoCard[]>([]);
  const [deckRemaining, setDeckRemaining] = useState(24);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [dragMode, setDragMode] = useState<PlayerHandDragMode>('play');
  const [playDragId, setPlayDragId] = useState<string | null>(null);
  const [lastPlay, setLastPlay] = useState<string | null>(null);
  const cardIds = useMemo(() => cards.map((c) => c.id), [cards]);
  const newlyDrawnIds = useNewlyDrawnCardIds(cardIds);

  const playSensors = usePlayDragSensors();
  const isPlayDragging = playDragId !== null;
  useLockBodyScroll(isPlayDragging);

  const drawing = playDragId === DECK;
  const drawCard = useCallback(
    (origin: DOMRect | null = null) => {
      if (deckRemaining === 0) return;
      const card = makeCard();
      setDrawFromRect(origin);
      setDeckRemaining((prev) => Math.max(0, prev - 1));
      setCards((prev) => [...prev, card]);
    },
    [deckRemaining],
  );

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const onReorder = useCallback((orderedIds: string[]) => {
    setCards((prev) => {
      const map = new Map(prev.map((c) => [c.id, c]));
      return orderedIds.map((id) => map.get(id)).filter((c): c is DemoCard => c != null);
    });
  }, []);

  const onPlayDragEnd = useCallback(
    (event: DragEndEvent) => {
      setPlayDragId(null);
      if (event.active.id === DECK) {
        if (event.over?.id === HAND) {
          const rect = event.active.rect.current.translated;
          drawCard(rect && new DOMRect(rect.left, rect.top, rect.width, rect.height));
        }
        return;
      }
      if (event.over?.id !== 'demo-play-zone' || !event.active.id.toString().startsWith('hand-')) {
        return;
      }
      const cardId = event.active.id.toString().replace(/^hand-/, '');
      const played = cards.find((c) => c.id === cardId);
      if (!played) return;

      setCards((prev) => prev.filter((c) => c.id !== cardId));
      setTableCards((t) => (t.some((c) => c.id === cardId) ? t : [...t, played]));
      setSelectedIds((prev) => prev.filter((id) => id !== cardId));
      setLastPlay(played.label);
    },
    [cards, drawCard],
  );

  const onPlayDragStart = useCallback((event: DragStartEvent) => {
    const id = event.active.id.toString();
    if (id === DECK) setPlayDragId(DECK);
    if (id.startsWith('hand-')) setPlayDragId(id.replace(/^hand-/, ''));
  }, []);

  const activeCard = playDragId ? cards.find((c) => c.id === playDragId) : null;

  const hand = (
    <PlayerHand
      cards={cards}
      getCardId={(c) => c.id}
      selectedIds={dragMode === 'play' ? [] : selectedIds}
      onSelectToggle={dragMode === 'play' ? undefined : toggleSelect}
      dragMode={dragMode}
      onReorder={dragMode === 'none' ? undefined : onReorder}
      draggableIdPrefix="hand"
      drawAnimation={{ newlyDrawnIds, drawFromRef: deckRef, drawFromRect }}
      getPreview={(c) => ({ src: c.src, alt: c.label, caption: c.label })}
      renderCard={({ card }) => <img draggable={false} src={card.src} alt={card.label} />}
    />
  );

  return (
    <div
      className="page app-night-page container flex flex-col gap-4"
      style={{
        paddingBottom:
          (dragMode === 'play' ? PLAYER_HAND_DOCK_PEEK_RESERVE_PX : PLAYER_HAND_DOCK_RESERVE_PX) +
          24,
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 style={{ margin: 0 }}>Player Hand Demo</h1>
          <p style={{ margin: '6px 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Tabletopia-style hand — โหมด play ทดสอบ mobile drag ได้ที่{' '}
            <code style={{ fontSize: '0.85em' }}>/dev/player-hand</code> (dev only)
          </p>
        </div>
        <Link to="/" className="btn btn-secondary">
          กลับหน้าแรก
        </Link>
      </div>

      <div className="card flex flex-wrap gap-2 items-center">
        <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>โหมด:</span>
        {(['none', 'reorder', 'play'] as const).map((mode) => (
          <Button
            key={mode}
            type="button"
            size="sm"
            variant={dragMode === mode ? 'primary' : 'secondary'}
            onClick={() => setDragMode(mode)}
          >
            {mode}
          </Button>
        ))}
        <Button type="button" size="sm" variant="secondary" onClick={() => setCards([])}>
          ล้างมือ
        </Button>
        <Button type="button" size="sm" variant="secondary" onClick={() => setCards([makeCard()])}>
          มือ 1 ใบ
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() => setCards(Array.from({ length: 8 }, () => makeCard()))}
        >
          มือ 8 ใบ
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() => setCards(Array.from({ length: 15 }, () => makeCard()))}
        >
          มือ 15 ใบ
        </Button>
      </div>

      {dragMode === 'play' ? (
        <DndContext
          sensors={playSensors}
          collisionDetection={detectDrop}
          autoScroll={
            drawing
              ? false
              : {
                  canScroll: (node) => node.classList.contains('player-hand-fan-scroll'),
                  threshold: { x: 0.12, y: 0 },
                }
          }
          onDragCancel={() => setPlayDragId(null)}
          onDragStart={onPlayDragStart}
          onDragEnd={onPlayDragEnd}
        >
          <div
            className={['ph-demo-layout--play', isPlayDragging ? 'ph-demo-layout--dragging' : '']
              .filter(Boolean)
              .join(' ')}
          >
            <PlayDropBoard
              dragging={isPlayDragging && !drawing}
              tableCards={tableCards}
              onClearTable={() => setTableCards([])}
              deckRef={deckRef}
              deckRemaining={deckRemaining}
              onDraw={() => drawCard()}
              lastPlay={lastPlay}
            />
            {hand}
            <HandTarget active={drawing} />
          </div>
          <DragOverlay dropAnimation={null}>
            {drawing ? (
              <img src={DEMO_DECK_IMAGE} alt="" className="ph-demo-draw-overlay" />
            ) : activeCard ? (
              <img src={activeCard.src} alt="" className="player-hand-drag-overlay" />
            ) : null}
          </DragOverlay>
        </DndContext>
      ) : (
        <>
          <div
            className="card"
            style={{
              minHeight: 100,
              color: 'var(--text-muted)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            พื้นที่เกม (โหมด {dragMode})
            {dragMode === 'reorder'
              ? ' — ลากการ์ดบนมือซ้าย-ขวาเพื่อเรียงลำดับ'
              : ' — สลับเป็น play เพื่อทดสอบโซน drop'}
          </div>
          {hand}
        </>
      )}
    </div>
  );
}
