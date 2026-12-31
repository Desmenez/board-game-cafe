import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type {
  KingdominoLineSlot,
  KingdominoMotion,
  KingdominoOrientation,
  KingdominoPlayerView,
  KingdominoPublicPlayer,
} from 'shared';
import { cue } from '../../components/game-motion/sound';
import { fly, seatAnchor, useFlightsOnChange, type FlySpot } from '../../components/game-kit';
import { kingdominoDominoUrls, kingdominoKingUrl } from './art';
import { kdAnchor } from './labels';

const PLACE_FLY_MS = 1300;
const KING_FLY_MS = 1200;
const SHIFT_FLY_MS = 1000;
const DEAL_FLY_MS = 1000;
const DEAL_GAP_MS = 170;
const SOUND_KEY = 'kingdomino.sound';

/** A domino on its way from the market to a kingdom. */
type Arrival = { dominoNumber: number; playerId: string; prevTotal: number };

function reducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function placedNumbers(player: KingdominoPublicPlayer) {
  const numbers = new Set<number>();
  for (const cell of Object.values(player.kingdom.cells)) {
    if (cell.dominoNumber != null) numbers.add(cell.dominoNumber);
  }
  return numbers;
}

function cellCount(view: KingdominoPlayerView) {
  return view.players.reduce(
    (total, player) => total + Object.keys(player.kingdom.cells).length,
    0,
  );
}

/** A new game or a resync is not a move. */
function isReset(prev: KingdominoPlayerView, next: KingdominoPlayerView) {
  return prev.players.length !== next.players.length || cellCount(next) < cellCount(prev);
}

function newPlacements(prev: KingdominoPlayerView, next: KingdominoPlayerView): Arrival[] {
  const arrivals: Arrival[] = [];
  for (const player of next.players) {
    const before = prev.players.find((item) => item.id === player.id);
    if (!before) continue;
    const had = placedNumbers(before);
    for (const dominoNumber of placedNumbers(player)) {
      if (had.has(dominoNumber)) continue;
      arrivals.push({ dominoNumber, playerId: player.id, prevTotal: before.scoreLive.total });
    }
  }
  return arrivals;
}

const TURN: Record<KingdominoOrientation, string> = {
  0: '0deg',
  90: '90deg',
  180: '180deg',
  270: '270deg',
};

/** A whole domino, turned the way it will lie in the kingdom. */
function dominoInAir(number: number, orientation: KingdominoOrientation) {
  const upright = orientation === 90 || orientation === 270;
  return (
    <span className="kd-fly-domino" data-upright={upright || undefined}>
      <img
        src={kingdominoDominoUrls(number).front}
        alt=""
        draggable={false}
        style={{ rotate: TURN[orientation] } as CSSProperties}
      />
    </span>
  );
}

function allSlots(view: KingdominoPlayerView): KingdominoLineSlot[] {
  return [...view.currentLine, ...(view.nextLine ?? [])];
}

function planFlights(
  prev: KingdominoPlayerView,
  next: KingdominoPlayerView,
  slotRects: ReadonlyMap<number, DOMRect>,
  land: (dominoNumber: number) => void,
) {
  if (isReset(prev, next)) return;

  // 1. A domino leaves the market for its kingdom.
  for (const arrival of newPlacements(prev, next)) {
    const { dominoNumber, playerId } = arrival;
    const squares = document.querySelectorAll(
      `[data-kd-board="main"][data-kd-kingdom="${CSS.escape(playerId)}"] [data-kd-domino="${dominoNumber}"]`,
    );
    let to: FlySpot = [kdAnchor.mini(playerId), seatAnchor(playerId)];
    let orientation: KingdominoOrientation = 0;
    const onTable = squares.length === 2;
    if (onTable) {
      const a = squares[0]!.getBoundingClientRect();
      const b = squares[1]!.getBoundingClientRect();
      const left = Math.min(a.left, b.left);
      const top = Math.min(a.top, b.top);
      to = new DOMRect(
        left,
        top,
        Math.max(a.right, b.right) - left,
        Math.max(a.bottom, b.bottom) - top,
      );
      const player = next.players.find((item) => item.id === playerId);
      const cell = Object.values(player?.kingdom.cells ?? {}).find(
        (item) => item.dominoNumber === dominoNumber,
      );
      orientation = cell?.orientation ?? 0;
    }
    const inAir = fly({
      node: dominoInAir(dominoNumber, orientation),
      from: kdAnchor.slot(dominoNumber),
      to,
      size: onTable ? 'to' : 'from',
      duration: PLACE_FLY_MS,
      fade: !onTable,
      onLand: () => land(dominoNumber),
    });
    if (!inAir) land(dominoNumber);
  }

  // 2. A king is set on the domino its player claimed.
  const before = new Map(allSlots(prev).map((slot) => [slot.dominoNumber, slot] as const));
  for (const slot of allSlots(next)) {
    if (slot.kingId == null) continue;
    const was = before.get(slot.dominoNumber);
    if (!was || was.kingId != null) continue;
    const king = next.kings.find((item) => item.id === slot.kingId);
    if (!king) continue;
    fly({
      node: <img className="kd-fly-king" src={kingdominoKingUrl(king.color)} alt="" />,
      from: [seatAnchor(king.playerId)],
      to: kdAnchor.king(slot.dominoNumber),
      size: 'to',
      duration: KING_FLY_MS,
      fade: false,
      reveal: 'place',
    });
  }

  // 3. The claimed line moves over to become this round's line.
  const prevNext = new Set((prev.nextLine ?? []).map((slot) => slot.dominoNumber));
  const prevCurrent = new Set(prev.currentLine.map((slot) => slot.dominoNumber));
  let shifted = 0;
  for (const slot of next.currentLine) {
    const number = slot.dominoNumber;
    if (!prevNext.has(number) || prevCurrent.has(number)) continue;
    const from = slotRects.get(number);
    if (!from) continue;
    const rider = before.get(number)?.kingId;
    const king = rider ? next.kings.find((item) => item.id === rider) : null;
    shifted += 1;
    fly({
      node: (
        <span className="kd-fly-slot">
          <img src={kingdominoDominoUrls(number).front} alt="" draggable={false} />
          {king ? (
            <img className="kd-fly-slot__king" src={kingdominoKingUrl(king.color)} alt="" />
          ) : null}
        </span>
      ),
      from,
      to: kdAnchor.slot(number),
      duration: SHIFT_FLY_MS,
      fade: false,
      pulse: false,
      reveal: 'place',
    });
  }

  // 4. New dominoes are dealt from the pile and turned face up.
  if (prev.currentLine.length === 0) return;
  let dealt = 0;
  for (const slot of next.nextLine ?? []) {
    const number = slot.dominoNumber;
    if (prevNext.has(number) || prevCurrent.has(number)) continue;
    fly({
      node: (
        <img
          className="kd-fly-back"
          src={kingdominoDominoUrls(number).back}
          alt=""
          draggable={false}
        />
      ),
      from: kdAnchor.pile,
      to: kdAnchor.slot(number),
      size: 'to',
      delay: (shifted > 0 ? SHIFT_FLY_MS * 0.7 : 0) + dealt * DEAL_GAP_MS,
      duration: DEAL_FLY_MS,
      fade: false,
      reveal: true,
    });
    dealt += 1;
  }
}

