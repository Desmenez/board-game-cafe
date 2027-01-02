import type { Player, GameMeta, PlayerAvatarConfig, PlayerAvatarDisplay } from 'shared';
import {
  DEFAULT_NAMEPLATE_ID,
  LOBBY_DISCONNECT_GRACE_MS,
  NO_CHIP_ID,
  NO_ICON_ID,
  NO_TITLE_ID,
  RECONNECT_WINDOW_MS,
  type AccountLiveRoom,
  type FriendLiveRoom,
} from 'shared';
import {
  getPlayerDisplayNameValidationError,
  isPlayerAvatarConfig,
  normalizeChipId,
  normalizeIconId,
  normalizeNameplateId,
  normalizePlayerAvatar,
  normalizePlayerAvatarDisplay,
  normalizePlayerDisplayName,
  normalizeTitleId,
  playerDisplayNameKey,
} from 'shared';

// ============================================================
// Room Manager — in-memory room storage
// ============================================================

export type RoomStatus = 'waiting' | 'playing' | 'finished';

export interface ServerRoom {
  code: string;
  gameId: string;
  gameMeta: GameMeta;
  hostId: string;
  players: Player[];
  status: RoomStatus;
  createdAt: number;
  gameState: unknown;
  lobbyOptions?: unknown;
  /**
   * When all players are disconnected, keep room alive for this long (for reconnect)
   * then auto-clean it.
   */
  cleanupAt?: number;
}

export const MAX_ROOMS = 10;
const CODE_LENGTH = 6;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I to avoid confusion
const rooms = new Map<string, ServerRoom>();

function generateCode(): string {
  let code: string;
  do {
    code = '';
    for (let i = 0; i < CODE_LENGTH; i++) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
  } while (rooms.has(code));
  return code;
}

function defaultLobbyOptionsFor(gameId: string): unknown {
  switch (gameId) {
    case 'exploding-kittens':
      return {
        mode: 'original',
        expansions: { barking: false, streaking: false, imploding: false },
      };
    case 'avalon':
      return { ladyOfTheLake: false, lancelot: false };
    case 'insider':
      return { questioningMinutes: 5, discussionMinutes: 2 };
    case 'cs-files':
      return {
        includeAccomplice: true,
        includeWitness: true,
        discussionMinutes: 2,
        turnSeconds: 30,
        forensicMode: 'random',
      };
    case 'sheriff-of-nottingham':
      return { includeSpecialCards: true };
    case 'panic-on-wall-street':
      return { negotiationDuration: '2m', totalMonths: 5 };
    case 'similo':
      return {
        clueGiverMode: 'random',
        gameMode: 'competitive',
        selectedDeckIds: ['animals'],
      };
    case 'fugitive':
      return { fugitiveMode: 'random' };
    case 'love-letter':
      return { edition: 'classic' };
    case 'spyfall':
      return { roundCount: 5, roundMinutes: 8, useRoles: true };
    case 'sushi-go':
      return { passBothWays: false };
    case 'salem-1692':
      return { twoTownHallChoice: false };
    case 'undercover':
      return {
        categoryId: 'random',
        undercoverCount: 1,
        mrWhiteEnabled: true,
        timerEnabled: true,
        clueTimerSec: 30,
        discussionTimerSec: 60,
        maxClueRounds: 1,
        randomEliminationOnTie: false,
        allowRecheckRole: true,
        roleAssignment: 'auto',
      };
    case 'sky-team':
      return {
        scenarioId: 'yul',
        enabledModules: [],
        selectedSpecialAbilityIds: [],
        specialAbilityPicksByPlayerId: {},
        abilityPickOpen: false,
        pilotMode: 'random',
      };
    case 'marrakech':
      return { directionMode: 'self' };
    case 'spicy':
      return { useSpecialCards: false };
    case 'ticket-to-ride':
      return { mapId: 'united-states' };
    case 'codenames':
      return { boardVariant: 'words' };
    case 'wavelength':
      return { mode: 'teams' };
    case 'lost-cities':
      return { totalRounds: 3 };
    case 'through-the-desert':
      return {};
    case 'kingdomino':
      return {
        twoPlayerMode: 'normal',
        middleKingdom: false,
        harmony: false,
      };
    case 'up-or-down':
      return { gameLength: 'full' };
    case 'saboteur':
      return { edition: 'base' };
    case '13-clues':
      return { topSecretVariant: false };
    case 'sea-salt-and-paper':
      return { extraSalt: false, extraPepper: false, doublePoints: false };
    case 'goodcritters':
      return { limitedBossTerms: false, payoffs: false };
    case 'solstis':
      return { includeEvilSpirit: false };
    case '6-nimmt':
      return { deckMode: 'standard', targetScore: 66 };
    case 'coup':
      return { inquisitor: false, twoPlayerVariant: false };
    case 'nmbr-9':
      return { timerEnabled: false };
    case 'dixit':
      return {
        mode: 'classic',
        cardSets: [
          'base',
          'quest',
          'journey',
          'origins',
          'daydreams',
          'memories',
          'revelations',
          'harmonies',
          'odyssey',
        ],
        targetScore: 30,
      };
    case 'secret-hitler':
      return { rebalance: false };
    case 'crypt':
      return {
        collectorSides: {
          idol: 'A',
          jewelry: 'A',
          pottery: 'A',
          manuscript: 'A',
          remains: 'A',
          tapestry: 'A',
        },
      };
    default:
      return undefined;
  }
}

