import { notificationTurnSoundUrl } from './assets';
import { getNotificationSettings } from './settings';

let audioEl: HTMLAudioElement | null = null;
let audioFailed = false;
let audioCtx: AudioContext | null = null;
let lastPlayAt = 0;

function unlockAudioContext(): AudioContext | null {
  if (typeof window === 'undefined' || !window.AudioContext) return null;
  audioCtx ??= new AudioContext();
  if (audioCtx.state === 'suspended') void audioCtx.resume();
  return audioCtx;
}

/** Soft oscillator beep — used when the Cloudinary mp3 is missing or fails. */
function playFallbackBeep(): void {
  const ctx = unlockAudioContext();
  if (!ctx) return;
  const start = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(880, start);
  osc.frequency.exponentialRampToValueAtTime(1320, start + 0.12);
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(0.08, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + 0.3);
}

function ensureAudioElement(): HTMLAudioElement | null {
  if (audioFailed) return null;
  if (audioEl) return audioEl;
  try {
    const el = new Audio(notificationTurnSoundUrl());
    el.preload = 'auto';
    el.addEventListener('error', () => {
      audioFailed = true;
      audioEl = null;
    });
    audioEl = el;
    return el;
  } catch {
    audioFailed = true;
    return null;
  }
}

/** Unlock audio on first user gesture so later cues can play while the tab is hidden. */
export function unlockNotificationAudio(): void {
  unlockAudioContext();
  const el = ensureAudioElement();
  if (!el) return;
  el.muted = true;
  void el
    .play()
    .then(() => {
      el.pause();
      el.currentTime = 0;
      el.muted = false;
    })
    .catch(() => {
      /* Autoplay policy — ignore until a later gesture. */
    });
}

export function playNotificationSound(): void {
  const settings = getNotificationSettings();
  if (!settings.enabled || !settings.soundEnabled) return;
  const now = Date.now();
  if (now - lastPlayAt < 900) return;
  lastPlayAt = now;

  const el = ensureAudioElement();
  if (el && !audioFailed) {
    try {
      el.currentTime = 0;
      void el.play().catch(() => {
        playFallbackBeep();
      });
      return;
    } catch {
      /* fall through */
    }
  }
  playFallbackBeep();
}