/** The game's sound cues, with the same mute setting the game always used. */
function useKingdominoSound(event: KingdominoMotion | undefined) {
  const [sound, setSound] = useState(() => {
    try {
      return localStorage.getItem(SOUND_KEY) !== '0';
    } catch {
      return true;
    }
  });
  const audio = useRef<AudioContext | null>(null);
  const seen = useRef(event?.seq ?? 0);

  useEffect(() => {
    if (!sound) return;
    const unlock = () => {
      if (!window.AudioContext) return;
      const ctx = (audio.current ??= new AudioContext());
      if (ctx.state === 'suspended') void ctx.resume();
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [sound]);

  useEffect(
    () => () => {
      void audio.current?.close();
      audio.current = null;
    },
    [],
  );

  useEffect(() => {
    const prev = seen.current;
    seen.current = event?.seq ?? 0;
    if (!event || event.seq !== prev + 1 || !event.moves.length || document.hidden) return;
    if (!sound || !audio.current) return;
    const kind = event.moves[0]?.kind;
    cue(audio.current, kind === 'place' ? 'play' : kind === 'discard' ? 'challenge' : 'draw');
  }, [event, sound]);

  const toggle = () => {
    if (!sound) {
      if (window.AudioContext) {
        const ctx = (audio.current ??= new AudioContext());
        if (ctx.state === 'suspended') void ctx.resume();
        cue(ctx, 'draw');
      }
    } else if (audio.current) {
      void audio.current.suspend();
    }
    try {
      localStorage.setItem(SOUND_KEY, sound ? '0' : '1');
    } catch {
      /* Storage may be unavailable. */
    }
    setSound(!sound);
  };

  return { sound, toggle };
}

/**
 * Shows each move as pieces travelling: a king onto the domino it claims, a domino
 * from the market into its kingdom, the claimed line moving over and new dominoes
 * dealt from the pile. A kingdom's new squares and its score wait for the domino.
 */
export function useKingdominoMotion(view: KingdominoPlayerView) {
  const [seen, setSeen] = useState(view);
  const [arriving, setArriving] = useState<Arrival[]>([]);

  if (view !== seen) {
    setSeen(view);
    if (isReset(seen, view)) {
      setArriving([]);
    } else if (!reducedMotion()) {
      const fresh = newPlacements(seen, view);
      if (fresh.length > 0) setArriving((current) => [...current, ...fresh]);
    }
  }

  // Where each market domino was before this update: the line that moves over starts there.
  const slotRects = useRef(new Map<number, DOMRect>());

  useFlightsOnChange(view, (prev, next) => {
    planFlights(prev, next, slotRects.current, (dominoNumber) =>
      setArriving((current) => current.filter((item) => item.dominoNumber !== dominoNumber)),
    );
  });

  useLayoutEffect(() => {
    const rects = slotRects.current;
    rects.clear();
    for (const slot of [...view.currentLine, ...(view.nextLine ?? [])]) {
      const el = document.querySelector(`[data-fly-anchor="${kdAnchor.slot(slot.dominoNumber)}"]`);
      const rect = el?.getBoundingClientRect();
      if (rect && rect.width > 0) rects.set(slot.dominoNumber, rect);
    }
  });

  const sound = useKingdominoSound(view.motion);

  const totals: Record<string, number> = {};
  for (const player of view.players) {
    const first = arriving.find((item) => item.playerId === player.id);
    totals[player.id] = first ? first.prevTotal : player.scoreLive.total;
  }

  return {
    /** Dominoes still in the air: their squares stay empty. */
    hiddenDominoes: new Set(arriving.map((item) => item.dominoNumber)),
    /** Each player's score, counting only dominoes that have landed. */
    totals,
    busy: arriving.length > 0,
    sound: sound.sound,
    toggleSound: sound.toggle,
  };
}
