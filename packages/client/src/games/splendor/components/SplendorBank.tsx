import type { SplendorGem, SplendorGems } from 'shared';
import { SplendorChip } from './SplendorChip';
import { SplendorDraggableChip } from './SplendorDraggableChip';
import { SPLENDOR_BANK_DRAG_PREFIX } from '../splendorDragUtils';
import { splAnchor } from '../splendorFlights';
import { GEM_SHORT, SPLENDOR_GEMS } from '../splendorUtils';

type Props = {
  bankGems: SplendorGems;
  bankGold: number;
  canPick: boolean;
  onBankGemClick?: (gem: SplendorGem) => void;
};

export function SplendorBank({ bankGems, bankGold, canPick, onBankGemClick }: Props) {
  return (
    <div className="spl-bank" role="group" aria-label="ธนาคารโทเคน">
      {SPLENDOR_GEMS.map((gem) => {
        const count = bankGems[gem];
        return (
          <div
            key={gem}
            className="spl-bank__pile"
            data-empty={count < 1}
            data-fly-anchor={splAnchor.bank(gem)}
          >
            {canPick && count > 0 ? (
              <SplendorDraggableChip
                dragId={`${SPLENDOR_BANK_DRAG_PREFIX}-${gem}`}
                kind={gem}
                size="fluid"
                label={`หยิบ${GEM_SHORT[gem]} (ธนาคารมี ${count})`}
                onClick={() => onBankGemClick?.(gem)}
              />
            ) : (
              <SplendorChip kind={gem} size="fluid" />
            )}
            <span className="spl-bank__count" aria-label={`${GEM_SHORT[gem]} ${count} เม็ด`}>
              {count}
            </span>
          </div>
        );
      })}
      <div
        className="spl-bank__pile spl-bank__pile--gold"
        data-empty={bankGold < 1}
        data-fly-anchor={splAnchor.bank('gold')}
      >
        <SplendorChip kind="gold" size="fluid" />
        <span className="spl-bank__count" aria-label={`ทอง ${bankGold} เม็ด`}>
          {bankGold}
        </span>
      </div>
    </div>
  );
}
