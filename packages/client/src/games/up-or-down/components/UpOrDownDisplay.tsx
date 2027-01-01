import type { RefObject } from 'react';
import { flyAnchor } from '../../../components/game-kit';
import { DrawToHand } from '../../../components/player-hand';
import { cn } from '../../../utils/cn';
import { UP_OR_DOWN_CARD_BACK, upOrDownCardImage } from '../art';
import type { UpOrDownBoardLayout } from '../boardLayout';
import { uodAnchor } from '../labels';
import { UpOrDownCardFace } from './UpOrDownCardFace';

type Props = {
  layout: UpOrDownBoardLayout;
  display: number[];
  justPlayedIndex: number | null;
  legalNeighborIndices: number[];
  faceDownCount: number;
  faceUpCount: number;
  faceUpTopCard: number | null;
  canTake: boolean;
  canDraw: boolean;
  stacksOnMobile?: boolean;
  /** The ring and its cards size themselves to the room they are given (CSS), not to `layout` rem values. */
  fluid?: boolean;
  faceDownRef?: RefObject<HTMLElement | null>;
  onTake: (displayIndex: number) => void;
  onDrawFaceDown: (origin: DOMRect) => void;
  onDrawFaceUp: (origin: DOMRect) => void;
};

function slotStyle(index: number, total: number, layout: UpOrDownBoardLayout) {
  const angle = -Math.PI / 2 + (index / total) * Math.PI * 2;
  // left/top are % of width/height. Equal radii on a square box make a circle.
  const r = layout.ringRadiusPct;
  const x = 50 + r * Math.cos(angle);
  const y = 50 + r * Math.sin(angle);
  return {
    left: `${x}%`,
    top: `${y}%`,
  } as const;
}

export function UpOrDownDisplay({
  layout,
  display,
  justPlayedIndex,
  legalNeighborIndices,
  faceDownCount,
  faceUpCount,
  faceUpTopCard,
  canTake,
  canDraw,
  stacksOnMobile,
  fluid = false,
  faceDownRef,
  onTake,
  onDrawFaceDown,
  onDrawFaceUp,
}: Props) {
  const legalSet = new Set(legalNeighborIndices);
  const canDrawDown = canDraw && faceDownCount > 0;
  const canDrawUp = canDraw && faceUpCount > 0;
  const styleVars = {
    ...(fluid ? null : { ['--uod-card-w' as string]: `${layout.cardWidthRem}rem` }),
    ['--uod-ring-r' as string]: `${layout.ringRadiusPct}%`,
    ['--uod-oval' as string]: String(layout.ovalRatio),
    ['--uod-pile-gap' as string]: `${layout.pileGapRem}rem`,
  };

  const piles = (
    <div className="uod-ring-center">
      <div data-uod-pile="face-down" {...flyAnchor(uodAnchor.faceDown)}>
        <DrawToHand
          label={`จั่วจากกองคว่ำ · เหลือ ${faceDownCount} ใบ`}
          src={UP_OR_DOWN_CARD_BACK}
          onDraw={canDrawDown ? onDrawFaceDown : undefined}
          className={cn(
            'uod-pile',
            canDrawDown && 'uod-pile--legal',
            faceDownCount === 0 && 'uod-pile--disabled',
          )}
        >
          <span ref={faceDownRef as RefObject<HTMLSpanElement>} className="block">
            <UpOrDownCardFace n={1} back backSrc={UP_OR_DOWN_CARD_BACK} />
          </span>
          <span className="uod-pile-count">คว่ำ {faceDownCount}</span>
        </DrawToHand>
      </div>
      <div data-uod-pile="face-up" {...flyAnchor(uodAnchor.faceUp)}>
        <DrawToHand
          label={
            faceUpTopCard != null
              ? `จั่ว ${faceUpTopCard} จากกองหงาย · เหลือ ${faceUpCount} ใบ`
              : `จั่วจากกองหงาย · เหลือ ${faceUpCount} ใบ`
          }
          src={faceUpTopCard != null ? upOrDownCardImage(faceUpTopCard) : UP_OR_DOWN_CARD_BACK}
          onDraw={canDrawUp ? onDrawFaceUp : undefined}
          className={cn(
            'uod-pile',
            canDrawUp && 'uod-pile--legal',
            faceUpCount === 0 && 'uod-pile--disabled',
          )}
        >
          {faceUpTopCard != null ? (
            <UpOrDownCardFace n={faceUpTopCard} />
          ) : (
            <UpOrDownCardFace n={1} back backSrc={UP_OR_DOWN_CARD_BACK} />
          )}
          <span className="uod-pile-count">หงาย {faceUpCount}</span>
        </DrawToHand>
      </div>
    </div>
  );

  const slots = display.map((n, i) => {
    const legal = canTake && legalSet.has(i);
    const just = justPlayedIndex === i;
    return (
      <button
        key={`${n}-${i}`}
        type="button"
        className={cn(
          'uod-ring-slot',
          just && 'uod-ring-slot--just',
          legal && 'uod-ring-slot--legal',
        )}
        style={slotStyle(i, display.length, layout)}
        disabled={!legal}
        {...flyAnchor(uodAnchor.display(n))}
        onClick={() => {
          if (legal) onTake(i);
        }}
        aria-label={legal ? `เก็บการ์ด ${n} (ข้างเคียง)` : just ? `เพิ่งเล่น ${n}` : `การ์ด ${n}`}
      >
        <UpOrDownCardFace n={n} />
      </button>
    );
  });

  if (stacksOnMobile) {
    return (
      <div className="uod-ring uod-ring--stacks" style={styleVars} data-fluid={fluid || undefined}>
        <div className="uod-ring-track">{slots}</div>
        {piles}
      </div>
    );
  }

  return (
    <div className="uod-ring" style={styleVars} data-uod-display data-fluid={fluid || undefined}>
      {slots}
      {piles}
    </div>
  );
}
