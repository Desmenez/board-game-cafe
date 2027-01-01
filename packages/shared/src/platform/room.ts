import type { PlayerAvatarConfig } from './player-avatar.js';
import type { PlayerAvatarDisplay } from './avatar-url.js';
import type { Player, GameMeta } from './game.js';

// ============================================================
// Room Types
// ============================================================

export type RoomStatus = 'waiting' | 'playing' | 'finished';

/** Live rooms that still have an account-owned seat (home list + cross-device rejoin). */
export interface AccountLiveRoom {
  code: string;
  displayName: string;
  status: RoomStatus;
  /** Most recent activity for this seat, newest-first on the home list. */
  lastSeenAt: number;
}

/** A friend's open lobby, shown on the home page so the player can join without a code. */
export interface FriendLiveRoom {
  code: string;
  gameId: string;
  gameName: string;
  playerCount: number;
  maxPlayers: number;
  /** Display names of the accepted friends seated in this lobby. */
  friendNames: string[];
}

/** Soft-disconnect seats in a waiting lobby older than this are dropped (others may still be online). */
export const LOBBY_DISCONNECT_GRACE_MS = 60 * 1000;

/** Lightweight presence row for guest-friendly room invites (socket id + display name). */
export interface OnlinePresenceUser {
  socketId: string;
  name: string;
  /** Room code if the socket is currently seated; omitted when browsing home. */
  inRoomCode?: string;
}

/** Payload for `room:invite` (server → target client). */
export interface RoomInviteEvent {
  inviteId: string;
  roomCode: string;
  gameId: string;
  gameName: string;
  fromName: string;
  fromSocketId: string;
}

/** Grace period for reconnect after disconnect (client recovery + server room cleanup). */
export const RECONNECT_WINDOW_MS = 10 * 60 * 1000;

export interface Room {
  code: string;
  gameId: string;
  gameMeta: GameMeta;
  hostId: string;
  players: Player[];
  status: RoomStatus;
  createdAt: number;
  /** ตั้งค่าล็อบบี้ที่หัวห้องเลือก — sync ให้ทุกคนเห็น (รอบ start-game ใช้ค่านี้ถ้ามี) */
  lobbyOptions?: unknown;
}

/** Returns a Thai error when player count is outside game bounds, else null. */
export function getRoomPlayerCountError(
  playerCount: number,
  minPlayers: number,
  maxPlayers: number,
): string | null {
  if (playerCount < minPlayers) {
    return `ต้องมีผู้เล่นอย่างน้อย ${minPlayers} คน`;
  }
  if (playerCount > maxPlayers) {
    return `เกมนี้รองรับได้สูงสุด ${maxPlayers} คน`;
  }
  return null;
}

// ============================================================
// Socket.IO Event Maps
// ============================================================

