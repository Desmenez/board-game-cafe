import { useState } from 'react';
import type { SwdCardColor, SwdCardDef } from 'shared';
import { cn } from '../../../utils/cn';
import { SWD_COLOR_HEX } from '../art';
import { SwdArtPreview } from './SwdArtPreview';
import { SwdCardFace } from './SwdCardFace';
import { SwdCardHoverCaption } from './SwdCardHoverCaption';

/** Six columns: brown+grey combined, then blue / green / yellow / red / purple. */
const COLUMNS: ReadonlyArray<{
  id: string;
  label: string;
  colors: readonly SwdCardColor[];
  accent: string;
}> = [
  { id: 'resources', label: 'Raw', colors: ['brown', 'grey'], accent: SWD_COLOR_HEX.brown },
  { id: 'blue', label: 'Civ', colors: ['blue'], accent: SWD_COLOR_HEX.blue },
  { id: 'green', label: 'Sci', colors: ['green'], accent: SWD_COLOR_HEX.green },
  { id: 'yellow', label: 'Com', colors: ['yellow'], accent: SWD_COLOR_HEX.yellow },
  { id: 'red', label: 'Mil', colors: ['red'], accent: SWD_COLOR_HEX.red },
  { id: 'purple', label: 'Guild', colors: ['purple'], accent: SWD_COLOR_HEX.purple },
];

/** Peek strip height (rem) — color band + cost/icon row stays readable. */
const PEEK_REM = 1.4;
const CARD_H_REM = 4.5;
const CARD_W_REM = 2.85;

type Props = {
  buildings: SwdCardDef[];
  className?: string;
};

/**
 * Vertical overlapping stacks by color — header strips stay readable; bottom card shows full face.
 * Absolute stack keeps column height stable; hover expands a card over neighbors (no layout jitter).
 */
export function BuiltCardsTableau({ buildings, className }: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className={cn('space-y-1', className)}>
      <h3 className="text-[0.6rem] font-semibold tracking-[0.14em] text-ink-2 uppercase">
        Built Cards
      </h3>
      <div className="grid grid-cols-6 gap-1 sm:gap-1.5">
        {COLUMNS.map((col) => {
          const cards = buildings.filter((c) => col.colors.includes(c.color));
          const stackHeightRem =
            cards.length === 0 ? CARD_H_REM : (cards.length - 1) * PEEK_REM + CARD_H_REM;
          return (
            <div key={col.id} className="min-w-0">
              <div
                className="mb-1 flex h-4 items-center justify-center rounded-sm text-[0.5rem] font-bold tracking-wide text-white/90"
                style={{ backgroundColor: `${col.accent}99` }}
                title={col.label}
              >
                {col.label}
              </div>
              <div
                className="relative mx-auto"
                style={{ width: `${CARD_W_REM}rem`, height: `${stackHeightRem}rem` }}
              >
                {cards.length === 0 ? (
                  <div
                    className="absolute inset-0 rounded-md border border-dashed border-white/15 bg-white/5"
                    aria-hidden
                  />
                ) : (
                  <ul className="absolute inset-0 m-0 list-none p-0">
                    {cards.map((card, index) => {
                      const isLast = index === cards.length - 1;
                      const expanded = expandedId === card.id;
                      const showFull = isLast || expanded;
                      return (
                        <li
                          key={card.id}
                          className={cn(
                            'absolute left-0 overflow-hidden rounded-md shadow-md transition-[height,transform,filter] duration-150 ease-out',
                            'hover:brightness-110 focus-within:brightness-110',
                            expanded && '-translate-y-0.5',
                            !isLast && 'ring-1 ring-black/20',
                          )}
                          style={{
                            width: `${CARD_W_REM}rem`,
                            height: showFull ? `${CARD_H_REM}rem` : `${PEEK_REM}rem`,
                            top: `${index * PEEK_REM}rem`,
                            zIndex: expanded ? 40 : index + 1,
                          }}
                          onMouseEnter={() => setExpandedId(card.id)}
                          onMouseLeave={() => setExpandedId((id) => (id === card.id ? null : id))}
                        >
                          <SwdArtPreview
                            preview={<SwdCardFace card={card} size="preview" />}
                            caption={<SwdCardHoverCaption card={card} />}
                            className="block h-full w-full"
                          >
                            <SwdCardFace
                              card={card}
                              className="!h-[4.5rem] !w-[2.85rem] !rounded-none"
                              imageWidth={72}
                            />
                          </SwdArtPreview>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
