import type { FugitiveDrawPile, FugitivePlayerView } from 'shared';
import { fly, seatAnchor } from '../../../components/game-kit';
import { FugitiveCardFace } from '../components/FugitiveCardFace';
import { FUGITIVE_HIDDEN_ANCHOR, fugitivePileAnchor, fugitiveSlotAnchor } from './fugitiveAnchors';

const PILES: FugitiveDrawPile[] = ['pile1', 'pile2', 'pile3'];
const STEP_MS = 1300;

/**
 * What visibly travels after an update: the other player's draw, the Fugitive's
 * new hideout (seen from the Marshal's side) and every guessed number.
 * `onGuessLanded` is called once the guess has reached the trail, or at once
 * when nothing could be shown.
 */
export function fugitiveFlights(
  prev: FugitivePlayerView,
  next: FugitivePlayerView,
  myId: string,
  onGuessLanded: (seq: number) => void,
) {
  if (prev.phase === 'game_over' || next.hideouts.length < prev.hideouts.length) return;

  for (const pile of PILES) {
    if (next.deckCounts[pile] < prev.deckCounts[pile] && prev.activePlayerId !== myId) {
      fly({
        node: <FugitiveCardFace faceDown />,
        from: fugitivePileAnchor(pile),
        to: seatAnchor(prev.activePlayerId),
        duration: STEP_MS,
      });
    }
  }

  if (next.myRole !== 'fugitive') {
    const known = new Set(prev.hideouts.map((slot) => slot.instanceId));
    const placed = next.hideouts.filter((slot) => !known.has(slot.instanceId));
    placed.forEach((slot, index) => {
      const to = fugitiveSlotAnchor(slot.instanceId);
      const from = seatAnchor(next.fugitiveId);
      for (let sprint = 0; sprint < slot.sprintCount; sprint += 1) {
        fly({
          node: <FugitiveCardFace faceDown />,
          from,
          to,
          size: 'to',
          duration: STEP_MS,
          delay: index * 500 + (sprint + 1) * 220,
          pulse: false,
        });
      }
      fly({
        node: <FugitiveCardFace value={slot.value} faceDown={slot.value === undefined} />,
        from,
        to,
        size: 'to',
        duration: STEP_MS,
        delay: index * 500,
        fade: false,
        reveal: 'place',
      });
    });
  }

  const guess = next.lastGuess;
  if (guess && next.lastGuessSeq > prev.lastGuessSeq) {
    const seq = next.lastGuessSeq;
    let flew = false;
    guess.numbers.forEach((number, index) => {
      const slot = guess.hit ? next.hideouts.find((hideout) => hideout.value === number) : null;
      const last = index === guess.numbers.length - 1;
      const shown = fly({
        node: (
          <span className="fug-probe" data-hit={guess.hit}>
            <span>{number}</span>
          </span>
        ),
        from: seatAnchor(guess.by),
        to: slot ? fugitiveSlotAnchor(slot.instanceId) : FUGITIVE_HIDDEN_ANCHOR,
        size: 'to',
        duration: STEP_MS,
        delay: index * 180,
        onLand: last ? () => onGuessLanded(seq) : undefined,
      });
      if (last) flew = shown;
    });
    if (!flew) onGuessLanded(seq);
  }
}
