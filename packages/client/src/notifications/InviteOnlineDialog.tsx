import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import type { Socket } from 'socket.io-client';
import type { ClientToServerEvents, OnlinePresenceUser, ServerToClientEvents } from 'shared';
import {
  Button,
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  Input,
} from '../components/ui';

type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

type Props = {
  open: boolean;
  onClose: () => void;
  socket: TypedSocket;
  roomCode: string;
  myName: string;
};

export function InviteOnlineDialog({ open, onClose, socket, roomCode, myName }: Props) {
  const [online, setOnline] = useState<OnlinePresenceUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [nameQuery, setNameQuery] = useState('');

  const refresh = useCallback(() => {
    if (!socket.connected) {
      setOnline([]);
      return;
    }
    setLoading(true);
    socket.emit('presence:list', (res) => {
      setLoading(false);
      if (!res.success) {
        toast.error(res.error ?? 'โหลดรายชื่อออนไลน์ไม่สำเร็จ');
        setOnline([]);
        return;
      }
      const mine = myName.trim().toLowerCase();
      setOnline(
        (res.users ?? []).filter((u) => {
          if (u.inRoomCode && u.inRoomCode.toUpperCase() === roomCode.toUpperCase()) return false;
          if (mine && u.name.trim().toLowerCase() === mine) return false;
          return true;
        }),
      );
    });
  }, [socket, roomCode, myName]);

  useEffect(() => {
    if (!open) return;
    setNameQuery('');
    refresh();
  }, [open, refresh]);

  const filtered = online.filter((u) => {
    const q = nameQuery.trim().toLowerCase();
    if (!q) return true;
    return u.name.toLowerCase().includes(q);
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !sending) onClose();
      }}
      className="max-w-lg room-night-dialog"
      overlayClassName="room-night-dialog-overlay"
      aria-labelledby="invite-online-title"
      aria-describedby="invite-online-desc"
      dismissible={!sending}
    >
      <DialogTitle id="invite-online-title">เชิญผู้เล่นออนไลน์</DialogTitle>
      <DialogDescription id="invite-online-desc">
        เลือกคนที่กำลังออนไลน์ในคาเฟ่ — จะได้ toast คำเชิญทันที (ไม่ต้องล็อกอิน)
      </DialogDescription>

      <Input
        className="mt-3"
        value={nameQuery}
        onChange={(e) => setNameQuery(e.target.value)}
        placeholder="ค้นหาชื่อ…"
        aria-label="ค้นหาชื่อผู้เล่นออนไลน์"
      />

      {loading ? <p className="mt-3 text-ink-2">กำลังโหลด…</p> : null}
      {!loading && filtered.length === 0 ? (
        <p className="mt-3 text-ink-2">
          ยังไม่มีผู้เล่นออนไลน์อื่น — ส่งลิงก์ห้องด้านบนให้เพื่อนแทนได้
        </p>
      ) : null}

      <ul className="m-0 mt-3 flex max-h-64 list-none flex-col gap-2 overflow-y-auto p-0">
        {filtered.map((user) => (
          <li key={user.socketId}>
            <div className="flex items-center justify-between gap-3 rounded-lg border border-rule px-3 py-2">
              <div className="min-w-0">
                <p className="m-0 truncate font-semibold text-ink">{user.name}</p>
                {user.inRoomCode ? (
                  <p className="m-0 text-xs text-ink-2">อยู่ในห้อง {user.inRoomCode}</p>
                ) : (
                  <p className="m-0 text-xs text-ink-2">ยังไม่ได้อยู่ในห้อง</p>
                )}
              </div>
              <Button
                type="button"
                size="sm"
                disabled={sending}
                onClick={() => {
                  setSending(true);
                  socket.emit('room:invite', { targetSocketId: user.socketId, roomCode }, (res) => {
                    setSending(false);
                    if (!res.success) {
                      toast.error(res.error ?? 'ส่งคำเชิญไม่สำเร็จ');
                      return;
                    }
                    toast.success(`ส่งคำเชิญถึง ${user.name} แล้ว`);
                    onClose();
                  });
                }}
              >
                เชิญ
              </Button>
            </div>
          </li>
        ))}
      </ul>

      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onClose} disabled={sending}>
          ปิด
        </Button>
        <Button type="button" variant="secondary" onClick={refresh} disabled={sending || loading}>
          รีเฟรช
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
