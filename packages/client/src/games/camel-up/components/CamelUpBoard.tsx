import type { CSSProperties } from 'react';
import { CAMEL_UP_TRACK_LENGTH, type CamelUpDesertEffect, type CamelUpPlayerView } from 'shared';
import { flyAnchor } from '../../../components/game-kit';
import { PlayerAvatar } from '../../../components/player-avatar';
import { camelUpDesertTileUrl, camelUpMapUrl } from '../lib/assetMeta';
import { camelDesertAnchor, camelSpaceAnchor } from '../lib/camelUpAnchors';
import { DESERT_LABEL } from '../lib/camelMeta';
import type { CamelTrackView } from '../lib/camelUpTrackMove';
import { trackSpaceStyle } from '../lib/trackPositions';
import type { MovingStackState } from '../lib/useCamelTrackAnimation';
import { CamelStack } from './CamelToken';

const SPACES = Array.from({ length: CAMEL_UP_TRACK_LENGTH }, (_, index) => index + 1);

type Props = {
  track: CamelTrackView;
  movingStack: MovingStackState | null;
  desertTiles: CamelUpPlayerView['desertTiles'];
  players: CamelUpPlayerView['players'];
  myId: string;
  /** Set while the viewer is choosing where their desert tile goes. */
  placing: { effect: CamelUpDesertEffect; space: number | null; spaces: readonly number[] } | null;
  onPickSpace: (space: number) => void;
};

/** The race track: camels, desert tiles and, while placing one, the spaces it may go on. */
export function CamelUpBoard({
  track,
  movingStack,
  desertTiles,
  players,
  myId,
  placing,
  onPickSpace,
}: Props) {
  const nameOf = (id: string) => players.find((player) => player.id === id)?.name ?? '';
  // The tile the walking stack has reached: it flashes and says which way it sends them.
  const hit =
    movingStack?.desert && movingStack.pathIndex >= movingStack.desert.pathIndex
      ? movingStack.desert
      : null;

  return (
    <section className="cu-board" aria-label="สนามแข่ง" data-placing={placing != null || undefined}>
      <img className="cu-board__map" src={camelUpMapUrl()} alt="" decoding="async" />
      {SPACES.map((space) => {
        const stack = track[space]?.colors ?? [];
        const desert = desertTiles.find((tile) => tile.space === space);
        // While relocating, the viewer's tile is already in their hand.
        const lifted = placing != null && desert?.playerId === myId;
        const open = placing?.spaces.includes(space) ?? false;
        const picked = placing?.space === space;
        return (
          <div
            key={space}
            className="cu-space"
            style={trackSpaceStyle(space)}
            data-space={space}
            {...flyAnchor(camelSpaceAnchor(space))}
          >
            {desert && !lifted ? (
              <span
                className="cu-desert"
                data-mine={desert.playerId === myId || undefined}
                data-hit={hit?.space === space || undefined}
                title={`${DESERT_LABEL[desert.effect]} ของ ${nameOf(desert.playerId)}`}
                {...flyAnchor(camelDesertAnchor(space))}
              >
                <img src={camelUpDesertTileUrl(desert.effect)} alt={DESERT_LABEL[desert.effect]} />
                <span className="cu-desert__owner">
                  <PlayerAvatar
                    playerId={desert.playerId}
                    name={nameOf(desert.playerId)}
                    size={16}
                    decorative
                  />
                </span>
              </span>
            ) : null}
            {open ? (
              <button
                type="button"
                className="cu-space__target"
                aria-pressed={picked}
                aria-label={`วาง ${DESERT_LABEL[placing!.effect]} ช่อง ${space}`}
                onClick={() => onPickSpace(space)}
              >
                {picked ? <img src={camelUpDesertTileUrl(placing!.effect)} alt="" /> : null}
              </button>
            ) : null}
            <CamelStack colors={stack} />
          </div>
        );
      })}
      {movingStack ? (
        <div
          className="cu-space cu-space--moving"
          style={
            {
              ...trackSpaceStyle(movingStack.space),
              // Walks over the camels already standing on the space it is passing.
              '--cu-under': track[movingStack.space]?.colors.length ?? 0,
            } as CSSProperties
          }
        >
          {hit ? (
            <span className="cu-bounce" data-effect={hit.effect} aria-hidden>
              {hit.effect === 'oasis' ? '+1' : '−1'}
            </span>
          ) : null}
          <CamelStack colors={movingStack.colors} />
        </div>
      ) : null}
    </section>
  );
}
