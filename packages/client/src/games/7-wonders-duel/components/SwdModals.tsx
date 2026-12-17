import { getSwdCard, type SwdPlayerView } from 'shared';
import { Button, Dialog, DialogDescription, DialogTitle } from '../../../components/ui';
import { swdWonderMetaLine } from '../labels';
import { SwdArtPreview } from './SwdArtPreview';
import { SwdCardFace } from './SwdCardFace';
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
  return (
    <Dialog
      open
      dismissible={false}
      onOpenChange={() => undefined}
      overlayClassName="room-night-dialog-overlay"
      contentClassName="room-night-dialog max-w-lg"
    >
      <DialogTitle>เลือก Wonder</DialogTitle>
      <DialogDescription>
        {view.canAct ? 'เลือก 1 ชิ้น' : 'รอคู่แข่งเลือก...'} · pick {view.draftPickIndex + 1}/8
      </DialogDescription>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {view.draftOffer.map((w) => {
          const meta = swdWonderMetaLine(w);
          return (
            <div key={w.id} className="min-w-0">
              <SwdArtPreview
                preview={<SwdWonderFace wonder={w} size="preview" className="!w-full" />}
                caption={meta || w.name}
              >
                <SwdWonderFace
                  wonder={w}
                  size="md"
                  className="!w-full"
                  dimmed={!view.canAct}
                  imageWidth={200}
                  onClick={view.canAct ? () => onPick(w.id) : undefined}
                />
              </SwdArtPreview>
              {meta ? <p className="mt-1 text-[0.65rem] text-ink-2">{meta}</p> : null}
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
      <div className="mt-3 flex flex-wrap gap-2">
        {view.discard.map((card) => (
          <SwdCardFace key={card.id} card={card} onClick={() => onPick(card.id)} />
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
