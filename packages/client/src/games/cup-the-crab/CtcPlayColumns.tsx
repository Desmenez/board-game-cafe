import { useDroppable } from '@dnd-kit/core';
import type { CupTheCrabCard, CupTheCrabPlayerView } from 'shared';
import { cn } from '../../utils/cn';
import { cupTheCrabCardImage } from './cardMeta';
import {
  buildPlayColumns,
  partitionStackCards,
  stackCupPoints,
  stackHasBottle,
  type PlayColumnSlot,
} from './playTargets';

function StackCardFace({ card }: { card: CupTheCrabCard }) {
  return <img src={cupTheCrabCardImage(card)} alt="" className="ctc-card-img" draggable={false} />;
}

function PlayColumn({
  slot,
  index,
  canDrop,
  isDragging,
  onPick,
}: {
  slot: PlayColumnSlot;
  index: number;
  canDrop: boolean;
  isDragging: boolean;
  /** Set while a tapped hand card may go here. */
  onPick?: () => void;
}) {
  const dropId = slot.type === 'stack' ? `ctc-stack-${slot.stack.id}` : slot.dropId;
  const { setNodeRef, isOver } = useDroppable({ id: dropId, disabled: !canDrop });

  const isStack = slot.type === 'stack';
  const cupPoints = isStack ? stackCupPoints(slot.stack) : 0;
  const bottled = isStack ? stackHasBottle(slot.stack) : false;
  const layout = isStack ? partitionStackCards(slot.stack.cards) : null;
  const label = isStack
    ? `กอง ${index + 1} ${cupPoints} แต้ม${bottled ? ' (มีขวด)' : ''}`
    : `ช่องเปิดกองใหม่ ${index + 1}`;

  const body = (
    <>
      <span className="ctc-column__head">
        <span className="ctc-column__label">{isStack ? `กอง ${index + 1}` : 'กองใหม่'}</span>
        {isStack ? (
          <span className="ctc-column__score" data-bottled={bottled}>
            {cupPoints}
            <small>แต้ม</small>
            {bottled ? <em>ขวด</em> : null}
          </span>
        ) : null}
      </span>
      {layout ? (
        <span className="ctc-column__pile">
          {layout.cups.length > 0 ? (
            <span className="ctc-column__cups">
              {layout.cups.map((c, i) => (
                <span key={c.id} className="ctc-column__card" style={{ zIndex: i + 1 }}>
                  <StackCardFace card={c} />
                </span>
              ))}
            </span>
          ) : null}
          {layout.specials.length > 0 ? (
            <span className="ctc-column__specials">
              {layout.specials.map((c, i) => (
                <span key={c.id} className="ctc-column__card" style={{ zIndex: i + 1 }}>
                  <StackCardFace card={c} />
                </span>
              ))}
            </span>
          ) : null}
        </span>
      ) : (
        <span className="ctc-column__empty">{onPick ? 'วางที่นี่' : 'ว่าง'}</span>
      )}
    </>
  );

  const className = cn(
    'ctc-column',
    !isStack && 'ctc-column--empty',
    canDrop && 'ctc-column--legal',
    isDragging && canDrop && isOver && 'ctc-column--over',
    isDragging && !canDrop && 'ctc-column--blocked',
  );

  return onPick ? (
    <button
      ref={setNodeRef}
      type="button"
      className={className}
      aria-label={`ลงการ์ดที่ ${label}`}
      onClick={onPick}
    >
      {body}
    </button>
  ) : (
    <div ref={setNodeRef} className={className} role="group" aria-label={label}>
      {body}
    </div>
  );
}

type Props = {
  gameState: CupTheCrabPlayerView;
  /** Droppable ids the held (dragged or tapped) card may go to. */
  legalDropIds: Set<string>;
  isDragging: boolean;
  /** Tap-to-play: called with the droppable id of a legal column. */
  onPick?: (dropId: string) => void;
};

export function CtcPlayColumns({ gameState, legalDropIds, isDragging, onPick }: Props) {
  const columns = buildPlayColumns(gameState);

  return (
    <div
      className="ctc-columns"
      role="group"
      aria-label={`กองบนโต๊ะ ${gameState.stacks.length}/${gameState.maxStacks}`}
    >
      {columns.map((slot, index) => {
        const dropId = slot.type === 'stack' ? `ctc-stack-${slot.stack.id}` : slot.dropId;
        const canDrop = legalDropIds.has(dropId);
        return (
          <PlayColumn
            key={dropId}
            slot={slot}
            index={index}
            canDrop={canDrop}
            isDragging={isDragging}
            onPick={onPick && canDrop && !isDragging ? () => onPick(dropId) : undefined}
          />
        );
      })}
    </div>
  );
}
