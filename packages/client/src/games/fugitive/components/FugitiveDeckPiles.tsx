import { useDraggable } from '@dnd-kit/core';
import type { FugitiveDrawPile, FugitivePlayerView } from 'shared';
import { flyAnchor } from '../../../components/game-kit';
import { fugitivePileAnchor } from '../lib/fugitiveAnchors';
import { pileDragId } from '../lib/fugitiveDraw';
import { FugitiveCardFace } from './FugitiveCardFace';

type Props = {
  counts: FugitivePlayerView['deckCounts'];
  canDraw: boolean;
  drawsRequired: number;
  onDraw: (pile: FugitiveDrawPile, origin: DOMRect) => void;
};

const PILES: { id: FugitiveDrawPile; label: string }[] = [
  { id: 'pile1', label: '4–14' },
  { id: 'pile2', label: '15–28' },
  { id: 'pile3', label: '29–41' },
];

function Pile({
  pile,
  label,
  count,
  canDraw,
  onDraw,
}: {
  pile: FugitiveDrawPile;
  label: string;
  count: number;
  canDraw: boolean;
  onDraw: Props['onDraw'];
}) {
  const open = canDraw && count > 0;
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: pileDragId(pile),
    disabled: !open,
  });

  return (
    <li className="fug-pile" data-open={open || undefined} data-empty={count === 0 || undefined}>
      <button
        type="button"
        ref={setNodeRef}
        className="fug-pile__stack"
        data-dragging={isDragging || undefined}
        disabled={!open}
        {...(open ? listeners : {})}
        {...(open ? attributes : {})}
        aria-label={
          open ? `จั่วจากกอง ${label} (เหลือ ${count} ใบ)` : `กอง ${label} เหลือ ${count} ใบ`
        }
        onClick={(event) => {
          if (open) onDraw(pile, event.currentTarget.getBoundingClientRect());
        }}
        {...flyAnchor(fugitivePileAnchor(pile))}
      >
        {count > 0 ? <FugitiveCardFace faceDown /> : null}
        <span className="fug-pile__count">{count}</span>
      </button>
      <span className="fug-pile__label">{label}</span>
    </li>
  );
}

/** The three draw piles, split by number range. Tap one, or drag it to the hand. */
export function FugitiveDeckPiles({ counts, canDraw, drawsRequired, onDraw }: Props) {
  return (
    <section className="fug-panel fug-decks" data-open={canDraw || undefined} aria-label="กองจั่ว">
      <header className="fug-panel__head">
        <h2 className="fug-panel__title">กองจั่ว</h2>
        {canDraw ? <span className="fug-decks__need">จั่วอีก {drawsRequired} ใบ</span> : null}
      </header>
      <ul className="fug-decks__piles">
        {PILES.map((pile) => (
          <Pile
            key={pile.id}
            pile={pile.id}
            label={pile.label}
            count={counts[pile.id]}
            canDraw={canDraw}
            onDraw={onDraw}
          />
        ))}
      </ul>
    </section>
  );
}
