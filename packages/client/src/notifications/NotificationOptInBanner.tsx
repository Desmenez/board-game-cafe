import { useEffect, useState } from 'react';
import { Button } from '../components/ui';
import { useNotificationSettings } from './useNotificationSettings';
import './notification-ui.css';

/**
 * Small opt-in for the browser Notification API — never shown on bare page load
 * until the user has interacted (or already opted in / dismissed).
 */
export function NotificationOptInBanner() {
  const { settings, enableBrowserNotifications, dismissOptIn } = useNotificationSettings();
  const [interacted, setInteracted] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const mark = () => setInteracted(true);
    window.addEventListener('pointerdown', mark, { once: true });
    window.addEventListener('keydown', mark, { once: true });
    return () => {
      window.removeEventListener('pointerdown', mark);
      window.removeEventListener('keydown', mark);
    };
  }, []);

  const permission =
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'denied';
  const shouldShow =
    interacted &&
    settings.enabled &&
    !settings.browserOptIn &&
    !settings.optInDismissed &&
    permission !== 'denied' &&
    permission !== 'granted' &&
    typeof window !== 'undefined' &&
    'Notification' in window;

  useEffect(() => {
    if (!shouldShow) {
      setVisible(false);
      return;
    }
    const id = window.setTimeout(() => setVisible(true), 40);
    return () => window.clearTimeout(id);
  }, [shouldShow]);

  if (!shouldShow) return null;

  return (
    <aside
      className={`bgc-notif-optin${visible ? ' is-visible' : ''}`}
      role="dialog"
      aria-label="เปิดการแจ้งเตือนของเบราว์เซอร์"
    >
      <p className="bgc-notif-optin__title">แจ้งเตือนเมื่อแท็บถูกซ่อน</p>
      <p className="bgc-notif-optin__copy">
        อนุญาตการแจ้งเตือนของเบราว์เซอร์ เพื่อให้รู้เมื่อถึงตาคุณหรือมีคนชวนเข้าห้อง
        (จะแสดงเฉพาะตอนที่แท็บนี้ไม่ได้โฟกัส)
      </p>
      <div className="bgc-notif-optin__actions">
        <Button
          type="button"
          size="sm"
          onClick={() => {
            void enableBrowserNotifications();
          }}
        >
          อนุญาตการแจ้งเตือน
        </Button>
        <Button type="button" size="sm" variant="secondary" onClick={() => dismissOptIn()}>
          ไว้ทีหลัง
        </Button>
      </div>
    </aside>
  );
}
