import { useState, type CSSProperties } from 'react';
import type { LostCitiesCard } from 'shared';
import { cn } from '../../../utils/cn';
import {
  LOST_CITIES_CARD_BACK,
  LOST_CITIES_COLOUR_HEX,
  LOST_CITIES_COLOUR_SHORT,
  lostCitiesCardAlt,
  lostCitiesCardImage,
} from '../art';

type Props = {
  card?: LostCitiesCard;
  /** Face-down (deck / opponent backs). */
  faceDown?: boolean;
  className?: string;
  animate?: 'enter' | 'play' | null;
  style?: CSSProperties;
};

/**
 * Card face/back for board piles and for `PlayerHand` `renderCard` / `getPreview`.
 * Cloudinary URLs from imageMap; CSS stub shows until load or onError.
 */
export function LostCitiesCardFace({
  card,
  faceDown = false,
  className,
  animate = null,
  style,
}: Props) {
  const [failed, setFailed] = useState(false);
  const colour = card?.colour;
  const hex = colour ? (LOST_CITIES_COLOUR_HEX[colour] ?? '#666') : '#2c3d55';
  const src = faceDown || !card ? LOST_CITIES_CARD_BACK : lostCitiesCardImage(card);
  const alt = faceDown || !card ? 'หลังการ์ด' : lostCitiesCardAlt(card);
  const showStub = failed || !src;

  return (
    <div
      className={cn(
        'lc-card',
        faceDown && 'lc-card--back',
        animate === 'enter' && 'lc-card--enter',
        animate === 'play' && 'lc-card--play',
        className,
      )}
      style={{ ['--lc-col' as string]: hex, ...style }}
      aria-label={alt}
    >
      {!showStub ? (
        <img
          src={src}
          alt=""
          className="lc-card__img"
          loading="lazy"
          aria-hidden
          onError={() => setFailed(true)}
        />
      ) : null}
      {showStub ? (
        <div className="lc-card__stub" aria-hidden>
          {faceDown || !card ? (
            <>
              <span className="lc-card__wager">LC</span>
              <span className="lc-card__mini">หลังการ์ด</span>
            </>
          ) : card.kind === 'wager' ? (
            <>
              <span className="lc-card__wager">W</span>
              <span className="lc-card__mini">{LOST_CITIES_COLOUR_SHORT[card.colour] ?? ''}</span>
            </>
          ) : (
            <>
              <span className="lc-card__value">{card.value}</span>
              <span className="lc-card__mini">{LOST_CITIES_COLOUR_SHORT[card.colour] ?? ''}</span>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
