import { useDroppable } from '@dnd-kit/core';
import type { ReactNode } from 'react';
import {
  canAppendToColumn,
  mostFrequentColorCount,
  previewColumnLock,
  scoreUpOrDownColumn,
  UP_OR_DOWN_MAX_COLUMNS,
  type UpOrDownColumn,
} from 'shared';
import { flyAnchor } from '../../../components/game-kit';
import { Button } from '../../../components/ui';
import { cn } from '../../../utils/cn';
import { directionLabelTh, UP_OR_DOWN_CARD_BACK } from '../art';
import { uodAnchor } from '../labels';
import { UOD_PLACE_NEW_DROP_ID, uodPlaceColDropId } from '../placeDropIds';
import { UpOrDownCardFace } from './UpOrDownCardFace';

type Props = {
  columns: UpOrDownColumn[];
  discardCount: number;
  pendingCard: number | null;
  legalColumnIndices: number[];
  canStartNew: boolean;
  mustDiscard: boolean;
  interactive: boolean;
  dndEnabled?: boolean;
  onPlace: (columnIndex: number) => void;
  onStart: () => void;
  onDiscardColumn: (columnIndex: number) => void;
  compact?: boolean;
};

function ColumnDrop({
  id,
  enabled,
  className,
  children,
  onClick,
}: {
  id: string;
  enabled: boolean;
  className: string;
  children: ReactNode;
  onClick?: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id, disabled: !enabled });
  return (
    <div
      ref={setNodeRef}
      className={cn(className, enabled && isOver && 'uod-column--over')}
      role={enabled ? 'button' : undefined}
      tabIndex={enabled ? 0 : undefined}
      onClick={onClick}
      onKeyDown={(e) => {
        if (enabled && onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
    >
      {children}
    </div>
  );
}

export function UpOrDownColumns({
  columns,
  discardCount,
  pendingCard,
  legalColumnIndices,
  canStartNew,
  mustDiscard,
  interactive,
  dndEnabled = false,
  onPlace,
  onStart,
  onDiscardColumn,
  compact,
}: Props) {
  const legal = new Set(legalColumnIndices);
  const emptySlots = compact ? 0 : Math.max(0, UP_OR_DOWN_MAX_COLUMNS - columns.length);
  const canOpenEmpty = interactive && canStartNew && pendingCard != null && !mustDiscard;

  return (
    <div>
      <div className="uod-columns">
        {columns.map((col, i) => {
          const isLegal = interactive && legal.has(i);
          const preview =
            interactive && pendingCard != null ? previewColumnLock(col, pendingCard) : null;
          const blocked =
            interactive && pendingCard != null && !isLegal
              ? canAppendToColumn(col, pendingCard)
              : null;
          const score = scoreUpOrDownColumn(col);
          const topColor = mostFrequentColorCount(col.cards);
          const fanH = `calc(var(--uod-card-h) + ${Math.max(col.cards.length - 1, 0)} * var(--uod-stack, 1.6rem))`;
          const stackUp = col.direction === 'ascending';
          const lastCard = col.cards.length - 1;
          const body = (
            <>
              <div className="uod-column-dir" data-dir={col.direction ?? undefined}>
                {directionLabelTh(col.direction)}
              </div>
              {preview && col.cards.length === 1 && isLegal ? (
                <div className="uod-column-lock">จะล็อก {directionLabelTh(preview)}</div>
              ) : null}
              <div
                className={cn('uod-column-fan mt-1', stackUp && 'uod-column-fan--up')}
                style={{ height: fanH }}
              >
                {col.cards.map((n, ci) => (
                  <div
                    key={`${n}-${ci}`}
                    className="uod-column-fan__card"
                    {...flyAnchor(uodAnchor.column(n))}
                    style={{
                      top: `calc(${stackUp ? lastCard - ci : ci} * var(--uod-stack))`,
                      zIndex: ci + 1,
                    }}
                  >
                    <UpOrDownCardFace n={n} />
                  </div>
                ))}
              </div>
              <div className="uod-column-seq">{col.cards.join(' → ')}</div>
              <div className="uod-column-meta">
                {col.cards.length} × สี {topColor} = {score}
              </div>
              {isLegal ? <div className="uod-column-drop-hint">วางที่นี่</div> : null}
              {blocked && !blocked.ok ? (
                <div className="uod-column-drop-hint uod-column-drop-hint--blocked">
                  {blocked.reason}
                </div>
              ) : null}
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
            </>
          );

          const className = cn(
            'uod-column',
            compact && 'uod-opp-col',
            isLegal && 'uod-column--legal',
            interactive && pendingCard != null && !isLegal && !mustDiscard && 'uod-column--muted',
          );

          if (dndEnabled) {
            return (
              <ColumnDrop
                key={i}
                id={uodPlaceColDropId(i)}
                enabled={isLegal}
                className={className}
                onClick={() => {
                  if (isLegal) onPlace(i);
                }}
              >
                {body}
              </ColumnDrop>
            );
          }

          return (
            <div
              key={i}
              className={className}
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
              {body}
            </div>
          );
        })}

        {Array.from({ length: emptySlots }, (_, i) => {
          const slot = columns.length + i;
          const emptyBody = (
            <>
              <div className="uod-column-dir">คอลัมน์ {slot + 1}</div>
              <div className="uod-column-empty-slot">{canOpenEmpty ? 'วางที่นี่' : 'ว่าง'}</div>
              <div className="uod-column-meta">
                {canOpenEmpty ? 'เริ่มคอลัมน์ด้วยใบนี้' : 'ยังไม่มีไพ่'}
              </div>
            </>
          );
          const emptyClass = cn(
            'uod-column uod-column--empty',
            canOpenEmpty && 'uod-column--legal',
            interactive && pendingCard != null && !canOpenEmpty && 'uod-column--muted',
          );

          if (dndEnabled) {
            return (
              <ColumnDrop
                key={`empty-${slot}`}
                id={i === 0 ? UOD_PLACE_NEW_DROP_ID : `${UOD_PLACE_NEW_DROP_ID}-${slot}`}
                enabled={canOpenEmpty}
                className={emptyClass}
                onClick={() => {
                  if (canOpenEmpty) onStart();
                }}
              >
                {emptyBody}
              </ColumnDrop>
            );
          }

          return (
            <button
              key={`empty-${slot}`}
              type="button"
              className={emptyClass}
              disabled={!canOpenEmpty}
              onClick={() => {
                if (canOpenEmpty) onStart();
              }}
            >
              {emptyBody}
            </button>
          );
        })}
      </div>
      {!compact ? (
        <div className="uod-tableau-foot">
          <div className="uod-discard">
            <UpOrDownCardFace n={1} back backSrc={UP_OR_DOWN_CARD_BACK} />
            <span>กองทิ้ง {discardCount} ใบ</span>
          </div>
        </div>
      ) : null}
      {mustDiscard ? (
        <p className="uod-must-discard">ต้องทิ้งคอลัมน์ก่อน จึงจะวางใบนี้ได้</p>
      ) : null}
    </div>
  );
}
