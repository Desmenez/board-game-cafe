import { useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import type { Socket } from 'socket.io-client';
import type { ClientToServerEvents, Room, RoomInviteEvent, ServerToClientEvents } from 'shared';
import { deliverInviteBrowserCue } from './deliver';
import { getNotificationSettings } from './settings';
import { RoomInviteToast } from './RoomInviteToast';
import { normalizeRoomCode } from '../utils/playerToken';

const TOAST_PREFIX = 'room-invite-';

type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

type Options = {
  socket: TypedSocket;
  room: Room | null;
  leaveRoom: () => Promise<{ success: boolean }>;
};

function toastIdFor(inviteId: string): string {
  return `${TOAST_PREFIX}${inviteId}`;
}

export function useRoomInviteToasts({ socket, room, leaveRoom }: Options) {
  const navigate = useNavigate();
  const roomRef = useRef(room);
  roomRef.current = room;
  const leaveRoomRef = useRef(leaveRoom);
  leaveRoomRef.current = leaveRoom;
  const shownRef = useRef(new Set<string>());

  const markClosed = useCallback((inviteId: string) => {
    shownRef.current.delete(inviteId);
  }, []);

  const showInvite = useCallback(
    (invite: RoomInviteEvent) => {
      if (!getNotificationSettings().enabled) return;
      if (shownRef.current.has(invite.inviteId)) return;

      const current = roomRef.current;
      if (current && normalizeRoomCode(current.code) === normalizeRoomCode(invite.roomCode)) {
        return;
      }

      const toastId = toastIdFor(invite.inviteId);
      shownRef.current.add(invite.inviteId);

      deliverInviteBrowserCue({
        fromName: invite.fromName,
        roomCode: invite.roomCode,
        inviteId: invite.inviteId,
      });

      toast.custom(
        (t) => (
          <RoomInviteToast
            invite={invite}
            visible={t.visible}
            onAccept={() => {
              void (async () => {
                const currentCode = roomRef.current?.code;
                if (
                  currentCode &&
                  normalizeRoomCode(currentCode) !== normalizeRoomCode(invite.roomCode)
                ) {
                  await leaveRoomRef.current();
                }
                markClosed(invite.inviteId);
                toast.dismiss(toastId);
                navigate(`/room/${normalizeRoomCode(invite.roomCode)}`);
              })();
            }}
            onDismiss={() => {
              markClosed(invite.inviteId);
              toast.dismiss(toastId);
            }}
          />
        ),
        {
          id: toastId,
          duration: Infinity,
          position: 'top-right',
          className: 'game-invite-toast-wrap',
        },
      );
    },
    [markClosed, navigate],
  );

  useEffect(() => {
    const onInvite = (payload: RoomInviteEvent) => {
      showInvite(payload);
    };
    socket.on('room:invite', onInvite);
    return () => {
      socket.off('room:invite', onInvite);
    };
  }, [socket, showInvite]);
}
