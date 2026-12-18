import { useState, type RefObject } from 'react';
import type { LostCitiesCard } from 'shared';
import { DrawToHand } from '../../../components/player-hand';
import { cn } from '../../../utils/cn';
import {
  LOST_CITIES_CARD_BACK,
  LOST_CITIES_COLOUR_HEX,
  LOST_CITIES_COLOUR_SHORT,
  lostCitiesCardImage,
  lostCitiesPileUrl,
} from '../art';
import { LostCitiesCardFace } from './LostCitiesCardFace';
import { LostCitiesPlayDrop } from './LostCitiesPlayDrop';

export const lostCitiesDiscardDropId = (colour: string) => `lc-discard-${colour}`;

type Props = {
  colours: readonly string[];
  discardTops: Record<string, LostCitiesCard | null>;
  discardCounts: Record<string, number>;
  deckCount: number;
  justDiscardedColour: string | null;
  legalDiscardDraws: readonly string[];
  canDraw: boolean;
  /**
   * Play step inside the board `DndContext`. Discard piles accept a dragged
   * hand card of the same colour. Omit outside that context (draw uses `DrawToHand`).
   */
  playDiscardColour?: string | null;
  onDrawDeck: (origin: DOMRect) => void;
  onDrawDiscard: (colour: string, origin: DOMRect) => void;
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
  playDiscardColour,
  onDrawDeck,
  onDrawDiscard,
  deckRef,
}: Props) {
  const playDrop = playDiscardColour !== undefined;
  const legalSet = new Set(legalDiscardDraws);
  const canDrawDeck = canDraw && deckCount > 0;

  return (
    <div className="lc-middle" aria-label="กองจั่วและกองทิ้ง">
      <div className="lc-deck">
        <div className="lc-deck__count" aria-live="polite">
          <span>{deckCount}</span>
          <span className="lc-deck__count-unit">ใบ</span>
        </div>
        <div className="lc-deck__label">กองจั่ว</div>
        <DrawToHand
          label={`จั่วจากกอง · เหลือ ${deckCount} ใบ`}
          src={LOST_CITIES_CARD_BACK}
          onDraw={canDrawDeck ? onDrawDeck : undefined}
          className={cn(
            'lc-draw-target lc-deck__face',
            canDrawDeck && 'lc-draw-target--legal',
            canDraw && deckCount === 0 && 'lc-draw-target--blocked',
          )}
        >
          <span className="lc-deck__badge" aria-hidden>
            {deckCount}
          </span>
          <span ref={deckRef as RefObject<HTMLSpanElement>} className="lc-deck__card">
            <LostCitiesCardFace faceDown />
          </span>
        </DrawToHand>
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
            playDrop={playDrop}
            dragColour={playDiscardColour ?? null}
            onDraw={(origin) => onDrawDiscard(colour, origin)}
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
  playDrop,
  dragColour,
  onDraw,
}: {
  colour: string;
  top: LostCitiesCard | null;
  count: number;
  legal: boolean;
  blocked: boolean;
  justDiscarded: boolean;
  playDrop: boolean;
  dragColour: string | null;
  onDraw: (origin: DOMRect) => void;
}) {
  const hex = LOST_CITIES_COLOUR_HEX[colour] ?? '#666';
  const pileUrl = lostCitiesPileUrl(colour);
  const [pileFailed, setPileFailed] = useState(false);
  const short = LOST_CITIES_COLOUR_SHORT[colour] ?? colour;
  const drawSrc = top ? lostCitiesCardImage(top) : pileUrl || LOST_CITIES_CARD_BACK;

  const pileFace = (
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
  );

  return (
    <div className="lc-discard-slot" style={{ ['--lc-col' as string]: hex }}>
      <div className="lc-discard-slot__label">
        {short}
        {count > 0 ? ` · ${count}` : ''}
        {justDiscarded ? ' · ทิ้งแล้ว' : ''}
      </div>
      {playDrop ? (
        <LostCitiesPlayDrop
          id={lostCitiesDiscardDropId(colour)}
          enabled={dragColour === colour}
          ready={dragColour == null}
          muted={dragColour != null && dragColour !== colour}
          className="lc-draw-target"
        >
          {pileFace}
        </LostCitiesPlayDrop>
      ) : legal ? (
        <DrawToHand
          label={`จั่วกองทิ้ง${short}`}
          src={drawSrc}
          onDraw={onDraw}
          className={cn('lc-draw-target', 'lc-draw-target--legal')}
        >
          {pileFace}
        </DrawToHand>
      ) : (
        <div
          className={cn('lc-draw-target', blocked && 'lc-draw-target--blocked')}
          aria-label={`กองทิ้ง${short}${justDiscarded ? ' (เพิ่งทิ้ง — จั่วไม่ได้)' : ''}`}
        >
          {pileFace}
        </div>
      )}
    </div>
  );
}
