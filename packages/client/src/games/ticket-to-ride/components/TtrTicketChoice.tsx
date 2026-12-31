import { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import type { TtrDestinationTicket, TtrMapDefinition, TtrMapId } from 'shared';
import { ttrCityName } from 'shared';
import { imageMap } from '../../../imageMap';
import { ttrMapPresentation } from '../maps';
import { TtrDestinationCard } from './TtrDestinationCard';

type Props = {
  map: TtrMapDefinition;
  tickets: TtrDestinationTicket[];
  keepIds: string[];
  /** Ticket ids that must stay selected (setup Long tickets). */
  lockedIds: string[];
  onToggleKeep: (ticketId: string) => void;
  onHoverTicket: (ticketId: string | null) => void;
};

/** Dealt tickets, turned over one by one; tap to choose which to keep. */
export function TtrTicketChoice({
  map,
  tickets,
  keepIds,
  lockedIds,
  onToggleKeep,
  onHoverTicket,
}: Props) {
  const [revealed, setRevealed] = useState(0);
  const signature = tickets.map((t) => t.id).join('|');
  const locked = new Set(lockedIds);
  const aspectRatio = ttrMapPresentation(map.id as TtrMapId).destinationCard.layout.aspectRatio;

  useEffect(() => {
    setRevealed(0);
    const timers = tickets.map((_, i) =>
      setTimeout(() => setRevealed((prev) => Math.max(prev, i + 1)), 160 + i * 220),
    );
    return () => {
      for (const timer of timers) clearTimeout(timer);
    };
    // Ticket identity, not array identity, drives the reveal.
  }, [signature]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="ttr-hand__cards ttr-hand__cards--choice">
      {tickets.map((t, i) => {
        const isLocked = locked.has(t.id);
        const picked = keepIds.includes(t.id);
        const label = `${ttrCityName(map, t.a)} – ${ttrCityName(map, t.b)} (${t.points} แต้ม)`;
        return (
          <button
            type="button"
            key={t.id}
            className="ttr-ticket ttr-ticket--choice"
            data-portrait={aspectRatio < 1}
            data-selected={picked}
            data-locked={isLocked}
            style={{ aspectRatio: String(aspectRatio) }}
            title={isLocked ? `${label} · Long · บังคับเก็บ` : label}
            aria-label={isLocked ? `${label} · Long · บังคับเก็บ` : label}
            aria-pressed={picked}
            aria-disabled={isLocked || undefined}
            onMouseEnter={() => onHoverTicket(t.id)}
            onMouseLeave={() => onHoverTicket(null)}
            onFocus={() => onHoverTicket(t.id)}
            onBlur={() => onHoverTicket(null)}
            onClick={() => onToggleKeep(t.id)}
          >
            <span className="ttr-ticket__flip" data-revealed={i < revealed}>
              <span className="ttr-ticket__face ttr-ticket__face--front">
                <TtrDestinationCard map={map} a={t.a} b={t.b} points={t.points} />
              </span>
              <span className="ttr-ticket__face ttr-ticket__face--back" aria-hidden>
                <img src={imageMap.ticketToRide.destinationCardBack} alt="" />
              </span>
            </span>
            {isLocked ? (
              <span className="ttr-ticket__lock">
                <Lock size={11} aria-hidden /> Long
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