/** Events sent from Client → Server */
export interface ClientToServerEvents {
  'create-room': (
    data: {
      gameId: string;
      playerName: string;
      playerAvatar: PlayerAvatarConfig;
      /** Optional uploaded photo URL (allowlisted Supabase Storage avatars bucket). */
      avatarUrl?: string;
      avatarDisplay?: PlayerAvatarDisplay;
      playerToken?: string;
      /** Optional Supabase access token — verified server-side to set `Player.userId`. */
      accessToken?: string;
      /** A signed-in client must never silently fall back to a guest seat. */
      requireAuthenticatedSession?: boolean;
      /** Equipped nameplate from profile (optional; server may also hydrate from DB). */
      equippedNameplateId?: string;
    },
    callback: (res: {
      success: boolean;
      code?: string;
      error?: string;
      playerToken?: string;
    }) => void,
  ) => void;
  'join-room': (
    data: {
      code: string;
      playerName: string;
      playerAvatar: PlayerAvatarConfig;
      avatarUrl?: string;
      avatarDisplay?: PlayerAvatarDisplay;
      playerToken?: string;
      accessToken?: string;
      /** A signed-in client must never silently fall back to a guest seat. */
      requireAuthenticatedSession?: boolean;
      equippedNameplateId?: string;
    },
    callback: (res: {
      success: boolean;
      error?: string;
      reconnected?: boolean;
      /** The existing GamePlayer id when an authenticated device takes over a seat. */
      playerToken?: string;
    }) => void,
  ) => void;
  /**
   * Re-bind a returning transport to an existing seat after a network change or
   * backgrounded mobile tab. The player token is the stable room identity.
   */
  'resume-room': (
    data: { code: string; playerToken: string; accessToken?: string },
    callback: (res: { success: boolean; error?: string }) => void,
  ) => void;
  /**
   * Resume an existing account-owned seat without the guest device token.
   * This is intentionally unavailable to guests: their device token remains
   * the only proof of a guest seat.
   */
  'resume-authenticated-player': (
    data: { accessToken?: string; code?: string },
    callback: (res: {
      success: boolean;
      code?: string;
      playerToken?: string;
      error?: string;
    }) => void,
  ) => void;
  /**
   * List live rooms that still have an account-owned seat. Guests cannot use
   * this path — their device token remains the only proof of a guest seat.
   */
  'list-my-rooms': (
    data: { accessToken?: string },
    callback: (res: { success: boolean; rooms?: AccountLiveRoom[]; error?: string }) => void,
  ) => void;
  /**
   * List waiting lobbies where an accepted friend of this account is seated.
   * Friendship is checked on the server; guests get an empty list.
   */
  'list-friend-rooms': (
    data: { accessToken?: string },
    callback: (res: { success: boolean; rooms?: FriendLiveRoom[]; error?: string }) => void,
  ) => void;
  /**
   * Ask which of this browser's remembered seats can still be resumed: the room is
   * alive and the token's seat is inside its reconnect window. Read-only — it never
   * binds the socket to a room. `live` holds the codes worth keeping; the home page
   * forgets the rest.
   */
  'check-room-sessions': (
    data: { sessions: Array<{ code: string; playerToken: string }> },
    callback: (res: { success: boolean; live?: string[] }) => void,
  ) => void;
  'leave-room': (callback?: (res: { success: boolean }) => void) => void;
  /** Lobby only — host removes another player from the room. */
  'kick-player': (
    data: { targetPlayerId: string },
    callback: (res: { success: boolean; error?: string }) => void,
  ) => void;
  /** ล็อบบี้เท่านั้น — เฉพาะหัวห้อง; อัปเดตให้ทุกคนใน room เห็นผ่าน room-updated */
  'update-lobby-options': (options: unknown) => void;
  /** ล็อบบี้เท่านั้น — เฉพาะหัวห้อง; เปลี่ยนเกมในห้อง (รหัสห้องเดิม) */
  'update-room-game': (
    data: { gameId: string },
    callback: (res: { success: boolean; error?: string }) => void,
  ) => void;
  /** ล็อบบี้เท่านั้น — เปลี่ยนชื่อที่แสดงของตัวเอง (ห้ามซ้ำกับคนอื่น) */
  'update-player-name': (
    data: { name: string },
    callback: (res: { success: boolean; error?: string }) => void,
  ) => void;
  /** ล็อบบี้เท่านั้น — เปลี่ยน avatar ของตัวเองจากค่าที่ server ตรวจสอบแล้ว */
  'update-player-avatar': (
    data: {
      avatar: PlayerAvatarConfig;
      /** Set URL, or `null` to clear uploaded photo and fall back to DiceBear. */
      avatarUrl?: string | null;
      avatarDisplay?: PlayerAvatarDisplay;
      /** Account nameplate id; omit to leave unchanged; `null` clears to default. */
      equippedNameplateId?: string | null;
      /** Account title id; omit to leave unchanged; `null` clears. */
      equippedTitleId?: string | null;
      /** Account icon id; omit to leave unchanged; `null` clears. */
      equippedIconId?: string | null;
      /** Account name chip id; omit to leave unchanged; `null` clears. */
      equippedChipId?: string | null;
    },
    callback: (res: { success: boolean; error?: string }) => void,
  ) => void;
  'start-game': (options?: unknown) => void;
  /**
   * Host-only: end the current round and return all players to the lobby (same room code).
   * Clears game state; host can start a new round from the waiting room.
   */
  'restart-game': () => void;
  'game-action': (action: unknown) => void;
  /** Re-fetch filtered game-state while a match is in progress (reconnect / refresh). */
  'sync-game-state': (callback?: (res: { ok: boolean }) => void) => void;
  /**
   * In-game ephemeral sticker (logged-in seats only). Not persisted; server
   * validates allowlist + rate limit, then fans out to the room.
   */
  'room-sticker': (
    data: { stickerId: string },
    callback?: (res: { success: boolean; error?: string }) => void,
  ) => void;
  /**
   * Register / refresh display name for the cafe-wide online list (guest-safe).
   * Empty / invalid name clears presence.
   */
  'presence:hello': (
    data: { name: string },
    callback?: (res: { success: boolean; error?: string }) => void,
  ) => void;
  /** List sockets currently advertising presence (for lobby invites). */
  'presence:list': (
    callback: (res: { success: boolean; users?: OnlinePresenceUser[]; error?: string }) => void,
  ) => void;
  /**
   * Invite another online socket into this lobby room.
   * Target receives `room:invite` — no Supabase required.
   */
  'room:invite': (
    data: { targetSocketId: string; roomCode: string },
    callback: (res: { success: boolean; error?: string }) => void,
  ) => void;
}

/** Events sent from Server → Client */
export interface ServerToClientEvents {
  'room-updated': (room: Room) => void;
  'game-started': () => void;
  'game-state': (state: unknown) => void;
  'game-over': (result: { winners: string[]; reason: string }) => void;
  error: (message: string) => void;
  'player-disconnected': (playerId: string) => void;
  'player-reconnected': (playerId: string) => void;
  /** You were removed from the room by the host (lobby kick). `code` lets the client clear stored session so it does not auto-rejoin. */
  'kicked-from-room': (payload: { code: string }) => void;
  /** A signed-in player resumed this game from another device. */
  'game-session-replaced': (payload: { code: string }) => void;
  /** Ephemeral in-game sticker — float UI only; do not store. */
  'room-sticker': (payload: { playerId: string; stickerId: string; at: number }) => void;
  /** Guest-safe room invite from a lobby (Accept → navigate to `/room/:code`). */
  'room:invite': (payload: RoomInviteEvent) => void;
}
