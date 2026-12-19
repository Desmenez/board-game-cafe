import { getSwdCard, type SwdPlayerView } from 'shared';
import { Button, Dialog, DialogDescription, DialogTitle } from '../../../components/ui';
import { cn } from '../../../utils/cn';
import { swdWonderMetaLine } from '../labels';
import { SwdCardFace } from './SwdCardFace';
import { SwdResourceChips } from './SwdResourceChips';
import { SwdProgressFace } from './SwdProgressFace';
import { SwdProgressTooltip } from './SwdProgressTooltip';
import { SwdWonderFace } from './SwdWonderFace';

export function WonderDraftModal({
  view,
  onPick,
}: {
  view: SwdPlayerView;
  onPick: (wonderId: string) => void;
}) {
  if (view.phase !== 'wonder_draft') return null;
  const pickNumber = view.draftPickIndex + 1;
  const round = view.draftPickIndex < 4 ? 1 : 2;
  return (
    <Dialog
      open
      dismissible={false}
      onOpenChange={() => undefined}
      overlayClassName="room-night-dialog-overlay"
      contentClassName="room-night-dialog swd-wonder-draft-dialog"
    >
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <div className="min-w-0">
          <DialogTitle>เลือก Wonder</DialogTitle>
          <DialogDescription>
            {view.canAct
              ? `แตะการ์ดเพื่อเลือก 1 จาก ${view.draftOffer.length} ชิ้น`
              : 'รอคู่แข่งเลือก...'}
          </DialogDescription>
        </div>
        <p className="text-sm tabular-nums text-ink-2">
          รอบ {round} · ตาที่ {pickNumber}/8
        </p>
      </div>
      <ol
        className="mt-2.5 flex gap-1"
        aria-label={`ความคืบหน้าการเลือก Wonder ตาที่ ${pickNumber} จาก 8`}
      >
        {Array.from({ length: 8 }, (_, i) => (
          <li
            key={i}
            className={cn(
              'h-1 flex-1 rounded-full',
              i < view.draftPickIndex
                ? 'bg-[var(--color-pear)]'
                : i === view.draftPickIndex
                  ? 'bg-[var(--color-pear)]/55'
                  : 'bg-white/10',
            )}
          />
        ))}
      </ol>
      <div className="mt-3 grid grid-cols-2 gap-3" data-swd-draft-offer>
        {view.draftOffer.map((w) => {
          const meta = swdWonderMetaLine(w);
          return (
            <div key={w.id} className="min-w-0" data-swd-draft={w.id}>
              <SwdWonderFace
                wonder={w}
                size="lg"
                className="!w-full rounded-lg"
                dimmed={!view.canAct}
                imageWidth={360}
                onClick={view.canAct ? () => onPick(w.id) : undefined}
              />
              <div className="mt-1.5 space-y-1 px-0.5">
                {meta ? <p className="text-xs text-ink-2">{meta}</p> : null}
                <SwdResourceChips resources={w.resourceCost} />
              </div>
            </div>
          );
        })}
      </div>
    </Dialog>
  );
}

export function ProgressPickModal({
  view,
  onPick,
}: {
  view: SwdPlayerView;
  onPick: (tokenId: string) => void;
}) {
  const open =
    (view.phase === 'choose_progress' || view.phase === 'choose_progress_library') && view.canAct;
  if (!open) return null;
  const options =
    view.phase === 'choose_progress_library' ? view.libraryOptions : view.boardProgress;
  return (
    <Dialog
      open
      dismissible={false}
      onOpenChange={() => undefined}
      overlayClassName="room-night-dialog-overlay"
      contentClassName="room-night-dialog max-w-md"
    >
      <DialogTitle>
        {view.phase === 'choose_progress_library' ? 'Great Library' : 'เลือก Progress Token'}
      </DialogTitle>
      <div className="mt-3 flex flex-wrap gap-3">
        {options.map((t) => (
          <div key={t.id} className="flex flex-col items-center gap-1">
            <SwdProgressTooltip token={t}>
              <SwdProgressFace token={t} onClick={() => onPick(t.id)} />
            </SwdProgressTooltip>
            <span className="max-w-[4.5rem] text-center text-[0.65rem] text-ink-2">{t.name}</span>
          </div>
        ))}
      </div>
    </Dialog>
  );
}

export function DiscardBuildModal({
  view,
  onPick,
}: {
  view: SwdPlayerView;
  onPick: (cardId: string) => void;
}) {
  if (view.phase !== 'choose_discard_build' || !view.canAct) return null;
  return (
    <Dialog
      open
      dismissible={false}
      onOpenChange={() => undefined}
      overlayClassName="room-night-dialog-overlay"
      contentClassName="room-night-dialog max-w-lg"
    >
      <DialogTitle>Mausoleum — สร้างฟรีจากกองทิ้ง</DialogTitle>
      <div className="mt-3 flex flex-wrap gap-2" data-swd-discard-pile>
        {view.discard.map((card) => (
          <span key={card.id} data-swd-discard={card.id}>
            <SwdCardFace card={card} onClick={() => onPick(card.id)} />
          </span>
        ))}
      </div>
    </Dialog>
  );
}

export function DestroyCardModal({
  view,
  onPick,
}: {
  view: SwdPlayerView;
  onPick: (cardId: string) => void;
}) {
  if (view.phase !== 'destroy_card' || !view.canAct || !view.pendingDestroy) return null;
  const opponent = view.players.find((p) => p.id !== view.myPlayerId);
  const targets = (opponent?.buildings ?? [])
    .map((id) => getSwdCard(id))
    .filter((c) => c.color === view.pendingDestroy!.color);
  return (
    <Dialog
      open
      dismissible={false}
      onOpenChange={() => undefined}
      overlayClassName="room-night-dialog-overlay"
      contentClassName="room-night-dialog max-w-lg"
    >
      <DialogTitle>ทำลายการ์ดคู่แข่ง ({view.pendingDestroy.color})</DialogTitle>
      <div className="mt-3 flex flex-wrap gap-2">
        {targets.map((card) => (
          <SwdCardFace key={card.id} card={card} onClick={() => onPick(card.id)} />
        ))}
      </div>
    </Dialog>
  );
}

export function AgeStarterModal({
  view,
  onPick,
}: {
  view: SwdPlayerView;
  onPick: (starterId: string) => void;
}) {
  if (view.phase !== 'choose_age_starter' || !view.canAct) return null;
  return (
    <Dialog
      open
      dismissible={false}
      onOpenChange={() => undefined}
      overlayClassName="room-night-dialog-overlay"
      contentClassName="room-night-dialog max-w-sm"
    >
      <DialogTitle>ใครเริ่มยุคถัดไป?</DialogTitle>
      <div className="mt-3 flex flex-col gap-2">
        {view.players.map((p) => (
          <Button key={p.id} type="button" onClick={() => onPick(p.id)}>
            {p.name}
            {p.id === view.myPlayerId ? ' (คุณ)' : ''}
          </Button>
        ))}
      </div>
    </Dialog>
  );
}
