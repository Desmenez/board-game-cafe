import type { Server, Socket } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents, Room } from 'shared';
import {
  getPlayerDisplayNameValidationError,
  isKnownStickerId,
  normalizeChipId,
  normalizeIconId,
  normalizeNameplateId,
  normalizeOptionalAvatarUrl,
  normalizePlayerAvatar,
  normalizePlayerAvatarDisplay,
  normalizePlayerDisplayName,
  normalizeTitleId,
  NO_CHIP_ID,
  NO_ICON_ID,
  NO_TITLE_ID,
  parseSimiloLobbyOptions,
  parseLoveLetterLobbyOptions,
  parseSkyTeamLobbyOptions,
  parseTtrLobbyOptions,
  parseCodenamesLobbyOptions,
  parseWavelengthLobbyOptions,
  wavelengthStartPlayerError,
  quoridorStartPlayerError,
  getSkyTeamLobbyValidationErrors,
  getTtrMap,
  loveLetterEditionPlayerBounds,
} from 'shared';
import {
  createRoom,
  getOldestRoomCode,
  getRoom,
  getRoomCount,
  getRoomByUserId,
  joinRoom,
  listAccountRooms,
  listFriendRooms,
  listResumableRoomCodes,
  kickPlayerFromRoom,
  isPlayerNameTaken,
  leaveRoom,
  markPlayerDisconnected,
  MAX_ROOMS,
  removeRoom,
  resumePlayer,
  claimPlayerForUser,
  setRoomChangeListener,
  updatePlayerNameInRoom,
  updatePlayerAvatarInRoom,
  updateRoomGame,
  type ServerRoom,
} from './room-manager.js';
import {
  checkAndMarkRoomInvite,
  clearPresence,
  getPresenceName,
  listPresence,
  setPresenceName,
} from './presence.js';
import { randomUUID } from 'node:crypto';
import { GameActionRejectedError } from './game-action-rejected.js';
import { getGame } from './games/registry.js';
import { resolveGameThumbnail } from 'shared';
import type { AvalonState, ExplodingKittensState, PowsState } from 'shared';
import { appAuth } from './auth/index.js';
import {
  recordAuthenticatedConnection,
  recordAuthenticatedDisconnect,
  recordGamePlayer,
} from './auth/gamePlayerConnections.js';
import { persistMatchResult } from './auth/persistMatch.js';
import { fetchAcceptedFriendIds } from './auth/fetchFriendIds.js';
import {
  evaluateAchievementsForUsers,
  resolveEquippedCosmetics,
} from './auth/evaluateAchievements.js';
import { advanceQuestRevealStep, AVALON_QUEST_REVEAL_STEP_MS } from './games/avalon/engine.js';
import { resolveExplosionReveal } from './games/exploding-kittens/engine.js';
import type { NameItState } from './games/name-it/engine.js';
import { applyNameItTimerExpiry } from './games/name-it/engine.js';
import type { InsiderState } from './games/insider/engine.js';
import { applyInsiderTimerExpiry } from './games/insider/engine.js';
import { applyCsFilesTimerExpiry } from './games/cs-files/engine.js';
import type { CsFilesState } from './games/cs-files/engine.js';
import { applySkyTeamTimerExpiry } from './games/sky-team/engine.js';
import type { SkyTeamState } from 'shared';
import { applySpyfallTimerExpiry } from './games/spyfall/engine.js';
import { applyUndercoverTimerExpiry } from './games/undercover/engine.js';
import { applyCoupTimerExpiry } from './games/coup/engine.js';
import { applyNmbr9TimerExpiry, type Nmbr9State } from './games/nmbr-9/engine.js';
import {
  applyOnuwNightStepExpiry,
  applyOnuwVoteEliminationRevealExpiry,
  applyOnuwVotePhaseExpiry,
  type OnuwState,
} from './games/one-night-werewolf/engine.js';
import { applyPowsNegotiationExpiry } from './games/panic-on-wall-street/engine.js';

const STICKER_RATE_LIMIT_MS = 800;
/** playerId → last successful sticker timestamp (ms). */
const lastStickerAtByPlayer = new Map<string, number>();

const questRevealTimers = new Map<string, ReturnType<typeof setTimeout>>();
const EXPLOSION_REVEAL_DELAY_MS = 2000;
const explosionRevealTimers = new Map<string, ReturnType<typeof setTimeout>>();
const nameItTimers = new Map<string, ReturnType<typeof setTimeout>>();
const insiderTimers = new Map<string, ReturnType<typeof setTimeout>>();
const csFilesTimers = new Map<string, ReturnType<typeof setTimeout>>();
const skyTeamTimers = new Map<string, ReturnType<typeof setTimeout>>();
const spyfallTimers = new Map<string, ReturnType<typeof setTimeout>>();
const undercoverTimers = new Map<string, ReturnType<typeof setTimeout>>();
const coupTimers = new Map<string, ReturnType<typeof setTimeout>>();
const nmbr9Timers = new Map<string, ReturnType<typeof setTimeout>>();
const salem1692Timers = new Map<string, ReturnType<typeof setTimeout>>();
const onuwNightTimers = new Map<string, ReturnType<typeof setTimeout>>();
const onuwVoteTimers = new Map<string, ReturnType<typeof setTimeout>>();
const onuwVoteRevealTimers = new Map<string, ReturnType<typeof setTimeout>>();
const powsNegotiationTimers = new Map<string, ReturnType<typeof setTimeout>>();

function markGameFinished(
  io: TypedIO,
  room: ServerRoom,
  result: { winners: string[]; reason: string },
): void {
  room.status = 'finished';
  io.to(room.code).emit('game-over', result);
  void persistMatchResult(room, result);
}

function clearInsiderTimer(roomCode: string) {
  const t = insiderTimers.get(roomCode);
  if (t) clearTimeout(t);
  insiderTimers.delete(roomCode);
}

function clearCsFilesTimer(roomCode: string) {
  const t = csFilesTimers.get(roomCode);
  if (t) clearTimeout(t);
  csFilesTimers.delete(roomCode);
}

function clearSkyTeamTimer(roomCode: string) {
  const t = skyTeamTimers.get(roomCode);
  if (t) clearTimeout(t);
  skyTeamTimers.delete(roomCode);
}

function clearSpyfallTimer(roomCode: string) {
  const t = spyfallTimers.get(roomCode);
  if (t) clearTimeout(t);
  spyfallTimers.delete(roomCode);
}

function clearUndercoverTimer(roomCode: string) {
  const t = undercoverTimers.get(roomCode);
  if (t) clearTimeout(t);
  undercoverTimers.delete(roomCode);
}

function clearCoupTimer(roomCode: string) {
  const t = coupTimers.get(roomCode);
  if (t) clearTimeout(t);
  coupTimers.delete(roomCode);
}

function clearNmbr9Timer(roomCode: string) {
  const t = nmbr9Timers.get(roomCode);
  if (t) clearTimeout(t);
  nmbr9Timers.delete(roomCode);
}

function clearSalem1692Timer(roomCode: string) {
  const t = salem1692Timers.get(roomCode);
  if (t) clearTimeout(t);
  salem1692Timers.delete(roomCode);
}

function clearOnuwNightTimer(roomCode: string) {
  const t = onuwNightTimers.get(roomCode);
  if (t) clearTimeout(t);
  onuwNightTimers.delete(roomCode);
}

function clearOnuwVoteTimer(roomCode: string) {
  const t = onuwVoteTimers.get(roomCode);
  if (t) clearTimeout(t);
  onuwVoteTimers.delete(roomCode);
}

function clearOnuwVoteRevealTimer(roomCode: string) {
  const t = onuwVoteRevealTimers.get(roomCode);
  if (t) clearTimeout(t);
  onuwVoteRevealTimers.delete(roomCode);
}

function scheduleOnuwNightStep(io: TypedIO, roomCode: string) {
  clearOnuwNightTimer(roomCode);
  const room = getRoom(roomCode);
  if (
    !room?.gameState ||
    room.gameId !== 'one-night-ultimate-werewolf' ||
    room.status !== 'playing'
  ) {
    return;
  }
  const gs = room.gameState as OnuwState;
  if (gs.phase !== 'night' || gs.outcome != null || gs.nightStepEndsAtMs == null) return;

  const delay = Math.max(0, gs.nightStepEndsAtMs - Date.now() + 50);
  const t = setTimeout(() => {
    const r = getRoom(roomCode);
    if (!r?.gameState || r.gameId !== 'one-night-ultimate-werewolf' || r.status !== 'playing')
      return;
    const prev = r.gameState as OnuwState;
    const next = applyOnuwNightStepExpiry(prev);
    if (next === prev) return;
    r.gameState = next;
    broadcastGameState(io, r);
    const game = getGame('one-night-ultimate-werewolf');
    if (!game) return;
    const result = game.isGameOver(next);
    if (result) {
      markGameFinished(io, r, result);
      broadcastRoomUpdate(io, r);
      broadcastGameState(io, r);
      clearOnuwNightTimer(roomCode);
    } else if (next.phase === 'night') {
      scheduleOnuwNightStep(io, roomCode);
    } else {
      clearOnuwNightTimer(roomCode);
      refreshOnuwTimers(io, roomCode);
    }
  }, delay);
  onuwNightTimers.set(roomCode, t);
}

