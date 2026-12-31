import { splAnchor } from '../splendorFlights';
import { useMemo } from 'react';
import type { SplendorGem, SplendorGems, SplendorPlayerRowView } from 'shared';
import { SPLENDOR_PLAYER_DRAG_PREFIX } from '../splendorDragUtils';
import {
  GEM_SHORT,
  buildReserveDockSlots,
  reservedCount,
  sumGems,
  totalHeld,
} from '../splendorUtils';
import { SplendorCardFace } from './SplendorCardFace';
import { SplendorChip } from './SplendorChip';
import { SplendorDraggableChip } from './SplendorDraggableChip';
import { SplendorNobleTile } from './SplendorNobleTile';
import { SplendorPlayerDropZone } from './SplendorPlayerDropZone';
import { SplendorTableau } from './SplendorTableau';

type Props = {
  me: SplendorPlayerRowView;
  canActPlaying: boolean;
  canActReturn: boolean;
  returnDraft: SplendorGems & { gold: number };
  excess: number;
  /** The reserved card whose dialog is open. */
  selectedReservedId: string | null;
  onSelectReturn: (kind: SplendorGem | 'gold') => void;
  onSelectReserved: (cardId: string) => void;
};

/**
 * The viewer's own area: prestige, tableau (bonuses and tokens), reserved cards
 * and nobles, all visible at once. It is the drop target for gems dragged from
 * the bank; while returning tokens its chips can be tapped or dragged back.
 * A reserved card opens its dialog, like a card on the table.
 */
export function SplendorHandDock({
  me,
  canActPlaying,
  canActReturn,
  returnDraft,
  excess,
  selectedReservedId,
  onSelectReturn,
  onSelectReserved,
}: Props) {
  const heldCount = totalHeld(me.gems, me.gold);
  const returnSum = sumGems(returnDraft) + returnDraft.gold;
  const returnFull = returnSum >= excess;
  const filled = reservedCount(me.reservedSlots);
  const dockSlots = useMemo(() => buildReserveDockSlots(me.reservedSlots), [me.reservedSlots]);

  return (
    <SplendorPlayerDropZone active={canActPlaying}>
      <section
        className="spl-dock__inner"
        aria-label="ของคุณ"
        data-fly-anchor={splAnchor.hand(me.id)}
      >
        <div className="spl-dock__me">
          <p className="spl-dock__prestige" aria-label={`${me.prestige} แต้ม`}>
            {me.prestige}
            <span aria-hidden>แต้ม</span>
          </p>
          <p className="spl-dock__held" data-over={heldCount > 10}>
            {heldCount}/10 เม็ด
          </p>
        </div>

        <SplendorTableau
          player={me}
          size="lg"
          renderToken={(kind, count) => {
            const name = kind === 'gold' ? 'ทอง' : GEM_SHORT[kind];
            const remaining = canActReturn ? count - returnDraft[kind] : count;
            if (remaining <= 0) {
              return <SplendorChip kind={kind} size="fluid" className="spl-chip--none" />;
            }
            if (canActReturn) {
              return (
                <SplendorDraggableChip
                  dragId={`${SPLENDOR_PLAYER_DRAG_PREFIX}-${kind}-0`}
                  kind={kind}
                  size="fluid"
                  count={remaining}
                  disabled={returnFull}
                  label={`คืน${name} 1 เม็ด (มี ${remaining})`}
                  onClick={() => onSelectReturn(kind)}
                />
              );
            }
            return <SplendorChip kind={kind} size="fluid" count={remaining} />;
          }}
        />

        <div className="spl-dock__reserved" role="group" aria-label={`การ์ดจอง ${filled} จาก 3`}>
          <span className="spl-dock__label" aria-hidden>
            จอง {filled}/3
          </span>
          <div className="spl-dock__slots">
            {dockSlots.map((item) => {
              if (item.kind === 'empty') {
                return (
                  <div key={`empty-${item.slot}`} className="spl-dock__slot-empty" aria-hidden />
                );
              }
              const { card } = item;
              return (
                <SplendorCardFace
                  key={card.id}
                  card={card}
                  size="dock"
                  selected={selectedReservedId === card.id}
                  onClick={() => onSelectReserved(card.id)}
                />
              );
            })}
          </div>
        </div>

        {me.nobles.length > 0 ? (
          <div className="spl-dock__nobles" role="group" aria-label="โนเบิลของคุณ">
            {me.nobles.map((n) => (
              <SplendorNobleTile key={n.id} noble={n} />
            ))}
          </div>
        ) : null}
      </section>
    </SplendorPlayerDropZone>
  );
}
