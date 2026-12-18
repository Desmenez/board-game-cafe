import toast from 'react-hot-toast';
import { NOTIFICATION_BADGE_URL, NOTIFICATION_ICON_URL } from './assets';
import { getNotificationSettings } from './settings';
import { playNotificationSound } from './sound';
import { flashTitleForInvite, flashTitleForTurn } from './titleFlash';

export const YOUR_TURN_TOAST_ID = 'your-turn';
const TURN_BROWSER_TAG = 'bgc-your-turn';
const INVITE_BROWSER_TAG_PREFIX = 'bgc-room-invite-';
let lastTurnDeliveredAt = 0;

function tabIsHidden(): boolean {
  return document.visibilityState !== 'visible';
}

function canUseBrowserNotification(): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  const settings = getNotificationSettings();
  return (
    settings.enabled &&
    settings.browserOptIn &&
    Notification.permission === 'granted' &&
    tabIsHidden()
  );
}

function focusApp(): void {
  try {
    window.focus();
  } catch {
    /* ignore */
  }
}

function showBrowserNotification(input: {
  title: string;
  body: string;
  tag: string;
  onClick?: () => void;
}): void {
  if (!canUseBrowserNotification()) return;
  try {
    const n = new Notification(input.title, {
      body: input.body,
      icon: NOTIFICATION_ICON_URL,
      badge: NOTIFICATION_BADGE_URL,
      tag: input.tag,
    });
    n.onclick = () => {
      focusApp();
      input.onClick?.();
      n.close();
    };
  } catch {
    /* Some browsers throw if permission flipped mid-call. */
  }
}

/**
 * Fire turn delivery channels (toast / sound / title / Notification).
 * Callers must gate on not-awaiting → awaiting + turn-key dedupe first
 * (`applyAwaitingMeTransition`). A short time window is only a safety net —
 * delivery ownership is single-hook (`useGenericTurnNotifications`); do not
 * rely on this throttle to prevent double-fire from dual hooks.
 */
export function deliverTurnNotification(_meta?: { turnKey?: string }): void {
  const settings = getNotificationSettings();
  if (!settings.enabled) return;

  const now = Date.now();
  if (now - lastTurnDeliveredAt < 1200) return;
  lastTurnDeliveredAt = now;
  void _meta;

  toast('🔔 ถึงตาคุณแล้ว', {
    id: YOUR_TURN_TOAST_ID,
    duration: 3400,
    position: 'top-center',
    className: 'bgc-your-turn-toast',
  });

  playNotificationSound();

  if (tabIsHidden()) {
    flashTitleForTurn();
    showBrowserNotification({
      title: '🔔 ถึงตาคุณแล้ว',
      body: 'กลับมาที่เกมเพื่อเล่นตาของคุณ',
      tag: TURN_BROWSER_TAG,
      onClick: focusApp,
    });
  }
}

export function deliverInviteBrowserCue(input: {
  fromName: string;
  roomCode: string;
  inviteId: string;
  onFocus?: () => void;
}): void {
  const settings = getNotificationSettings();
  if (!settings.enabled) return;

  playNotificationSound();

  if (tabIsHidden()) {
    flashTitleForInvite();
    showBrowserNotification({
      title: 'คำเชิญเข้าห้อง',
      body: `${input.fromName} ชวนคุณเข้าห้อง ${input.roomCode}`,
      tag: `${INVITE_BROWSER_TAG_PREFIX}${input.inviteId}`,
      onClick: () => {
        focusApp();
        input.onFocus?.();
      },
    });
  }
}

export async function requestBrowserNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') {
    return 'granted';
  }
  if (Notification.permission === 'denied') {
    return 'denied';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}
