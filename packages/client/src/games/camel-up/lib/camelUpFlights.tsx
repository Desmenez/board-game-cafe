import { CAMEL_UP_TRACK_LENGTH, type CamelUpPlayerView } from 'shared';
import { fly, seatAnchor } from '../../../components/game-kit';
import { CamelCoin, CamelDie } from '../components/CamelToken';
import { camelUpDesertTileUrl, camelUpFaceDownBetUrl, camelUpLegBetTileUrl } from './assetMeta';
import {
  CAMEL_PYRAMID_ANCHOR,
  camelDesertAnchor,
  camelDieAnchor,
  camelLegStackAnchor,
  camelOverallAnchor,
  camelSpaceAnchor,
} from './camelUpAnchors';
import { extractMovingStack } from './camelUpTrackMove';
import { CAMEL_DIE_MS, CAMEL_STEP_MS } from './useCamelTrackAnimation';

const STEP_MS = 1300;

/**
 * What visibly travels after an update: the die out of the pyramid and the coin it
 * pays, a leg tile to whoever took it, a desert tile onto the track, a race card
 * onto its pile, and the coin a desert tile earns when camels land on it.
 */
export function camelUpFlights(prev: CamelUpPlayerView, next: CamelUpPlayerView) {
  if (prev.phase === 'game_over') return;
  const actor = prev.activePlayerId;

  const die = next.rolledDice[next.rolledDice.length - 1];
  if (die && next.leg === prev.leg && next.rolledDice.length === prev.rolledDice.length + 1) {
    fly({
      node: <CamelDie color={die.color} value={die.value} />,
      from: CAMEL_PYRAMID_ANCHOR,
      to: camelDieAnchor(die.color),
      size: 'to',
      duration: CAMEL_DIE_MS - 100,
      fade: false,
      reveal: true,
    });
    if (actor) {
      fly({
        node: <CamelCoin />,
        from: CAMEL_PYRAMID_ANCHOR,
        to: seatAnchor(actor),
        duration: STEP_MS,
        delay: 250,
      });
    }

    const moving = extractMovingStack(prev.track, die.color);
    if (moving) {
      const landing = Math.min(moving.fromSpace + die.value, CAMEL_UP_TRACK_LENGTH);
      const tile = prev.desertTiles.find((desert) => desert.space === landing);
      if (tile) {
        // The coin is paid when the camels arrive, so it only appears then.
        const owner = tile.playerId;
        window.setTimeout(
          () =>
            fly({
              node: <CamelCoin />,
              from: camelSpaceAnchor(landing),
              to: seatAnchor(owner),
              duration: STEP_MS,
            }),
          CAMEL_DIE_MS + die.value * CAMEL_STEP_MS,
        );
      }
    }
  }

  for (const player of next.players) {
    const before = prev.players.find((other) => other.id === player.id);
    if (player.legBet && !before?.legBet) {
      fly({
        node: (
          <img
            className="cu-fly-img"
            src={camelUpLegBetTileUrl(player.legBet.color, player.legBet.value)}
            alt=""
          />
        ),
        from: camelLegStackAnchor(player.legBet.color),
        to: seatAnchor(player.id),
        duration: STEP_MS,
      });
    }
  }

  for (const tile of next.desertTiles) {
    const before = prev.desertTiles.find((other) => other.playerId === tile.playerId);
    if (before && before.space === tile.space && before.effect === tile.effect) continue;
    fly({
      node: <img className="cu-fly-img" src={camelUpDesertTileUrl(tile.effect)} alt="" />,
      from: seatAnchor(tile.playerId),
      to: camelDesertAnchor(tile.space),
      size: 'to',
      duration: STEP_MS,
      fade: false,
      reveal: 'place',
    });
  }

  for (const kind of ['winner', 'loser'] as const) {
    const key = kind === 'winner' ? 'overallWinnerPlacements' : 'overallLoserPlacements';
    const now = next[key] ?? [];
    const was = prev[key] ?? [];
    if (now.length > was.length) {
      fly({
        node: <img className="cu-fly-img" src={camelUpFaceDownBetUrl()} alt="" />,
        from: seatAnchor(now[now.length - 1]!.playerId),
        to: camelOverallAnchor(kind),
        size: 'to',
        duration: STEP_MS,
      });
    }
  }
}