function scheduleOnuwVoteExpiry(io: TypedIO, roomCode: string) {
  clearOnuwVoteTimer(roomCode);
  const room = getRoom(roomCode);
  if (
    !room?.gameState ||
    room.gameId !== 'one-night-ultimate-werewolf' ||
    room.status !== 'playing'
  ) {
    return;
  }
  const gs = room.gameState as OnuwState;
  if (gs.phase !== 'vote' || gs.outcome != null || gs.votePhaseEndsAtMs == null) return;

  const delay = Math.max(0, gs.votePhaseEndsAtMs - Date.now() + 50);
  const t = setTimeout(() => {
    const r = getRoom(roomCode);
    if (!r?.gameState || r.gameId !== 'one-night-ultimate-werewolf' || r.status !== 'playing')
      return;
    const prev = r.gameState as OnuwState;
    const next = applyOnuwVotePhaseExpiry(prev);
    if (next === prev) return;
    r.gameState = next;
    broadcastGameState(io, r);
    const game = getGame('one-night-ultimate-werewolf');
    if (!game) return;
    const result = game.isGameOver(next);
    if (result) {
      markGameFinished(io, r, result);
      broadcastRoomUpdate(io, r);
      broadcastGameState(io, r);
    }
    clearOnuwVoteTimer(roomCode);
  }, delay);
  onuwVoteTimers.set(roomCode, t);
}

function scheduleOnuwVoteEliminationRevealExpiry(io: TypedIO, roomCode: string) {
  clearOnuwVoteRevealTimer(roomCode);
  const room = getRoom(roomCode);
  if (
    !room?.gameState ||
    room.gameId !== 'one-night-ultimate-werewolf' ||
    room.status !== 'playing'
  ) {
    return;
  }
  const gs = room.gameState as OnuwState;
  if (
    gs.phase !== 'vote_elimination_reveal' ||
    gs.outcome != null ||
    gs.voteEliminationRevealEndsAtMs == null
  ) {
    return;
  }

  const delay = Math.max(0, gs.voteEliminationRevealEndsAtMs - Date.now() + 50);
  const t = setTimeout(() => {
    const r = getRoom(roomCode);
    if (!r?.gameState || r.gameId !== 'one-night-ultimate-werewolf' || r.status !== 'playing')
      return;
    const prev = r.gameState as OnuwState;
    const next = applyOnuwVoteEliminationRevealExpiry(prev);
    if (next === prev) return;
    r.gameState = next;
    broadcastGameState(io, r);
    const game = getGame('one-night-ultimate-werewolf');
    if (!game) return;
    const result = game.isGameOver(next);
    if (result) {
      markGameFinished(io, r, result);
      broadcastRoomUpdate(io, r);
      broadcastGameState(io, r);
    }
    clearOnuwVoteRevealTimer(roomCode);
    refreshOnuwTimers(io, roomCode);
  }, delay);
  onuwVoteRevealTimers.set(roomCode, t);
}

/** จัดตารางจับเวลา ONUW (กลางคืน / โหวต) หลังสถานะเปลี่ยน หรือหลังผู้เล่น reconnect */
function refreshOnuwTimers(io: TypedIO, roomCode: string) {
  const room = getRoom(roomCode);
  if (
    !room?.gameState ||
    room.gameId !== 'one-night-ultimate-werewolf' ||
    room.status !== 'playing'
  ) {
    clearOnuwNightTimer(roomCode);
    clearOnuwVoteTimer(roomCode);
    clearOnuwVoteRevealTimer(roomCode);
    return;
  }
  const gs = room.gameState as OnuwState;
  if (gs.outcome != null) {
    clearOnuwNightTimer(roomCode);
    clearOnuwVoteTimer(roomCode);
    clearOnuwVoteRevealTimer(roomCode);
    return;
  }
  if (gs.phase === 'night') {
    clearOnuwVoteTimer(roomCode);
    clearOnuwVoteRevealTimer(roomCode);
    scheduleOnuwNightStep(io, roomCode);
    return;
  }
  if (gs.phase === 'vote') {
    clearOnuwNightTimer(roomCode);
    clearOnuwVoteRevealTimer(roomCode);
    scheduleOnuwVoteExpiry(io, roomCode);
    return;
  }
  if (gs.phase === 'vote_elimination_reveal') {
    clearOnuwNightTimer(roomCode);
    clearOnuwVoteTimer(roomCode);
    scheduleOnuwVoteEliminationRevealExpiry(io, roomCode);
    return;
  }
  clearOnuwNightTimer(roomCode);
  clearOnuwVoteTimer(roomCode);
  clearOnuwVoteRevealTimer(roomCode);
}

function scheduleInsiderExpiry(io: TypedIO, roomCode: string) {
  clearInsiderTimer(roomCode);
  const room = getRoom(roomCode);
  if (!room?.gameState || room.gameId !== 'insider' || room.status !== 'playing') return;
  const gs = room.gameState as InsiderState;
  if (gs.outcome) return;

  const now = Date.now();
  let deadline: number | null = null;
  if (gs.phase === 'questioning' && gs.questioningEndsAtMs > 0) {
    deadline = gs.questioningEndsAtMs;
  } else if (gs.phase === 'discussion' && gs.discussionEndsAtMs != null) {
    deadline = gs.discussionEndsAtMs;
  }
  if (deadline == null) return;

  const delay = Math.max(0, deadline - now + 30);
  const t = setTimeout(() => {
    const r = getRoom(roomCode);
    if (!r?.gameState || r.gameId !== 'insider' || r.status !== 'playing') return;
    const prev = r.gameState as InsiderState;
    const st = applyInsiderTimerExpiry(prev);
    if (st === prev) return;
    r.gameState = st;
    broadcastGameState(io, r);
    const g = getGame('insider');
    if (!g) return;
    const res = g.isGameOver(st);
    if (res) {
      markGameFinished(io, r, res);
      broadcastRoomUpdate(io, r);
      broadcastGameState(io, r);
      clearInsiderTimer(roomCode);
    } else {
      scheduleInsiderExpiry(io, roomCode);
    }
  }, delay);
  insiderTimers.set(roomCode, t);
}

function scheduleCsFilesExpiry(io: TypedIO, roomCode: string) {
  clearCsFilesTimer(roomCode);
  const room = getRoom(roomCode);
  if (!room?.gameState || room.gameId !== 'cs-files' || room.status !== 'playing') return;
  const gs = room.gameState as CsFilesState;
  if (gs.outcome) return;

  const now = Date.now();
  let deadline: number | null = null;
  if (
    gs.phase === 'investigation' &&
    gs.investigationSubPhase === 'discussion' &&
    gs.discussionEndsAtMs != null
  ) {
    deadline = gs.discussionEndsAtMs;
  } else if (
    gs.phase === 'investigation' &&
    gs.investigationSubPhase === 'presenting' &&
    gs.turnEndsAtMs != null
  ) {
    deadline = gs.turnEndsAtMs;
  }
  if (deadline == null) return;

  const delay = Math.max(0, deadline - now + 30);
  const t = setTimeout(() => {
    const r = getRoom(roomCode);
    if (!r?.gameState || r.gameId !== 'cs-files' || r.status !== 'playing') return;
    const prev = r.gameState as CsFilesState;
    const st = applyCsFilesTimerExpiry(prev);
    if (st === prev) return;
    r.gameState = st;
    broadcastGameState(io, r);
    const g = getGame('cs-files');
    if (!g) return;
    const res = g.isGameOver(st);
    if (res) {
      markGameFinished(io, r, res);
      broadcastRoomUpdate(io, r);
      broadcastGameState(io, r);
      clearCsFilesTimer(roomCode);
    } else {
      scheduleCsFilesExpiry(io, roomCode);
    }
  }, delay);
  csFilesTimers.set(roomCode, t);
}

function scheduleSkyTeamExpiry(io: TypedIO, roomCode: string) {
  clearSkyTeamTimer(roomCode);
  const room = getRoom(roomCode);
  if (!room?.gameState || room.gameId !== 'sky-team' || room.status !== 'playing') return;
  const gs = room.gameState as SkyTeamState;
  if (gs.result) return;

  // Strategy has no timer — only Real-Time module schedules expiry.
  const deadline =
    gs.phase === 'dice_placement' ? (gs.moduleState.realtime?.deadlineAt ?? null) : null;
  if (deadline == null) return;

  const delay = Math.max(0, deadline - Date.now() + 30);
  const t = setTimeout(() => {
    const r = getRoom(roomCode);
    if (!r?.gameState || r.gameId !== 'sky-team' || r.status !== 'playing') return;
    const prev = r.gameState as SkyTeamState;
    const st = applySkyTeamTimerExpiry(prev);
    if (st === prev) return;
    r.gameState = st;
    broadcastGameState(io, r);
    const g = getGame('sky-team');
    if (!g) return;
    const res = g.isGameOver(st);
    if (res) {
      markGameFinished(io, r, res);
      broadcastRoomUpdate(io, r);
      broadcastGameState(io, r);
      clearSkyTeamTimer(roomCode);
    } else {
      scheduleSkyTeamExpiry(io, roomCode);
    }
  }, delay);
  skyTeamTimers.set(roomCode, t);
}

