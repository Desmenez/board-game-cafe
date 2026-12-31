import type { CSSProperties, ReactNode } from 'react';
import type { KingdominoKing, KingdominoLineSlot } from 'shared';
import { flyAnchor } from '../../../components/game-kit';
import { cn } from '../../../utils/cn';
import { kingdominoKingUrl, KINGDOMINO_STUBS } from '../art';
import { KINGDOMINO_COLOR_HEX, KINGDOMINO_COLOR_LABEL_TH, kdAnchor } from '../labels';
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
  /** Shown beside the title: the draw pile, a count. */
  aside?: ReactNode;
  /** Shown instead of the dominoes when there is no line. */
  emptyText?: string;
  className?: string;
};

/** One line of the market: four dominoes in play order, with the kings that claimed them. */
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
  aside,
  emptyText = 'ยังไม่มีแถว',
  className,
}: Props) {
  return (
    <section className={cn('kd-line', className)}>
      <header className="kd-line__head">
        <h3 className="kd-line__title">{title}</h3>
        {aside}
      </header>
      {!line || line.length === 0 ? (
        <p className="kd-line__empty">{emptyText}</p>
      ) : (
        <ol className="kd-line__slots">
          {line.map((slot, i) => {
            const king = slot.kingId ? kings.find((k) => k.id === slot.kingId) : null;
            const free = slot.kingId == null;
            const mine = Boolean(king && myId && king.playerId === myId);
            const canPick = Boolean(interactive && free && onPick);
            const isDiscarded = discardedNumber === slot.dominoNumber && free;
            const isPlaced = Boolean(emptyMeansPlaced && free && !isDiscarded);
            const owner = king
              ? mine
                ? 'คุณ'
                : `สี${KINGDOMINO_COLOR_LABEL_TH[king.color]}`
              : null;
            return (
              <li key={slot.dominoNumber}>
                <button
                  type="button"
                  className="kd-slot"
                  data-pickable={canPick || undefined}
                  data-mine={mine || undefined}
                  data-placed={isPlaced || undefined}
                  data-discarded={isDiscarded || undefined}
                  data-active={(activeKingId != null && slot.kingId === activeKingId) || undefined}
                  style={
                    king
                      ? ({ '--kd-king': KINGDOMINO_COLOR_HEX[king.color] } as CSSProperties)
                      : undefined
                  }
                  disabled={!canPick}
                  aria-label={
                    isPlaced
                      ? `โดมิโน ${slot.dominoNumber} วางแล้ว`
                      : isDiscarded
                        ? `โดมิโน ${slot.dominoNumber} ไม่มีใครเลือก`
                        : owner
                          ? `โดมิโน ${slot.dominoNumber} จองโดย${owner}`
                          : `โดมิโน ${slot.dominoNumber}${canPick ? ' — แตะเพื่อจอง' : ''}`
                  }
                  onClick={() => canPick && onPick?.(i)}
                  {...flyAnchor(kdAnchor.slot(slot.dominoNumber))}
                >
                  <KingdominoDomino number={slot.dominoNumber} className="kd-slot__domino" alt="" />
                  <span className="kd-slot__num" aria-hidden>
                    {slot.dominoNumber}
                  </span>
                  {king ? (
                    <img
                      className="kd-slot__king"
                      src={kingdominoKingUrl(king.color)}
                      alt=""
                      draggable={false}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = KINGDOMINO_STUBS.king;
                      }}
                      {...flyAnchor(kdAnchor.king(slot.dominoNumber))}
                    />
                  ) : null}
                  {mine ? <span className="kd-slot__tag kd-slot__tag--you">คุณ</span> : null}
                  {isDiscarded ? <span className="kd-slot__tag">ทิ้ง</span> : null}
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
