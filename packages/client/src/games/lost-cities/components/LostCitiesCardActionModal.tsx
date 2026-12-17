import { canPlayOnExpedition, type LostCitiesCard } from 'shared';
import { GameCardActionModal } from '../../../components/game-shell';
import { Button } from '../../../components/ui';
import { LOST_CITIES_COLOUR_SHORT, lostCitiesCardAlt, lostCitiesCardImage } from '../art';

type Props = {
  card: LostCitiesCard | null;
  expedition: readonly LostCitiesCard[];
  open: boolean;
  onClose: () => void;
  onPlay: () => void;
  onDiscard: () => void;
};

export function LostCitiesCardActionModal({
  card,
  expedition,
  open,
  onClose,
  onPlay,
  onDiscard,
}: Props) {
  if (!card) return null;
  const playCheck = canPlayOnExpedition(expedition, card);
  const colourName = LOST_CITIES_COLOUR_SHORT[card.colour] ?? card.colour;

  return (
    <GameCardActionModal
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      titleId="lc-card-action-title"
      title="เลือกการกระทำ"
      description={`การ์ด${colourName}${card.kind === 'wager' ? ' · ลงทุน' : ` · ${card.value}`}`}
      cardSrc={lostCitiesCardImage(card)}
      cardAlt={lostCitiesCardAlt(card)}
      footer={
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={onClose}>
            ยกเลิก
          </Button>
          <Button type="button" variant="secondary" onClick={onDiscard}>
            ทิ้ง
          </Button>
          <Button
            type="button"
            disabled={!playCheck.ok}
            title={playCheck.ok ? undefined : playCheck.reason}
            onClick={onPlay}
          >
            เล่นลงเส้นทาง
          </Button>
        </div>
      }
    >
      {!playCheck.ok ? (
        <p className="m-0 text-sm text-[var(--color-error)]">เล่นไม่ได้: {playCheck.reason}</p>
      ) : (
        <p className="m-0 text-sm text-[var(--text-muted)]">
          วางลงเส้นทาง{colourName} หรือทิ้งลงกองกลางสีเดียวกัน
        </p>
      )}
    </GameCardActionModal>
  );
}
