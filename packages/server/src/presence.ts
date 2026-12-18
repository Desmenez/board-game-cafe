import type { OnlinePresenceUser } from 'shared';

type PresenceEntry = {
  name: string;
  updatedAt: number;
};

/** socketId → advertised display name (guest-safe cafe presence). */
const presenceBySocket = new Map<string, PresenceEntry>();

/** inviterSocketId → targetSocketId → last invite timestamp (ms). */
const inviteCooldownByPair = new Map<string, Map<string, number>>();

export const ROOM_INVITE_COOLDOWN_MS = 10_000;

export function setPresenceName(socketId: string, name: string): void {
  const trimmed = name.trim();
  if (!trimmed) {
    presenceBySocket.delete(socketId);
    return;
  }
  presenceBySocket.set(socketId, { name: trimmed.slice(0, 32), updatedAt: Date.now() });
}

export function clearPresence(socketId: string): void {
  presenceBySocket.delete(socketId);
  inviteCooldownByPair.delete(socketId);
  for (const targets of inviteCooldownByPair.values()) {
    targets.delete(socketId);
  }
}

/**
 * Per inviter→target pair cooldown for `room:invite`.
 * @returns null when allowed; Thai error when still cooling down.
 */
export function checkAndMarkRoomInvite(
  inviterSocketId: string,
  targetSocketId: string,
  now = Date.now(),
): string | null {
  let targets = inviteCooldownByPair.get(inviterSocketId);
  if (!targets) {
    targets = new Map();
    inviteCooldownByPair.set(inviterSocketId, targets);
  }
  const last = targets.get(targetSocketId);
  if (last != null && now - last < ROOM_INVITE_COOLDOWN_MS) {
    const waitSec = Math.ceil((ROOM_INVITE_COOLDOWN_MS - (now - last)) / 1000);
    return `เชิญผู้เล่นนี้บ่อยเกินไป กรุณารอ ${waitSec} วินาที`;
  }
  targets.set(targetSocketId, now);
  return null;
}

export function getPresenceName(socketId: string): string | undefined {
  return presenceBySocket.get(socketId)?.name;
}

export function listPresence(input: {
  excludeSocketId?: string;
  roomCodeForSocket: (socketId: string) => string | undefined;
}): OnlinePresenceUser[] {
  const users: OnlinePresenceUser[] = [];
  for (const [socketId, entry] of presenceBySocket) {
    if (input.excludeSocketId && socketId === input.excludeSocketId) continue;
    const inRoomCode = input.roomCodeForSocket(socketId);
    users.push({
      socketId,
      name: entry.name,
      ...(inRoomCode ? { inRoomCode } : {}),
    });
  }
  users.sort((a, b) => a.name.localeCompare(b.name, 'th'));
  return users;
}
