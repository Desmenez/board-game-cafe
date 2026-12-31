import type { CSSProperties } from 'react';
import type { SplendorCardView, SplendorGem, SplendorGems, SplendorNobleView } from 'shared';
import { splAnchor } from '../splendorFlights';
import { canAffordCard } from '../splendorUtils';
import { SplendorBank } from './SplendorBank';
import { SplendorBankDropZone, type SplendorBankDropMode } from './SplendorBankDropZone';
import { SplendorCardFace } from './SplendorCardFace';
import { SplendorNobleTile } from './SplendorNobleTile';

type TablePick = { level: 1 | 2 | 3; slot: number; card: SplendorCardView };

type Props = {
  nobles: SplendorNobleView[];
  visible: [
    Array<SplendorCardView | null>,
    Array<SplendorCardView | null>,
    Array<SplendorCardView | null>,
  ];
  deckSizes: [number, number, number];
  bankGems: SplendorGems;
  bankGold: number;
  canActPlaying: boolean;
  /** When set during your turn, table cards you can buy are ringed. */
  affordContext?: { gems: SplendorGems; gold: number; bonuses: SplendorGems } | null;
  bankDropMode: SplendorBankDropMode | null;
  /** Opens the card. Omit for viewers who have no seat. */
  onCardClick?: (pick: TablePick) => void;
  onDeckClick: (level: 1 | 2 | 3) => void;
  onBankGemClick?: (g: SplendorGem) => void;
};

/**
 * Nobles, the three card rows and the bank. `.spl-board-fit` measures the table
 * and the board sizes its cards to fill it (see splendor.css).
 */
export function SplendorBoard({
  nobles,
  visible,
  deckSizes,
  bankGems,
  bankGold,
  canActPlaying,
  affordContext,
  bankDropMode,
  onCardClick,
  onDeckClick,
  onBankGemClick,
}: Props) {
  return (
    <div className="spl-board-fit">
      <div className="spl-board" style={{ '--spl-nobles': nobles.length } as CSSProperties}>
        <div className="spl-nobles" role="group" aria-label="โนเบิล">
          {nobles.map((n) => (
            <SplendorNobleTile key={n.id} noble={n} anchor={splAnchor.noble(n.id)} />
          ))}
        </div>

        <div className="spl-rows">
          {([3, 2, 1] as const).map((level) => {
            const idx = level - 1;
            const row = visible[idx];
            const deckN = deckSizes[idx];
            return (
              <div key={level} className="spl-row" role="group" aria-label={`การ์ดระดับ ${level}`}>
                {deckN > 0 ? (
                  <button
                    type="button"
                    className="spl-deck"
                    data-fly-anchor={splAnchor.deck(level)}
                    disabled={!canActPlaying}
                    onClick={() => onDeckClick(level)}
                    aria-label={`กองการ์ดระดับ ${level} เหลือ ${deckN} ใบ`}
                  >
                    <SplendorCardFace level={level} faceDown size="board" />
                    <span className="spl-deck__count" aria-hidden>
                      {deckN}
                    </span>
                  </button>
                ) : (
                  <div className="spl-slot-empty" aria-label={`กองการ์ดระดับ ${level} หมดแล้ว`} />
                )}
                {row.map((card, slot) =>
                  card ? (
                    <SplendorCardFace
                      key={`${level}-${slot}-${card.id}`}
                      card={card}
                      size="board"
                      anchor={splAnchor.slot(level, slot)}
                      affordable={Boolean(
                        canActPlaying &&
                        affordContext &&
                        canAffordCard(
                          card,
                          affordContext.gems,
                          affordContext.gold,
                          affordContext.bonuses,
                        ),
                      )}
                      onClick={onCardClick ? () => onCardClick({ level, slot, card }) : undefined}
                    />
                  ) : (
                    <div key={`empty-${level}-${slot}`} className="spl-slot-empty" aria-hidden />
                  ),
                )}
              </div>
            );
          })}
        </div>

        <SplendorBankDropZone mode={bankDropMode}>
          <SplendorBank
            bankGems={bankGems}
            bankGold={bankGold}
            canPick={canActPlaying}
            onBankGemClick={onBankGemClick}
          />
        </SplendorBankDropZone>
      </div>
    </div>
  );
}
