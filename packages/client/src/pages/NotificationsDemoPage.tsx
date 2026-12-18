import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Button } from '../components/ui';
import {
  NotificationSettingsControl,
  deliverTurnNotification,
  deliverInviteBrowserCue,
  setNotificationSettings,
  setTurnNotificationScope,
  setTurnNotificationView,
  applyAwaitingMeTransition,
  getLastNotifiedTurnKey,
  clearNotifiedTurnKey,
  getNotificationSettings,
  flashTitleForTurn,
  stopTitleFlash,
} from '../notifications';
import { RoomInviteToast } from '../notifications/RoomInviteToast';
/** Dev-only surface to preview notification chrome without a live multiplayer match. */
export function NotificationsDemoPage() {
  const [inviteVisible, setInviteVisible] = useState(true);

  useEffect(() => {
    setTurnNotificationScope({ roomCode: 'DEMO', gameId: 'notifications-demo' });
    // Expose QA helpers for Playwright acceptance checks.
    const api = {
      applyAwaitingMeTransition,
      getLastNotifiedTurnKey,
      clearNotifiedTurnKey,
      setTurnNotificationView,
      setTurnNotificationScope,
      getNotificationSettings,
      setNotificationSettings,
      flashTitleForTurn,
      stopTitleFlash,
      deliverTurnNotification,
    };
    (window as unknown as { __bgcNotifyQA?: typeof api }).__bgcNotifyQA = api;
    return () => {
      delete (window as unknown as { __bgcNotifyQA?: typeof api }).__bgcNotifyQA;
    };
  }, []);

  return (
    <div className="page app-night-page mx-auto max-w-3xl space-y-6 p-4 pb-40">
      <header className="space-y-2">
        <h1 className="m-0 font-display text-2xl font-extrabold">Notifications demo</h1>
        <p className="m-0 text-sm text-ink-2">
          ใช้สำหรับตรวจ toast / opt-in / การตั้งค่า — ไม่ใช่หน้าผู้เล่นจริง
        </p>
      </header>

      <section className="rounded-card border border-rule bg-paper-2 p-4">
        <h2 className="mt-0 text-lg font-bold">การตั้งค่า</h2>
        <NotificationSettingsControl />
      </section>

      <section className="flex flex-wrap gap-2">
        <Button
          type="button"
          onClick={() => {
            setNotificationSettings({ enabled: true });
            deliverTurnNotification();
          }}
        >
          แสดง toast ถึงตาคุณ
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            setNotificationSettings({ enabled: true, optInDismissed: false, browserOptIn: false });
            setInviteVisible(true);
            const invite = {
              inviteId: 'demo-invite',
              roomCode: 'ABCD',
              gameId: 'splendor',
              gameName: 'Splendor',
              fromName: 'มด',
              fromSocketId: 'demo',
            };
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
                  onAccept={() => toast.dismiss(t.id)}
                  onDismiss={() => toast.dismiss(t.id)}
                />
              ),
              { id: 'room-invite-demo', duration: Infinity, position: 'top-right' },
            );
          }}
        >
          แสดง toast คำเชิญ
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            setNotificationSettings({
              enabled: true,
              browserOptIn: false,
              optInDismissed: false,
            });
            window.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
          }}
        >
          รีเซ็ต opt-in banner
        </Button>
      </section>

      {inviteVisible ? (
        <section className="rounded-card border border-rule bg-paper-2 p-4">
          <h2 className="mt-0 text-lg font-bold">ตัวอย่างการ์ดคำเชิญ (คงที่)</h2>
          <RoomInviteToast
            invite={{
              inviteId: 'static',
              roomCode: 'WXYZ',
              gameId: 'codenames',
              gameName: 'Codenames',
              fromName: 'ปลา',
              fromSocketId: 'static',
            }}
            visible
            onAccept={() => setInviteVisible(false)}
            onDismiss={() => setInviteVisible(false)}
          />
        </section>
      ) : null}
    </div>
  );
}
