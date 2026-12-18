import { useEffect, useState } from 'react';
import {
  getNotificationSettings,
  setNotificationSettings,
  subscribeNotificationSettings,
  type NotificationSettings,
} from './settings';
import { requestBrowserNotificationPermission } from './deliver';
import { unlockNotificationAudio } from './sound';

export function useNotificationSettings() {
  const [settings, setSettings] = useState<NotificationSettings>(() => getNotificationSettings());

  useEffect(() => subscribeNotificationSettings(setSettings), []);

  return {
    settings,
    setEnabled: (enabled: boolean) => setNotificationSettings({ enabled }),
    setSoundEnabled: (soundEnabled: boolean) => {
      if (soundEnabled) unlockNotificationAudio();
      setNotificationSettings({ soundEnabled });
    },
    dismissOptIn: () => setNotificationSettings({ optInDismissed: true }),
    enableBrowserNotifications: async () => {
      unlockNotificationAudio();
      const permission = await requestBrowserNotificationPermission();
      if (permission === 'granted') {
        setNotificationSettings({ browserOptIn: true, optInDismissed: true });
      } else if (permission === 'denied') {
        setNotificationSettings({ browserOptIn: false, optInDismissed: true });
      } else if (permission === 'unsupported') {
        setNotificationSettings({ browserOptIn: false, optInDismissed: true });
      }
      return permission;
    },
  };
}