function scheduleUndercoverExpiry(io: TypedIO, roomCode: string) {
  clearUndercoverTimer(roomCode);
  const room = getRoom(roomCode);
  if (!room?.gameState || room.gameId !== 'undercover' || room.status !== 'playing') return;
  const gs = room.gameState as import('shared').UndercoverState;
  if (gs.outcome) return;

  const now = Date.now();
  let deadline: number | null = null;
  if (gs.phase === 'clue_round' && gs.clueEndsAtMs != null) {
    deadline = gs.clueEndsAtMs;
  } else if (gs.phase === 'discussion' && gs.discussionEndsAtMs != null) {
    deadline = gs.discussionEndsAtMs;
  }
  if (deadline == null) return;

  const delay = Math.max(0, deadline - now + 30);
  const t = setTimeout(() => {
    const r = getRoom(roomCode);
    if (!r?.gameState || r.gameId !== 'undercover' || r.status !== 'playing') return;
    const prev = r.gameState as import('shared').UndercoverState;
    const st = applyUndercoverTimerExpiry(prev);
    if (st === prev) return;
    r.gameState = st;
    broadcastGameState(io, r);
    const g = getGame('undercover');
    if (!g) return;
    const res = g.isGameOver(st);
    if (res) {
      markGameFinished(io, r, res);
      broadcastRoomUpdate(io, r);
      broadcastGameState(io, r);
      clearUndercoverTimer(roomCode);
    } else {
      scheduleUndercoverExpiry(io, roomCode);
    }
  }, delay);
  undercoverTimers.set(roomCode, t);
}

function scheduleCoupExpiry(io: TypedIO, roomCode: string) {
  clearCoupTimer(roomCode);
  const room = getRoom(roomCode);
  if (!room?.gameState || room.gameId !== 'coup' || room.status !== 'playing') return;
  const gs = room.gameState as import('shared').CoupState;
  if (gs.result || gs.phase === 'game_over') return;
  const endsAt = gs.turn?.endsAtMs ?? null;
  if (endsAt == null) return;

  const delay = Math.max(0, endsAt - Date.now() + 30);
  const t = setTimeout(() => {
    const r = getRoom(roomCode);
    if (!r?.gameState || r.gameId !== 'coup' || r.status !== 'playing') return;
    const prev = r.gameState as import('shared').CoupState;
    const st = applyCoupTimerExpiry(prev);
    if (st === prev) return;
    r.gameState = st;
    broadcastGameState(io, r);
    const g = getGame('coup');
    if (!g) return;
    const res = g.isGameOver(st);
    if (res) {
      markGameFinished(io, r, res);
      broadcastRoomUpdate(io, r);
      broadcastGameState(io, r);
      clearCoupTimer(roomCode);
    } else {
      scheduleCoupExpiry(io, roomCode);
    }
  }, delay);
  coupTimers.set(roomCode, t);
}

function scheduleNmbr9Expiry(io: TypedIO, roomCode: string) {
  clearNmbr9Timer(roomCode);
  const room = getRoom(roomCode);
  if (!room?.gameState || room.gameId !== 'nmbr-9' || room.status !== 'playing') return;
  const gs = room.gameState as Nmbr9State;
  if (gs.phase !== 'placing' || gs.placeEndsAtMs == null) return;

  const delay = Math.max(0, gs.placeEndsAtMs - Date.now() + 30);
  const t = setTimeout(() => {
    const r = getRoom(roomCode);
    if (!r?.gameState || r.gameId !== 'nmbr-9' || r.status !== 'playing') return;
    const prev = r.gameState as Nmbr9State;
    const st = applyNmbr9TimerExpiry(prev);
    if (st === prev) return;
    r.gameState = st;
    broadcastGameState(io, r);
    const g = getGame('nmbr-9');
    if (!g) return;
    const res = g.isGameOver(st);
    if (res) {
      markGameFinished(io, r, res);
      broadcastRoomUpdate(io, r);
      broadcastGameState(io, r);
      clearNmbr9Timer(roomCode);
    } else {
      scheduleNmbr9Expiry(io, roomCode);
    }
  }, delay);
  nmbr9Timers.set(roomCode, t);
}

function scheduleSpyfallExpiry(io: TypedIO, roomCode: string) {
  clearSpyfallTimer(roomCode);
  const room = getRoom(roomCode);
  if (!room?.gameState || room.gameId !== 'spyfall' || room.status !== 'playing') return;
  const gs = room.gameState as { phase?: string; roundEndsAtMs?: number | null; result?: unknown };
  if (gs.result) return;
  if (gs.phase !== 'questioning' || gs.roundEndsAtMs == null) return;

  const delay = Math.max(0, gs.roundEndsAtMs - Date.now() + 30);
  const t = setTimeout(() => {
    const r = getRoom(roomCode);
    if (!r?.gameState || r.gameId !== 'spyfall' || r.status !== 'playing') return;
    const prev = r.gameState;
    const st = applySpyfallTimerExpiry(prev as Parameters<typeof applySpyfallTimerExpiry>[0]);
    if (st === prev) return;
    r.gameState = st;
    broadcastGameState(io, r);
    const g = getGame('spyfall');
    if (!g) return;
    const res = g.isGameOver(st);
    if (res) {
      markGameFinished(io, r, res);
      broadcastRoomUpdate(io, r);
      broadcastGameState(io, r);
      clearSpyfallTimer(roomCode);
    } else {
      scheduleSpyfallExpiry(io, roomCode);
    }
  }, delay);
  spyfallTimers.set(roomCode, t);
}

function scheduleSalem1692NightExpiry(_io: TypedIO, _roomCode: string) {
  // Night is no longer timed — actions drive phase transitions.
  clearSalem1692Timer(_roomCode);
}

function clearNameItTimer(roomCode: string) {
  const t = nameItTimers.get(roomCode);
  if (t) clearTimeout(t);
  nameItTimers.delete(roomCode);
}

function scheduleNameItExpiry(io: TypedIO, roomCode: string) {
  clearNameItTimer(roomCode);
  const room = getRoom(roomCode);
  if (!room?.gameState || room.gameId !== 'name-it' || room.status !== 'playing') return;
  const gs = room.gameState as NameItState;
  if (gs.phase !== 'playing' || !gs.activeRound) return;
  const ar = gs.activeRound;
  const now = Date.now();
  const end =
    ar.subPhase === 'owner_naming' && ar.nameDeadlineMs != null ? ar.nameDeadlineMs : ar.deadlineMs;
  if (end == null) return;
  const delay = Math.max(0, end - now + 30);
  const t = setTimeout(() => {
    const r = getRoom(roomCode);
    if (!r?.gameState || r.gameId !== 'name-it') return;
    let st = r.gameState as NameItState;
    st = applyNameItTimerExpiry(st);
    r.gameState = st;
    broadcastGameState(io, r);
    const game = getGame('name-it');
    if (game) {
      const result = game.isGameOver(st);
      if (result) {
        markGameFinished(io, r, result);
        broadcastRoomUpdate(io, r);
        broadcastGameState(io, r);
      }
    }
    scheduleNameItExpiry(io, roomCode);
  }, delay);
  nameItTimers.set(roomCode, t);
}

function scheduleQuestReveal(io: TypedIO, roomCode: string) {
  if (questRevealTimers.has(roomCode)) return;

  const runStep = () => {
    const room = getRoom(roomCode);
    if (!room?.gameState || room.gameId !== 'avalon') {
      questRevealTimers.delete(roomCode);
      return;
    }
    const gs = room.gameState as AvalonState;
    if (gs.phase !== 'quest_reveal') {
      questRevealTimers.delete(roomCode);
      return;
    }
    const next = advanceQuestRevealStep(gs);
    room.gameState = next;
    broadcastGameState(io, room);

    const game = getGame(room.gameId);
    if (game) {
      const result = game.isGameOver(next);
      if (result) {
        markGameFinished(io, room, result);
        broadcastRoomUpdate(io, room);
        broadcastGameState(io, room);
      }
    }

    if (next.phase !== 'quest_reveal') {
      questRevealTimers.delete(roomCode);
      return;
    }
    const t = setTimeout(runStep, AVALON_QUEST_REVEAL_STEP_MS);
    questRevealTimers.set(roomCode, t);
  };

  const first = setTimeout(runStep, AVALON_QUEST_REVEAL_STEP_MS);
  questRevealTimers.set(roomCode, first);
}

function scheduleExplosionRevealResolution(io: TypedIO, roomCode: string) {
  if (explosionRevealTimers.has(roomCode)) return;

  const timerId = setTimeout(() => {
    const room = getRoom(roomCode);
    if (!room?.gameState || room.gameId !== 'exploding-kittens') {
      explosionRevealTimers.delete(roomCode);
      return;
    }
    const gs = room.gameState as Record<string, unknown>;
    if (gs.phase !== 'explosion_reveal') {
      explosionRevealTimers.delete(roomCode);
      return;
    }

    room.gameState = resolveExplosionReveal(room.gameState as ExplodingKittensState);
    broadcastGameState(io, room);

    const game = getGame(room.gameId);
    if (game) {
      const result = game.isGameOver(room.gameState);
      if (result) {
        markGameFinished(io, room, result);
        broadcastRoomUpdate(io, room);
        broadcastGameState(io, room);
      }
    }

    explosionRevealTimers.delete(roomCode);
  }, EXPLOSION_REVEAL_DELAY_MS);

  explosionRevealTimers.set(roomCode, timerId);
}

function clearQuestRevealTimerForRoom(roomCode: string) {
  const id = questRevealTimers.get(roomCode);
  if (id != null) {
    clearTimeout(id);
    questRevealTimers.delete(roomCode);
  }
}

function clearExplosionRevealTimerForRoom(roomCode: string) {
  const t = explosionRevealTimers.get(roomCode);
  if (t != null) {
    clearTimeout(t);
    explosionRevealTimers.delete(roomCode);
  }
}

/** Stops all scheduled timers for a room (used when returning to lobby). */
function clearAllRoomGameTimers(roomCode: string) {
  clearQuestRevealTimerForRoom(roomCode);
  clearExplosionRevealTimerForRoom(roomCode);
  clearNameItTimer(roomCode);
  clearInsiderTimer(roomCode);
  clearCsFilesTimer(roomCode);
  clearSkyTeamTimer(roomCode);
  clearSpyfallTimer(roomCode);
  clearUndercoverTimer(roomCode);
  clearCoupTimer(roomCode);
  clearNmbr9Timer(roomCode);
  clearSalem1692Timer(roomCode);
  clearOnuwNightTimer(roomCode);
  clearOnuwVoteTimer(roomCode);
  clearOnuwVoteRevealTimer(roomCode);
  clearPowsNegotiationTimer(roomCode);
}

