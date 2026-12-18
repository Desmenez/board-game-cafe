import {
  mostFrequentColorCount,
  previewColumnLock,
  scoreUpOrDownColumn,
  type UpOrDownColumn,
} from 'shared';
import { Button } from '../../../components/ui';
import { cn } from '../../../utils/cn';
import { directionLabelTh } from '../art';
import { UpOrDownCardFace } from './UpOrDownCardFace';

type Props = {
  columns: UpOrDownColumn[];
  discardCount: number;
  pendingCard: number | null;
  legalColumnIndices: number[];
  canStartNew: boolean;
  mustDiscard: boolean;
  interactive: boolean;
  onPlace: (columnIndex: number) => void;
  onStart: () => void;
  onDiscardColumn: (columnIndex: number) => void;
  compact?: boolean;
};

const STACK = 1.15; // rem overlap

export function UpOrDownColumns({
  columns,
  discardCount,
  pendingCard,
  legalColumnIndices,
  canStartNew,
  mustDiscard,
  interactive,
  onPlace,
  onStart,
  onDiscardColumn,
  compact,
}: Props) {
  const legal = new Set(legalColumnIndices);
  const cardW = compact ? '2.2rem' : undefined;

  return (
    <div>
      <div
        className="uod-columns"
        style={cardW ? { ['--uod-card-w' as string]: cardW } : undefined}
      >
        {columns.map((col, i) => {
          const isLegal = interactive && legal.has(i);
          const preview =
            interactive && pendingCard != null ? previewColumnLock(col, pendingCard) : null;
          const score = scoreUpOrDownColumn(col);
          const topColor = mostFrequentColorCount(col.cards);
          const fanH = Math.max(col.cards.length - 1, 0) * STACK + (compact ? 3.2 : 4.8);

          return (
            <div
              key={i}
              className={cn(
                'uod-column',
                compact && 'uod-opp-col',
                isLegal && 'uod-column--legal',
                interactive &&
                  pendingCard != null &&
                  !isLegal &&
                  !mustDiscard &&
                  'uod-column--muted',
              )}
              role={isLegal ? 'button' : undefined}
              tabIndex={isLegal ? 0 : undefined}
              onClick={() => {
                if (isLegal) onPlace(i);
              }}
              onKeyDown={(e) => {
                if (isLegal && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  onPlace(i);
                }
              }}
            >
              <div className="text-xs font-medium">{directionLabelTh(col.direction)}</div>
              {preview && col.cards.length === 1 && isLegal ? (
                <div className="text-[0.65rem] text-[var(--text-muted)]">
                  จะล็อก {directionLabelTh(preview)}
                </div>
              ) : null}
              <div className="uod-column-fan mt-1" style={{ height: `${fanH}rem` }}>
                {col.cards.map((n, ci) => (
                  <div key={`${n}-${ci}`} style={{ top: `${ci * STACK}rem` }}>
                    <UpOrDownCardFace n={n} />
                  </div>
                ))}
              </div>
              <div className="uod-column-meta">
                {col.cards.length} × สี {topColor} = {score}
              </div>
              {interactive && pendingCard != null ? (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  className="mt-1 w-full text-[0.7rem]"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDiscardColumn(i);
                  }}
                >
                  ทิ้งคอลัมน์
                </Button>
              ) : null}
            </div>
          );
        })}

        {interactive && canStartNew && pendingCard != null ? (
          <button
            type="button"
            className={cn('uod-column uod-column--legal min-h-[6rem]')}
            onClick={onStart}
          >
            <div className="text-xs font-medium">คอลัมน์ใหม่</div>
            <div className="mt-2 flex justify-center">
              <UpOrDownCardFace n={pendingCard} />
            </div>
            <div className="uod-column-meta">เริ่มคอลัมน์ด้วยใบนี้</div>
          </button>
        ) : null}
      </div>
      <p className="mt-2 text-xs text-[var(--text-muted)]">กองทิ้ง +{discardCount}</p>
      {mustDiscard ? (
        <p className="mt-1 text-sm font-medium text-[var(--accent,#e4ac23)]">
          ต้องทิ้งคอลัมน์ก่อน จึงจะวางใบนี้ได้
        </p>
      ) : null}
    </div>
  );
}
