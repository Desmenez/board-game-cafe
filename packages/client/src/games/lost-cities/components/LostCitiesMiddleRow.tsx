import { useState, type RefObject } from 'react';
import type { LostCitiesCard } from 'shared';
import { cn } from '../../../utils/cn';
import { LOST_CITIES_COLOUR_HEX, LOST_CITIES_COLOUR_SHORT, lostCitiesPileUrl } from '../art';
import { LostCitiesCardFace } from './LostCitiesCardFace';

type Props = {
  colours: readonly string[];
  discardTops: Record<string, LostCitiesCard | null>;
  discardCounts: Record<string, number>;
  deckCount: number;
  justDiscardedColour: string | null;
  legalDiscardDraws: readonly string[];
  canDraw: boolean;
  onDrawDeck: () => void;
  onDrawDiscard: (colour: string) => void;
  deckRef?: RefObject<HTMLElement | null>;
};

export function LostCitiesMiddleRow({
  colours,
  discardTops,
  discardCounts,
  deckCount,
  justDiscardedColour,
  legalDiscardDraws,
  canDraw,
  onDrawDeck,
  onDrawDiscard,
  deckRef,
}: Props) {
  const legalSet = new Set(legalDiscardDraws);

  return (
    <div className="lc-middle" aria-label="กองจั่วและกองทิ้ง">
      <div className="lc-deck">
        <div className="lc-deck__count" aria-live="polite">
          <span>{deckCount}</span>
          <span className="lc-deck__count-unit">ใบ</span>
        </div>
        <div className="lc-deck__label">กองจั่ว</div>
        <button
          type="button"
          ref={deckRef as RefObject<HTMLButtonElement>}
          className={cn(
            'lc-draw-target lc-deck__face',
            canDraw && deckCount > 0 && 'lc-draw-target--legal',
            canDraw && deckCount === 0 && 'lc-draw-target--blocked',
          )}
          disabled={!canDraw || deckCount === 0}
          onClick={onDrawDeck}
          aria-label={`จั่วจากกอง · เหลือ ${deckCount} ใบ`}
        >
          <span className="lc-deck__badge" aria-hidden>
            {deckCount}
          </span>
          <LostCitiesCardFace faceDown />
        </button>
      </div>

      {colours.map((colour) => {
        const top = discardTops[colour] ?? null;
        const count = discardCounts[colour] ?? 0;
        const justDiscarded = justDiscardedColour === colour;
        const legal = canDraw && legalSet.has(colour);
        const blocked = canDraw && (justDiscarded || count === 0);
        return (
          <DiscardSlot
            key={colour}
            colour={colour}
            top={top}
            count={count}
            legal={legal}
            blocked={blocked}
            justDiscarded={justDiscarded}
            onDraw={() => onDrawDiscard(colour)}
          />
        );
      })}
    </div>
  );
}

function DiscardSlot({
  colour,
  top,
  count,
  legal,
  blocked,
  justDiscarded,
  onDraw,
}: {
  colour: string;
  top: LostCitiesCard | null;
  count: number;
  legal: boolean;
  blocked: boolean;
  justDiscarded: boolean;
  onDraw: () => void;
}) {
  const hex = LOST_CITIES_COLOUR_HEX[colour] ?? '#666';
  const pileUrl = lostCitiesPileUrl(colour);
  const [pileFailed, setPileFailed] = useState(false);

  return (
    <div className="lc-discard-slot" style={{ ['--lc-col' as string]: hex }}>
      <div className="lc-discard-slot__label">
        {LOST_CITIES_COLOUR_SHORT[colour] ?? colour}
        {count > 0 ? ` · ${count}` : ''}
        {justDiscarded ? ' · ทิ้งแล้ว' : ''}
      </div>
      <button
        type="button"
        className={cn(
          'lc-draw-target',
          legal && 'lc-draw-target--legal',
          blocked && 'lc-draw-target--blocked',
        )}
        disabled={!legal}
        onClick={onDraw}
        aria-label={`จั่วกองทิ้ง${LOST_CITIES_COLOUR_SHORT[colour] ?? colour}`}
      >
        <div className="lc-discard-slot__pile">
          {!pileFailed && pileUrl ? (
            <img
              src={pileUrl}
              alt=""
              className="lc-discard-slot__pile-bg"
              onError={() => setPileFailed(true)}
              aria-hidden
            />
          ) : (
            <div className="lc-discard-slot__pile-stub" aria-hidden />
          )}
          {top ? (
            <div className="lc-discard-slot__top">
              <LostCitiesCardFace card={top} />
            </div>
          ) : (
            <span className="lc-discard-slot__empty">ว่าง</span>
          )}
        </div>
      </button>
    </div>
  );
}
