import { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppToaster } from './components/AppToaster';
import { HomePage } from './pages/HomePage';
import { GamesCatalogPage } from './pages/GamesCatalogPage';
import { RoomPage } from './pages/RoomPage';
import { AdminPage } from './pages/AdminPage';
import { PlayerHandDemoPage } from './pages/PlayerHandDemoPage';
import { GameKitDemoPage } from './pages/GameKitDemoPage';
import { PlayerAvatarPreviewPage } from './pages/PlayerAvatarPreviewPage';
import { SkyTeamLayoutDemoPage } from './pages/SkyTeamLayoutDemoPage';
import { MarrakechLayoutDemoPage } from './pages/MarrakechLayoutDemoPage';
import { TicketToRideLayoutDemoPage } from './pages/TicketToRideLayoutDemoPage';
import { TicketToRideDestinationCardDemoPage } from './pages/TicketToRideDestinationCardDemoPage';
import { SurviveTheIslandLayoutDemoPage } from './pages/SurviveTheIslandLayoutDemoPage';
import { HeyThatsMyFishLayoutDemoPage } from './pages/HeyThatsMyFishLayoutDemoPage';
import { WavelengthLayoutDemoPage } from './pages/WavelengthLayoutDemoPage';
import { SevenWondersDuelLayoutDemoPage } from './pages/SevenWondersDuelLayoutDemoPage';
import { SpotsLayoutDemoPage } from './pages/SpotsLayoutDemoPage';
import { CantStopLayoutDemoPage } from './pages/CantStopLayoutDemoPage';
import { QuoridorLayoutDemoPage } from './pages/QuoridorLayoutDemoPage';
import { LostCitiesLayoutDemoPage } from './pages/LostCitiesLayoutDemoPage';
import { ThroughTheDesertLayoutDemoPage } from './pages/ThroughTheDesertLayoutDemoPage';
import { ThroughTheDesertHexLabPage } from './pages/ThroughTheDesertHexLabPage';
import { KingdominoLayoutDemoPage } from './pages/KingdominoLayoutDemoPage';
import { UpOrDownLayoutDemoPage } from './pages/UpOrDownLayoutDemoPage';
import { SaboteurLayoutDemoPage } from './pages/SaboteurLayoutDemoPage';
import { ThirteenCluesLayoutDemoPage } from './pages/ThirteenCluesLayoutDemoPage';
import { SeaSaltAndPaperLayoutDemoPage } from './pages/SeaSaltAndPaperLayoutDemoPage';
import { CarcassonneLayoutDemoPage } from './pages/CarcassonneLayoutDemoPage';
import { GoodCrittersLayoutDemoPage } from './pages/GoodCrittersLayoutDemoPage';
import { SixNimmtLayoutDemoPage } from './pages/SixNimmtLayoutDemoPage';
import { CastleComboLayoutDemoPage } from './pages/CastleComboLayoutDemoPage';
import { DiggingForDinosLayoutDemoPage } from './pages/DiggingForDinosLayoutDemoPage';
import { SolstisLayoutDemoPage } from './pages/SolstisLayoutDemoPage';
import { SplendorDuelLayoutDemoPage } from './pages/SplendorDuelLayoutDemoPage';
import { BreakTheCodeLayoutDemoPage } from './pages/BreakTheCodeLayoutDemoPage';
import { DraculaVsVanHelsingLayoutDemoPage } from './pages/DraculaVsVanHelsingLayoutDemoPage';

import { NotificationsDemoPage } from './pages/NotificationsDemoPage';
import { useSocket } from './hooks/useSocket';
import { PlayerAvatarProvider } from './components/player-avatar';
import { AuthProvider } from './auth/AuthProvider';
import { AppQueryProvider } from './auth/AppQueryProvider';
import { ProfilePage } from './pages/ProfilePage';
import { HistoryPage } from './pages/HistoryPage';
import { FriendsPage } from './pages/FriendsPage';
import { GameLeaderboardPage } from './pages/GameLeaderboardPage';
import { GameInviteToastHost } from './components/GameInviteToastHost';
import {
  installTitleFlashVisibilityListener,
  NotificationOptInBanner,
  unlockNotificationAudio,
} from './notifications';
import './index.css';
import './components/ui/ui.css';
import './pages/home-night.css';