export function createRoom(
  gameId: string,
  gameMeta: GameMeta,
  hostPlayer: Player,
): ServerRoom | null {
  if (rooms.size >= MAX_ROOMS) return null;

  const code = generateCode();
  const normalizedHost: Player = {
    ...hostPlayer,
    connected: true,
    disconnectedAt: undefined,
  };
  const room: ServerRoom = {
    code,
    gameId,
    gameMeta,
    hostId: normalizedHost.id,
    players: [normalizedHost],
    status: 'waiting',
    createdAt: Date.now(),
    gameState: null,
    lobbyOptions: defaultLobbyOptionsFor(gameId),
  };
  rooms.set(code, room);
  console.log(`🏠 Room created: ${code} (game: ${gameId}, host: ${normalizedHost.name})`);
  return room;
}

export function getRoomCount(): number {
  return rooms.size;
}

/** Room with smallest `createdAt` (used when evicting to make space under MAX_ROOMS). */
export function getOldestRoomCode(): string | null {
  let oldest: ServerRoom | null = null;
  for (const room of rooms.values()) {
    if (!oldest || room.createdAt < oldest.createdAt) oldest = room;
  }
  return oldest?.code ?? null;
}

export function getRoom(code: string): ServerRoom | undefined {
  return rooms.get(code);
}

export function isPlayerNameTaken(
  room: ServerRoom,
  name: string,
  excludePlayerId?: string,
): boolean {
  const key = playerDisplayNameKey(name);
  return room.players.some((p) => p.id !== excludePlayerId && playerDisplayNameKey(p.name) === key);
}

/**
 * Lobby only — update seated player's display name (unique per room, case-insensitive).
 */
export function updatePlayerNameInRoom(
  code: string,
  playerId: string,
  rawName: string,
): { ok: true; room: ServerRoom } | { ok: false; error: string } {
  const room = rooms.get(code);
  if (!room) return { ok: false, error: 'ไม่พบห้อง' };
  if (room.status !== 'waiting') return { ok: false, error: 'เปลี่ยนชื่อได้เฉพาะในล็อบบี้' };

  const player = room.players.find((p) => p.id === playerId);
  if (!player) return { ok: false, error: 'ไม่พบผู้เล่น' };

  const name = normalizePlayerDisplayName(rawName);
  if (!name) {
    return {
      ok: false,
      error: getPlayerDisplayNameValidationError(rawName) ?? 'กรุณาใส่ชื่อที่ถูกต้อง',
    };
  }
  if (isPlayerNameTaken(room, name, playerId)) {
    return { ok: false, error: 'ชื่อนี้มีคนใช้แล้ว' };
  }

  if (player.name !== name) {
    player.name = name;
    console.log(`✏️ ${playerId} renamed to ${name} in room ${code}`);
  }

  return { ok: true, room };
}

