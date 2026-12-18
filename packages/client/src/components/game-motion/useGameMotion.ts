import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cue, type GameCue } from './sound';
import './motion.css';

type Transfer = {
  playerId: string;
  direction: 'to-player' | 'from-player';
  target: Element;
  sizeFrom?: Element;
  image: string;
  label: string;
  copies?: number;
  fromHand?: boolean;
  skipFlight?: boolean;
};
type MotionOptions<M> = {
  event: { seq: number; moves: readonly M[] } | undefined;
  rootSelector: string;
  soundKey: string;
  getCue: (moves: readonly M[]) => GameCue;
  resolve: (root: Element, move: M) => Transfer | null;
};
const flightMs = 860;
const staggerMs = 95;

function flight(root: Element, m: Transfer, active: Set<Animation>) {
  function track(anim: Animation, node?: HTMLElement) {
    active.add(anim);
    anim.onfinish = anim.oncancel = () => {
      active.delete(anim);
      node?.remove();
    };
  }
  const avatar = Array.from(root.querySelectorAll<HTMLElement>('[data-seat]')).find(
    (el) => el.dataset.seat === m.playerId,
  );

  if (!avatar) return 0;
  const outgoing = m.direction === 'from-player';
  const from = outgoing ? avatar : m.target;
  const to = outgoing ? m.target : avatar;
  const point = (e: Element) => {
    const r = e.getBoundingClientRect();
    return [
      Math.max(20, Math.min(innerWidth - 20, r.left + r.width / 2)),
      Math.max(26, Math.min(innerHeight - 26, r.top + r.height / 2)),
    ];
  };
  const [x, y] = m.fromHand ? [innerWidth / 2, innerHeight - 56] : point(from);
  const [u, v] = point(to);

  const n = Math.max(1, Math.min(6, m.copies ?? 1));
  const size = (m.sizeFrom ?? m.target).getBoundingClientRect();
  if (!size.width || !size.height) return 0;
  const profileScale = Math.min(0.35, avatar.getBoundingClientRect().width / size.width);
  if (!m.skipFlight)
    for (let i = 0; i < n; i++) {
      const img = document.createElement('img');
      img.className = 'game-flight';
      img.style.width = size.width + 'px';
      img.style.height = size.height + 'px';
      img.alt = '';
      img.src = m.image;
      document.body.append(img);
      const anim = img.animate(
        [
          {
            transform: `translate(${x}px,${y}px) rotate(0deg) scale(${outgoing && !m.fromHand ? profileScale : 1})`,
            opacity: 1,
          },
          {
            transform: `translate(${x + (u - x) * 0.55}px,${Math.max(size.height / 2, y + (v - y) * 0.55 - 54)}px) rotate(6deg) scale(1)`,
            opacity: 1,
            offset: 0.58,
          },
          {
            transform: `translate(${u}px,${v}px) rotate(0deg) scale(${outgoing ? 1 : profileScale})`,
            opacity: outgoing ? 1 : 0.2,
          },
        ],
        {
          delay: i * staggerMs,
          duration: flightMs,
          easing: 'cubic-bezier(.36,.05,.32,1)',
          fill: 'forwards',
        },
      );
      track(anim, img);
    }
  const delay = outgoing ? 0 : flightMs + (n - 1) * staggerMs - 80;
  track(
    avatar.animate([{ scale: '1' }, { scale: '1.19' }, { scale: '1' }], { duration: 270, delay }),
  );
  const badge = document.createElement('b');
  badge.className = 'game-delta';

  badge.textContent = m.label;
  const [ax, ay] = point(avatar);
  badge.style.left = Math.min(innerWidth - 80, ax + 8) + 'px';
  badge.style.top = ay + 'px';
  document.body.append(badge);
  const pop = badge.animate(
    [
      { opacity: 0, transform: 'translateY(0)' },
      { opacity: 1, offset: 0.2 },
      { opacity: 1, offset: 0.7 },
      { opacity: 0, transform: 'translateY(-38px)' },
    ],
    { delay, duration: 690, fill: 'both' },
  );

  track(pop, badge);
  return flightMs + (n - 1) * staggerMs;
}

export function useGameMotion<M>({
  event,
  rootSelector,
  soundKey,
  getCue,
  resolve,
}: MotionOptions<M>) {
  const active = useRef(new Set<Animation>());
  const [sound, setSound] = useState(() => {
    try {
      return localStorage.getItem(soundKey) !== '0';
    } catch {
      return true;
    }
  });
  const [busy, setBusy] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const ref = useRef<HTMLElement>(null);
  const seen = useRef(event?.seq ?? 0);
  const timer = useRef<number | undefined>(undefined);
  function unlock() {
    if (!window.AudioContext) return;
    const ctx = (audio.current ??= new AudioContext());
    if (ctx.state === 'suspended') void ctx.resume();
  }
  useEffect(() => {
    if (!sound) return;
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [sound]);

  useEffect(() => {
    const animations = active.current;
    return () => {
      for (const anim of animations) anim.cancel();
      animations.clear();
      clearTimeout(timer.current);
      void audio.current?.close();
      audio.current = null;
    };
  }, []);
  useLayoutEffect(() => {
    const prev = seen.current;
    seen.current = event?.seq ?? 0;
    if (!event || event.seq !== prev + 1 || !event.moves.length || document.hidden) return;
    const root = ref.current?.closest<HTMLElement>(rootSelector);
    if (!root) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (sound && audio.current) cue(audio.current, getCue(event.moves));
    if (reduced || typeof Element.prototype.animate !== 'function') return;
    let duration = 0;
    for (const move of event.moves) {
      const transfer = resolve(root, move);
      if (transfer) duration = Math.max(duration, flight(root, transfer, active.current));
    }
    if (!duration) return;
    setBusy(true);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setBusy(false), duration);
  }, [event, sound, rootSelector, getCue, resolve]);
  return {
    ref,
    busy,
    sound,
    mute: () => {
      if (!sound) {
        unlock();
        if (audio.current) cue(audio.current, 'draw');
      } else if (audio.current) void audio.current.suspend();
      try {
        localStorage.setItem(soundKey, sound ? '0' : '1');
      } catch {
        /* Storage may be unavailable. */
      }
      setSound(!sound);
    },
  };
}
