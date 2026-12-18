import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { AccountLiveRoom, GameMeta } from 'shared';
import { normalizePlayerDisplayName } from 'shared';
import type { SocketState } from '../types';
import {
  clearAllStoredRoomSessions,
  clearStoredRoomSession,
  createPlayerToken,
  getStoredPlayerToken,
  listStoredRoomSessions,
  normalizeRoomCode,
} from '../utils/playerToken';
import { ArrowRight, Dices, DoorOpen, LayoutGrid, Trash2, Unplug } from 'lucide-react';
import {
  Button,
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  Input,
} from '../components/ui';
import { GameSpotlightCarousel } from '../components/GameSpotlightCarousel';
import {
  PlayerAvatar,
  PlayerAvatarIconBadge,
  PlayerNameplate,
  NameplateFrameVideo,
  nameplateFrameProps,
} from '../components/player-avatar';
import { PlayerProfileModal } from '../components/PlayerProfileModal';
import { usePlayerRoomFlow } from '../hooks/usePlayerRoomFlow';
import { AuthNavControls } from '../components/AuthNavControls';
import { useAuth } from '../auth/useAuth';
import { useResponsiveSize } from '../hooks/useResponsiveSize';
import { cn } from '../utils/cn';
import { mergeHomeRoomSessions } from '../utils/savedRooms';
import { NotificationSettingsControl } from '../notifications';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

interface Props {
  socket: SocketState;
}

