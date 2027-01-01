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

  const face = (
    <>
      <img src={src} alt="" draggable={false} />
      {slotNumber != null ? <span className="dx-card__slot">{slotNumber}</span> : null}
      {badge ? <span className="dx-card__badge">{badge}</span> : null}
    </>
  );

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
      {/* Div face so this nests safely inside PlayerHand's <button>. */}
      <div
        className="dx-card__face"
        role={onClick ? 'button' : undefined}
        tabIndex={onClick && !disabled ? 0 : undefined}
        aria-label={label}
        aria-pressed={onClick ? selected || undefined : undefined}
        aria-disabled={disabled || undefined}
        onClick={disabled ? undefined : onClick}
        onKeyDown={
          onClick && !disabled
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onClick();
                }
              }
            : undefined
        }
      >
        {face}
      </div>
      {onZoom && !faceDown && cardId ? (
        <button type="button" className="dx-card__zoom" onClick={onZoom} aria-label="ขยายดูภาพ">
          ขยาย
        </button>
      ) : null}
    </div>
  );
}
