import { useEffect, useRef, useState } from 'react';
import {
  heyThatsMyFishCell,
  type HeyThatsMyFishArtKey,
  type HeyThatsMyFishColor,
  type HeyThatsMyFishFishValue,
  type HeyThatsMyFishPlayerView,
} from 'shared';
import { fly, seatAnchor, useFlightsOnChange } from '../../components/game-kit';
import { htmfAnchor, htmfPenguinSrc, htmfTileSrc } from './art';

const TILE_FLY_MS = 1200;
const PLACE_FLY_MS = 1200;
/** A beat between a penguin stepping off its tile and the tile being lifted. */
const AFTER_WALK_MS = 150;
const STRANDED_GAP_MS = 350;

/** A tile on its way from the floe to the player who collected it. */
type Catch = {
  hexId: number;
  fish: HeyThatsMyFishFishValue;
  artKey: HeyThatsMyFishArtKey | null;
  playerId: string;
  /** A stranded penguin leaves with its tile. */
  rider: { id: string; color: HeyThatsMyFishColor } | null;
  /** ms the tile stays on the floe before it is lifted. */
  delay: number;
  flying: boolean;
};

type Walk = { hexId: number; ms: number };

function reducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function walkMs(fromHexId: number, toHexId: number) {
  const from = heyThatsMyFishCell(fromHexId);
  const to = heyThatsMyFishCell(toHexId);
  if (!from || !to) return 1200;
  const steps = from.row === to.row ? Math.abs(from.q2 - to.q2) / 2 : Math.abs(from.row - to.row);
  return Math.min(1500, 900 + steps * 130);
}

function iceCount(view: HeyThatsMyFishPlayerView) {
  return view.hexes.reduce((total, hex) => total + (hex.fish > 0 ? 1 : 0), 0);
}

function plan(prev: HeyThatsMyFishPlayerView, next: HeyThatsMyFishPlayerView) {
  const walks: Record<string, Walk> = {};
  const catches: Catch[] = [];
  // A new game or a resync is not a move.
  const reset =
    iceCount(next) > iceCount(prev) || prev.playerOrder.length !== next.playerOrder.length;
  if (reset || reducedMotion()) return { reset, walks, catches };

  let longestWalk = 0;
  for (const penguin of next.penguins) {
    const before = prev.penguins.find((item) => item.id === penguin.id);
    if (before?.hexId == null || penguin.hexId == null || before.hexId === penguin.hexId) continue;
    const ms = walkMs(before.hexId, penguin.hexId);
    walks[penguin.id] = { hexId: penguin.hexId, ms };
    longestWalk = Math.max(longestWalk, ms);
  }

  let stranded = 0;
  for (const hex of next.hexes) {
    const before = prev.hexes[hex.id];
    if (!before || before.fish === 0 || hex.fish !== 0) continue;
    const stoodHere = prev.penguins.find((penguin) => penguin.hexId === hex.id);
    const stillOnIce =
      stoodHere != null &&
      next.penguins.find((penguin) => penguin.id === stoodHere.id)?.hexId != null;
    const afterWalk = longestWalk > 0 ? longestWalk + AFTER_WALK_MS : 0;
    catches.push({
      hexId: hex.id,
      fish: before.fish,
      artKey: before.artKey,
      // A tile nobody stood on was the mover's destination: they were stranded on arrival.
      playerId: stoodHere?.playerId ?? prev.activePlayerId,
      rider: stoodHere && !stillOnIce ? { id: stoodHere.id, color: stoodHere.color } : null,
      delay: stillOnIce ? afterWalk : afterWalk + 500 + STRANDED_GAP_MS * stranded++,
      flying: false,
    });
  }
  return { reset, walks, catches };
}

