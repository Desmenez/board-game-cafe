import type { KingdominoKing, KingdominoLineSlot } from 'shared';
import { cn } from '../../../utils/cn';
import { kingdominoKingUrl, KINGDOMINO_STUBS } from '../art';
import { KingdominoDomino } from './KingdominoDomino';

type Props = {
  title: string;
  line: KingdominoLineSlot[] | null;
  kings: KingdominoKing[];
  interactive?: boolean;
  activeKingId?: string | null;
  onPick?: (lineIndex: number) => void;
  discardedNumber?: number | null;
  className?: string;
};

export function KingdominoDraftLine({
  title,
  line,
  kings,
  interactive,
  activeKingId,
  onPick,
  discardedNumber,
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
          const canPick = Boolean(interactive && free && onPick);
          const isDiscarded = discardedNumber === slot.dominoNumber && free;
          return (
            <button
              key={`${slot.dominoNumber}-${i}`}
              type="button"
              className={cn(
                'kd-draft__slot',
                canPick && 'kd-draft__slot--pickable',
                !free && 'kd-draft__slot--taken',
                isDiscarded && 'kd-draft__slot--discarded',
                activeKingId && slot.kingId === activeKingId && 'kd-draft__slot--active',
              )}
              disabled={!canPick}
              data-kd-line-slot=""
              data-domino={slot.dominoNumber}
              onClick={() => canPick && onPick?.(i)}
            >
              <KingdominoDomino number={slot.dominoNumber} className="kd-draft__domino" />
              <span className="kd-draft__num">#{slot.dominoNumber}</span>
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