export function HomePage({ socket }: Props) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [games, setGames] = useState<GameMeta[]>([]);
  const {
    joinCode,
    setJoinCode,
    playerName,
    setPlayerName,
    playerAvatar,
    setPlayerAvatar,
    playerAvatarUrl,
    setPlayerAvatarUrl,
    playerAvatarDisplay,
    setPlayerAvatarDisplay,
    showProfileModal,
    profileModalMode,
    profileModalError,
    clearProfileModalError,
    loading,
    handleAction,
    openProfileEditor,
    dismissProfileModal,
    handleProfileSubmit,
    profileUserId,
    equippedNameplateId,
    setEquippedNameplateId,
    equippedTitleId,
    setEquippedTitleId,
    equippedIconId,
    setEquippedIconId,
    equippedChipId,
    setEquippedChipId,
    adminJoinInputMaxLength,
    isAdminJoinCode,
  } = usePlayerRoomFlow(socket);
  const { connected: socketConnected, listMyRooms, socket: typedSocket } = socket;
  const [savedRooms, setSavedRooms] = useState(() => listStoredRoomSessions());
  const [accountRooms, setAccountRooms] = useState<AccountLiveRoom[]>([]);
  const [accountRoomsError, setAccountRoomsError] = useState<string | null>(null);
  const [notifSettingsOpen, setNotifSettingsOpen] = useState(false);

  useEffect(() => {
    const name = normalizePlayerDisplayName(playerName);
    if (!name || !socketConnected) return;
    typedSocket.emit('presence:hello', { name });
  }, [typedSocket, playerName, socketConnected]);
  const homeRooms = useMemo(
    () => mergeHomeRoomSessions(savedRooms, accountRooms),
    [savedRooms, accountRooms],
  );
  const hasLocalSavedRooms = savedRooms.length > 0;
  const savedRoomButtonSize = useResponsiveSize({ base: 'sm', md: 'md' });
  const savedRoomIconSize = useResponsiveSize({ base: 16, md: 18 });
  const profileLabel = playerName.trim() || 'ตั้งโปรไฟล์ของคุณ';
  const profileFrame = nameplateFrameProps(user ? equippedNameplateId : null);

  const refreshSavedRooms = useCallback(() => {
    setSavedRooms(listStoredRoomSessions());
  }, []);

  const refreshAccountRooms = useCallback(() => {
    if (!user) {
      setAccountRooms([]);
      setAccountRoomsError(null);
      return;
    }
    if (!socketConnected) {
      setAccountRoomsError('ยังไม่ได้เชื่อมต่อเซิร์ฟเวอร์ ลองใหม่อีกครั้งเมื่อเชื่อมต่อแล้ว');
      return;
    }
    void listMyRooms().then((result) => {
      setAccountRooms(result.rooms);
      setAccountRoomsError(result.success ? null : (result.error ?? 'โหลดห้องจากบัญชีไม่สำเร็จ'));
    });
  }, [listMyRooms, socketConnected, user]);

  useEffect(() => {
    fetch(`${SERVER_URL}/api/games`)
      .then((r) => r.json())
      .then(setGames)
      .catch(console.error);
  }, []);

  useEffect(() => {
    const refresh = () => {
      refreshSavedRooms();
      refreshAccountRooms();
    };
    refresh();
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refreshAccountRooms, refreshSavedRooms]);

  useEffect(() => {
    document.body.classList.add('home-fixed-join');
    return () => document.body.classList.remove('home-fixed-join');
  }, []);

  return (
    <div className="page home-page home-page--hallmark">
      <header className="home-nav" aria-label="เมนูหลัก">
        <Link to="/" className="home-wordmark" aria-label="Board Game Cafe หน้าหลัก">
          <Dices size={25} aria-hidden />
          <span>Board Game Cafe</span>
        </Link>
        <div className="home-nav-actions">
          <NotificationSettingsControl compact className="inline-flex items-center gap-0.5" />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="hidden sm:inline-flex"
            onClick={() => setNotifSettingsOpen(true)}
          >
            แจ้งเตือน
          </Button>
          <AuthNavControls />
        </div>
      </header>

      <main className="home-shell">
        <section className="home-intro" aria-labelledby="home-heading">
          <div className="home-intro-copy text-2xl md:text-4xl">
            <h1 id="home-heading">
              คืนนี้
              <br />
              เล่นเกมอะไรดี?
            </h1>
            <p>เลือกเกมเด่นแล้วสร้างห้องได้เลย จากนั้นส่งรหัสให้เพื่อนเข้ามาร่วมโต๊ะ</p>
          </div>
          <figure className="home-table-vignette">
            <div className="home-table-tilt" aria-hidden>
              <div className="home-table-light">
                <span className="home-table-card home-table-card--one" />
                <span className="home-table-card home-table-card--two" />
                <span className="home-table-die">
                  <i />
                  <i />
                  <i />
                </span>
                <span className="home-table-pawn home-table-pawn--one" />
                <span className="home-table-pawn home-table-pawn--two" />
              </div>
            </div>
            <figcaption>โต๊ะคืนนี้ · พร้อมเปิดห้อง</figcaption>
          </figure>
        </section>

        <section className="home-bento home-workbench" aria-label="เลือกเกมเพื่อเริ่มเล่น">
          <div className="home-workbench-main">
            <div className="home-section-heading">
              <h2 id="spotlight-heading">เกมเด่นสำหรับโต๊ะนี้</h2>
              <span>กดการ์ดเพื่อสร้างห้อง</span>
            </div>
            <GameSpotlightCarousel
              games={games}
              onPickGame={(game) =>
                handleAction({ type: 'create', gameId: game.id, playerToken: createPlayerToken() })
              }
            />
          </div>

          <Link to="/games" className="home-bento-catalog">
            <span className="home-bento-icon">
              <LayoutGrid size={24} aria-hidden />
            </span>
            <span>
              <strong>ดูชั้นเกมทั้งหมด</strong>
              <small>เลือกจากทุกเกมที่เปิดโต๊ะได้</small>
            </span>
            <ArrowRight size={22} aria-hidden />
          </Link>

          <button
            type="button"
            className={cn(
              'home-bento-friends relative flex flex-col gap-4 overflow-hidden',
              profileFrame.className,
              profileFrame.hasArt && 'home-bento-friends--has-plate',
            )}
            style={profileFrame.style}
            onClick={() => {
              if (user) {
                navigate('/profile');
                return;
              }
              openProfileEditor();
            }}
            aria-label={user ? 'ไปหน้าโปรไฟล์' : 'แก้ไขชื่อและ avatar'}
          >
            <NameplateFrameVideo nameplateId={user ? equippedNameplateId : null} />
            <span className="home-bento-friends-avatar relative z-1 shrink-0">
              <PlayerAvatar
                playerId={profileUserId ?? 'home-profile'}
                name={playerName.trim() || 'คุณ'}
                avatar={playerAvatar}
                avatarUrl={playerAvatarUrl}
                avatarDisplay={playerAvatarDisplay}
                size={64}
                decorative
              />
              {user ? <PlayerAvatarIconBadge iconId={equippedIconId} avatarSize={64} /> : null}
            </span>
            <div className="relative z-1 min-w-0">
              <PlayerNameplate
                name={profileLabel}
                nameplateId={user ? equippedNameplateId : null}
                titleId={user ? equippedTitleId : null}
                chipId={user ? equippedChipId : null}
                surface="text"
                className="home-bento-friends-name min-w-0"
                nameClassName="font-display font-extrabold"
              />
              <span className="home-bento-friends-hint">
                {user ? 'ดูโปรไฟล์ ของตกแต่ง และเพื่อน' : 'แก้ชื่อและ avatar ได้ก่อนเข้าเกม'}
              </span>
            </div>
          </button>
        </section>

        {accountRoomsError && user && (
          <section className="saved-rooms-section" aria-live="polite">
            <p className="text-sm text-red-600">{accountRoomsError}</p>
            <Button type="button" variant="secondary" size="sm" onClick={refreshAccountRooms}>
              ลองใหม่
            </Button>
          </section>
        )}

        {homeRooms.length > 0 && (
          <section className="saved-rooms-section" aria-labelledby="saved-rooms-heading">
            <div className="saved-rooms-heading-row">
              <div>
                <p>กลับไปที่โต๊ะเดิม</p>
                <h2 id="saved-rooms-heading">ห้องที่คุณเคยเข้า</h2>
                <span>
                  {user
                    ? 'เรียงจากใหม่ไปเก่า รวมห้องที่กำลังเล่นจากบัญชีนี้บนเครื่องอื่น'
                    : 'เรียงจากใหม่ไปเก่า กลับเข้าห้องด้วยชื่อและตัวตนเดิมจากเครื่องนี้'}
                </span>
              </div>
              {hasLocalSavedRooms && (
                <Button
                  type="button"
                  variant="danger"
                  size={savedRoomButtonSize}
                  className="btn-saved-clear-all w-full sm:w-auto"
                  onClick={() => {
                    clearAllStoredRoomSessions();
                    refreshSavedRooms();
                  }}
                  aria-label="ตัดการจำห้องทั้งหมดออกจากเครื่องนี้"
                  title="ลบ token และชื่อที่เก็บไว้ทุกห้องในเบราว์เซอร์นี้"
                >
                  <Trash2 size={savedRoomIconSize} aria-hidden />
                  ตัดการจำทั้งหมด
                </Button>
              )}
            </div>
            <div
              className="saved-rooms-list-scroll"
              role="region"
              aria-label="รายการห้องที่บันทึกไว้"
            >
              <ul className="saved-rooms-list">
                {homeRooms.map((session) => {
                  const liveLabel =
                    session.liveStatus === 'playing' || session.liveStatus === 'finished'
                      ? 'กำลังเล่น'
                      : session.liveStatus === 'waiting'
                        ? 'ในล็อบบี้'
                        : null;
                  return (
                    <li key={session.code}>
                      <div className="saved-room-row">
                        <div className="saved-room-meta">
                          <div className="saved-room-heading">
                            <div className="saved-room-code">{session.code}</div>
                            {liveLabel ? (
                              <span className="saved-room-live">{liveLabel}</span>
                            ) : null}
                          </div>
                          <div className="saved-room-name">เล่นในชื่อ {session.displayName}</div>
                        </div>
                        <div className="saved-room-actions">
                          <Button
                            type="button"
                            variant="primary"
                            size={savedRoomButtonSize}
                            className="btn-saved-rejoin"
                            onClick={() => navigate(`/room/${session.code}`)}
                          >
                            <DoorOpen size={savedRoomIconSize} aria-hidden />
                            เข้าต่อ
                          </Button>
                          {session.storedLocally && !session.liveStatus ? (
                            <Button
                              type="button"
                              variant="secondary"
                              size={savedRoomButtonSize}
                              className="btn-saved-disconnect"
                              onClick={() => {
                                clearStoredRoomSession(session.code);
                                refreshSavedRooms();
                              }}
                              aria-label={`ตัดการจำห้อง ${session.code} ออกจากเครื่องนี้`}
                              title="ลบ token ของห้องนี้ — จะไม่กลับเข้าอัตโนมัติในชื่อเดิม"
                            >
                              <Unplug size={savedRoomIconSize} aria-hidden />
                              ตัดการจำ
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        )}
      </main>

      <div className="home-join-dock" role="search" aria-label="เข้าร่วมห้องด้วยรหัส">
        <div className="home-join-dock-inner">
          <label className="home-join-dock-label" htmlFor="home-room-code">
            มีรหัสห้องแล้ว? ใส่รหัส 6 ตัวอักษร
          </label>
          <div className="home-join-dock-row">
            <Input
              id="home-room-code"
              className="input-code"
              type="text"
              placeholder="ABC123"
              size="lg"
              maxLength={adminJoinInputMaxLength}
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              aria-label="รหัสห้อง 6 ตัวอักษร หรือรหัสแอดมินจาก VITE_ADMIN_SECRET"
            />
            <Button
              size="lg"
              disabled={loading || !(joinCode.length === 6 || isAdminJoinCode(joinCode))}
              aria-busy={loading}
              onClick={() => {
                const code = normalizeRoomCode(joinCode);
                const token = getStoredPlayerToken(code) ?? createPlayerToken();
                handleAction({ type: 'join', code, playerToken: token });
              }}
            >
              {loading ? 'กำลังเข้าห้อง…' : 'เข้าห้อง'}
            </Button>
          </div>
          <span className="home-join-helper mt-2!" aria-live="polite">
            {loading ? 'กำลังเชื่อมต่อกับห้อง…' : 'ใช้รหัสที่เพื่อนส่งให้คุณ'}
          </span>
        </div>
      </div>

      <PlayerProfileModal
        open={showProfileModal}
        mode={profileModalMode}
        playerName={playerName}
        playerAvatar={playerAvatar}
        onChangeName={(name) => {
          clearProfileModalError();
          setPlayerName(name);
        }}
        onChangeAvatar={setPlayerAvatar}
        onSubmit={handleProfileSubmit}
        onDismiss={dismissProfileModal}
        externalError={profileModalError}
        submitDisabled={loading}
        photoUpload={
          profileUserId
            ? {
                userId: profileUserId,
                avatarUrl: playerAvatarUrl,
                avatarDisplay: playerAvatarDisplay,
                onAvatarUrlChange: setPlayerAvatarUrl,
                onAvatarDisplayChange: setPlayerAvatarDisplay,
              }
            : null
        }
        cosmetics={
          profileUserId
            ? {
                nameplateId: equippedNameplateId,
                titleId: equippedTitleId,
                iconId: equippedIconId,
                chipId: equippedChipId,
                onNameplateChange: setEquippedNameplateId,
                onTitleChange: setEquippedTitleId,
                onIconChange: setEquippedIconId,
                onChipChange: setEquippedChipId,
              }
            : null
        }
      />

      <Dialog
        open={notifSettingsOpen}
        onOpenChange={setNotifSettingsOpen}
        className="max-w-md"
        aria-labelledby="home-notif-settings-title"
      >
        <DialogTitle id="home-notif-settings-title">การแจ้งเตือน</DialogTitle>
        <DialogDescription>ตั้งค่าการแจ้งเตือนและเสียง — จำในเครื่องนี้</DialogDescription>
        <div className="mt-4">
          <NotificationSettingsControl />
        </div>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => setNotifSettingsOpen(false)}>
            ปิด
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}
