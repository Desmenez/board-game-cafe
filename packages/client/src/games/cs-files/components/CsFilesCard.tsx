import type { CsFilesCardDef } from 'shared';
import { PlayerAvatar } from '../../../components/player-avatar';
import { csFilesCardUrl } from '../../../imageMap';
import { CS_FILES_KIND_LABEL, type CsFilesCardKind } from '../lib/csFilesCards';

type FaceProps = {
  card: CsFilesCardDef;
  kind: CsFilesCardKind;
  /** Print the card's name under the art. */
  caption?: boolean;
};

/** An evidence or means card, face up. */
export function CsFilesCardFace({ card, kind, caption = false }: FaceProps) {
  return (
    <span className="csf-card__face" data-kind={kind}>
      <img
        className="csf-card__art"
        src={csFilesCardUrl(card.publicId, card.version)}
        alt={`${CS_FILES_KIND_LABEL[kind]} · ${card.label}`}
        loading="lazy"
        draggable={false}
      />
      {caption ? <span className="csf-card__caption">{card.label}</span> : null}
    </span>
  );
}

type Props = {
  card: CsFilesCardDef;
  kind: CsFilesCardKind;
  /** The viewer knows this card is part of the answer. */
  solution?: boolean;
  /** Chosen for the pair being put together. */
  picked?: boolean;
  /** Whoever is choosing right now has this one selected (seen by the accomplice). */
  drafted?: boolean;
  /** Players who ruled this card out. */
  pinners?: { id: string; name: string }[];
  iPinned?: boolean;
  disabled?: boolean;
  /** What a tap does, read out to screen readers. */
  actionLabel?: string;
  onPress?: () => void;
};

/** One card on a suspect's board, with everything marked on it. */
export function CsFilesCard({
  card,
  kind,
  solution = false,
  picked = false,
  drafted = false,
  pinners = [],
  iPinned = false,
  disabled = false,
  actionLabel,
  onPress,
}: Props) {
  const marks = (
    <>
      <CsFilesCardFace card={card} kind={kind} caption />
      {solution ? <span className="csf-card__tag csf-card__tag--solution">คำตอบ</span> : null}
      {picked || drafted ? (
        <span className="csf-card__tag csf-card__tag--picked">
          {drafted ? 'ฆาตกรเลือก' : 'เลือกแล้ว'}
        </span>
      ) : null}
      {pinners.length > 0 ? (
        <span
          className="csf-card__pins"
          title={`ตัดออกโดย ${pinners.map((pinner) => pinner.name).join(', ')}`}
        >
          {pinners.slice(0, 4).map((pinner) => (
            <span key={pinner.id} className="csf-card__pin">
              <PlayerAvatar playerId={pinner.id} name={pinner.name} size={18} decorative />
            </span>
          ))}
          {pinners.length > 4 ? (
            <span className="csf-card__pin-more">+{pinners.length - 4}</span>
          ) : null}
          <span className="sr-only">
            ตัดออกโดย {pinners.map((pinner) => pinner.name).join(', ')}
          </span>
        </span>
      ) : null}
    </>
  );

  const state = {
    'data-kind': kind,
    'data-solution': solution || undefined,
    'data-picked': picked || drafted || undefined,
    'data-pinned': pinners.length > 0 || undefined,
    'data-mine': iPinned || undefined,
  };

  if (!onPress) {
    return (
      <div className="csf-card" data-disabled={disabled || undefined} {...state}>
        {marks}
      </div>
    );
  }

  return (
    <button
      type="button"
      className="csf-card csf-card--press"
      aria-pressed={picked || iPinned}
      aria-label={actionLabel ? `${actionLabel} — ${card.label}` : card.label}
      title={card.label}
      onClick={onPress}
      {...state}
    >
      {marks}
    </button>
  );
}
