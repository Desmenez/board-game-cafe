import type { OnlinePresenceUser } from 'shared';

type PresenceEntry = {
  name: string;
  updatedAt: number;
};

/** socketId → advertised display name (guest-safe cafe presence). */
const presenceBySocket = new Map<string, PresenceEntry>();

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
