import { useEffect, useRef, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { io, Socket } from 'socket.io-client';
import type {
  AccountLiveRoom,
  FriendLiveRoom,
  ClientToServerEvents,
  PlayerAvatarConfig,
  PlayerAvatarDisplay,
  ServerToClientEvents,
  Room,
} from 'shared';
import { clearStoredRoomSession, normalizeRoomCode } from '../utils/playerToken';
import { getAccessToken } from '../auth';

type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>;
type RoomConnectionStatus = 'idle' | 'disconnected' | 'resuming' | 'ready' | 'failed';
type ResumeRoomResult = { success: boolean; error?: string };
type ResumeAuthenticatedPlayerResult = {
  success: boolean;
  code?: string;
  playerToken?: string;
  error?: string;
};
type AccountRoomsResult = { success: boolean; rooms: AccountLiveRoom[]; error?: string };
type ActiveRoomSession = { code: string; playerToken: string };

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

const SOCKET_ERROR_TOAST_ID = 'socket-error';
/** If the server never acks (offline, proxy, etc.), avoid hanging forever. */
const SOCKET_ACK_TIMEOUT_MS = 15_000;
/** Probe for zombie connections after returning from a backgrounded mobile tab. */
const SOCKET_PROBE_TIMEOUT_MS = 5_000;

let globalSocket: TypedSocket | null = null;

function getSocket(): TypedSocket {
  if (!globalSocket) {
    globalSocket = io(SERVER_URL, {
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1_000,
      reconnectionDelayMax: 10_000,
    });
  }
  return globalSocket;
}

function waitForSocketConnect(socket: TypedSocket, timeoutMs: number): Promise<boolean> {
  if (socket.connected) return Promise.resolve(true);
  return new Promise((resolve) => {
    const onConnect = () => {
      clearTimeout(timer);
      resolve(true);
    };
    const timer = window.setTimeout(() => {
      socket.off('connect', onConnect);
      resolve(false);
    }, timeoutMs);
    socket.once('connect', onConnect);
    socket.connect();
  });
}

function probeSocketAlive(socket: TypedSocket): Promise<boolean> {
  if (!socket.connected) return Promise.resolve(false);
  return new Promise((resolve) => {
    socket.timeout(SOCKET_PROBE_TIMEOUT_MS).emit('sync-game-state', (err) => {
      resolve(!err);
    });
  });
}

function requestRoomResume(
  socket: TypedSocket,
  session: ActiveRoomSession,
): Promise<ResumeRoomResult> {
  return new Promise((resolve) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      resolve({ success: false, error: 'หมดเวลาคืนสถานะห้อง' });
    }, SOCKET_ACK_TIMEOUT_MS);
    void getAccessToken()
      .catch(() => null)
      .then((accessToken) => {
        socket.emit(
          'resume-room',
          { ...session, ...(accessToken ? { accessToken } : {}) },
          (result) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            resolve(result);
          },
        );
      });
  });
}

function requestAuthenticatedResume(
  socket: TypedSocket,
  code?: string,
): Promise<ResumeAuthenticatedPlayerResult> {
  return new Promise((resolve) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      resolve({ success: false, error: 'หมดเวลาคืนสถานะเกม' });
    }, SOCKET_ACK_TIMEOUT_MS);
    void getAccessToken()
      .catch(() => null)
      .then((accessToken) => {
        socket.emit(
          'resume-authenticated-player',
          { ...(accessToken ? { accessToken } : {}), ...(code ? { code } : {}) },
          (result) => {
            if (settled) return;
            settled = true;
            window.clearTimeout(timer);
            resolve(result);
          },
        );
      });
  });
}

function requestMyRooms(socket: TypedSocket): Promise<AccountRoomsResult> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (result: AccountRoomsResult) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(result);
    };
    const timer = window.setTimeout(
      () => finish({ success: false, rooms: [], error: 'หมดเวลาติดต่อเซิร์ฟเวอร์' }),
      SOCKET_ACK_TIMEOUT_MS,
    );
    void getAccessToken()
      .catch(() => null)
      .then((accessToken) => {
        if (!accessToken) {
          finish({ success: false, rooms: [], error: 'เซสชันบัญชีหมดอายุ กรุณาเข้าสู่ระบบใหม่' });
          return;
        }
        socket.emit('list-my-rooms', { accessToken }, (result) => {
          finish({
            success: result.success,
            rooms: result.rooms ?? [],
            error: result.error,
          });
        });
      });
  });
}

