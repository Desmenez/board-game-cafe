/**
 * Cloudinary notification assets (cloud `dpkqjlk3g`).
 * Public ids are folder-prefixed; versions pinned to the final upload batch.
 * Delivery falls back gracefully when an asset 404s (see sound / invite toast).
 */
export const NOTIFICATION_PUBLIC_IDS = {
  icon: 'board-game-cafe/notifications/icon',
  badge: 'board-game-cafe/notifications/badge',
  inviteCard: 'board-game-cafe/notifications/invite-card',
  icon512: 'board-game-cafe/notifications/icon-512',
  turnSound: 'board-game-cafe/notifications/turn-sound',
} as const;

/** Pin after the notifications media batch — see final report. */
export const NOTIFICATION_CLOUD_VERSIONS = {
  icon: 'v1797576280',
  icon512: 'v1797576282',
  badge: 'v1797576285',
  inviteCard: 'v1797576288',
  turnSound: 'v1797576291',
} as const;

const CLOUD = 'dpkqjlk3g';
const IMAGE_BASE = `https://res.cloudinary.com/${CLOUD}/image/upload`;
const VIDEO_BASE = `https://res.cloudinary.com/${CLOUD}/video/upload`;

/** Image delivery: optional transform + pinned version + public id. */
export function notificationImageUrl(
  version: string,
  publicId: string,
  transform = 'q_auto/f_auto',
): string {
  return `${IMAGE_BASE}/${transform}/${version}/${publicId}`;
}

/** Turn cue — Cloudinary **video** resource (mp3), not image/raw. */
export function notificationTurnSoundUrl(): string {
  return `${VIDEO_BASE}/${NOTIFICATION_CLOUD_VERSIONS.turnSound}/${NOTIFICATION_PUBLIC_IDS.turnSound}.mp3`;
}

/** Browser Notification icon — 192×192 PNG. */
export const NOTIFICATION_ICON_URL = notificationImageUrl(
  NOTIFICATION_CLOUD_VERSIONS.icon,
  NOTIFICATION_PUBLIC_IDS.icon,
  'q_auto/f_auto/c_fill,w_192,h_192',
);

/** Notification badge — 96×96 white-on-transparent PNG. */
export const NOTIFICATION_BADGE_URL = notificationImageUrl(
  NOTIFICATION_CLOUD_VERSIONS.badge,
  NOTIFICATION_PUBLIC_IDS.badge,
  'q_auto/f_auto/c_fill,w_96,h_96',
);

/** Invite card — source 1200×600, displayed at 600×300; left half empty for text overlay. */
export const NOTIFICATION_INVITE_CARD_URL = notificationImageUrl(
  NOTIFICATION_CLOUD_VERSIONS.inviteCard,
  NOTIFICATION_PUBLIC_IDS.inviteCard,
  'q_auto/f_auto/c_fill,w_600,h_300',
);

/** Future PWA icon — 512×512 PNG. */
export const NOTIFICATION_ICON_512_URL = notificationImageUrl(
  NOTIFICATION_CLOUD_VERSIONS.icon512,
  NOTIFICATION_PUBLIC_IDS.icon512,
  'q_auto/f_auto/c_fill,w_512,h_512',
);