/** Lobby only — update a seated player's validated avatar recipe, photo URL, and display mode. */
export function updatePlayerAvatarInRoom(
  code: string,
  playerId: string,
  avatar: PlayerAvatarConfig,
  avatarUrl?: string | null,
  avatarDisplay?: PlayerAvatarDisplay,
  equippedNameplateId?: string | null,
  equippedTitleId?: string | null,
  equippedIconId?: string | null,
  equippedChipId?: string | null,
): { ok: true; room: ServerRoom } | { ok: false; error: string } {
  const room = rooms.get(code);
  if (!room) return { ok: false, error: 'ไม่พบห้อง' };
  if (room.status !== 'waiting') return { ok: false, error: 'เปลี่ยน avatar ได้เฉพาะในล็อบบี้' };

  const player = room.players.find((candidate) => candidate.id === playerId);
  if (!player) return { ok: false, error: 'ไม่พบผู้เล่น' };
  if (!isPlayerAvatarConfig(avatar)) {
    return { ok: false, error: 'รูปแบบ avatar ไม่ถูกต้อง กรุณาสุ่มใหม่แล้วลองอีกครั้ง' };
  }

  player.avatar = normalizePlayerAvatar(avatar, playerId);
  if (avatarUrl === null) {
    delete player.avatarUrl;
  } else if (typeof avatarUrl === 'string') {
    player.avatarUrl = avatarUrl;
  }
  if (avatarDisplay !== undefined) {
    player.avatarDisplay = normalizePlayerAvatarDisplay(avatarDisplay);
  }
  if (equippedNameplateId === null) {
    player.equippedNameplateId = DEFAULT_NAMEPLATE_ID;
  } else if (typeof equippedNameplateId === 'string') {
    player.equippedNameplateId = normalizeNameplateId(equippedNameplateId);
  }
  if (equippedTitleId === null) {
    delete player.equippedTitleId;
  } else if (typeof equippedTitleId === 'string') {
    const next = normalizeTitleId(equippedTitleId);
    if (next === NO_TITLE_ID) delete player.equippedTitleId;
    else player.equippedTitleId = next;
  }
  if (equippedIconId === null) {
    delete player.equippedIconId;
  } else if (typeof equippedIconId === 'string') {
    const next = normalizeIconId(equippedIconId);
    if (next === NO_ICON_ID) delete player.equippedIconId;
    else player.equippedIconId = next;
  }
  if (equippedChipId === null) {
    delete player.equippedChipId;
  } else if (typeof equippedChipId === 'string') {
    const next = normalizeChipId(equippedChipId);
    if (next === NO_CHIP_ID) delete player.equippedChipId;
    else player.equippedChipId = next;
  }
  return { ok: true, room };
}

/** Lobby only — host switches the room to another game (resets lobby options). */
export function updateRoomGame(
  code: string,
  hostId: string,
  gameId: string,
  gameMeta: GameMeta,
): { ok: true; room: ServerRoom } | { ok: false; error: string } {
  const room = rooms.get(code);
  if (!room) return { ok: false, error: 'ไม่พบห้อง' };
  if (room.status !== 'waiting') return { ok: false, error: 'เปลี่ยนเกมได้เฉพาะในล็อบบี้' };
  if (room.hostId !== hostId) return { ok: false, error: 'เฉพาะหัวห้องเท่านั้น' };

  room.gameId = gameId;
  room.gameMeta = gameMeta;
  room.lobbyOptions = defaultLobbyOptionsFor(gameId);
  room.gameState = null;
  console.log(`🎮 Room ${code} switched game to ${gameId}`);
  return { ok: true, room };
}

