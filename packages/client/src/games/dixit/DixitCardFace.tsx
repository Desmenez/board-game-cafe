import { Search } from 'lucide-react';
import type { DixitCardSetId } from 'shared';
import { PlayerAvatar } from '../../components/player-avatar';
import { cn } from '../../utils/cn';
import { dixitCardAlt, dixitCardBackSrc, dixitCardFaceSrc } from './art';

export type DixitVoterChip = {
  id: string;
  name: string;
};

type Props = {
  cardId: string | null;
  cardSets: readonly DixitCardSetId[];
  faceDown?: boolean;
  selected?: boolean;
  disabled?: boolean;
  slotNumber?: number;
  /** Short overlay chip (e.g. vote pick mark while choosing). */
  badge?: string;
  className?: string;
  onClick?: () => void;
  onZoom?: () => void;
  size?: 'sm' | 'md' | 'lg' | 'table';
  /** Score reveal: owner label under / on the card. */
  ownerLabel?: string | null;
  storyteller?: boolean;
  trapped?: boolean;
  voters?: readonly DixitVoterChip[] | null;
  /** Odyssey: show ×2 on repeated voter chips. */
  showVoteMarks?: boolean;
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
  ownerLabel,
  storyteller = false,
  trapped = false,
  voters = null,
  showVoteMarks = false,
}: Props) {
  const label = faceDown || !cardId ? 'ไพ่คว่ำ' : dixitCardAlt(cardId);
  const imageSize = size === 'sm' ? 'table' : size === 'table' ? 'hand' : 'hand';
  const src =
    faceDown || !cardId ? dixitCardBackSrc(cardSets) : dixitCardFaceSrc(cardId, imageSize);

  const voterCounts = new Map<string, { chip: DixitVoterChip; n: number }>();
  if (voters) {
    for (const v of voters) {
      const prev = voterCounts.get(v.id);
      if (prev) prev.n += 1;
      else voterCounts.set(v.id, { chip: v, n: 1 });
    }
  }
  const voterList = [...voterCounts.values()];

  const openZoom = () => {
    if (onZoom && !faceDown && cardId) onZoom();
  };

  const handleFaceClick = () => {
    if (disabled) return;
    if (onClick) {
      onClick();
      return;
    }
    openZoom();
  };

  return (
    <div
      className={cn(
        'dx-card',
        `dx-card--${size}`,
        selected && 'dx-card--selected',
        disabled && 'dx-card--disabled',
        storyteller && 'dx-card--storyteller',
        trapped && 'dx-card--trapped',
        className,
      )}
    >
      {/* Div face so this nests safely inside PlayerHand's <button>. */}
      <div
        className="dx-card__face"
        role={onClick || onZoom ? 'button' : undefined}
        tabIndex={(onClick || onZoom) && !disabled ? 0 : undefined}
        aria-label={label}
        aria-pressed={onClick ? selected || undefined : undefined}
        aria-disabled={disabled || undefined}
        onClick={handleFaceClick}
        onKeyDown={
          (onClick || onZoom) && !disabled
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleFaceClick();
                }
              }
            : undefined
        }
      >
        <img src={src} alt="" draggable={false} />
        {slotNumber != null ? <span className="dx-card__slot">{slotNumber}</span> : null}
        {storyteller ? <span className="dx-card__story">ไพ่ผู้เล่า</span> : null}
        {trapped && !storyteller ? (
          <span className="dx-card__story dx-card__story--trap">กับดัก</span>
        ) : null}
        {badge ? <span className="dx-card__badge">{badge}</span> : null}
        {onZoom && !faceDown && cardId ? (
          <button
            type="button"
            className="dx-card__zoom"
            onClick={(e) => {
              e.stopPropagation();
              openZoom();
            }}
            aria-label="ขยายดูภาพ"
          >
            <Search size={16} strokeWidth={2.25} aria-hidden />
          </button>
        ) : null}
      </div>

      {ownerLabel ? <p className="dx-card__owner">{ownerLabel}</p> : null}

      {voterList.length > 0 ? (
        <ul className="dx-card__voters" aria-label="ผู้โหวต">
          {voterList.map(({ chip, n }) => (
            <li key={chip.id} className="dx-card__voter" title={chip.name}>
              <PlayerAvatar playerId={chip.id} name={chip.name} size={22} decorative />
              {showVoteMarks && n > 1 ? <span className="dx-card__voter-n">×{n}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
