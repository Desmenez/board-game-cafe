import { useEffect, useRef, useState } from 'react';
import type { UpOrDownMotion, UpOrDownMotionMove, UpOrDownPlayerView } from 'shared';
import { cue, type GameCue } from '../../components/game-motion/sound';
import { fly, seatAnchor, useFlightsOnChange } from '../../components/game-kit';
import { UP_OR_DOWN_CARD_BACK, upOrDownCardImage } from './art';
import { uodAnchor } from './labels';

const SOUND_KEY = 'up-or-down.sound';
const FLY_MS = 1100;

function cardInAir(card: number | undefined) {
  return (
    <span className="uod-fly-card">
      <img
        src={card != null ? upOrDownCardImage(card) : UP_OR_DOWN_CARD_BACK}
        alt=""
        draggable={false}
      />
    </span>
  );
}

function cueFor(moves: readonly UpOrDownMotionMove[]): GameCue {
  const kind = moves[0]?.kind;
  if (kind === 'discard') return 'challenge';
  if (kind === 'play' || kind === 'place') return 'play';
  if (kind === 'take') return 'reward';
  return 'draw';
}

/** Every player sees where a card went: hand → ring → taken → column, pile → hand. */
function planFlights(move: UpOrDownMotionMove, myId: string) {
  const mine = move.playerId === myId;
  const seat = seatAnchor(move.playerId);

  if (move.kind === 'play' && move.card != null) {
    fly({
      node: cardInAir(move.card),
      from: seat,
      to: uodAnchor.display(move.card),
      size: 'to',
      duration: FLY_MS,
      fade: false,
      reveal: 'place',
    });
    return;
  }

  if (move.kind === 'take' && move.card != null) {
    fly({
      node: cardInAir(move.card),
      from: uodAnchor.display(move.card),
      to: mine ? [uodAnchor.pending, seat] : seat,
      duration: FLY_MS,
      fade: !mine,
      reveal: mine ? 'place' : false,
    });
    return;
  }

  if (move.kind === 'place' && move.card != null) {
    fly({
      node: cardInAir(move.card),
      from: mine ? [uodAnchor.pending, seat] : seat,
      to: [uodAnchor.column(move.card), uodAnchor.tableau(move.playerId), seat],
      size: 'to',
      duration: FLY_MS,
      fade: false,
      reveal: 'place',
    });
    return;
  }

  if (move.kind === 'discard') {
    const copies = Math.min(3, Math.max(1, move.count ?? 1));
    for (let index = 0; index < copies; index += 1) {
      fly({
        node: cardInAir(undefined),
        from: [uodAnchor.tableau(move.playerId), seat],
        to: seat,
        size: 'to',
        delay: index * 120,
        duration: FLY_MS,
      });
    }
    return;
  }

  // draw — the viewer's own card already travels into the hand.
  if (move.kind === 'draw' && !mine) {
    fly({
      node: cardInAir(move.faceDown ? undefined : move.card),
      from: move.faceDown ? uodAnchor.faceDown : uodAnchor.faceUp,
      to: seat,
      duration: FLY_MS,
    });
  }
}

/** Sound cues with the mute setting the game always used (`up-or-down.sound`). */
function useUpOrDownSound(event: UpOrDownMotion | undefined) {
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
    if (sound && audio.current) cue(audio.current, cueFor(event.moves));
  }, [event, sound]);

  const toggleSound = () => {
    if (!sound && window.AudioContext) {
      const ctx = (audio.current ??= new AudioContext());
      if (ctx.state === 'suspended') void ctx.resume();
      cue(ctx, 'draw');
    }
    try {
      localStorage.setItem(SOUND_KEY, sound ? '0' : '1');
    } catch {
      // Private mode: the setting lasts for this visit only.
    }
    setSound(!sound);
  };

  return { sound, toggleSound };
}

export function useUpOrDownMotion(view: UpOrDownPlayerView, myId: string) {
  const event = view.motion;
  useFlightsOnChange(event?.seq ?? 0, (previous, next) => {
    // A resync or a new game is not a move.
    if (!event || next !== previous + 1) return;
    for (const move of event.moves) planFlights(move, myId);
  });
  return useUpOrDownSound(event);
}