export function joinRoom(code: string, player: Player): ServerRoom | null {
  const room = rooms.get(code);
  if (!room) return null;

  // Don't allow joining a finished room.
  if (room.status === 'finished') return null;

  const existing = room.players.find((p) => p.id === player.id);

  if (isPlayerNameTaken(room, player.name, existing?.id)) {
    return null;
  }

  // Reconnect path.
  if (existing) {
    if (!existing.connected) {
      const disconnectedAt = existing.disconnectedAt ?? 0;
      if (Date.now() - disconnectedAt > RECONNECT_WINDOW_MS) return null;
    }

    existing.name = player.name;
    existing.avatar = player.avatar;
    if (player.avatarUrl) {
      existing.avatarUrl = player.avatarUrl;
    } else {
      delete existing.avatarUrl;
    }
    if (player.avatarDisplay) {
      existing.avatarDisplay = player.avatarDisplay;
    } else {
      delete existing.avatarDisplay;
    }
    if (player.equippedNameplateId) {
      existing.equippedNameplateId = normalizeNameplateId(player.equippedNameplateId);
    } else {
      delete existing.equippedNameplateId;
    }
    if (player.equippedTitleId) {
      const next = normalizeTitleId(player.equippedTitleId);
      if (next === NO_TITLE_ID) delete existing.equippedTitleId;
      else existing.equippedTitleId = next;
    } else {
      delete existing.equippedTitleId;
    }
    if (player.equippedIconId) {
      const next = normalizeIconId(player.equippedIconId);
      if (next === NO_ICON_ID) delete existing.equippedIconId;
      else existing.equippedIconId = next;
    } else {
      delete existing.equippedIconId;
    }
    if (player.equippedChipId) {
      const next = normalizeChipId(player.equippedChipId);
      if (next === NO_CHIP_ID) delete existing.equippedChipId;
      else existing.equippedChipId = next;
    } else {
      delete existing.equippedChipId;
    }
    existing.connected = true;
    existing.disconnectedAt = undefined;
    if (player.userId) {
      existing.userId = player.userId;
      delete existing.guestId;
    }
    room.cleanupAt = undefined; // cancel cleanup since someone is back

    console.log(`🔁 ${player.name} reconnected to room ${code}`);
    return room;
  }

  // New join path: only allowed during waiting.
  if (room.status !== 'waiting') return null;
  if (room.players.length >= room.gameMeta.maxPlayers) return null;

  room.players.push({
    ...player,
    connected: true,
    disconnectedAt: undefined,
  });
  console.log(`👤 ${player.name} joined room ${code}`);
  return room;
}

/** Reconnect an existing seat without running the new-player join flow. */
export function resumePlayer(code: string, playerId: string): ServerRoom | null {
  const room = rooms.get(code);
  if (!room) return null;

  const player = room.players.find((candidate) => candidate.id === playerId);
  if (!player) return null;

  if (!player.connected) {
    const disconnectedAt = player.disconnectedAt ?? 0;
    if (Date.now() - disconnectedAt > RECONNECT_WINDOW_MS) return null;
  }

  player.connected = true;
  player.disconnectedAt = undefined;
  room.cleanupAt = undefined;
  console.log(`🔁 ${player.name} resumed room ${code}`);
  return room;
}

/**
 * Tab close / network drop — keep the player in the room (waiting or in-game) so they can reconnect with the same token.
 */
export function markPlayerDisconnected(code: string, playerId: string): ServerRoom | null {
  const room = rooms.get(code);
  if (!room) return null;

  const player = room.players.find((p) => p.id === playerId);
  if (!player) return null;

  player.connected = false;
  player.disconnectedAt = Date.now();

  if (room.players.length > 0 && room.players.every((p) => !p.connected)) {
    if (!room.cleanupAt) room.cleanupAt = Date.now() + RECONNECT_WINDOW_MS;
  } else {
    room.cleanupAt = undefined;
  }

  return room;
}

/** Explicit "leave room" from the client — removes from lobby; during a match, same as disconnect (soft). */
export function leaveRoom(code: string, playerId: string): ServerRoom | null {
  const room = rooms.get(code);
  if (!room) return null;

  if (room.status === 'waiting') {
    room.players = room.players.filter((p) => p.id !== playerId);

    if (room.players.length === 0) {
      rooms.delete(code);
      console.log(`🗑️ Room ${code} deleted (empty)`);
      return null;
    }

    if (room.hostId === playerId) {
      room.hostId = room.players[0].id;
      console.log(`👑 New host in room ${code}: ${room.players[0].name}`);
    }

    if (room.players.length > 0 && room.players.every((p) => !p.connected)) {
      if (!room.cleanupAt) room.cleanupAt = Date.now() + RECONNECT_WINDOW_MS;
    } else {
      room.cleanupAt = undefined;
    }

    return room;
  }

  return markPlayerDisconnected(code, playerId);
}

/**
 * Host-only, waiting lobby only — remove another player from the room.
 */