type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents>;
type TypedIO = Server<ClientToServerEvents, ServerToClientEvents>;

function clearPowsNegotiationTimer(roomCode: string) {
  const t = powsNegotiationTimers.get(roomCode);
  if (t) clearTimeout(t);
  powsNegotiationTimers.delete(roomCode);
}

function schedulePowsNegotiationExpiry(io: TypedIO, roomCode: string) {
  clearPowsNegotiationTimer(roomCode);
  const room = getRoom(roomCode);
  if (!room?.gameState || room.gameId !== 'panic-on-wall-street' || room.status !== 'playing')
    return;
  const gs = room.gameState as PowsState;
  if (gs.phase !== 'negotiation' || gs.negotiationEndsAtMs == null) return;
  const delay = Math.max(0, gs.negotiationEndsAtMs - Date.now() + 50);
  const t = setTimeout(() => {
    const r = getRoom(roomCode);
    if (!r?.gameState || r.gameId !== 'panic-on-wall-street' || r.status !== 'playing') {
      clearPowsNegotiationTimer(roomCode);
      return;
    }
    const st = r.gameState as PowsState;
    const beforePhase = st.phase;
    const beforeEnd = st.negotiationEndsAtMs;
    applyPowsNegotiationExpiry(st);
    r.gameState = st;
    broadcastGameState(io, r);
    if (
      beforePhase === 'negotiation' &&
      st.phase === 'negotiation' &&
      st.negotiationEndsAtMs === beforeEnd
    ) {
      schedulePowsNegotiationExpiry(io, roomCode);
    } else {
      clearPowsNegotiationTimer(roomCode);
    }
  }, delay);
  powsNegotiationTimers.set(roomCode, t);
}

// Track socket → room mapping
const socketRoomMap = new Map<string, string>(); // socketId → roomCode
const socketPlayerMap = new Map<string, string>(); // socketId → playerId (stable token)
const playerSocketMap = new Map<string, string>(); // playerId → socketId

/**
 * Attach a transport to a stable GamePlayer. An authenticated replacement is
 * a deliberate device takeover: the old transport is removed before it can
 * submit another action for this seat.
 */
function bindSocketToPlayer(
  io: TypedIO,
  socket: TypedSocket,
  room: ServerRoom,
  playerId: string,
  auth?: Awaited<ReturnType<typeof appAuth.verifyAdmittedAccessToken>>,
): void {
  const replacedSocketId = playerSocketMap.get(playerId);
  if (replacedSocketId && replacedSocketId !== socket.id) {
    const replaced = io.sockets.sockets.get(replacedSocketId);
    if (auth) replaced?.emit('game-session-replaced', { code: room.code });
    replaced?.leave(room.code);
    socketRoomMap.delete(replacedSocketId);
    socketPlayerMap.delete(replacedSocketId);
    void recordAuthenticatedDisconnect(replacedSocketId);
    replaced?.disconnect(true);
  }

  socket.join(room.code);
  socketRoomMap.set(socket.id, room.code);
  socketPlayerMap.set(socket.id, playerId);
  playerSocketMap.set(playerId, socket.id);

  const player = room.players.find((candidate) => candidate.id === playerId);
  if (auth && player?.userId === auth.userId) {
    void recordAuthenticatedConnection({
      roomCode: room.code,
      gameId: room.gameId,
      player,
      socketId: socket.id,
      auth,
    });
  }
  if (player) void recordGamePlayer({ roomCode: room.code, gameId: room.gameId, player });
}

function toClientRoom(room: ServerRoom): Room {
  return {
    code: room.code,
    gameId: room.gameId,
    gameMeta: room.gameMeta,
    hostId: room.hostId,
    players: room.players,
    status: room.status,
    createdAt: room.createdAt,
    lobbyOptions: room.lobbyOptions,
  };
}

function broadcastRoomUpdate(io: TypedIO, room: ServerRoom) {
  io.to(room.code).emit('room-updated', toClientRoom(room));
}

function emitGameStateToPlayer(io: TypedIO, room: ServerRoom, playerId: string): void {
  const game = getGame(room.gameId);
  if (!game || !room.gameState) return;
  const view = game.getPlayerView(room.gameState, playerId);
  const socketId = playerSocketMap.get(playerId);
  if (socketId) io.to(socketId).emit('game-state', view);
}

function syncPlayingGameToSocket(
  io: TypedIO,
  socket: TypedSocket,
  room: ServerRoom,
  playerId: string,
): void {
  if (room.status !== 'playing' && room.status !== 'finished') return;
  if (!room.gameState) return;
  socket.emit('game-started');
  emitGameStateToPlayer(io, room, playerId);
  if (room.gameId === 'one-night-ultimate-werewolf') {
    refreshOnuwTimers(io, room.code);
  }
}

function broadcastGameState(io: TypedIO, room: ServerRoom) {
  void broadcastGameStateToRoom(io, room);
}

async function broadcastGameStateToRoom(io: TypedIO, room: ServerRoom) {
  const game = getGame(room.gameId);
  if (!game || !room.gameState) return;

  const delivered = new Set<string>();

  try {
    const sockets = await io.in(room.code).fetchSockets();
    for (const remoteSocket of sockets) {
      const playerId = socketPlayerMap.get(remoteSocket.id);
      if (!playerId) continue;
      delivered.add(playerId);
      const view = game.getPlayerView(room.gameState, playerId);
      remoteSocket.emit('game-state', view);
    }
  } catch (err) {
    console.error('broadcastGameState fetchSockets', err);
  }

  for (const player of room.players) {
    if (delivered.has(player.id)) continue;
    emitGameStateToPlayer(io, room, player.id);
  }
}

/** Admin HTTP API: remove room, kick all connected clients, clear socket maps. */
export async function destroyRoomAsAdmin(
  io: TypedIO,
  code: string,
): Promise<{ ok: boolean; error?: string }> {
  const normalized = code.toUpperCase().trim();
  const room = getRoom(normalized);
  if (!room) return { ok: false, error: 'ไม่พบห้อง' };

  clearAllRoomGameTimers(normalized);

  try {
    const sockets = await io.in(normalized).fetchSockets();
    for (const s of sockets) {
      const playerId = socketPlayerMap.get(s.id);
      s.emit('kicked-from-room', { code: normalized });
      s.leave(normalized);
      socketRoomMap.delete(s.id);
      socketPlayerMap.delete(s.id);
      if (playerId) playerSocketMap.delete(playerId);
    }
  } catch (e) {
    console.error('destroyRoomAsAdmin', e);
    return { ok: false, error: 'ลบห้องไม่สำเร็จ' };
  }

  removeRoom(normalized);
  return { ok: true };
}