/** Friends' open lobbies. Never rejects; guests and failures resolve to an empty list. */
function requestFriendRooms(socket: TypedSocket): Promise<FriendLiveRoom[]> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (rooms: FriendLiveRoom[]) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(rooms);
    };
    const timer = window.setTimeout(() => finish([]), SOCKET_ACK_TIMEOUT_MS);
    void getAccessToken()
      .catch(() => null)
      .then((accessToken) => {
        if (!accessToken) {
          finish([]);
          return;
        }
        socket.emit('list-friend-rooms', { accessToken }, (result) => finish(result.rooms ?? []));
      });
  });
}

async function ensureLiveConnection(socket: TypedSocket): Promise<boolean> {
  if (!socket.connected) {
    return waitForSocketConnect(socket, SOCKET_ACK_TIMEOUT_MS);
  }
  const alive = await probeSocketAlive(socket);
  if (alive) return true;
  socket.disconnect();
  return waitForSocketConnect(socket, SOCKET_ACK_TIMEOUT_MS);
}

export function useSocket() {
  const socketRef = useRef<TypedSocket>(getSocket());
  const [connected, setConnected] = useState(socketRef.current.connected);
  const [roomConnectionStatus, setRoomConnectionStatus] = useState<RoomConnectionStatus>('idle');
  const [resumeGeneration, setResumeGeneration] = useState(0);
  const [room, setRoom] = useState<Room | null>(null);
  const [gameState, setGameState] = useState<unknown>(null);
  const [gameStarted, setGameStarted] = useState(false);
  const [gameOver, setGameOver] = useState<{ winners: string[]; reason: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [kickedMessage, setKickedMessage] = useState<string | null>(null);
  const resumeInFlightRef = useRef(false);
  const activeRoomSessionRef = useRef<ActiveRoomSession | null>(null);
  const roomRef = useRef<Room | null>(null);
  roomRef.current = room;
  const roomResumeRequestRef = useRef<{
    key: string;
    promise: Promise<ResumeRoomResult>;
  } | null>(null);
  const roomResumeAttemptRef = useRef(0);

  const resumeRoom = useCallback((code: string, playerToken: string): Promise<ResumeRoomResult> => {
    const session = { code: normalizeRoomCode(code), playerToken };
    activeRoomSessionRef.current = session;
    const key = `${session.code}:${session.playerToken}`;
    if (roomResumeRequestRef.current?.key === key) {
      return roomResumeRequestRef.current.promise;
    }

    const socket = socketRef.current;
    if (!socket.connected) {
      setRoomConnectionStatus('disconnected');
      return Promise.resolve({ success: false, error: 'ยังไม่ได้เชื่อมต่อเซิร์ฟเวอร์' });
    }

    setRoomConnectionStatus('resuming');
    const attempt = ++roomResumeAttemptRef.current;
    const promise = requestRoomResume(socket, session).then((result) => {
      if (roomResumeAttemptRef.current === attempt) {
        setRoomConnectionStatus(result.success ? 'ready' : 'failed');
      }
      return result;
    });
    roomResumeRequestRef.current = { key, promise };
    void promise.finally(() => {
      if (roomResumeRequestRef.current?.promise === promise) {
        roomResumeRequestRef.current = null;
      }
    });
    return promise;
  }, []);

  const resumeAuthenticatedPlayer = useCallback(
    (code?: string): Promise<ResumeAuthenticatedPlayerResult> => {
      const socket = socketRef.current;
      if (!socket.connected) {
        return Promise.resolve({ success: false, error: 'ยังไม่ได้เชื่อมต่อเซิร์ฟเวอร์' });
      }
      setRoomConnectionStatus('resuming');
      return requestAuthenticatedResume(socket, code).then((result) => {
        if (result.success && result.code && result.playerToken) {
          activeRoomSessionRef.current = {
            code: normalizeRoomCode(result.code),
            playerToken: result.playerToken,
          };
          setRoomConnectionStatus('ready');
        } else {
          setRoomConnectionStatus('failed');
        }
        return result;
      });
    },
    [],
  );

  const listMyRooms = useCallback((): Promise<AccountRoomsResult> => {
    const socket = socketRef.current;
    if (!socket.connected) {
      return Promise.resolve({ success: false, rooms: [], error: 'ยังไม่ได้เชื่อมต่อเซิร์ฟเวอร์' });
    }
    return requestMyRooms(socket);
  }, []);

  const listFriendRooms = useCallback((): Promise<FriendLiveRoom[]> => {
    const socket = socketRef.current;
    if (!socket.connected) return Promise.resolve([]);
    return requestFriendRooms(socket);
  }, []);

  useEffect(() => {
    const socket = socketRef.current;

    const onConnect = () => {
      setConnected(true);
      const session = activeRoomSessionRef.current;
      if (session) {
        void resumeRoom(session.code, session.playerToken);
      }
    };
    const onDisconnect = () => {
      setConnected(false);
      if (activeRoomSessionRef.current) {
        roomResumeAttemptRef.current += 1;
        roomResumeRequestRef.current = null;
        setRoomConnectionStatus('disconnected');
      }
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('room-updated', (r) => {
      const session = activeRoomSessionRef.current;
      if (session && normalizeRoomCode(session.code) !== normalizeRoomCode(r.code)) {
        // Still subscribed to a previous socket.io room — ignore stale broadcasts.
        return;
      }
      setRoom(r);
      if (r.status === 'waiting') {
        setGameStarted(false);
        setGameState(null);
        setGameOver(null);
      } else if (r.status === 'playing' || r.status === 'finished') {
        setGameStarted(true);
      }
    });
    socket.on('game-started', () => setGameStarted(true));
    socket.on('game-state', (s) => setGameState(s));
    socket.on('game-over', (result) => setGameOver(result));
    socket.on('error', (msg) => {
      setError(msg);
      toast.error(msg, { id: SOCKET_ERROR_TOAST_ID });
    });
    socket.on('kicked-from-room', (payload) => {
      if (payload?.code) {
        clearStoredRoomSession(normalizeRoomCode(payload.code));
      }
      activeRoomSessionRef.current = null;
      setRoomConnectionStatus('idle');
      setKickedMessage('คุณถูกเตะออกจากห้องโดยหัวห้อง');
      setRoom(null);
      setGameState(null);
      setGameStarted(false);
      setGameOver(null);
    });
    socket.on('game-session-replaced', (payload) => {
      activeRoomSessionRef.current = null;
      setRoomConnectionStatus('failed');
      setKickedMessage('เกมนี้ถูกเปิดต่อจากอุปกรณ์อื่นแล้ว');
      setRoom(null);
      setGameState(null);
      setGameStarted(false);
      setGameOver(null);
      if (payload?.code) clearStoredRoomSession(normalizeRoomCode(payload.code));
    });

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('room-updated');
      socket.off('game-started');
      socket.off('game-state');
      socket.off('game-over');
      socket.off('error');
      socket.off('kicked-from-room');
      socket.off('game-session-replaced');
    };
  }, [resumeRoom]);

  useEffect(() => {
    const onResume = () => {
      if (document.visibilityState !== 'visible') return;
      if (resumeInFlightRef.current) return;
      resumeInFlightRef.current = true;
      void ensureLiveConnection(socketRef.current).then((ok) => {
        resumeInFlightRef.current = false;
        if (ok) setResumeGeneration((g) => g + 1);
      });
    };

    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) onResume();
    };

    document.addEventListener('visibilitychange', onResume);
    window.addEventListener('focus', onResume);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      document.removeEventListener('visibilitychange', onResume);
      window.removeEventListener('focus', onResume);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, []);

  const leaveRoom = useCallback((): Promise<{ success: boolean }> => {
    return new Promise((resolve) => {
      const socket = socketRef.current;
      const timeout = window.setTimeout(() => {
        resolve({ success: true });
      }, 2000);
      socket.emit('leave-room', (res) => {
        window.clearTimeout(timeout);
        resolve(res ?? { success: true });
      });
      activeRoomSessionRef.current = null;
      setRoomConnectionStatus('idle');
      setRoom(null);
      setGameState(null);
      setGameStarted(false);
      setGameOver(null);
    });
  }, []);

  const createRoom = useCallback(
    (
      gameId: string,
      playerName: string,
      playerAvatar: PlayerAvatarConfig,
      playerToken?: string,
      avatarUrl?: string | null,
      avatarDisplay?: PlayerAvatarDisplay,
      requireAuthenticatedSession = false,
    ): Promise<{ success: boolean; code?: string; error?: string; playerToken?: string }> => {
      return new Promise((resolve) => {
        const socket = socketRef.current;
        if (!socket.connected) {
          resolve({ success: false, error: 'ยังไม่ได้เชื่อมต่อเซิร์ฟเวอร์' });
          return;
        }

        const emitCreate = () => {
          let settled = false;
          const timer = setTimeout(() => {
            if (settled) return;
            settled = true;
            resolve({ success: false, error: 'หมดเวลารอตอบจากเซิร์ฟเวอร์' });
          }, SOCKET_ACK_TIMEOUT_MS);
          void getAccessToken()
            .catch(() => null)
            .then((accessToken) => {
              if (requireAuthenticatedSession && !accessToken) {
                settled = true;
                clearTimeout(timer);
                resolve({ success: false, error: 'เซสชันบัญชีหมดอายุ กรุณาเข้าสู่ระบบใหม่' });
                return;
              }
              socket.emit(
                'create-room',
                {
                  gameId,
                  playerName,
                  playerAvatar,
                  playerToken,
                  ...(avatarUrl ? { avatarUrl } : {}),
                  ...(avatarDisplay ? { avatarDisplay } : {}),
                  ...(accessToken ? { accessToken } : {}),
                  ...(requireAuthenticatedSession ? { requireAuthenticatedSession: true } : {}),
                },
                (res) => {
                  if (settled) return;
                  settled = true;
                  clearTimeout(timer);
                  const stableToken = res.playerToken ?? playerToken;
                  if (res.success && res.code && stableToken) {
                    activeRoomSessionRef.current = {
                      code: normalizeRoomCode(res.code),
                      playerToken: stableToken,
                    };
                    setRoomConnectionStatus('ready');
                  }
                  resolve(res);
                },
              );
            });
        };

        // Drop any prior seat before creating so RoomPage does not see a code mismatch
        // and leave-room the brand-new room (socketRoomMap already points at it).
        if (activeRoomSessionRef.current || roomRef.current) {
          void leaveRoom().finally(emitCreate);
          return;
        }
        emitCreate();
      });
    },
    [leaveRoom],
  );

  const joinRoom = useCallback(
    (
      code: string,
      playerName: string,
      playerAvatar: PlayerAvatarConfig,
      playerToken?: string,
      avatarUrl?: string | null,
      avatarDisplay?: PlayerAvatarDisplay,
      requireAuthenticatedSession = false,
    ): Promise<{
      success: boolean;
      error?: string;
      reconnected?: boolean;
      playerToken?: string;
    }> => {
      return new Promise((resolve) => {
        const socket = socketRef.current;
        if (!socket.connected) {
          resolve({ success: false, error: 'ยังไม่ได้เชื่อมต่อเซิร์ฟเวอร์' });
          return;
        }
        let settled = false;
        const timer = setTimeout(() => {
          if (settled) return;
          settled = true;
          resolve({ success: false, error: 'หมดเวลารอตอบจากเซิร์ฟเวอร์' });
        }, SOCKET_ACK_TIMEOUT_MS);
        void getAccessToken()
          .catch(() => null)
          .then((accessToken) => {
            if (requireAuthenticatedSession && !accessToken) {
              settled = true;
              clearTimeout(timer);
              resolve({ success: false, error: 'เซสชันบัญชีหมดอายุ กรุณาเข้าสู่ระบบใหม่' });
              return;
            }
            socket.emit(
              'join-room',
              {
                code,
                playerName,
                playerAvatar,
                playerToken,
                ...(avatarUrl ? { avatarUrl } : {}),
                ...(avatarDisplay ? { avatarDisplay } : {}),
                ...(accessToken ? { accessToken } : {}),
                ...(requireAuthenticatedSession ? { requireAuthenticatedSession: true } : {}),
              },
              (res) => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                const stableToken = res.playerToken ?? playerToken;
                if (res.success && stableToken) {
                  activeRoomSessionRef.current = {
                    code: normalizeRoomCode(code),
                    playerToken: stableToken,
                  };
                  setRoomConnectionStatus('ready');
                }
                resolve(res);
              },
            );
          });
      });
    },
    [],
  );

  const startGame = useCallback((options?: unknown) => {
    socketRef.current.emit('start-game', options);
  }, []);

  const restartGame = useCallback(() => {
    socketRef.current.emit('restart-game');
  }, []);

  const sendAction = useCallback((action: unknown) => {
    socketRef.current.emit('game-action', action);
  }, []);

  const sendRoomSticker = useCallback((stickerId: string) => {
    return new Promise<{ success: boolean; error?: string }>((resolve) => {
      const socket = socketRef.current;
      if (!socket.connected) {
        resolve({ success: false, error: 'ยังไม่ได้เชื่อมต่อเซิร์ฟเวอร์' });
        return;
      }
      let settled = false;
      const timer = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        resolve({ success: false, error: 'หมดเวลารอตอบจากเซิร์ฟเวอร์' });
      }, SOCKET_ACK_TIMEOUT_MS);
      socket.emit('room-sticker', { stickerId }, (res) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        resolve(res ?? { success: true });
      });
    });
  }, []);

  const syncGameState = useCallback(() => {
    socketRef.current.emit('sync-game-state');
  }, []);

  const clearError = useCallback(() => {
    setError(null);
    toast.dismiss(SOCKET_ERROR_TOAST_ID);
  }, []);
  const clearKickedMessage = useCallback(() => setKickedMessage(null), []);

  const kickPlayer = useCallback((targetPlayerId: string) => {
    return new Promise<{ success: boolean; error?: string }>((resolve) => {
      socketRef.current.emit('kick-player', { targetPlayerId }, resolve);
    });
  }, []);

  const updateLobbyOptions = useCallback((options: unknown) => {
    socketRef.current.emit('update-lobby-options', options);
  }, []);

  const updateRoomGame = useCallback((gameId: string) => {
    return new Promise<{ success: boolean; error?: string }>((resolve) => {
      const socket = socketRef.current;
      if (!socket.connected) {
        resolve({ success: false, error: 'ยังไม่ได้เชื่อมต่อเซิร์ฟเวอร์' });
        return;
      }
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        resolve({ success: false, error: 'หมดเวลารอตอบจากเซิร์ฟเวอร์' });
      }, SOCKET_ACK_TIMEOUT_MS);
      socket.emit('update-room-game', { gameId }, (res) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(res);
      });
    });
  }, []);

  const updatePlayerName = useCallback((name: string) => {
    return new Promise<{ success: boolean; error?: string }>((resolve) => {
      const socket = socketRef.current;
      if (!socket.connected) {
        resolve({ success: false, error: 'ยังไม่ได้เชื่อมต่อเซิร์ฟเวอร์' });
        return;
      }
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        resolve({ success: false, error: 'หมดเวลารอตอบจากเซิร์ฟเวอร์' });
      }, SOCKET_ACK_TIMEOUT_MS);
      socket.emit('update-player-name', { name }, (res) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(res);
      });
    });
  }, []);

  const updatePlayerAvatar = useCallback(
    (
      avatar: PlayerAvatarConfig,
      avatarUrl?: string | null,
      avatarDisplay?: PlayerAvatarDisplay,
      equippedNameplateId?: string | null,
      equippedTitleId?: string | null,
      equippedIconId?: string | null,
      equippedChipId?: string | null,
    ) => {
      return new Promise<{ success: boolean; error?: string }>((resolve) => {
        const socket = socketRef.current;
        if (!socket.connected) {
          resolve({ success: false, error: 'ยังไม่ได้เชื่อมต่อเซิร์ฟเวอร์' });
          return;
        }
        let settled = false;
        const timer = setTimeout(() => {
          if (settled) return;
          settled = true;
          resolve({ success: false, error: 'หมดเวลารอตอบจากเซิร์ฟเวอร์' });
        }, SOCKET_ACK_TIMEOUT_MS);
        socket.emit(
          'update-player-avatar',
          {
            avatar,
            ...(avatarUrl === undefined ? {} : { avatarUrl }),
            ...(avatarDisplay !== undefined ? { avatarDisplay } : {}),
            ...(equippedNameplateId === undefined ? {} : { equippedNameplateId }),
            ...(equippedTitleId === undefined ? {} : { equippedTitleId }),
            ...(equippedIconId === undefined ? {} : { equippedIconId }),
            ...(equippedChipId === undefined ? {} : { equippedChipId }),
          },
          (res) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            resolve(res);
          },
        );
      });
    },
    [],
  );

  useEffect(() => {
    if (!gameStarted || gameState || !room) return;
    if (room.status !== 'playing' && room.status !== 'finished') return;
    const timer = window.setTimeout(() => {
      socketRef.current.emit('sync-game-state');
    }, 400);
    return () => window.clearTimeout(timer);
  }, [gameStarted, gameState, room?.status]);

  return {
    socket: socketRef.current,
    connected,
    roomConnectionStatus,
    resumeGeneration,
    room,
    gameState,
    gameStarted,
    gameOver,
    error,
    kickedMessage,
    createRoom,
    joinRoom,
    resumeRoom,
    resumeAuthenticatedPlayer,
    listMyRooms,
    listFriendRooms,
    leaveRoom,
    startGame,
    restartGame,
    sendAction,
    sendRoomSticker,
    syncGameState,
    kickPlayer,
    updateLobbyOptions,
    updateRoomGame,
    updatePlayerName,
    updatePlayerAvatar,
    clearError,
    clearKickedMessage,
  };
}
