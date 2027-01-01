import type { DixitCardSetId } from 'shared';
import { cn } from '../../utils/cn';
import { dixitCardAlt, dixitCardBackSrc, dixitCardFaceSrc } from './art';

type Props = {
  cardId: string | null;
  cardSets: readonly DixitCardSetId[];
  faceDown?: boolean;
  selected?: boolean;
  disabled?: boolean;
  slotNumber?: number;
  badge?: string;
  className?: string;
  onClick?: () => void;
  onZoom?: () => void;
  size?: 'sm' | 'md' | 'lg';
};

export function DixitCardFace({
  cardId,
  cardSets,
  faceDown = false,
  selected = false,
  disabled = false,
  slotNumber,
  badge,
  className,
  onClick,
  onZoom,
  size = 'md',
}: Props) {
  const label = faceDown || !cardId ? 'ไพ่คว่ำ' : dixitCardAlt(cardId);
  const src =
    faceDown || !cardId
      ? dixitCardBackSrc(cardSets)
      : dixitCardFaceSrc(cardId, size === 'sm' ? 'table' : 'hand');

  return (
    <div
      className={cn(
        'dx-card',
        `dx-card--${size}`,
        selected && 'dx-card--selected',
        disabled && 'dx-card--disabled',
        className,
      )}
    >
      <button
        type="button"
        className="dx-card__face"
        disabled={disabled && !onZoom}
        onClick={onClick}
        aria-label={label}
        aria-pressed={selected || undefined}
      >
        <img src={src} alt="" draggable={false} />
        {slotNumber != null ? <span className="dx-card__slot">{slotNumber}</span> : null}
        {badge ? <span className="dx-card__badge">{badge}</span> : null}
      </button>
      {onZoom && !faceDown && cardId ? (
        <button type="button" className="dx-card__zoom" onClick={onZoom} aria-label="ขยายดูภาพ">
          ขยาย
        </button>
      ) : null}
    </div>
  );
}
