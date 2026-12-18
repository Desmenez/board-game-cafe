export type NotificationSettings = {
  /** Master switch for toasts, title flash, and browser notifications. */
  enabled: boolean;
  /** Short cue sound when a notification fires. */
  soundEnabled: boolean;
  /**
   * User opted into the Notification API via the in-app prompt.
   * Independent of `Notification.permission` so we can show the opt-in again
   * after a prior dismiss without nagging on every load.
   */
  browserOptIn: boolean;
  /** Opt-in banner dismissed until the user opens settings. */
  optInDismissed: boolean;
};

const STORAGE_KEY = 'bgc.notifications.settings';

const DEFAULTS: NotificationSettings = {
  enabled: true,
  soundEnabled: true,
  browserOptIn: false,
  optInDismissed: false,
};

type Listener = (next: NotificationSettings) => void;
const listeners = new Set<Listener>();

function readRaw(): NotificationSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw) as Partial<NotificationSettings>;
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : DEFAULTS.enabled,
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : DEFAULTS.soundEnabled,
      browserOptIn:
        typeof parsed.browserOptIn === 'boolean' ? parsed.browserOptIn : DEFAULTS.browserOptIn,
      optInDismissed:
        typeof parsed.optInDismissed === 'boolean'
          ? parsed.optInDismissed
          : DEFAULTS.optInDismissed,
    };
  } catch {
    return { ...DEFAULTS };
  }
}

let cached = readRaw();

export function getNotificationSettings(): NotificationSettings {
  return cached;
}

export function setNotificationSettings(
  patch: Partial<NotificationSettings>,
): NotificationSettings {
  cached = { ...cached, ...patch };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cached));
  } catch {
    /* Storage may be unavailable (private mode). */
  }
  for (const listener of listeners) listener(cached);
  return cached;
}

export function subscribeNotificationSettings(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Re-read from storage (e.g. another tab wrote). */
export function refreshNotificationSettings(): NotificationSettings {
  cached = readRaw();
  for (const listener of listeners) listener(cached);
  return cached;
}