function placeFlights(prev: HeyThatsMyFishPlayerView, next: HeyThatsMyFishPlayerView) {
  if (prev.phase !== 'placement') return;
  for (const penguin of next.penguins) {
    if (penguin.hexId == null) continue;
    const before = prev.penguins.find((item) => item.id === penguin.id);
    if (!before || before.hexId != null) continue;
    fly({
      node: (
        <img
          className="htmf-fly-penguin"
          src={htmfPenguinSrc(penguin.color)}
          alt=""
          draggable={false}
        />
      ),
      from: [htmfAnchor.colony(penguin.playerId), seatAnchor(penguin.playerId)],
      to: htmfAnchor.penguin(penguin.id),
      size: 'to',
      duration: PLACE_FLY_MS,
      fade: false,
      reveal: 'place',
    });
  }
}

/**
 * Plays each move in steps: the penguin walks, the tile it left is lifted and carried
 * to its new owner, and the score changes when the tile arrives. Until then the floe
 * and the scores show what the table looked like before.
 */
export function useHtmfMotion(view: HeyThatsMyFishPlayerView) {
  const [seen, setSeen] = useState(view);
  const [catches, setCatches] = useState<Catch[]>([]);
  const [walks, setWalks] = useState<Record<string, Walk>>({});

  if (view !== seen) {
    setSeen(view);
    const next = plan(seen, view);
    if (next.reset) {
      setCatches([]);
      setWalks({});
    } else {
      if (next.catches.length > 0) setCatches((current) => [...current, ...next.catches]);
      if (Object.keys(next.walks).length > 0)
        setWalks((current) => ({ ...current, ...next.walks }));
    }
  }

  useFlightsOnChange(view, placeFlights);

  const timers = useRef(new Map<number, number>());

  useEffect(() => {
    const pending = timers.current;
    for (const [hexId, timer] of pending) {
      if (catches.some((item) => item.hexId === hexId)) continue;
      window.clearTimeout(timer);
      pending.delete(hexId);
    }
    for (const item of catches) {
      if (item.flying || pending.has(item.hexId)) continue;
      const timer = window.setTimeout(() => {
        pending.delete(item.hexId);
        const land = () =>
          setCatches((current) => current.filter((other) => other.hexId !== item.hexId));
        const inAir = fly({
          node: (
            <span className="htmf-fly-tile">
              <img src={htmfTileSrc(item.artKey, item.fish)} alt="" draggable={false} />
              {item.rider ? (
                <img
                  className="htmf-fly-tile__rider"
                  src={htmfPenguinSrc(item.rider.color)}
                  alt=""
                  draggable={false}
                />
              ) : null}
            </span>
          ),
          from: htmfAnchor.hex(item.hexId),
          to: [htmfAnchor.catch(item.playerId), seatAnchor(item.playerId)],
          duration: TILE_FLY_MS,
          onLand: land,
        });
        if (inAir) {
          setCatches((current) =>
            current.map((other) =>
              other.hexId === item.hexId ? { ...other, flying: true } : other,
            ),
          );
        } else {
          land();
        }
      }, item.delay);
      pending.set(item.hexId, timer);
    }
  }, [catches]);

  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const timer of pending.values()) window.clearTimeout(timer);
      pending.clear();
    };
  }, []);

  const waiting = catches.filter((item) => !item.flying);
  const hexes =
    waiting.length === 0
      ? view.hexes
      : view.hexes.map((hex) => {
          const held = waiting.find((item) => item.hexId === hex.id);
          return held ? { ...hex, fish: held.fish, artKey: held.artKey } : hex;
        });

  const scores: Record<string, { fish: number; tiles: number }> = {};
  for (const player of view.players) {
    const owed = catches.filter((item) => item.playerId === player.id);
    scores[player.id] = {
      fish: player.fishScore - owed.reduce((total, item) => total + item.fish, 0),
      tiles: player.tileScore - owed.length,
    };
  }

  return {
    /** The floe, with tiles that are about to be lifted still in place. */
    hexes,
    /** Stranded penguins still standing on a tile that is about to be lifted. */
    riders: waiting.flatMap((item) => (item.rider ? [{ ...item.rider, hexId: item.hexId }] : [])),
    /** Each player's score, counting only tiles that have arrived. */
    scores,
    /** How long each penguin's current walk takes. */
    walkMs: (penguinId: string, hexId: number) =>
      walks[penguinId]?.hexId === hexId ? walks[penguinId].ms : 0,
    busy: catches.length > 0,
  };
}
