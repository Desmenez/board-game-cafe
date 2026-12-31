import type { TtrPlayerView, TtrTrainColor } from 'shared';
import { TTR_TRAIN_COLORS } from 'shared';
import { fly, seatAnchor, useFlightsOnChange } from '../../components/game-kit';
import { imageMap } from '../../imageMap';
import { cn } from '../../utils/cn';
import { ttrSeatClass } from './ttrLabels';

/** Flight anchor keys for Ticket to Ride's table. */
export const ttrAnchor = {
  deck: 'ttr-deck',
  faceUp: (index: number) => `ttr-faceup:${index}`,
  ticketDeck: 'ttr-ticket-deck',
  /** The viewer's hand as a whole, and one colour stack in it. */
  hand: 'ttr-hand',
  handColor: (color: TtrTrainColor) => `ttr-hand:${color}`,
  handTickets: 'ttr-hand-tickets',
  /** The train-car supply shown at a seat. */
  cars: (playerId: string) => `ttr-cars:${playerId}`,
  slot: (routeId: string, index: number) => `ttr-slot:${routeId}:${index}`,
  station: (cityId: string) => `ttr-station:${cityId}`,
};

const CARD_MS = 1200;
const CAR_MS = 1100;
const CAR_STAGGER = 130;
const MAX_TICKETS = 3;

function cardNode(src: string) {
  return <img className="ttr-fly-card" src={src} alt="" draggable={false} />;
}

function anchored(key: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-fly-anchor="${CSS.escape(key)}"]`);
}

/** Keeps the real piece out of sight until its flight has delivered it. */
function holdBack(el: Element, ms: number) {
  el.animate([{ opacity: 0 }, { opacity: 0 }], { duration: ms });
}

/**
 * A train car the size and tilt of its slot. Slots are rotated, so the flight's box
 * (the slot's bounding box) holds a car turned to the same angle.
 */
function carNode(slot: HTMLElement, seat: number) {
  const angle = Number(/rotate\((-?[\d.]+)deg\)/.exec(slot.style.transform)?.[1] ?? 0);
  const rad = (angle * Math.PI) / 180;
  const w = slot.offsetWidth;
  const h = slot.offsetHeight;
  const box = slot.getBoundingClientRect();
  const unscaled = Math.abs(w * Math.cos(rad)) + Math.abs(h * Math.sin(rad));
  const k = unscaled > 0 ? box.width / unscaled : 1;
  return (
    <span
      className={cn('ttr-fly-car', ttrSeatClass(seat))}
      style={{
        width: w * k,
        height: h * k,
        transform: `translate(-50%, -50%) rotate(${angle}deg)`,
      }}
    />
  );
}

function plan(prev: TtrPlayerView, next: TtrPlayerView) {
  // A new game, a different map or a resync is not a move.
  if (prev.mapId !== next.mapId || prev.players.length !== next.players.length) return;
  if (next.phase === 'game_over' && prev.phase === 'game_over') return;
  const myId = next.myId;
  const seatOf = (playerId: string) =>
    Math.max(
      0,
      next.players.findIndex((p) => p.id === playerId),
    );

  // ── Train cards drawn: from the row or the deck to the player ──
  if (next.trainDrawNoticeSeq !== prev.trainDrawNoticeSeq && next.trainDrawNotice) {
    const notice = next.trainDrawNotice;
    const mine = notice.playerId === myId;
    const gained = mine
      ? TTR_TRAIN_COLORS.filter((c) => next.myHand[c] > prev.myHand[c])
      : ([] as TtrTrainColor[]);
    const usedSlots = new Set<number>();
    notice.cards.forEach((card, i) => {
      let from: string = ttrAnchor.deck;
      let color: TtrTrainColor | null = null;
      if (card.source === 'face_up') {
        color = card.color;
        const slot = prev.faceUpTrainCards.findIndex(
          (c, index) => c === card.color && !usedSlots.has(index),
        );
        if (slot >= 0) {
          usedSlots.add(slot);
          from = ttrAnchor.faceUp(slot);
        }
      } else if (mine) {
        color = gained[i] ?? gained[0] ?? null;
      }
      const shown = card.source === 'face_up' || mine ? color : null;
      fly({
        node: cardNode(
          shown ? imageMap.ticketToRide.trainCards[shown] : imageMap.ticketToRide.trainCardBack,
        ),
        from,
        to: mine
          ? [...(color ? [ttrAnchor.handColor(color)] : []), ttrAnchor.hand]
          : seatAnchor(notice.playerId),
        duration: CARD_MS,
        delay: i * 260,
      });
    });
  }

  // ── Routes claimed: cars leave the seat and are set down on the track ──
  const before = new Map(prev.routes.map((r) => [r.id, r.ownerId]));
  const claimed = next.routes.filter((r) => r.ownerId != null && before.get(r.id) == null);
  if (claimed.length > 0 && claimed.length <= 2) {
    for (const route of claimed) {
      const ownerId = route.ownerId!;
      const seat = seatOf(ownerId);
      for (let i = 0; i < route.def.length; i += 1) {
        const slot = anchored(ttrAnchor.slot(route.id, i));
        if (!slot) continue;
        const delay = i * CAR_STAGGER;
        const flying = fly({
          node: carNode(slot, seat),
          from: [ttrAnchor.cars(ownerId), seatAnchor(ownerId)],
          to: slot,
          size: 'to',
          duration: CAR_MS,
          delay,
          fade: false,
          pulse: false,
        });
        if (flying) holdBack(slot, delay + CAR_MS);
      }
    }
    // The cards that paid for it go back to the deck.
    if (next.routeClaimNoticeSeq !== prev.routeClaimNoticeSeq && next.routeClaimNotice) {
      const notice = next.routeClaimNotice;
      fly({
        node: cardNode(imageMap.ticketToRide.trainCards[notice.payColor]),
        from:
          notice.playerId === myId
            ? [ttrAnchor.handColor(notice.payColor), ttrAnchor.hand]
            : seatAnchor(notice.playerId),
        to: ttrAnchor.deck,
        size: 'to',
        duration: CARD_MS,
      });
    }
  }

  // ── Stations built ──
  for (const [cityId, ownerId] of Object.entries(next.stationsByCity)) {
    if (prev.stationsByCity[cityId] != null) continue;
    const station = anchored(ttrAnchor.station(cityId));
    if (!station) continue;
    const flying = fly({
      node: <span className={cn('ttr-fly-station', ttrSeatClass(seatOf(ownerId)))} />,
      from: [ttrAnchor.cars(ownerId), seatAnchor(ownerId)],
      to: station,
      size: 'to',
      duration: CAR_MS,
      fade: false,
      pulse: false,
    });
    if (flying) holdBack(station, CAR_MS);
  }

  // ── Destination tickets kept: from the ticket deck to the player ──
  const ticketsBefore = new Map(prev.players.map((p) => [p.id, p.ticketCount]));
  for (const player of next.players) {
    const kept = Math.min(MAX_TICKETS, player.ticketCount - (ticketsBefore.get(player.id) ?? 0));
    for (let i = 0; i < kept; i += 1) {
      fly({
        node: cardNode(imageMap.ticketToRide.destinationCardBack),
        from: ttrAnchor.ticketDeck,
        to: player.id === myId ? [ttrAnchor.handTickets, ttrAnchor.hand] : seatAnchor(player.id),
        duration: CARD_MS,
        delay: i * 220,
      });
    }
  }
}

/** Shows every player's move as pieces travelling across the table. */
export function useTtrFlights(gameState: TtrPlayerView) {
  useFlightsOnChange(gameState, plan);
}
