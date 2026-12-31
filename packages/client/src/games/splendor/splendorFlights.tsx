import type {
  SplendorCardView,
  SplendorGem,
  SplendorPlayerRowView,
  SplendorPlayerView,
} from 'shared';
import { fly, seatAnchor, useFlightsOnChange } from '../../components/game-kit';
import { SplendorCardFace } from './components/SplendorCardFace';
import { SplendorChip } from './components/SplendorChip';
import { SplendorNobleTile } from './components/SplendorNobleTile';
import { SPLENDOR_GEMS } from './splendorUtils';

type Level = 1 | 2 | 3;
type ChipKind = SplendorGem | 'gold';

/** Flight anchor keys for Splendor's table. */
export const splAnchor = {
  bank: (kind: ChipKind) => `spl-bank:${kind}`,
  deck: (level: Level) => `spl-deck:${level}`,
  slot: (level: Level, slot: number) => `spl-slot:${level}:${slot}`,
  noble: (id: string) => `spl-noble:${id}`,
  hand: (playerId: string) => `spl-hand:${playerId}`,
};

const CHIP_KINDS: ChipKind[] = [...SPLENDOR_GEMS, 'gold'];
const STAGGER = 220;

function held(player: SplendorPlayerRowView, kind: ChipKind) {
  return kind === 'gold' ? player.gold : player.gems[kind];
}

function reservedIds(player: SplendorPlayerRowView) {
  const ids = new Set<string>();
  for (const slot of player.reservedSlots) {
    if (slot && !('hidden' in slot)) ids.add(slot.id);
  }
  return ids;
}

function reservedTotal(player: SplendorPlayerRowView) {
  return player.reservedSlots.filter(Boolean).length;
}

/** Who ended up with a card that left the table. */
function takerOf(card: SplendorCardView, prev: SplendorPlayerView, next: SplendorPlayerView) {
  for (const player of next.players) {
    const before = prev.players.find((p) => p.id === player.id);
    if (!before) continue;
    const bought =
      player.purchasedCards.some((c) => c.id === card.id) &&
      !before.purchasedCards.some((c) => c.id === card.id);
    const reserved = reservedIds(player).has(card.id) && !reservedIds(before).has(card.id);
    if (bought || reserved) return player;
  }
  return null;
}

function planFlights(prev: SplendorPlayerView, next: SplendorPlayerView, myId: string) {
  // A new game or a resync is not a move: nothing to show.
  if (prev.players.length !== next.players.length) return;
  if (next.deckSizes.some((n, i) => n > prev.deckSizes[i])) return;

  /** The viewer's own pieces land in their dock; everyone else's on their seat. */
  const seatOf = (playerId: string) =>
    playerId === myId ? [splAnchor.hand(playerId), seatAnchor(playerId)] : seatAnchor(playerId);

  // Tokens between the bank and each player.
  for (const player of next.players) {
    const before = prev.players.find((p) => p.id === player.id);
    if (!before) continue;
    let order = 0;
    for (const kind of CHIP_KINDS) {
      const delta = held(player, kind) - held(before, kind);
      for (let i = 0; i < Math.abs(delta); i += 1) {
        const taking = delta > 0;
        fly({
          node: <SplendorChip kind={kind} size="fluid" />,
          from: taking ? splAnchor.bank(kind) : seatOf(player.id),
          to: taking ? seatOf(player.id) : splAnchor.bank(kind),
          size: taking ? 'from' : 'to',
          delay: order * STAGGER,
        });
        order += 1;
      }
    }
  }

  // Cards that left the table, and the card dealt into the gap.
  const rowChanged = [false, false, false];
  for (const level of [1, 2, 3] as const) {
    const before = prev.visible[level - 1];
    const after = next.visible[level - 1];
    before.forEach((card, slot) => {
      const now = after[slot] ?? null;
      if (!card || now?.id === card.id) return;
      rowChanged[level - 1] = true;
      const taker = takerOf(card, prev, next);
      if (taker) {
        fly({
          node: <SplendorCardFace card={card} size="fluid" />,
          from: splAnchor.slot(level, slot),
          to: seatOf(taker.id),
          duration: 1400,
        });
      }
      if (now) {
        fly({
          node: <SplendorCardFace level={level} faceDown size="fluid" />,
          from: splAnchor.deck(level),
          to: splAnchor.slot(level, slot),
          delay: 750,
          duration: 1000,
          fade: false,
          reveal: true,
        });
      }
    });
  }

  // A card reserved straight from a deck travels face down.
  for (const level of [1, 2, 3] as const) {
    if (rowChanged[level - 1] || next.deckSizes[level - 1] >= prev.deckSizes[level - 1]) continue;
    const taker = next.players.find((player) => {
      const before = prev.players.find((p) => p.id === player.id);
      return before != null && reservedTotal(player) > reservedTotal(before);
    });
    if (!taker) continue;
    fly({
      node: <SplendorCardFace level={level} faceDown size="fluid" />,
      from: splAnchor.deck(level),
      to: seatOf(taker.id),
      duration: 1400,
    });
  }

  // A noble visits.
  for (const noble of prev.nobles) {
    if (next.nobles.some((n) => n.id === noble.id)) continue;
    const host = next.players.find((p) => p.nobles.some((n) => n.id === noble.id));
    if (!host) continue;
    fly({
      node: <SplendorNobleTile noble={noble} />,
      from: splAnchor.noble(noble.id),
      to: seatOf(host.id),
      delay: 950,
      duration: 1600,
    });
  }
}

/** Shows every player's move as pieces travelling across the table. */
export function useSplendorFlights(gameState: SplendorPlayerView, myId: string) {
  useFlightsOnChange(gameState, (prev, next) => planFlights(prev, next, myId));
}