export function setupSocketHandlers(io: TypedIO) {
  setRoomChangeListener((room, code) => {
    if (room) {
      broadcastRoomUpdate(io, room);
      return;
    }
    // Room deleted — remaining clients (if any) will fail resume; no socket room to emit to.
    void code;
  });

  io.on('connection', (socket: TypedSocket) => {
    console.log(`🔌 Connected: ${socket.id}`);

    socket.on('create-room', async (data, callback) => {
      const {
        gameId,
        playerName,
        playerAvatar,
        avatarUrl,
        avatarDisplay,
        playerToken,
        accessToken,
        equippedNameplateId,
      } = data;
      const game = getGame(gameId);

      if (!game) {
        callback({ success: false, error: 'เกมไม่ถูกต้อง' });
        return;
      }

      if (getRoomCount() >= MAX_ROOMS) {
        const evictCode = getOldestRoomCode();
        if (!evictCode) {
          callback({ success: false, error: `ห้องเต็ม (สูงสุด ${MAX_ROOMS} ห้อง)` });
          return;
        }
        const destroyed = await destroyRoomAsAdmin(io, evictCode);
        if (!destroyed.ok) {
          callback({
            success: false,
            error: destroyed.error ?? 'ไม่สามารถเตรียมห้องได้ (ลบห้องเก่าไม่สำเร็จ)',
          });
          return;
        }
        console.log(`♻️ Evicted oldest room ${evictCode} to stay at or below ${MAX_ROOMS} rooms`);
      }

      // Same as join-room: drop any previous seat so create does not leave the socket
      // subscribed to an old room (stale room-updated would overwrite the new lobby).
      if (socketRoomMap.get(socket.id)) {
        detachSocketFromCurrentRoom(io, socket);
      }

      const playerId = playerToken ?? socket.id;
      const name = normalizePlayerDisplayName(playerName);
      if (!name) {
        callback({
          success: false,
          error: getPlayerDisplayNameValidationError(playerName) ?? 'กรุณาใส่ชื่อที่ถูกต้อง',
        });
        return;
      }
      const verified = await appAuth.verifyAdmittedAccessToken(accessToken);
      if (data.requireAuthenticatedSession && !verified) {
        callback({ success: false, error: 'ตรวจสอบเซสชันบัญชีไม่สำเร็จ กรุณาเข้าสู่ระบบใหม่' });
        return;
      }
      // Allowlisted photo URLs may attach even if token verify briefly fails —
      // Storage RLS still gates uploads; display-only on the seat.
      const allowedAvatarUrl = normalizeOptionalAvatarUrl(avatarUrl, appAuth.getSupabaseUrl());
      const display = normalizePlayerAvatarDisplay(avatarDisplay);
      let nameplate: string | undefined;
      let titleId: string | undefined;
      let iconId: string | undefined;
      let chipId: string | undefined;
      if (verified) {
        await evaluateAchievementsForUsers([verified.userId]);
        const cosmetics = await resolveEquippedCosmetics(verified.userId);
        nameplate =
          cosmetics?.nameplateId ??
          (equippedNameplateId ? normalizeNameplateId(equippedNameplateId) : undefined);
        titleId = cosmetics?.titleId;
        iconId = cosmetics?.iconId;
        chipId = cosmetics?.chipId;
      }
      const player = {
        id: playerId,
        name,
        avatar: normalizePlayerAvatar(playerAvatar, playerId),
        connected: true,
        avatarDisplay: display,
        ...(allowedAvatarUrl && display === 'photo' ? { avatarUrl: allowedAvatarUrl } : {}),
        ...(verified ? { userId: verified.userId } : { guestId: playerId }),
        ...(nameplate ? { equippedNameplateId: nameplate } : {}),
        ...(titleId && titleId !== NO_TITLE_ID ? { equippedTitleId: titleId } : {}),
        ...(iconId && iconId !== NO_ICON_ID ? { equippedIconId: iconId } : {}),
        ...(chipId && chipId !== NO_CHIP_ID ? { equippedChipId: chipId } : {}),
      };
      const room = createRoom(
        gameId,
        {
          id: game.id,
          name: game.name,
          description: game.description,
          minPlayers: game.minPlayers,
          maxPlayers: game.maxPlayers,
          thumbnail: resolveGameThumbnail(game.id, game.thumbnail),
        },
        player,
      );

      if (!room) {
        callback({ success: false, error: `ห้องเต็ม (สูงสุด ${MAX_ROOMS} ห้อง)` });
        return;
      }

      bindSocketToPlayer(io, socket, room, playerId, verified);
      setPresenceName(socket.id, name);
      callback({ success: true, code: room.code, playerToken: playerId });
      broadcastRoomUpdate(io, room);
    });

    socket.on('join-room', async (data, callback) => {
      const {
        code,
        playerName,
        playerAvatar,
        avatarUrl,
        avatarDisplay,
        playerToken,
        accessToken,
        equippedNameplateId,
      } = data;
      const normalizedCode = code.toUpperCase().trim();
      const existingRoom = getRoom(normalizedCode);

      if (!existingRoom) {
        callback({ success: false, error: 'ไม่พบห้องนี้' });
        return;
      }

      const currentCode = socketRoomMap.get(socket.id);
      if (currentCode && currentCode !== normalizedCode) {
        detachSocketFromCurrentRoom(io, socket);
      }

      const requestedPlayerId = playerToken ?? socket.id;
      const verified = await appAuth.verifyAdmittedAccessToken(accessToken);
      if (data.requireAuthenticatedSession && !verified) {
        callback({ success: false, error: 'ตรวจสอบเซสชันบัญชีไม่สำเร็จ กรุณาเข้าสู่ระบบใหม่' });
        return;
      }
      // An account may only own one GamePlayer in a room. On another device,
      // attach to that existing seat instead of creating a second player.
      const accountSeat = verified
        ? existingRoom.players.find((player) => player.userId === verified.userId)
        : undefined;
      const playerId = accountSeat?.id ?? requestedPlayerId;
      const priorPlayer = existingRoom.players.find((p) => p.id === playerId);
      const wasDisconnected = priorPlayer ? !priorPlayer.connected : false;

      // A room token remains valid for a guest seat only. Once it has been
      // claimed, the account id must also match before that seat can be reused.
      if (priorPlayer?.userId && priorPlayer.userId !== verified?.userId) {
        callback({ success: false, error: 'ที่นั่งนี้ผูกกับบัญชีอื่นแล้ว' });
        return;
      }

      const name = normalizePlayerDisplayName(playerName);
      if (!name) {
        callback({
          success: false,
          error: getPlayerDisplayNameValidationError(playerName) ?? 'กรุณาใส่ชื่อที่ถูกต้อง',
        });
        return;
      }
      if (isPlayerNameTaken(existingRoom, name, priorPlayer?.id)) {
        const nameOwner = existingRoom.players.find(
          (player) => player.id !== priorPlayer?.id && player.name === name,
        );
        if (verified && nameOwner?.userId && nameOwner.userId !== verified.userId) {
          callback({ success: false, error: 'ชื่อนี้ผูกกับบัญชีอื่นในห้องนี้' });
          return;
        }
        callback({ success: false, error: 'ชื่อนี้มีคนใช้แล้ว' });
        return;
      }

      const allowedAvatarUrl = normalizeOptionalAvatarUrl(avatarUrl, appAuth.getSupabaseUrl());
      const display =
        avatarDisplay !== undefined
          ? normalizePlayerAvatarDisplay(avatarDisplay)
          : priorPlayer?.avatarDisplay
            ? normalizePlayerAvatarDisplay(priorPlayer.avatarDisplay)
            : 'character';
      const nextUrl =
        allowedAvatarUrl ?? (display === 'photo' ? priorPlayer?.avatarUrl : undefined);
      let nameplate: string | undefined;
      let titleId: string | undefined;
      let iconId: string | undefined;
      let chipId: string | undefined;
      if (verified) {
        await evaluateAchievementsForUsers([verified.userId]);
        const cosmetics = await resolveEquippedCosmetics(verified.userId);
        nameplate =
          cosmetics?.nameplateId ??
          (equippedNameplateId
            ? normalizeNameplateId(equippedNameplateId)
            : priorPlayer?.equippedNameplateId
              ? normalizeNameplateId(priorPlayer.equippedNameplateId)
              : undefined);
        titleId =
          cosmetics?.titleId ??
          (priorPlayer?.equippedTitleId
            ? normalizeTitleId(priorPlayer.equippedTitleId)
            : undefined);
        iconId =
          cosmetics?.iconId ??
          (priorPlayer?.equippedIconId ? normalizeIconId(priorPlayer.equippedIconId) : undefined);
        chipId =
          cosmetics?.chipId ??
          (priorPlayer?.equippedChipId ? normalizeChipId(priorPlayer.equippedChipId) : undefined);
      }
      const player = {
        id: playerId,
        name,
        avatar: normalizePlayerAvatar(playerAvatar ?? priorPlayer?.avatar, playerId),
        connected: true,
        avatarDisplay: display,
        ...(display === 'photo' && nextUrl ? { avatarUrl: nextUrl } : {}),
        ...(verified ? { userId: verified.userId } : { guestId: playerId }),
        ...(nameplate ? { equippedNameplateId: nameplate } : {}),
        ...(titleId && titleId !== NO_TITLE_ID ? { equippedTitleId: titleId } : {}),
        ...(iconId && iconId !== NO_ICON_ID ? { equippedIconId: iconId } : {}),
        ...(chipId && chipId !== NO_CHIP_ID ? { equippedChipId: chipId } : {}),
      };
      const room = joinRoom(normalizedCode, player);

      if (!room) {
        callback({
          success: false,
          error:
            priorPlayer && !priorPlayer.connected
              ? 'หมดเวลาการกลับเข้าห้องแล้ว'
              : isPlayerNameTaken(existingRoom, name, priorPlayer?.id)
                ? 'ชื่อนี้มีคนใช้แล้ว'
                : 'ไม่สามารถเข้าห้องได้',
        });
        return;
      }

      if (verified) claimPlayerForUser(room, playerId, verified.userId);
      bindSocketToPlayer(io, socket, room, playerId, verified);
      setPresenceName(socket.id, name);

      callback({ success: true, reconnected: wasDisconnected, playerToken: playerId });
      broadcastRoomUpdate(io, room);

      if (room.status === 'playing' || room.status === 'finished') {
        syncPlayingGameToSocket(io, socket, room, playerId);
      }
    });

    socket.on('resume-room', async (data, callback) => {
      const normalizedCode = data.code.toUpperCase().trim();
      const playerId = data.playerToken;
      if (!normalizedCode || !playerId) {
        callback({ success: false, error: 'ข้อมูล session ไม่ครบ' });
        return;
      }

      const existingRoom = getRoom(normalizedCode);
      const existingSeat = existingRoom?.players.find((player) => player.id === playerId);
      if (!existingRoom || !existingSeat) {
        callback({ success: false, error: 'ไม่พบ session เดิมหรือหมดเวลากลับเข้าห้องแล้ว' });
        return;
      }

      const verified = await appAuth.verifyAdmittedAccessToken(data.accessToken);
      const accountSeat = verified
        ? existingRoom.players.find((player) => player.userId === verified.userId)
        : undefined;
      if (accountSeat && accountSeat.id !== playerId) {
        callback({ success: false, error: 'บัญชีนี้มีที่นั่งอื่นอยู่ในห้องแล้ว' });
        return;
      }
      if (existingSeat.userId && existingSeat.userId !== verified?.userId) {
        callback({ success: false, error: 'ที่นั่งนี้ผูกกับบัญชีอื่นแล้ว' });
        return;
      }

      const room = resumePlayer(normalizedCode, playerId);
      if (!room) {
        callback({ success: false, error: 'ไม่พบ session เดิมหรือหมดเวลากลับเข้าห้องแล้ว' });
        return;
      }

      const currentCode = socketRoomMap.get(socket.id);
      if (currentCode && currentCode !== normalizedCode) {
        detachSocketFromCurrentRoom(io, socket);
      }

      const seat = room.players.find((p) => p.id === playerId);
      if (seat) {
        if (verified) {
          claimPlayerForUser(room, playerId, verified.userId);
          await evaluateAchievementsForUsers([verified.userId]);
          const cosmetics = await resolveEquippedCosmetics(verified.userId);
          if (cosmetics) {
            seat.equippedNameplateId = cosmetics.nameplateId;
            if (cosmetics.titleId !== NO_TITLE_ID) {
              seat.equippedTitleId = cosmetics.titleId;
            } else {
              delete seat.equippedTitleId;
            }
            if (cosmetics.iconId !== NO_ICON_ID) {
              seat.equippedIconId = cosmetics.iconId;
            } else {
              delete seat.equippedIconId;
            }
            if (cosmetics.chipId !== NO_CHIP_ID) {
              seat.equippedChipId = cosmetics.chipId;
            } else {
              delete seat.equippedChipId;
            }
          }
        }
        // Token may be missing mid-refresh after app switch — keep existing
        // seat cosmetics / userId rather than stripping them to guest defaults.
      }

      bindSocketToPlayer(io, socket, room, playerId, verified);

      callback({ success: true });
      broadcastRoomUpdate(io, room);

      if (room.status === 'playing' || room.status === 'finished') {
        syncPlayingGameToSocket(io, socket, room, playerId);
      }
    });

    socket.on('resume-authenticated-player', async (data, callback) => {
      const verified = await appAuth.verifyAdmittedAccessToken(data.accessToken);
      if (!verified) {
        callback({ success: false, error: 'กรุณาเข้าสู่ระบบก่อนกลับเข้าเกม' });
        return;
      }
      const requestedCode = data.code?.toUpperCase().trim();
      const room = getRoomByUserId(verified.userId, requestedCode);
      if (!room) {
        callback({ success: false, error: 'ไม่พบเกมที่กำลังเล่นของบัญชีนี้' });
        return;
      }
      const seat = room.players.find((player) => player.userId === verified.userId);
      if (!seat) {
        callback({ success: false, error: 'ไม่พบผู้เล่นในเกมนี้' });
        return;
      }
      const currentCode = socketRoomMap.get(socket.id);
      if (currentCode && currentCode !== room.code) detachSocketFromCurrentRoom(io, socket);

      // Account identity is the proof here, not a guest token. The same
      // ten-minute reconnect window applies to every seat type.
      if (!resumePlayer(room.code, seat.id)) {
        callback({ success: false, error: 'ไม่พบเกมที่กำลังเล่นของบัญชีนี้' });
        return;
      }
      bindSocketToPlayer(io, socket, room, seat.id, verified);
      callback({ success: true, code: room.code, playerToken: seat.id });
      broadcastRoomUpdate(io, room);
      if (room.status === 'playing' || room.status === 'finished') {
        syncPlayingGameToSocket(io, socket, room, seat.id);
      }
    });

    socket.on('list-my-rooms', async (data, callback) => {
      const verified = await appAuth.verifyAdmittedAccessToken(data.accessToken);
      if (!verified) {
        callback({ success: false, error: 'กรุณาเข้าสู่ระบบก่อนดูห้องของบัญชีนี้' });
        return;
      }
      callback({ success: true, rooms: listAccountRooms(verified.userId) });
    });

    socket.on('list-friend-rooms', async (data, callback) => {
      const verified = await appAuth.verifyAdmittedAccessToken(data.accessToken);
      if (!verified) {
        callback({ success: true, rooms: [] });
        return;
      }
      const friendIds = await fetchAcceptedFriendIds(verified.userId);
      callback({ success: true, rooms: listFriendRooms(verified.userId, friendIds) });
    });

    socket.on('check-room-sessions', (data, callback) => {
      if (typeof callback !== 'function') return;
      const sessions = Array.isArray(data?.sessions) ? data.sessions : [];
      callback({ success: true, live: listResumableRoomCodes(sessions) });
    });

    socket.on('sync-game-state', (callback) => {
      const ack = (ok: boolean) => callback?.({ ok });
      const roomCode = socketRoomMap.get(socket.id);
      if (!roomCode) {
        ack(true);
        return;
      }
      const room = getRoom(roomCode);
      if (!room) {
        ack(true);
        return;
      }
      const playerId = socketPlayerMap.get(socket.id);
      if (!playerId) {
        ack(true);
        return;
      }
      if (room.status === 'playing' || room.status === 'finished') {
        syncPlayingGameToSocket(io, socket, room, playerId);
      } else {
        socket.emit('room-updated', toClientRoom(room));
      }
      ack(true);
    });

    socket.on('leave-room', (callback) => {
      handleLeave(io, socket, typeof callback === 'function' ? callback : undefined);
    });

    socket.on('update-lobby-options', (options) => {
      const roomCode = socketRoomMap.get(socket.id);
      if (!roomCode) return;
      const room = getRoom(roomCode);
      if (!room || room.status !== 'waiting') return;
      const playerId = socketPlayerMap.get(socket.id);
      if (!playerId || room.hostId !== playerId) return;
      if (room.gameId === 'similo') {
        room.lobbyOptions = parseSimiloLobbyOptions(options);
      } else if (room.gameId === 'love-letter') {
        room.lobbyOptions = parseLoveLetterLobbyOptions(options);
      } else if (room.gameId === 'ticket-to-ride') {
        room.lobbyOptions = parseTtrLobbyOptions(options);
      } else if (room.gameId === 'codenames') {
        room.lobbyOptions = parseCodenamesLobbyOptions(options);
      } else if (room.gameId === 'wavelength') {
        room.lobbyOptions = parseWavelengthLobbyOptions(options);
      } else if (room.gameId === 'sky-team') {
        const prev = parseSkyTeamLobbyOptions(room.lobbyOptions);
        const next = parseSkyTeamLobbyOptions(options);
        if (prev.scenarioId !== next.scenarioId) {
          next.specialAbilityPicksByPlayerId = {};
          next.abilityPickOpen = false;
        }
        room.lobbyOptions = next;
      } else {
        room.lobbyOptions = options;
      }
      broadcastRoomUpdate(io, room);
    });

    socket.on('update-player-name', (data, callback) => {
      const respond = (res: { success: boolean; error?: string }) => {
        callback?.(res);
      };

      const roomCode = socketRoomMap.get(socket.id);
      const playerId = socketPlayerMap.get(socket.id);
      if (!roomCode || !playerId) {
        respond({ success: false, error: 'ไม่ได้อยู่ในห้อง' });
        return;
      }

      const result = updatePlayerNameInRoom(roomCode, playerId, data.name);
      if (!result.ok) {
        respond({ success: false, error: result.error });
        return;
      }

      const normalizedName = normalizePlayerDisplayName(data.name);
      if (normalizedName) setPresenceName(socket.id, normalizedName);
      broadcastRoomUpdate(io, result.room);
      respond({ success: true });
    });

    socket.on('update-player-avatar', (data, callback) => {
      const respond = (res: { success: boolean; error?: string }) => {
        callback?.(res);
      };

      const roomCode = socketRoomMap.get(socket.id);
      const playerId = socketPlayerMap.get(socket.id);
      if (!roomCode || !playerId) {
        respond({ success: false, error: 'ไม่ได้อยู่ในห้อง' });
        return;
      }

      let nextAvatarUrl: string | null | undefined;
      if (data.avatarUrl === null) {
        nextAvatarUrl = null;
      } else if (typeof data.avatarUrl === 'string') {
        const allowed = normalizeOptionalAvatarUrl(data.avatarUrl, appAuth.getSupabaseUrl());
        if (!allowed) {
          respond({ success: false, error: 'URL รูปโปรไฟล์ไม่ถูกต้อง' });
          return;
        }
        nextAvatarUrl = allowed;
      }

      const nextDisplay =
        data.avatarDisplay !== undefined
          ? normalizePlayerAvatarDisplay(data.avatarDisplay)
          : undefined;

      const result = updatePlayerAvatarInRoom(
        roomCode,
        playerId,
        data.avatar,
        nextAvatarUrl,
        nextDisplay,
        data.equippedNameplateId,
        data.equippedTitleId,
        data.equippedIconId,
        data.equippedChipId,
      );
      if (!result.ok) {
        respond({ success: false, error: result.error });
        return;
      }

      broadcastRoomUpdate(io, result.room);
      respond({ success: true });
    });

    socket.on('kick-player', async (data, callback) => {
      const respond = (res: { success: boolean; error?: string }) => {
        callback?.(res);
      };

      const roomCode = socketRoomMap.get(socket.id);
      const hostId = socketPlayerMap.get(socket.id);
      if (!roomCode || !hostId) {
        respond({ success: false, error: 'ไม่ได้อยู่ในห้อง' });
        return;
      }

      const result = kickPlayerFromRoom(roomCode, hostId, data.targetPlayerId);
      if (!result.ok) {
        respond({ success: false, error: result.error });
        return;
      }

      const targetId = data.targetPlayerId;
      const targetSocketId = playerSocketMap.get(targetId);
      if (targetSocketId) {
        try {
          const remoteSockets = await io.in(targetSocketId).fetchSockets();
          for (const s of remoteSockets) {
            s.emit('kicked-from-room', { code: roomCode });
            s.leave(roomCode);
            socketRoomMap.delete(s.id);
            socketPlayerMap.delete(s.id);
          }
        } catch (e) {
          console.error('kick-player: fetchSockets', e);
        }
        playerSocketMap.delete(targetId);
      }

      broadcastRoomUpdate(io, result.room);
      respond({ success: true });
    });

    socket.on('update-room-game', (data, callback) => {
      const respond = (res: { success: boolean; error?: string }) => {
        callback?.(res);
      };

      const roomCode = socketRoomMap.get(socket.id);
      const hostId = socketPlayerMap.get(socket.id);
      if (!roomCode || !hostId) {
        respond({ success: false, error: 'ไม่ได้อยู่ในห้อง' });
        return;
      }

      const game = getGame(data.gameId);
      if (!game) {
        respond({ success: false, error: 'เกมไม่ถูกต้อง' });
        return;
      }

      const result = updateRoomGame(roomCode, hostId, game.id, {
        id: game.id,
        name: game.name,
        description: game.description,
        minPlayers: game.minPlayers,
        maxPlayers: game.maxPlayers,
        thumbnail: resolveGameThumbnail(game.id, game.thumbnail),
      });
      if (!result.ok) {
        respond({ success: false, error: result.error });
        return;
      }

      broadcastRoomUpdate(io, result.room);
      respond({ success: true });
    });

    socket.on('start-game', (options) => {
      const roomCode = socketRoomMap.get(socket.id);
      if (!roomCode) return;

      const room = getRoom(roomCode);
      if (!room) return;
      const playerId = socketPlayerMap.get(socket.id);
      if (!playerId) return;
      if (room.hostId !== playerId) return;

      const game = getGame(room.gameId);
      if (!game) return;

      if (room.players.length < game.minPlayers) {
        socket.emit('error', `ต้องมีผู้เล่นอย่างน้อย ${game.minPlayers} คน`);
        return;
      }

      if (room.players.length > game.maxPlayers) {
        socket.emit('error', `เกมนี้รองรับได้สูงสุด ${game.maxPlayers} คน`);
        return;
      }

      const offline = room.players.filter((p) => !playerSocketMap.get(p.id));
      if (offline.length > 0) {
        socket.emit('error', `รอผู้เล่นเชื่อมต่อ: ${offline.map((p) => p.name).join(', ')}`);
        return;
      }

      let setupOptions: unknown =
        options !== undefined && options !== null ? options : room.lobbyOptions;
      if (room.gameId === 'similo') {
        setupOptions = parseSimiloLobbyOptions(setupOptions);
        room.lobbyOptions = setupOptions;
      }
      if (room.gameId === 'love-letter') {
        const opts = parseLoveLetterLobbyOptions(setupOptions);
        room.lobbyOptions = opts;
        setupOptions = opts;

        if (opts.edition === 'premium') {
          socket.emit('error', 'โหมด Premium ยังไม่พร้อม — เลือก Classic ก่อนเริ่มเกม');
          return;
        }
        const { min, max } = loveLetterEditionPlayerBounds(opts.edition);
        const n = room.players.length;
        if (n < min || n > max) {
          socket.emit('error', `โหมด Classic รองรับ ${min}–${max} คน (ตอนนี้มี ${n} คน)`);
          return;
        }
      }
      if (room.gameId === 'ticket-to-ride') {
        const opts = parseTtrLobbyOptions(setupOptions);
        room.lobbyOptions = opts;
        setupOptions = opts;
        const map = getTtrMap(opts.mapId);
        const n = room.players.length;
        if (n < map.minPlayers || n > map.maxPlayers) {
          socket.emit(
            'error',
            `แผนที่ ${map.name} รองรับ ${map.minPlayers}–${map.maxPlayers} คน (ตอนนี้มี ${n} คน)`,
          );
          return;
        }
      }
      if (room.gameId === 'sky-team') {
        const opts = parseSkyTeamLobbyOptions(setupOptions);
        room.lobbyOptions = opts;
        setupOptions = opts;
        const playerIds = room.players.map((p) => p.id);
        const errors = getSkyTeamLobbyValidationErrors(opts, playerIds);
        if (errors.length > 0) {
          socket.emit('error', errors[0]!);
          return;
        }
      }
      if (room.gameId === 'codenames') {
        const opts = parseCodenamesLobbyOptions(setupOptions);
        room.lobbyOptions = opts;
        setupOptions = opts;
      }
      if (room.gameId === 'wavelength') {
        const opts = parseWavelengthLobbyOptions(setupOptions);
        room.lobbyOptions = opts;
        setupOptions = opts;
        const playerError = wavelengthStartPlayerError(opts.mode, room.players.length);
        if (playerError) {
          socket.emit('error', playerError);
          return;
        }
      }
      if (room.gameId === 'quoridor') {
        const playerError = quoridorStartPlayerError(room.players.length);
        if (playerError) {
          socket.emit('error', playerError);
          return;
        }
      }
      if (room.gameId === 'welcome-to-the-dungeon' || room.gameId === 'panic-on-wall-street') {
        const o =
          setupOptions && typeof setupOptions === 'object'
            ? { ...(setupOptions as Record<string, unknown>) }
            : {};
        o.hostId = room.hostId;
        setupOptions = o;
      }

      // Start the game
      room.status = 'playing';
      room.gameState = game.setup(room.players, setupOptions);

      io.to(room.code).emit('game-started');
      broadcastRoomUpdate(io, room);
      broadcastGameState(io, room);
      if (room.gameId === 'name-it') {
        scheduleNameItExpiry(io, room.code);
      }
      if (room.gameId === 'insider') {
        scheduleInsiderExpiry(io, room.code);
      }
      if (room.gameId === 'cs-files') {
        scheduleCsFilesExpiry(io, room.code);
      }
      if (room.gameId === 'sky-team') {
        scheduleSkyTeamExpiry(io, room.code);
      }
      if (room.gameId === 'spyfall') {
        scheduleSpyfallExpiry(io, room.code);
      }
      if (room.gameId === 'undercover') {
        scheduleUndercoverExpiry(io, room.code);
      }
      if (room.gameId === 'coup') {
        scheduleCoupExpiry(io, room.code);
      }
      if (room.gameId === 'nmbr-9') {
        scheduleNmbr9Expiry(io, room.code);
      }
      if (room.gameId === 'salem-1692') {
        scheduleSalem1692NightExpiry(io, room.code);
      }
      if (room.gameId === 'one-night-ultimate-werewolf') {
        refreshOnuwTimers(io, room.code);
      }
      if (room.gameId === 'panic-on-wall-street') {
        schedulePowsNegotiationExpiry(io, room.code);
      }
    });

    // Host-only: return everyone to the lobby (same room code); clears round state.
    socket.on('restart-game', () => {
      const roomCode = socketRoomMap.get(socket.id);
      if (!roomCode) return;

      const room = getRoom(roomCode);
      if (!room) return;
      const playerId = socketPlayerMap.get(socket.id);
      if (!playerId) return;

      if (room.hostId !== playerId) return;
      if (room.status !== 'playing' && room.status !== 'finished') return;

      clearAllRoomGameTimers(roomCode);

      room.status = 'waiting';
      room.gameState = null;

      broadcastRoomUpdate(io, room);
    });

    socket.on('presence:hello', (data, callback) => {
      const name = normalizePlayerDisplayName(data?.name ?? '');
      if (!name) {
        clearPresence(socket.id);
        callback?.({ success: true });
        return;
      }
      setPresenceName(socket.id, name);
      callback?.({ success: true });
    });

    socket.on('presence:list', (callback) => {
      callback({
        success: true,
        users: listPresence({
          excludeSocketId: socket.id,
          roomCodeForSocket: (id) => socketRoomMap.get(id),
        }),
      });
    });

    socket.on('room:invite', (data, callback) => {
      const targetSocketId = data?.targetSocketId?.trim();
      const roomCode = (data?.roomCode ?? '').toUpperCase().trim();
      if (!targetSocketId || !roomCode) {
        callback({ success: false, error: 'ข้อมูลคำเชิญไม่ครบ' });
        return;
      }
      if (targetSocketId === socket.id) {
        callback({ success: false, error: 'เชิญตัวเองไม่ได้' });
        return;
      }

      const room = getRoom(roomCode);
      if (!room) {
        callback({ success: false, error: 'ไม่พบห้อง' });
        return;
      }
      if (room.status !== 'waiting') {
        callback({ success: false, error: 'เชิญได้เฉพาะตอนรอในล็อบบี้' });
        return;
      }

      const inviterPlayerId = socketPlayerMap.get(socket.id);
      const inviterInRoom = inviterPlayerId && room.players.some((p) => p.id === inviterPlayerId);
      if (socketRoomMap.get(socket.id) !== roomCode || !inviterInRoom) {
        callback({ success: false, error: 'คุณต้องอยู่ในห้องนี้ก่อนถึงจะเชิญได้' });
        return;
      }

      const targetRoom = socketRoomMap.get(targetSocketId);
      if (targetRoom === roomCode) {
        callback({ success: false, error: 'ผู้เล่นนี้อยู่ในห้องอยู่แล้ว' });
        return;
      }

      const fromPlayer = room.players.find((p) => p.id === inviterPlayerId);
      const fromName =
        fromPlayer?.name ||
        getPresenceName(socket.id) ||
        normalizePlayerDisplayName(fromPlayer?.name ?? '') ||
        'ผู้เล่น';

      const targetSocket = io.sockets.sockets.get(targetSocketId);
      if (!targetSocket) {
        callback({ success: false, error: 'ผู้เล่นออฟไลน์แล้ว' });
        return;
      }

      const cooldownError = checkAndMarkRoomInvite(socket.id, targetSocketId);
      if (cooldownError) {
        callback({ success: false, error: cooldownError });
        return;
      }

      targetSocket.emit('room:invite', {
        inviteId: randomUUID(),
        roomCode: room.code,
        gameId: room.gameId,
        gameName: room.gameMeta.name,
        fromName,
        fromSocketId: socket.id,
      });
      callback({ success: true });
    });

    socket.on('room-sticker', (data, callback) => {
      const reply = (res: { success: boolean; error?: string }) => {
        callback?.(res);
      };

      const roomCode = socketRoomMap.get(socket.id);
      if (!roomCode) {
        reply({ success: false, error: 'ไม่ได้อยู่ในห้อง' });
        return;
      }

      const room = getRoom(roomCode);
      if (!room || room.status !== 'playing') {
        reply({ success: false, error: 'ส่งสติกเกอร์ได้เฉพาะตอนเล่นเกม' });
        return;
      }

      const playerId = socketPlayerMap.get(socket.id);
      if (!playerId) {
        reply({ success: false, error: 'ไม่พบผู้เล่น' });
        return;
      }

      const player = room.players.find((p) => p.id === playerId);
      if (!player) {
        reply({ success: false, error: 'ไม่พบผู้เล่น' });
        return;
      }
      // Seats only carry `userId` when the server can verify tokens. Guest-only
      // servers must still allow reactions — auth is optional platform-wide.
      if (appAuth.isAuthConfigured() && !player.userId) {
        reply({ success: false, error: 'ต้องเข้าสู่ระบบก่อนส่งสติกเกอร์' });
        return;
      }

      const stickerId = typeof data?.stickerId === 'string' ? data.stickerId.trim() : '';
      if (!stickerId || !isKnownStickerId(stickerId)) {
        reply({ success: false, error: 'สติกเกอร์ไม่ถูกต้อง' });
        return;
      }

      const now = Date.now();
      const lastAt = lastStickerAtByPlayer.get(playerId) ?? 0;
      if (now - lastAt < STICKER_RATE_LIMIT_MS) {
        reply({ success: false, error: 'ส่งเร็วเกินไป' });
        return;
      }
      lastStickerAtByPlayer.set(playerId, now);

      io.to(room.code).emit('room-sticker', { playerId, stickerId, at: now });
      reply({ success: true });
    });

    socket.on('game-action', (action) => {
      const roomCode = socketRoomMap.get(socket.id);
      if (!roomCode) return;

      const room = getRoom(roomCode);
      if (!room || room.status !== 'playing' || !room.gameState) return;

      const playerId = socketPlayerMap.get(socket.id);
      if (!playerId) return;

      const game = getGame(room.gameId);
      if (!game) return;

      try {
        room.gameState = game.onAction(room.gameState, playerId, action);
        broadcastGameState(io, room);

        if (room.gameId === 'one-night-ultimate-werewolf') {
          refreshOnuwTimers(io, roomCode);
        }

        if (
          room.gameId === 'avalon' &&
          (room.gameState as AvalonState).phase === 'quest_reveal' &&
          ((room.gameState as AvalonState).questRevealShown ?? 0) === 0
        ) {
          scheduleQuestReveal(io, roomCode);
        }

        if (room.gameId === 'exploding-kittens') {
          const gs = room.gameState as Record<string, unknown>;
          if (gs.phase === 'explosion_reveal') {
            scheduleExplosionRevealResolution(io, roomCode);
          }
        }

        // Check game over
        const result = game.isGameOver(room.gameState);
        if (result) {
          if (room.gameId === 'name-it') {
            clearNameItTimer(roomCode);
          }
          if (room.gameId === 'insider') {
            clearInsiderTimer(roomCode);
          }
          if (room.gameId === 'cs-files') {
            clearCsFilesTimer(roomCode);
          }
          if (room.gameId === 'sky-team') {
            clearSkyTeamTimer(roomCode);
          }
          if (room.gameId === 'spyfall') {
            clearSpyfallTimer(roomCode);
          }
          if (room.gameId === 'undercover') {
            clearUndercoverTimer(roomCode);
          }
          if (room.gameId === 'coup') {
            clearCoupTimer(roomCode);
          }
          if (room.gameId === 'salem-1692') {
            clearSalem1692Timer(roomCode);
          }
          if (room.gameId === 'one-night-ultimate-werewolf') {
            refreshOnuwTimers(io, roomCode);
          }
          if (room.gameId === 'panic-on-wall-street') {
            clearPowsNegotiationTimer(roomCode);
          }
          markGameFinished(io, room, result);
          broadcastRoomUpdate(io, room);
          // Send final state with all info revealed
          broadcastGameState(io, room);
        } else if (room.gameId === 'name-it') {
          scheduleNameItExpiry(io, roomCode);
        } else if (room.gameId === 'insider') {
          scheduleInsiderExpiry(io, roomCode);
        } else if (room.gameId === 'cs-files') {
          scheduleCsFilesExpiry(io, roomCode);
        } else if (room.gameId === 'sky-team') {
          scheduleSkyTeamExpiry(io, roomCode);
        } else if (room.gameId === 'spyfall') {
          scheduleSpyfallExpiry(io, roomCode);
        } else if (room.gameId === 'undercover') {
          scheduleUndercoverExpiry(io, roomCode);
        } else if (room.gameId === 'coup') {
          scheduleCoupExpiry(io, roomCode);
        } else if (room.gameId === 'nmbr-9') {
          scheduleNmbr9Expiry(io, roomCode);
        } else if (room.gameId === 'salem-1692') {
          scheduleSalem1692NightExpiry(io, roomCode);
        }
        if (room.gameId === 'panic-on-wall-street') {
          const gs = room.gameState as PowsState;
          if (gs.phase === 'negotiation' && gs.negotiationEndsAtMs != null) {
            schedulePowsNegotiationExpiry(io, roomCode);
          } else {
            clearPowsNegotiationTimer(roomCode);
          }
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในเกม';
        socket.emit('error', msg);
        if (err instanceof GameActionRejectedError) {
          // เกมอาจ mutate state ก่อน throw (เช่น cooldown หลังกดผิด) — ต้อง broadcast ให้ client ตรงกับเซิร์ฟเวอร์
          broadcastGameState(io, room);
          if (room.gameId === 'one-night-ultimate-werewolf') {
            refreshOnuwTimers(io, roomCode);
          }
          if (room.gameId === 'name-it') {
            scheduleNameItExpiry(io, roomCode);
          }
          if (room.gameId === 'insider') {
            scheduleInsiderExpiry(io, roomCode);
          }
          if (room.gameId === 'cs-files') {
            scheduleCsFilesExpiry(io, roomCode);
          }
          if (room.gameId === 'sky-team') {
            scheduleSkyTeamExpiry(io, roomCode);
          }
          if (room.gameId === 'spyfall') {
            scheduleSpyfallExpiry(io, roomCode);
          }
          if (room.gameId === 'undercover') {
            scheduleUndercoverExpiry(io, roomCode);
          }
          if (room.gameId === 'coup') {
            scheduleCoupExpiry(io, roomCode);
          }
          if (room.gameId === 'nmbr-9') {
            scheduleNmbr9Expiry(io, roomCode);
          }
          if (room.gameId === 'salem-1692') {
            scheduleSalem1692NightExpiry(io, roomCode);
          }
          if (room.gameId === 'panic-on-wall-street') {
            const gs = room.gameState as PowsState;
            if (gs.phase === 'negotiation' && gs.negotiationEndsAtMs != null) {
              schedulePowsNegotiationExpiry(io, roomCode);
            } else {
              clearPowsNegotiationTimer(roomCode);
            }
          }
        } else {
          console.error('Game action error:', err);
        }
      }
    });

    socket.on('disconnect', () => {
      console.log(`❌ Disconnected: ${socket.id}`);
      clearPresence(socket.id);
      const roomCode = socketRoomMap.get(socket.id);
      const playerId = socketPlayerMap.get(socket.id);

      if (!roomCode || !playerId) {
        if (roomCode) socketRoomMap.delete(socket.id);
        if (playerId) socketPlayerMap.delete(socket.id);
        return;
      }

      // Stale tab / replaced socket — do not mark disconnected or clear the active mapping.
      const activeSocketId = playerSocketMap.get(playerId);
      if (activeSocketId !== socket.id) {
        socketRoomMap.delete(socket.id);
        socketPlayerMap.delete(socket.id);
        return;
      }

      socketRoomMap.delete(socket.id);
      socketPlayerMap.delete(socket.id);
      playerSocketMap.delete(playerId);
      void recordAuthenticatedDisconnect(socket.id);

      // Keep player in the room (waiting or in-game) so they can reconnect with the same token after refresh.
      const room = markPlayerDisconnected(roomCode, playerId);
      if (!room) return;

      if (room.status !== 'waiting') {
        io.to(roomCode).emit('player-disconnected', playerId);
      }

      broadcastRoomUpdate(io, room);
    });
  });
}

function handleLeave(
  io: TypedIO,
  socket: TypedSocket,
  callback?: (res: { success: boolean }) => void,
) {
  detachSocketFromCurrentRoom(io, socket);
  callback?.({ success: true });
}

/** Explicit leave or switching rooms — remove seat (waiting) / soft-disconnect (in match). */
function detachSocketFromCurrentRoom(io: TypedIO, socket: TypedSocket): void {
  const roomCode = socketRoomMap.get(socket.id);
  if (!roomCode) return;

  const playerId = socketPlayerMap.get(socket.id);
  if (!playerId) {
    socketRoomMap.delete(socket.id);
    return;
  }

  const room = leaveRoom(roomCode, playerId);
  socket.leave(roomCode);
  socketRoomMap.delete(socket.id);
  socketPlayerMap.delete(socket.id);
  if (playerSocketMap.get(playerId) === socket.id) playerSocketMap.delete(playerId);
  void recordAuthenticatedDisconnect(socket.id);

  if (room) {
    broadcastRoomUpdate(io, room);
  }
}
