import type { WttdEquipmentId } from 'shared';
import { GameCard } from '../../../components/game-kit';
import { wttdArt, wttdEqLabel } from '../wttdView';

export type WttdDockCard = {
  id: WttdEquipmentId;
  /** Already removed from the set this round. */
  gone: boolean;
  selectable: boolean;
  selected: boolean;
  /** A special card that can be played now. */
  special?: boolean;
  /** Still in the set, but no answer to what is on the table. */
  off?: boolean;
  title?: string;
};

type Props = {
  label: string;
  cards: WttdDockCard[];
  onSelect: (id: WttdEquipmentId) => void;
  onZoom: (id: WttdEquipmentId) => void;
};

/** The hero's six equipment cards. A card is picked here and confirmed in the action bar. */
export function WttdEquipmentDock({ label, cards, onSelect, onZoom }: Props) {
  return (
    <section className="wd-dock" aria-label={label}>
      <h3 className="wd-dock__label">{label}</h3>
      <ul className="wd-dock__row">
        {cards.map((card) => {
          const name = wttdEqLabel(card.id);
          return (
            <li
              key={card.id}
              className="wd-dock__slot"
              data-special={card.special === true}
              data-off={card.off === true}
              title={card.title ?? name}
            >
              <GameCard
                className="wd-card wd-dock__card"
                src={wttdArt.equipment[card.id]}
                label={card.title ?? name}
                selected={card.selected}
                disabled={card.gone}
                onClick={card.selectable ? () => onSelect(card.id) : undefined}
              />
              <button
                type="button"
                className="wd-dock__zoom"
                aria-label={`ดูการ์ดใหญ่ — ${name}`}
                onClick={() => onZoom(card.id)}
              >
                ?
              </button>
              <span className="wd-dock__caption">{name}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
