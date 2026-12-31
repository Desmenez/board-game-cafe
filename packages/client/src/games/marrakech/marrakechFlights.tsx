import type { MarrakechPublicPlayer, MarrakechRug } from 'shared';
import { fly, seatAnchor, useFlightsOnChange } from '../../components/game-kit';
import { imageMap } from '../../imageMap';
import { cn } from '../../utils/cn';

/** Flight anchor keys for Marrakech's table. */
export const mkAnchor = {
  rug: (id: number) => `mk-rug:${id}`,
  purse: (playerId: string) => `mk-purse:${playerId}`,
};

/** What is on the table right now (after any hold for the die and Assam's walk). */
export type MarrakechShown = {
  rugs: MarrakechRug[];
  players: MarrakechPublicPlayer[];
};

const COIN_STAGGER = 200;
const MAX_COINS = 6;

function isVertical(rug: MarrakechRug) {
  return Math.abs(rug.cells[0] - rug.cells[1]) !== 1;
}

function planFlights(prev: MarrakechShown, next: MarrakechShown) {
  // A new game or a resync is not a move: nothing to show.
  if (prev.players.length !== next.players.length) return;
  if (next.rugs.length < prev.rugs.length) return;

  // A rug is carried from its owner's seat onto the board.
  const known = new Set(prev.rugs.map((r) => r.id));
  const laid = next.rugs.filter((r) => !known.has(r.id));
  if (laid.length === 1) {
    const rug = laid[0];
    if (rug.ownerId !== '') {
      fly({
        node: (
          <span className={cn('mk-rug mk-rug--fly', isVertical(rug) && 'mk-rug--vert')}>
            <img src={imageMap.marrakech.rugs[rug.color]} alt="" draggable={false} />
          </span>
        ),
        from: seatAnchor(rug.ownerId),
        to: mkAnchor.rug(rug.id),
        size: 'to',
        duration: 1400,
        fade: false,
        reveal: 'place',
      });
    }
  }

  // Tribute: coins leave the payer's purse for the rug owner's.
  const change = (p: MarrakechPublicPlayer) =>
    p.dirhams - (prev.players.find((q) => q.id === p.id)?.dirhams ?? p.dirhams);
  const payer = next.players.find((p) => change(p) < 0);
  const payee = next.players.find((p) => change(p) > 0);
  if (!payer || !payee) return;
  const coins = Math.min(MAX_COINS, change(payee));
  for (let i = 0; i < coins; i += 1) {
    fly({
      node: <img src={imageMap.marrakech.coin1} alt="" className="mk-coin-fly" draggable={false} />,
      from: [mkAnchor.purse(payer.id), seatAnchor(payer.id)],
      to: [mkAnchor.purse(payee.id), seatAnchor(payee.id)],
      delay: i * COIN_STAGGER,
      duration: 1200,
    });
  }
}

/** Shows every player's move as pieces travelling across the table. */
export function useMarrakechFlights(shown: MarrakechShown) {
  useFlightsOnChange(shown, planFlights);
}
