import type { ReactNode } from 'react';
import type { SplendorGem, SplendorGems } from 'shared';
import { ActionBar } from '../../../components/game-kit';
import { Button } from '../../../components/ui';
import { SPLENDOR_DRAFT_DRAG_PREFIX, buildReturnDraftItems } from '../splendorDragUtils';
import { GEM_SHORT, sumGems } from '../splendorUtils';
import { SplendorChip } from './SplendorChip';
import { SplendorDraggableChip } from './SplendorDraggableChip';

type Props = {
  canActPlaying: boolean;
  canActReturn: boolean;
  takeDraft: SplendorGem[];
  returnDraft: SplendorGems & { gold: number };
  excess: number;
  /** Shown when the viewer has nothing to confirm (usually the last event). */
  idleText: string;
  onConfirmTakeGems: () => void;
  onClearTakeDraft: () => void;
  onRemoveTakeDraft: (index: number) => void;
  onConfirmReturn: () => void;
  onClearReturnDraft: () => void;
  onUnselectReturn: (kind: SplendorGem | 'gold') => void;
};

/**
 * The one row of turn actions under the table: what is about to happen on the
 * left (pending gems or tokens to return) and the buttons that confirm it.
 */
export function SplendorTurnActions({
  canActPlaying,
  canActReturn,
  takeDraft,
  returnDraft,
  excess,
  idleText,
  onConfirmTakeGems,
  onClearTakeDraft,
  onRemoveTakeDraft,
  onConfirmReturn,
  onClearReturnDraft,
  onUnselectReturn,
}: Props) {
  let hint: ReactNode = idleText;
  let tray: ReactNode = null;
  let buttons: ReactNode = null;

  if (canActReturn) {
    const returnSum = sumGems(returnDraft) + returnDraft.gold;
    hint = returnSum === 0 ? 'แตะโทเคนของคุณ หรือลากไปธนาคาร' : null;
    tray = (
      <>
        <span
          className="spl-actions__progress"
          data-ready={returnSum === excess}
          aria-live="polite"
        >
          คืน {returnSum}/{excess}
        </span>
        {buildReturnDraftItems(returnDraft).map((item) => (
          <button
            type="button"
            key={item.id}
            className="spl-drag-chip"
            onClick={() => onUnselectReturn(item.kind)}
            aria-label={`ยกเลิกคืน${item.kind === 'gold' ? 'ทอง' : GEM_SHORT[item.kind]}`}
          >
            <SplendorChip kind={item.kind} size="sm" />
          </button>
        ))}
      </>
    );
    buttons = (
      <>
        <Button
          variant="secondary"
          size="lg"
          disabled={returnSum === 0}
          onClick={onClearReturnDraft}
        >
          ล้าง
        </Button>
        <Button size="lg" disabled={returnSum !== excess} onClick={onConfirmReturn}>
          ยืนยันคืน
        </Button>
      </>
    );
  } else if (canActPlaying && takeDraft.length > 0) {
    hint = null;
    tray = (
      <>
        <span className="spl-actions__label">จะหยิบ</span>
        {takeDraft.map((g, i) => (
          <SplendorDraggableChip
            key={`${g}-${i}`}
            dragId={`${SPLENDOR_DRAFT_DRAG_PREFIX}-${i}`}
            kind={g}
            size="sm"
            label={`เอา${GEM_SHORT[g]}ออก`}
            onClick={() => onRemoveTakeDraft(i)}
          />
        ))}
      </>
    );
    buttons = (
      <>
        <Button variant="secondary" size="lg" onClick={onClearTakeDraft}>
          ล้าง
        </Button>
        <Button size="lg" onClick={onConfirmTakeGems}>
          ยืนยัน {takeDraft.length} เม็ด
        </Button>
      </>
    );
  } else if (canActPlaying) {
    hint = 'แตะหรือลากอัญมณีจากธนาคาร · แตะการ์ดเพื่อซื้อหรือจอง';
  }

  return (
    <ActionBar
      className="spl-actions"
      hint={hint}
      tray={tray}
      inline
      steady
      ariaLabel="การกระทำในตานี้"
    >
      {buttons}
    </ActionBar>
  );
}
