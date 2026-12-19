import { useState, type ReactNode } from 'react';
import { THIRTEEN_CLUES_TYPE_LABEL_TH, type ThirteenCluesCardDef } from 'shared';
import { Button, Dialog } from '../../../components/ui';
import { cn } from '../../../utils/cn';
import {
  TC_CARD_BACK,
  TC_COLOR_HEX,
  TC_COLOR_LABEL,
  TC_TYPE_GLYPH,
  thirteenCluesCardAlt,
  thirteenCluesCardImage,
  thirteenCluesSubtypeLabel,
} from '../art';

type Props = {
  /** `null` / `undefined` renders the card back. */
  card?: ThirteenCluesCardDef | null;
  /** Caption under a face-down card (placeholder name). */
  backLabel?: string;
  /** Show colour + subtype chips under a face-up card. */
  badges?: boolean;
  selected?: boolean;
  disabled?: boolean;
  /** Tiny corner tag, e.g. ซ้าย / ขวา / A. */
  tag?: ReactNode;
  onClick?: () => void;
  className?: string;
  /** Accessible name when the card is a button. */
  ariaLabel?: string;
  dataAttrs?: Record<string, string>;
};

export function ThirteenCluesCardFace({
  card,
  backLabel,
  badges = false,
  selected = false,
  disabled = false,
  tag,
  onClick,
  className,
  ariaLabel,
  dataAttrs,
}: Props) {
  const [failed, setFailed] = useState(false);
  const faceUp = Boolean(card);
  const src = card ? thirteenCluesCardImage(card.id) : TC_CARD_BACK;
  const hex = card ? TC_COLOR_HEX[card.color] : '#3b3f4a';
  const alt = card ? thirteenCluesCardAlt(card) : (backLabel ?? 'การ์ดคว่ำ');

  const art = (
    <>
      {!failed && src ? (
        <img src={src} alt={alt} draggable={false} loading="lazy" onError={() => setFailed(true)} />
      ) : (
        <span className="tc-card__stub" aria-hidden={false}>
          {card ? (
            <>
              <span className="tc-card__stub-glyph">{TC_TYPE_GLYPH[card.type]}</span>
              <span className="tc-card__stub-name">{THIRTEEN_CLUES_TYPE_LABEL_TH[card.type]}</span>
              <span className="tc-card__stub-swatch" />
            </>
          ) : (
            <span className="tc-card__stub-glyph">?</span>
          )}
        </span>
      )}
      {tag != null ? <span className="tc-card__tag">{tag}</span> : null}
    </>
  );

  const classes = cn(
    'tc-card',
    faceUp ? 'tc-card--face' : 'tc-card--back',
    selected && 'tc-card--selected',
    disabled && 'tc-card--disabled',
    onClick && !disabled && 'tc-card--interactive',
  );
  const style = { ['--tc-color' as string]: hex };

  return (
    <div className={cn('tc-cardwrap', className)} {...dataAttrs}>
      {onClick ? (
        <button
          type="button"
          className={classes}
          style={style}
          disabled={disabled}
          aria-pressed={selected || undefined}
          aria-label={ariaLabel ?? alt}
          title={alt}
          onClick={onClick}
        >
          {art}
        </button>
      ) : (
        <div className={classes} style={style} title={alt}>
          {art}
        </div>
      )}
      {card && badges ? (
        <span className="tc-card__badges">
          <span className="tc-chip-badge" style={style}>
            <i className="tc-swatch" aria-hidden />
            {TC_COLOR_LABEL[card.color]}
          </span>
          <span className="tc-chip-badge tc-chip-badge--plain">
            {thirteenCluesSubtypeLabel(card.subtype)}
          </span>
        </span>
      ) : null}
      {!card && backLabel ? <span className="tc-card__caption">{backLabel}</span> : null}
    </div>
  );
}

export function ThirteenCluesCardZoom({
  card,
  onClose,
}: {
  card: ThirteenCluesCardDef | null;
  onClose: () => void;
}) {
  if (!card) return null;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      overlayClassName="room-night-dialog-overlay"
      className="tc-zoom room-night-dialog"
      aria-labelledby="tc-zoom-title"
    >
      <div className="tc-zoom__body">
        <h2 id="tc-zoom-title" className="tc-zoom__title">
          {THIRTEEN_CLUES_TYPE_LABEL_TH[card.type]} · {TC_COLOR_LABEL[card.color]} ·{' '}
          {thirteenCluesSubtypeLabel(card.subtype)}
        </h2>
        <ThirteenCluesCardFace card={card} className="tc-zoom__card" />
        <Button type="button" variant="secondary" onClick={onClose}>
          ปิด
        </Button>
      </div>
    </Dialog>
  );
}
