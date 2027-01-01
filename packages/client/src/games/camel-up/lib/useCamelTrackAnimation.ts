import { useEffect, useReducer } from 'react';
import {
  CAMEL_UP_TRACK_LENGTH,
  type CamelUpDesertEffect,
  type CamelUpDesertTileOnTrack,
  type CamelUpLastRoll,
  type CamelUpPlayerView,
} from 'shared';
import {
  buildCamelMovePath,
  extractMovingStack,
  isInitialLegTrack,
  tracksEqual,
  trackWithoutMovingStack,
  type CamelTrackView,
} from './camelUpTrackMove';

/** The die is shown first: it leaves the pyramid and lands before the camel walks. */
export const CAMEL_DIE_MS = 1300;
/** One space of walking. */
export const CAMEL_STEP_MS = 560;
/** Extra time the stack stands on a desert tile, so the tile is seen to send it on. */
export const CAMEL_DESERT_PAUSE_MS = 450;
/** More rolls than this waiting to be shown: skip ahead instead of falling behind. */
const MAX_WAITING = 3;

export type MovingStackState = {
  colors: CamelUpPlayerView['track'][number]['colors'];
  space: number;
  pathIndex: number;
  path: number[];
  finalTrack: CamelTrackView;
  /** The desert tile this walk lands on, and the step of `path` that reaches it. */
  desert: { space: number; effect: CamelUpDesertEffect; pathIndex: number } | null;
};

type Update = {
  track: CamelTrackView;
  roll: CamelUpLastRoll | null;
  desertTiles: CamelUpDesertTileOnTrack[];
};

type State = {
  /** Identifies the last update taken in. */
  key: string;
  /** The track as it stood after the last move that finished. */
  settled: CamelTrackView;
  /** Updates that arrived while a stack was still walking. */
  waiting: Update[];
  moving: MovingStackState | null;
  /** What the board draws under the walking stack. */
  display: CamelTrackView;
};

type Action = { type: 'incoming'; key: string; update: Update } | { type: 'step' };

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function updateKey(track: CamelTrackView, roll: CamelUpLastRoll | null): string {
  const rollPart = roll ? `${roll.color}:${roll.value}:${roll.legEnded ? 1 : 0}` : 'none';
  return `${rollPart}|${JSON.stringify(track)}`;
}

/** The walk that turns `settled` into this update's track, or null when nothing walks. */
function planMove(settled: CamelTrackView, update: Update) {
  const { track, roll, desertTiles } = update;
  if (!roll || prefersReducedMotion()) return null;
  // A new leg puts every camel back on the start; that is not a walk.
  if (isInitialLegTrack(track) || tracksEqual(settled, track)) return null;

  const extracted = extractMovingStack(settled, roll.color);
  if (!extracted) return null;

  // A mirage can return the stack to where it started (path e.g. [5, 6, 5]); still a walk.
  const path = buildCamelMovePath(extracted.fromSpace, roll.value, desertTiles);
  if (path.length <= 1) return null;

  const landing = Math.min(extracted.fromSpace + roll.value, CAMEL_UP_TRACK_LENGTH);
  const tile = desertTiles.find((desert) => desert.space === landing);
  const landingIndex = path.indexOf(landing, 1);

  return {
    display: trackWithoutMovingStack(settled, extracted.fromSpace, extracted.staying),
    moving: {
      colors: extracted.moving,
      space: path[0]!,
      pathIndex: 0,
      path,
      finalTrack: track,
      desert:
        tile && landingIndex > 0
          ? { space: landing, effect: tile.effect, pathIndex: landingIndex }
          : null,
    } satisfies MovingStackState,
  };
}

/** Starts the next waiting update that has something to walk; settles the ones that do not. */
function startNext(state: State): State {
  let settled = state.settled;
  let waiting = state.waiting;
  while (waiting.length > 0) {
    const [update, ...rest] = waiting;
    waiting = rest;
    const plan = planMove(settled, update!);
    if (plan) return { ...state, settled, waiting, ...plan };
    settled = update!.track;
  }
  return { ...state, settled, waiting, moving: null, display: settled };
}

function reduce(state: State, action: Action): State {
  if (action.type === 'incoming') {
    const waiting = [...state.waiting, action.update];
    if (waiting.length > MAX_WAITING) {
      // Too far behind: show the table as it is now.
      return {
        key: action.key,
        settled: action.update.track,
        waiting: [],
        moving: null,
        display: action.update.track,
      };
    }
    const next = { ...state, key: action.key, waiting };
    return state.moving ? next : startNext(next);
  }

  const moving = state.moving;
  if (!moving) return state;
  if (moving.pathIndex >= moving.path.length - 1) {
    return startNext({ ...state, settled: moving.finalTrack, moving: null });
  }
  const pathIndex = moving.pathIndex + 1;
  return { ...state, moving: { ...moving, pathIndex, space: moving.path[pathIndex]! } };
}

/**
 * Shows each roll as a walk: the rolled camel and its riders leave their stack, step
 * space by space, pause on a desert tile before it sends them one more space, and settle. Rolls that arrive
 * while a stack is still walking wait their turn.
 */
export function useCamelTrackAnimation(
  track: CamelTrackView,
  lastRoll: CamelUpLastRoll | null,
  desertTiles: CamelUpDesertTileOnTrack[],
): {
  displayTrack: CamelTrackView;
  movingStack: MovingStackState | null;
  isAnimating: boolean;
} {
  const key = updateKey(track, lastRoll);
  const [state, dispatch] = useReducer(
    reduce,
    null,
    (): State => ({ key, settled: track, waiting: [], moving: null, display: track }),
  );
  if (state.key !== key) {
    dispatch({ type: 'incoming', key, update: { track, roll: lastRoll, desertTiles } });
  }

  const walking = state.moving !== null;
  const pathIndex = state.moving?.pathIndex ?? 0;
  const onDesert = state.moving?.desert?.pathIndex === pathIndex;
  useEffect(() => {
    if (!walking) return undefined;
    const wait = pathIndex === 0 ? CAMEL_DIE_MS : CAMEL_STEP_MS;
    const timer = window.setTimeout(
      () => dispatch({ type: 'step' }),
      onDesert ? wait + CAMEL_DESERT_PAUSE_MS : wait,
    );
    return () => window.clearTimeout(timer);
  }, [walking, pathIndex, onDesert, state.moving?.finalTrack]);

  return {
    displayTrack: state.display,
    movingStack: state.moving,
    isAnimating: walking || state.waiting.length > 0 || state.key !== key,
  };
}
