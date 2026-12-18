import type { CSSProperties } from 'react';
import type { KingdominoKing, KingdominoLineSlot } from 'shared';
import { cn } from '../../../utils/cn';
import { kingdominoKingUrl, KINGDOMINO_STUBS } from '../art';
import { KINGDOMINO_COLOR_HEX, KINGDOMINO_COLOR_LABEL_TH } from '../labels';
import { KingdominoDomino } from './KingdominoDomino';

type Props = {
  title: string;
  line: KingdominoLineSlot[] | null;
  kings: KingdominoKing[];
  myId?: string;
  interactive?: boolean;
  activeKingId?: string | null;
  onPick?: (lineIndex: number) => void;
  discardedNumber?: number | null;
  /** Empty slots on this line were already placed, not still open to pick. */
  emptyMeansPlaced?: boolean;
  className?: string;
};

export function KingdominoDraftLine({
  title,
  line,
  kings,
  myId,
  interactive,
  activeKingId,
  onPick,
  discardedNumber,
  emptyMeansPlaced,
  className,
}: Props) {
  if (!line || line.length === 0) {
    return (
      <section className={cn('kd-draft card', className)} data-kd-draft>
        <h3 className="m-0 text-sm font-semibold">{title}</h3>
        <p className="m-0 text-xs text-[var(--text-muted)]">ยังไม่มีแถว</p>
      </section>
    );
  }

  return (
    <section className={cn('kd-draft card', className)} data-kd-draft>
      <h3 className="m-0 mb-2 text-sm font-semibold">{title}</h3>
      <div className="kd-draft__row">
        {line.map((slot, i) => {
          const king = slot.kingId ? kings.find((k) => k.id === slot.kingId) : null;
          const free = slot.kingId == null;
          const mine = Boolean(king && myId && king.playerId === myId);
          const canPick = Boolean(interactive && free && onPick);
          const isDiscarded = discardedNumber === slot.dominoNumber && free;
          const isPlaced = Boolean(emptyMeansPlaced && free && !isDiscarded);
          const reserveLabel = king
            ? mine
              ? 'คุณ'
              : KINGDOMINO_COLOR_LABEL_TH[king.color]
            : null;
          return (
            <button
              key={`${slot.dominoNumber}-${i}`}
              type="button"
              className={cn(
                'kd-draft__slot',
                canPick && 'kd-draft__slot--pickable',
                !free && 'kd-draft__slot--taken',
                mine && 'kd-draft__slot--mine',
                isDiscarded && 'kd-draft__slot--discarded',
                isPlaced && 'kd-draft__slot--placed',
                activeKingId && slot.kingId === activeKingId && 'kd-draft__slot--active',
              )}
              style={
                king
                  ? ({ '--kd-king': KINGDOMINO_COLOR_HEX[king.color] } as CSSProperties)
                  : undefined
              }
              disabled={!canPick}
              data-kd-line-slot=""
              data-domino={slot.dominoNumber}
              aria-label={
                isPlaced
                  ? `โดมิโน ${slot.dominoNumber} วางแล้ว`
                  : reserveLabel
                    ? `โดมิโน ${slot.dominoNumber} จองโดย${mine ? 'คุณ' : reserveLabel}`
                    : `โดมิโน ${slot.dominoNumber}`
              }
              onClick={() => canPick && onPick?.(i)}
            >
              <KingdominoDomino number={slot.dominoNumber} className="kd-draft__domino" />
              <span className="kd-draft__meta">
                <span className="kd-draft__num">#{slot.dominoNumber}</span>
                {reserveLabel ? <span className="kd-draft__reserve">{reserveLabel}</span> : null}
                {isPlaced ? <span className="kd-draft__placed">วางแล้ว</span> : null}
              </span>
              {king ? (
                <img
                  className="kd-draft__king"
                  src={kingdominoKingUrl(king.color)}
                  alt=""
                  draggable={false}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = KINGDOMINO_STUBS.king;
                  }}
                />
              ) : null}
              {isDiscarded ? <span className="kd-draft__discard-tag">ทิ้ง</span> : null}
            </button>
          );
        })}
      </div>
    </section>
  );
}
