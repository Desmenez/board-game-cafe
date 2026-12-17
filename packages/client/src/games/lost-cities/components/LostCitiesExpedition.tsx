import { useEffect, useRef, useState } from 'react';
import type { LostCitiesCard } from 'shared';
import { cn } from '../../../utils/cn';
import { LOST_CITIES_COLOUR_HEX, LOST_CITIES_COLOUR_SHORT, lostCitiesPileUrl } from '../art';
import { LostCitiesCardFace } from './LostCitiesCardFace';

type Props = {
  colour: string;
  cards: readonly LostCitiesCard[];
  /** Live projected score (own expeditions). */
  projectedScore?: number | null;
  mirror?: boolean;
  animateMoves?: boolean;
  className?: string;
};

export function LostCitiesExpedition({
  colour,
  cards,
  projectedScore = null,
  mirror = false,
  animateMoves = false,
  className,
}: Props) {
  const hex = LOST_CITIES_COLOUR_HEX[colour] ?? '#666';
  const pileUrl = lostCitiesPileUrl(colour);
  const [pileFailed, setPileFailed] = useState(false);
  const prevLen = useRef(cards.length);
  const [playAnimId, setPlayAnimId] = useState<string | null>(null);
  const mounted = useRef(false);

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      prevLen.current = cards.length;
      return;
    }
    if (!animateMoves) {
      prevLen.current = cards.length;
      return;
    }
    if (cards.length > prevLen.current) {
      const newest = cards[cards.length - 1];
      if (newest) {
        setPlayAnimId(newest.id);
        const t = window.setTimeout(() => setPlayAnimId(null), 340);
        prevLen.current = cards.length;
        return () => window.clearTimeout(t);
      }
    }
    prevLen.current = cards.length;
  }, [cards, animateMoves]);

  return (
    <div
      className={cn('lc-expedition', mirror && 'lc-expedition--mirror', className)}
      style={{ ['--lc-col' as string]: hex }}
    >
      <div className="lc-expedition__label">
        {!pileFailed && pileUrl ? (
          <img
            src={pileUrl}
            alt=""
            className="mx-auto mb-0.5 h-5 w-full max-w-[3rem] object-contain"
            onError={() => setPileFailed(true)}
            aria-hidden
          />
        ) : null}
        {LOST_CITIES_COLOUR_SHORT[colour] ?? colour}
      </div>
      {projectedScore != null ? (
        <div
          className={cn(
            'lc-expedition__score',
            projectedScore < 0 ? 'lc-score-neg' : projectedScore > 0 ? 'lc-score-pos' : '',
          )}
        >
          {projectedScore >= 0 ? '+' : ''}
          {projectedScore}
        </div>
      ) : null}
      <div className="lc-expedition__stack">
        {cards.map((card, i) => (
          <LostCitiesCardFace
            key={card.id}
            card={card}
            animate={playAnimId === card.id ? 'play' : null}
            style={{
              top: `calc(${i} * var(--lc-stack-y, 0.55rem))`,
              zIndex: i + 1,
            }}
          />
        ))}
      </div>
    </div>
  );
}