export function kickPlayerFromRoom(
  code: string,
  hostPlayerId: string,
  targetPlayerId: string,
): { ok: true; room: ServerRoom } | { ok: false; error: string } {
  const room = rooms.get(code);
  if (!room) return { ok: false, error: 'ไม่พบห้อง' };
  if (room.status !== 'waiting') return { ok: false, error: 'เตะได้เฉพาะตอนรอในล็อบบี้' };
  if (room.hostId !== hostPlayerId) return { ok: false, error: 'เฉพาะหัวห้องเท่านั้น' };
  if (targetPlayerId === hostPlayerId) return { ok: false, error: 'เตะตัวเองไม่ได้' };
  const target = room.players.find((p) => p.id === targetPlayerId);
  if (!target) return { ok: false, error: 'ไม่พบผู้เล่น' };

  room.players = room.players.filter((p) => p.id !== targetPlayerId);

  if (room.players.length > 0 && room.players.every((p) => !p.connected)) {
    if (!room.cleanupAt) room.cleanupAt = Date.now() + RECONNECT_WINDOW_MS;
  } else {
    room.cleanupAt = undefined;
  }

  console.log(`🚪 ${target.name} kicked from room ${code} by host`);
  return { ok: true, room };
}

export function removeRoom(code: string): void {
  rooms.delete(code);
  console.log(`🗑️ Room ${code} removed`);
}

export function listRooms(): ServerRoom[] {
  return Array.from(rooms.values());
}

export function getRoomByPlayerId(playerId: string): ServerRoom | undefined {
  for (const room of rooms.values()) {
    if (room.players.some((p) => p.id === playerId)) {
      return room;
    }
  }
  return undefined;
}

/** Find an account-owned seat. Guests deliberately cannot use this path. */
export function getRoomByUserId(userId: string, code?: string): ServerRoom | undefined {
  if (code) {
    const room = rooms.get(code);
    return room?.players.some((player) => player.userId === userId) ? room : undefined;
  }
  return Array.from(rooms.values()).find((room) =>
    room.players.some((player) => player.userId === userId),
  );
}

function isSeatWithinReconnectWindow(player: Player, now: number): boolean {
  if (player.connected) return true;
  const disconnectedAt = player.disconnectedAt ?? 0;
  return now - disconnectedAt <= RECONNECT_WINDOW_MS;
}

/** Upper bound on seats checked per `check-room-sessions` call. */
export const MAX_ROOM_SESSION_CHECKS = 100;

/**
 * Of the `{ code, playerToken }` seats a browser remembers, the room codes `resumePlayer`
 * would still accept. Read-only.
 */
export function listResumableRoomCodes(
  sessions: ReadonlyArray<{ code: string; playerToken: string }>,
  now = Date.now(),
): string[] {
  const live = new Set<string>();
  for (const session of sessions.slice(0, MAX_ROOM_SESSION_CHECKS)) {
    if (typeof session?.code !== 'string' || typeof session.playerToken !== 'string') continue;
    const code = session.code.toUpperCase().trim();
    const seat = rooms.get(code)?.players.find((player) => player.id === session.playerToken);
    if (seat && isSeatWithinReconnectWindow(seat, now)) live.add(code);
  }
  return [...live];
}

/** Live rooms that still have a resumable account-owned seat, newest first. */
export function listAccountRooms(userId: string, now = Date.now()): AccountLiveRoom[] {
  const listed: AccountLiveRoom[] = [];
  for (const room of rooms.values()) {
    const seat = room.players.find((player) => player.userId === userId);
    if (!seat || !isSeatWithinReconnectWindow(seat, now)) continue;
    listed.push({
      code: room.code,
      displayName: seat.name,
      status: room.status,
      lastSeenAt: seat.connected ? now : (seat.disconnectedAt ?? room.createdAt),
    });
  }
  listed.sort((a, b) => b.lastSeenAt - a.lastSeenAt || a.code.localeCompare(b.code));
  return listed;
}

/**
 * Waiting lobbies with room to join where at least one of `friendIds` is seated and
 * connected. Rooms the viewer already sits in are left out (they are in "my rooms").
 */
