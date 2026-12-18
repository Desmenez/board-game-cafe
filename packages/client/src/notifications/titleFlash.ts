const FLASH_INTERVAL_MS = 1200;
const TURN_TITLE = '🔔 ถึงตาคุณแล้ว';
const INVITE_TITLE = '📩 มีคำเชิญเข้าห้อง';

let baseTitle: string | null = null;
let flashTimer: number | undefined;
let flashKind: 'turn' | 'invite' | null = null;
let showingAlt = false;

function ensureBaseTitle(): string {
  if (baseTitle == null) baseTitle = document.title || 'Board Game Cafe';
  return baseTitle;
}

function stopFlashInternal(): void {
  if (flashTimer != null) {
    window.clearInterval(flashTimer);
    flashTimer = undefined;
  }
  flashKind = null;
  showingAlt = false;
  if (baseTitle != null) {
    document.title = baseTitle;
    baseTitle = null;
  }
}

function startFlash(kind: 'turn' | 'invite', altTitle: string): void {
  if (document.visibilityState === 'visible') return;
  ensureBaseTitle();
  flashKind = kind;
  showingAlt = false;
  if (flashTimer != null) window.clearInterval(flashTimer);
  const apply = () => {
    if (document.visibilityState === 'visible') {
      stopFlashInternal();
      return;
    }
    showingAlt = !showingAlt;
    document.title = showingAlt ? altTitle : ensureBaseTitle();
  };
  apply();
  flashTimer = window.setInterval(apply, FLASH_INTERVAL_MS);
}

export function flashTitleForTurn(): void {
  startFlash('turn', TURN_TITLE);
}

export function flashTitleForInvite(): void {
  // Prefer invite flash over turn if both somehow race.
  if (flashKind === 'invite') return;
  startFlash('invite', INVITE_TITLE);
}

export function stopTitleFlash(): void {
  stopFlashInternal();
}

/** Call once from app root — restore title when the tab becomes visible. */
export function installTitleFlashVisibilityListener(): () => void {
  const onChange = () => {
    if (document.visibilityState === 'visible') stopFlashInternal();
  };
  document.addEventListener('visibilitychange', onChange);
  window.addEventListener('focus', onChange);
  return () => {
    document.removeEventListener('visibilitychange', onChange);
    window.removeEventListener('focus', onChange);
    stopFlashInternal();
  };
}
