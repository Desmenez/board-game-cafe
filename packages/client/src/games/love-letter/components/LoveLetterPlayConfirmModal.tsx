import type { LoveLetterCard } from 'shared';
import { GameCardActionModal } from '../../../components/game-shell';
import { Button } from '../../../components/ui';
import { loveLetterCardImage, ROLE_EFFECT_HINT, roleLabel } from '../lib/cardMeta';

type Props = {
  card: LoveLetterCard | null;
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function LoveLetterPlayConfirmModal({ card, open, onCancel, onConfirm }: Props) {
  if (!card) return null;

  const label = roleLabel(card.role);
  const hint = ROLE_EFFECT_HINT[card.role];

  return (
    <GameCardActionModal
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
      titleId="ll-play-confirm-title"
      descriptionId="ll-play-confirm-desc"
      title={`เล่น ${label}`}
      description={hint}
      cardSrc={loveLetterCardImage(card)}
      cardAlt={label}
      cardAspectRatio="440 / 600"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onCancel}>
            ยกเลิก
          </Button>
          <Button
            type="button"
            variant={card.role === 'princess' ? 'danger' : 'primary'}
            onClick={onConfirm}
          >
            เล่นการ์ด
          </Button>
        </>
      }
    />
  );
}
