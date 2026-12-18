import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { SpicyMotion, SpicyPlayerView } from 'shared';
import { spicyCardBackUrl, spicyTrophyUrl } from './art';

type Move = SpicyMotion['moves'][number];
const flightMs = 860;
const staggerMs = 95;
const copies = (m: Move) => (m.kind === 'draw' || m.kind === 'play' ? Math.min(6, m.count) : 1);
function cue(ctx: AudioContext, kind: Move['kind']) {
  const start = ctx.currentTime;
  const reward = kind === 'trophy' || kind === 'win';
  const notes = reward
    ? [660, 880, 1320]
    : kind === 'challenge'
      ? [390, 260]
      : [kind === 'draw' ? 540 : 190];
  notes.forEach((hz, i) => {
    const t = start + i * 0.075;
    const gain = ctx.createGain();
    const osc = ctx.createOscillator();
    osc.type = reward ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(hz, t);
    osc.frequency.exponentialRampToValueAtTime(reward ? hz : hz * 0.45, t + 0.09);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(0.09, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + (reward ? 0.33 : 0.12));
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.36);
  });
  if (reward) return;
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.12), ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++)
    samples[i] = (Math.random() - 0.5) * 0.11 * (1 - i / samples.length) ** 2;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  noise.connect(ctx.destination);
  noise.start();
}

function flight(root: HTMLElement, m: Move, mine: boolean) {
  const avatar = Array.from(root.querySelectorAll<HTMLElement>('[data-seat]')).find(
    (el) => el.dataset.seat === m.playerId,
  );
  const stack = root.querySelector('.spicy-play-zone .spicy-card-slot');
  const deck = root.querySelector('.hand-draw-source');
  if (!avatar || !stack || !deck) return;
  const outgoing = m.kind === 'play' || m.kind === 'challenge';
  const from = outgoing
    ? avatar
    : m.kind === 'draw'
      ? deck
      : m.kind === 'trophy'
        ? (root.querySelector('[aria-label^="ถ้วยรางวัลเหลือ"]') ?? stack)
        : stack;
  const to = outgoing ? stack : avatar;
  const point = (e: Element) => {
    const r = e.getBoundingClientRect();
    return [
      Math.max(20, Math.min(innerWidth - 20, r.left + r.width / 2)),
      Math.max(26, Math.min(innerHeight - 26, r.top + r.height / 2)),
    ];
  };
  const [x, y] = mine && m.kind === 'play' ? [innerWidth / 2, innerHeight - 56] : point(from);
  const [u, v] = point(to);
  const n = copies(m);
  const size = (
    m.kind === 'trophy' ? (from.querySelector('img') ?? deck) : deck
  ).getBoundingClientRect();
  const profileScale = Math.min(0.35, avatar.getBoundingClientRect().width / size.width);
  if (!(mine && m.kind === 'draw'))
    for (let i = 0; i < n; i++) {
      const img = document.createElement('img');
      img.className = 'spicy-flight';
      img.style.width = size.width + 'px';
      img.style.height = size.height + 'px';
      img.alt = '';
      img.src = m.kind === 'trophy' ? spicyTrophyUrl() : spicyCardBackUrl();
      document.body.append(img);
      const anim = img.animate(
        [
          {
            transform: `translate(${x}px,${y}px) rotate(0deg) scale(${outgoing && !mine ? profileScale : 1})`,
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
      anim.onfinish = anim.oncancel = () => img.remove();
    }
  const delay = outgoing ? 0 : flightMs + (n - 1) * staggerMs - 80;
  avatar.animate([{ scale: '1' }, { scale: '1.19' }, { scale: '1' }], { duration: 270, delay });
  const badge = document.createElement('b');
  badge.className = 'spicy-delta';
  badge.textContent =
    m.kind === 'challenge'
      ? 'ท้า!'
      : (outgoing ? '−' : '+') +
        m.count +
        (m.kind === 'win' ? ' คะแนน' : m.kind === 'trophy' ? ' ถ้วย' : '');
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
  pop.onfinish = pop.oncancel = () => badge.remove();
}

export function useSpicyMotion(view: SpicyPlayerView, myId: string) {
  const [sound, setSound] = useState(() => localStorage.getItem('spicy.sound') !== '0');
  const [busy, setBusy] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const ref = useRef<HTMLElement>(null);
  const seen = useRef(view.motion?.seq ?? 0);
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
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      void audio.current?.close();
      audio.current = null;
    },
    [],
  );
  useLayoutEffect(() => {
    const event = view.motion;
    const prev = seen.current;
    seen.current = event?.seq ?? 0;
    if (!event || event.seq !== prev + 1 || !event.moves.length || document.hidden) return;
    const root = ref.current?.closest<HTMLElement>('.spicy-page');
    if (!root) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (sound && audio.current)
      cue(
        audio.current,
        event.moves.find((m) => m.kind === 'trophy')?.kind ?? event.moves[0]!.kind,
      );
    if (reduced) return;
    for (const move of event.moves) flight(root, move, move.playerId === myId);
    setBusy(true);
    clearTimeout(timer.current);
    const duration = Math.max(...event.moves.map((m) => flightMs + (copies(m) - 1) * staggerMs));
    timer.current = window.setTimeout(() => setBusy(false), duration);
  }, [view.motion, myId, sound]);
  return {
    ref,
    busy,
    sound,
    mute: () => {
      if (!sound) {
        unlock();
        if (audio.current) cue(audio.current, 'draw');
      } else if (audio.current) void audio.current.suspend();
      localStorage.setItem('spicy.sound', sound ? '0' : '1');
      setSound(!sound);
    },
  };
}