function App() {
  const socketState = useSocket();

  useEffect(() => installTitleFlashVisibilityListener(), []);
  useEffect(() => {
    const unlock = () => unlockNotificationAudio();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  return (
    <BrowserRouter>
      <AuthProvider>
        <AppQueryProvider>
          <PlayerAvatarProvider players={socketState.room?.players}>
            {/* Inside avatar provider so toast.custom can resolve seat avatars. */}
            <AppToaster
              position="top-right"
              containerStyle={{ top: 14, right: 14 }}
              toastOptions={{
                duration: 3000,
                className: 'night-toast',
                success: {
                  className: 'night-toast night-toast--success',
                  iconTheme: {
                    primary: 'var(--color-success)',
                    secondary: 'var(--color-paper)',
                  },
                },
                error: {
                  className: 'night-toast night-toast--error',
                  iconTheme: {
                    primary: 'var(--color-error)',
                    secondary: 'var(--color-paper)',
                  },
                },
                loading: {
                  className: 'night-toast night-toast--loading',
                  iconTheme: {
                    primary: 'var(--color-pear)',
                    secondary: 'var(--color-paper)',
                  },
                },
              }}
            />

            <GameInviteToastHost socket={socketState} />
            <NotificationOptInBanner />

            {/* Connection status */}
            <div className={`status-bar${socketState.connected ? ' is-connected' : ''}`}>
              <span className={`status-dot ${socketState.connected ? '' : 'disconnected'}`} />
              {socketState.connected ? 'เชื่อมต่อแล้ว' : 'กำลังเชื่อมต่อ...'}
            </div>

            <Routes>
              <Route path="/" element={<HomePage socket={socketState} />} />
              <Route path="/games" element={<GamesCatalogPage socket={socketState} />} />
              <Route path="/games/:gameId/leaderboard" element={<GameLeaderboardPage />} />
              <Route path="/profile" element={<ProfilePage socket={socketState} />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/friends" element={<FriendsPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/room/:code" element={<RoomPage socket={socketState} />} />
              {import.meta.env.DEV ? (
                <>
                  <Route path="/dev/kit" element={<GameKitDemoPage />} />
                  <Route path="/dev/player-hand" element={<PlayerHandDemoPage />} />
                  <Route path="/dev/player-avatar" element={<PlayerAvatarPreviewPage />} />
                  <Route path="/dev/sky-team-layout" element={<SkyTeamLayoutDemoPage />} />
                  <Route path="/dev/marrakech-layout" element={<MarrakechLayoutDemoPage />} />
                  <Route
                    path="/dev/survive-the-island-layout"
                    element={<SurviveTheIslandLayoutDemoPage />}
                  />
                  <Route
                    path="/dev/hey-thats-my-fish-layout"
                    element={<HeyThatsMyFishLayoutDemoPage />}
                  />
                  <Route path="/dev/wavelength-layout" element={<WavelengthLayoutDemoPage />} />
                  <Route
                    path="/dev/ticket-to-ride-layout"
                    element={<TicketToRideLayoutDemoPage />}
                  />
                  <Route
                    path="/dev/ticket-to-ride-destination-card"
                    element={<TicketToRideDestinationCardDemoPage />}
                  />
                  <Route
                    path="/dev/7-wonders-duel-layout"
                    element={<SevenWondersDuelLayoutDemoPage />}
                  />
                  <Route path="/dev/spots-layout" element={<SpotsLayoutDemoPage />} />
                  <Route path="/dev/cant-stop-layout" element={<CantStopLayoutDemoPage />} />
                  <Route path="/dev/quoridor-layout" element={<QuoridorLayoutDemoPage />} />
                  <Route path="/dev/lost-cities-layout" element={<LostCitiesLayoutDemoPage />} />
                  <Route
                    path="/dev/through-the-desert-layout"
                    element={<ThroughTheDesertLayoutDemoPage />}
                  />
                  <Route
                    path="/dev/through-the-desert-hexes"
                    element={<ThroughTheDesertHexLabPage />}
                  />
                  <Route path="/dev/kingdomino-layout" element={<KingdominoLayoutDemoPage />} />
                  <Route path="/dev/up-or-down-layout" element={<UpOrDownLayoutDemoPage />} />
                  <Route path="/dev/saboteur-layout" element={<SaboteurLayoutDemoPage />} />
                  <Route path="/dev/13-clues-layout" element={<ThirteenCluesLayoutDemoPage />} />
                  <Route
                    path="/dev/sea-salt-and-paper-layout"
                    element={<SeaSaltAndPaperLayoutDemoPage />}
                  />
                  <Route path="/dev/carcassonne-layout" element={<CarcassonneLayoutDemoPage />} />
                  <Route path="/dev/goodcritters-layout" element={<GoodCrittersLayoutDemoPage />} />
                  <Route path="/dev/6-nimmt-layout" element={<SixNimmtLayoutDemoPage />} />
                  <Route path="/dev/castle-combo-layout" element={<CastleComboLayoutDemoPage />} />
                  <Route
                    path="/dev/digging-for-dinos-layout"
                    element={<DiggingForDinosLayoutDemoPage />}
                  />
                  <Route path="/dev/solstis-layout" element={<SolstisLayoutDemoPage />} />
                  <Route
                    path="/dev/splendor-duel-layout"
                    element={<SplendorDuelLayoutDemoPage />}
                  />
                  <Route
                    path="/dev/break-the-code-layout"
                    element={<BreakTheCodeLayoutDemoPage />}
                  />
                  <Route
                    path="/dev/dracula-vs-van-helsing-layout"
                    element={<DraculaVsVanHelsingLayoutDemoPage />}
                  />
                  <Route path="/dev/notifications" element={<NotificationsDemoPage />} />
                </>
              ) : null}
            </Routes>
          </PlayerAvatarProvider>
        </AppQueryProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
