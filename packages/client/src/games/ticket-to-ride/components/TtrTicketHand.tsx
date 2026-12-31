import { Check } from 'lucide-react';
import type { TtrDestinationTicket, TtrMapDefinition, TtrMapId } from 'shared';
import { ttrCityName } from 'shared';
import { ttrMapPresentation } from '../maps';
import { TtrDestinationCard } from './TtrDestinationCard';

type Props = {
  map: TtrMapDefinition;
  tickets: TtrDestinationTicket[];
  completedIds: ReadonlySet<string>;
  selectedTicketId: string | null;
  onSelect: (ticketId: string) => void;
};

/** The viewer's destination tickets. Selecting one lights its two cities on the map. */
export function TtrTicketHand({ map, tickets, completedIds, selectedTicketId, onSelect }: Props) {
  const aspectRatio = ttrMapPresentation(map.id as TtrMapId).destinationCard.layout.aspectRatio;

  if (tickets.length === 0) {
    return (
      <div className="ttr-hand__cards">
        <p className="ttr-hand__empty">ยังไม่มีตั๋วปลายทาง</p>
      </div>
    );
  }
  return (
    <div className="ttr-hand__cards">
      {tickets.map((t) => {
        const done = completedIds.has(t.id);
        const label = `${ttrCityName(map, t.a)} – ${ttrCityName(map, t.b)} (${t.points} แต้ม)`;
        return (
          <button
            key={t.id}
            type="button"
            className="ttr-ticket"
            data-portrait={aspectRatio < 1}
            data-selected={selectedTicketId === t.id}
            data-done={done}
            style={{ aspectRatio: String(aspectRatio) }}
            disabled={done}
            aria-pressed={selectedTicketId === t.id}
            aria-label={done ? `${label} · ทำสำเร็จแล้ว` : label}
            title={label}
            onClick={() => onSelect(t.id)}
          >
            <TtrDestinationCard map={map} a={t.a} b={t.b} points={t.points} />
            {done ? (
              <span className="ttr-ticket__done" aria-hidden>
                <Check size={18} strokeWidth={3} />
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