export function listFriendRooms(viewerUserId: string, friendIds: Set<string>): FriendLiveRoom[] {
  const listed: FriendLiveRoom[] = [];
  if (friendIds.size === 0) return listed;
  for (const room of rooms.values()) {
    if (room.status !== 'waiting') continue;
    if (room.players.length >= room.gameMeta.maxPlayers) continue;
    if (room.players.some((player) => player.userId === viewerUserId)) continue;
    const friends = room.players.filter(
      (player) => player.connected && player.userId && friendIds.has(player.userId),
    );
    if (friends.length === 0) continue;
    listed.push({
      code: room.code,
      gameId: room.gameId,
      gameName: room.gameMeta.name,
      playerCount: room.players.length,
      maxPlayers: room.gameMeta.maxPlayers,
      friendNames: friends.map((player) => player.name),
    });
  }
  listed.sort((a, b) => b.playerCount - a.playerCount || a.code.localeCompare(b.code));
  return listed;
}

/** Preserve the stable GamePlayer id while converting a guest seat to an account seat. */
export function claimPlayerForUser(
  room: ServerRoom,
  playerId: string,
  userId: string,
): Player | null {
  const player = room.players.find((candidate) => candidate.id === playerId);
  if (!player) return null;
  player.userId = userId;
  delete player.guestId;
  return player;
}

export function setPlayerConnected(playerId: string, connected: boolean): void {
  const room = getRoomByPlayerId(playerId);
  if (!room) return;
  const player = room.players.find((p) => p.id === playerId);
  if (!player) return;

  player.connected = connected;

  if (connected) {
    player.disconnectedAt = undefined;
    room.cleanupAt = undefined; // cancel pending cleanup
  } else {
    player.disconnectedAt = Date.now();
    if (room.players.length > 0 && room.players.every((p) => !p.connected)) {
      if (!room.cleanupAt) room.cleanupAt = Date.now() + RECONNECT_WINDOW_MS;
    }
  }
}

// Periodic cleanup: empty rooms after reconnect window, and stale lobby soft-disconnects.
const CLEANUP_SWEEP_INTERVAL_MS = 15 * 1000;

type RoomChangeListener = (room: ServerRoom | null, code: string) => void;
let roomChangeListener: RoomChangeListener | null = null;

/** Socket layer registers this to broadcast after cleanup mutates a room. */
export function setRoomChangeListener(listener: RoomChangeListener | null): void {
  roomChangeListener = listener;
}

function notifyRoomChanged(code: string, room: ServerRoom | null): void {
  roomChangeListener?.(room, code);
}

type GlobalWithCleanup = typeof globalThis & {
  __boardgameRoomCleanupStarted?: boolean;
};

const globalWithCleanup = globalThis as GlobalWithCleanup;
if (!globalWithCleanup.__boardgameRoomCleanupStarted) {
  globalWithCleanup.__boardgameRoomCleanupStarted = true;
  setInterval(() => {
    const now = Date.now();
    for (const [code, room] of rooms.entries()) {
      if (room.status === 'waiting') {
        const before = room.players.length;
        room.players = room.players.filter((player) => {
          if (player.connected) return true;
          const disconnectedAt = player.disconnectedAt ?? 0;
          return now - disconnectedAt <= LOBBY_DISCONNECT_GRACE_MS;
        });
        if (room.players.length !== before) {
          if (room.players.length === 0) {
            rooms.delete(code);
            console.log(`🧹 Room ${code} deleted (lobby seats expired)`);
            notifyRoomChanged(code, null);
            continue;
          }
          if (!room.players.some((p) => p.id === room.hostId)) {
            room.hostId = room.players[0]!.id;
          }
          console.log(`🧹 Pruned disconnected lobby seats in room ${code}`);
          notifyRoomChanged(code, room);
        }
      }

      if (!room.cleanupAt) continue;
      if (now < room.cleanupAt) continue;
      if (room.players.length > 0 && room.players.every((p) => !p.connected)) {
        rooms.delete(code);
        console.log(`🧹 Room ${code} cleaned up after reconnect window`);
        notifyRoomChanged(code, null);
      } else {
        room.cleanupAt = undefined;
      }
    }
  }, CLEANUP_SWEEP_INTERVAL_MS).unref?.();
}
