import { Bell, BellOff, Volume2, VolumeX } from 'lucide-react';
import { Button } from '../components/ui';
import { useNotificationSettings } from './useNotificationSettings';
import './notification-ui.css';

type Props = {
  className?: string;
  /** Compact icon toggles for nav / lobby chrome. */
  compact?: boolean;
};

export function NotificationSettingsControl({ className, compact = false }: Props) {
  const { settings, setEnabled, setSoundEnabled, enableBrowserNotifications } =
    useNotificationSettings();

  const permission =
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'denied';

  if (compact) {
    return (
      <div className={className} role="group" aria-label="การตั้งค่าการแจ้งเตือน">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-pressed={settings.enabled}
          aria-label={settings.enabled ? 'ปิดการแจ้งเตือน' : 'เปิดการแจ้งเตือน'}
          onClick={() => setEnabled(!settings.enabled)}
        >
          {settings.enabled ? <Bell size={18} aria-hidden /> : <BellOff size={18} aria-hidden />}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={!settings.enabled}
          aria-pressed={settings.soundEnabled}
          aria-label={settings.soundEnabled ? 'ปิดเสียงแจ้งเตือน' : 'เปิดเสียงแจ้งเตือน'}
          onClick={() => setSoundEnabled(!settings.soundEnabled)}
        >
          {settings.soundEnabled ? (
            <Volume2 size={18} aria-hidden />
          ) : (
            <VolumeX size={18} aria-hidden />
          )}
        </Button>
      </div>
    );
  }

  return (
    <div className={`bgc-notif-settings${className ? ` ${className}` : ''}`}>
      <div className="bgc-notif-settings__row">
        <span>การแจ้งเตือนในแอป</span>
        <Button
          type="button"
          size="sm"
          variant={settings.enabled ? 'secondary' : 'ghost'}
          aria-pressed={settings.enabled}
          onClick={() => setEnabled(!settings.enabled)}
        >
          {settings.enabled ? 'เปิดอยู่' : 'ปิดอยู่'}
        </Button>
      </div>
      <div className="bgc-notif-settings__row">
        <span>เสียงสั้นๆ</span>
        <Button
          type="button"
          size="sm"
          variant={settings.soundEnabled ? 'secondary' : 'ghost'}
          disabled={!settings.enabled}
          aria-pressed={settings.soundEnabled}
          onClick={() => setSoundEnabled(!settings.soundEnabled)}
        >
          {settings.soundEnabled ? 'เปิดเสียง' : 'ปิดเสียง'}
        </Button>
      </div>
      <div className="bgc-notif-settings__row">
        <span>แจ้งเตือนของเบราว์เซอร์</span>
        <Button
          type="button"
          size="sm"
          variant={settings.browserOptIn && permission === 'granted' ? 'secondary' : 'ghost'}
          disabled={!settings.enabled || permission === 'denied'}
          onClick={() => {
            void enableBrowserNotifications();
          }}
        >
          {permission === 'denied'
            ? 'ถูกบล็อก'
            : settings.browserOptIn && permission === 'granted'
              ? 'อนุญาตแล้ว'
              : 'ขออนุญาต'}
        </Button>
      </div>
      <p className="bgc-notif-settings__hint">
        การแจ้งเตือนของเบราว์เซอร์จะแสดงเฉพาะตอนที่แท็บถูกซ่อน และตั้งค่าจะถูกจำในเครื่องนี้
      </p>
    </div>
  );
}
