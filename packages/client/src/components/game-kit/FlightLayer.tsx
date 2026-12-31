import { useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { endFlight, getFlights, subscribeFlights, type Flight } from './flights';
import './game-kit.css';

function FlightBox({ flight }: { flight: Flight }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const { dx, dy, endScale, duration, delay, target } = flight;
    const lift = Math.min(48, Math.hypot(dx, dy) * 0.12);
    const midScale = ((1 + endScale) / 2) * 1.08;

    // Hold the real destination back until the flight delivers it.
    const hold = flight.reveal
      ? target?.animate([{ opacity: 0 }, { opacity: 0 }], { duration: delay + duration })
      : undefined;

    const animation = el.animate(
      [
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        {
          transform: `translate(${dx / 2}px, ${dy / 2 - lift}px) scale(${midScale})`,
          opacity: 1,
          offset: 0.5,
        },
        {
          transform: `translate(${dx * 0.94}px, ${dy * 0.94}px) scale(${endScale})`,
          opacity: 1,
          offset: 0.85,
        },
        {
          transform: `translate(${dx}px, ${dy}px) scale(${endScale})`,
          opacity: flight.fade ? 0 : 1,
        },
      ],
      { duration, delay, easing: 'cubic-bezier(0.3, 0.7, 0.2, 1)', fill: 'both' },
    );

    animation.onfinish = () => {
      if (target?.isConnected) {
        if (flight.reveal) {
          target.animate(
            flight.reveal === 'place'
              ? [{ transform: 'scale(1.1)' }, { transform: 'scale(1)' }]
              : [
                  { transform: 'perspective(40rem) rotateY(90deg)' },
                  { transform: 'perspective(40rem) rotateY(0deg)' },
                ],
            { duration: 460, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' },
          );
        } else if (flight.pulse) {
          target.animate(
            [{ transform: 'scale(1)' }, { transform: 'scale(1.04)' }, { transform: 'scale(1)' }],
            { duration: 320, easing: 'ease-out' },
          );
        }
      }
      flight.onLand?.();
      endFlight(flight.id);
    };
    return () => {
      animation.onfinish = null;
      animation.cancel();
      hold?.cancel();
    };
  }, [flight]);

  return (
    <div ref={ref} className="gk-flight" style={flight.box}>
      {flight.node}
    </div>
  );
}

/** Draws the flights in progress. `GameTable` renders one; a page needs only one. */
export function FlightLayer() {
  const active = useSyncExternalStore(subscribeFlights, getFlights, getFlights);

  if (active.length === 0) return null;
  return createPortal(
    <div className="gk-flights" aria-hidden>
      {active.map((flight) => (
        <FlightBox key={flight.id} flight={flight} />
      ))}
    </div>,
    document.body,
  );
}
