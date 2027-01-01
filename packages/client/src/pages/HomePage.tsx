import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { AccountLiveRoom, FriendLiveRoom, GameMeta } from 'shared';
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
import {
  Button,
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  Icon,
  Input,
} from '../components/ui';
import { BrowseRow, GameTile, SiteNav } from '../components/site';
import { PlayerAvatar } from '../components/player-avatar';
import { catalogCoverImgOnError, getCatalogThumb, getGameCoverById } from '../gameCatalogDisplay';
import { PlayerProfileModal } from '../components/PlayerProfileModal';
import { usePlayerRoomFlow } from '../hooks/usePlayerRoomFlow';
import { AuthNavControls } from '../components/AuthNavControls';
import { useAuth } from '../auth/useAuth';
import { cn } from '../utils/cn';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { useRevealOnScroll } from '../hooks/useRevealOnScroll';
import { mergeHomeRoomSessions } from '../utils/savedRooms';
import { NotificationSettingsControl, useNotificationSettings } from '../notifications';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';
const FRIEND_ROOMS_REFRESH_MS = 20_000;
/** Seats stored this recently are never pruned: their create / join may still be in flight. */
const SAVED_ROOM_PRUNE_GRACE_MS = 30_000;
/** Matches the server's per-call cap for `check-room-sessions`. */
const SAVED_ROOM_PRUNE_BATCH = 100;
/** How long each featured game stays on the billboard before it advances. */
const BILLBOARD_DWELL_MS = 9_000;

/** A few random games that have cover art, for the billboard. */
function pickFeatured(games: GameMeta[], count: number): GameMeta[] {
  const pool = games.filter((g) => getCatalogThumb(g));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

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
  const { connected: socketConnected, listMyRooms, listFriendRooms, socket: typedSocket } = socket;
  const [savedRooms, setSavedRooms] = useState(() => listStoredRoomSessions());
  const [accountRooms, setAccountRooms] = useState<AccountLiveRoom[]>([]);
  const [accountRoomsError, setAccountRoomsError] = useState<string | null>(null);
  const [friendRooms, setFriendRooms] = useState<FriendLiveRoom[]>([]);
  const [notifSettingsOpen, setNotifSettingsOpen] = useState(false);
  const { settings: notifSettings } = useNotificationSettings();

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
  const profileLabel = playerName.trim() || 'ตั้งโปรไฟล์ของคุณ';

  const refreshSavedRooms = useCallback(() => {
    setSavedRooms(listStoredRoomSessions());
  }, []);

  // Rooms live in server memory, so a remembered seat can outlive its room (server
  // restart, room evicted, reconnect window passed). Ask the server which seats are
  // still there and forget the rest, so this strip does not fill with dead tables.
  const pruneSavedRooms = useCallback(() => {
    if (!socketConnected) return;
    const now = Date.now();
    const sessions = listStoredRoomSessions()
      // A seat stored moments ago may still be on its way to the server (create / join).
      .filter((session) => now - session.lastSeenAt > SAVED_ROOM_PRUNE_GRACE_MS)
      .flatMap(({ code }) => {
        const playerToken = getStoredPlayerToken(code);
        return playerToken ? [{ code, playerToken }] : [];
      })
      .slice(0, SAVED_ROOM_PRUNE_BATCH);
    if (sessions.length === 0) return;
    typedSocket.emit('check-room-sessions', { sessions }, (res) => {
      if (!res.success || !res.live) return;
      const live = new Set(res.live);
      let removed = false;
      for (const { code, playerToken } of sessions) {
        if (live.has(code) || getStoredPlayerToken(code) !== playerToken) continue;
        clearStoredRoomSession(code);
        removed = true;
      }
      if (removed) refreshSavedRooms();
    });
  }, [refreshSavedRooms, socketConnected, typedSocket]);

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

  const refreshFriendRooms = useCallback(() => {
    if (!user || !socketConnected) {
      setFriendRooms([]);
      return;
    }
    void listFriendRooms().then(setFriendRooms);
  }, [listFriendRooms, socketConnected, user]);

  // Friends open and close lobbies while this page is up, so keep the row fresh.
  useEffect(() => {
    if (!user || !socketConnected) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') refreshFriendRooms();
    }, FRIEND_ROOMS_REFRESH_MS);
    return () => window.clearInterval(id);
  }, [refreshFriendRooms, socketConnected, user]);

  useEffect(() => {
    fetch(`${SERVER_URL}/api/games`)
      .then((r) => r.json())
      .then(setGames)
      .catch(console.error);
  }, []);

  useEffect(() => {
    const refresh = () => {
      refreshSavedRooms();
      pruneSavedRooms();
      refreshAccountRooms();
      refreshFriendRooms();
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
  }, [pruneSavedRooms, refreshAccountRooms, refreshFriendRooms, refreshSavedRooms]);

  const featured = useMemo(() => pickFeatured(games, 5), [games]);
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const hero = featured[Math.min(featuredIndex, Math.max(featured.length - 1, 0))];
  const [billboardPaused, setBillboardPaused] = useState(false);
  const reducedMotion = usePrefersReducedMotion();
  const autoAdvance = featured.length > 1 && !billboardPaused && !reducedMotion && !loading;

  useEffect(() => {
    if (!autoAdvance) return;
    const id = window.setTimeout(
      () => setFeaturedIndex((i) => (i + 1) % featured.length),
      BILLBOARD_DWELL_MS,
    );
    return () => window.clearTimeout(id);
  }, [autoAdvance, featured.length, featuredIndex]);

  const rowsRef = useRef<HTMLDivElement>(null);
  useRevealOnScroll(rowsRef, [games.length, homeRooms.length, friendRooms.length]);
  const heroCover = hero ? getCatalogThumb(hero) : '';

  const popular = useMemo(
    () =>
      games
        .filter((g) => (g.playCount ?? 0) > 0)
        .sort((a, b) => (b.playCount ?? 0) - (a.playCount ?? 0))
        .slice(0, 12),
    [games],
  );
  const duo = useMemo(() => games.filter((g) => g.minPlayers <= 2), [games]);
  const crowd = useMemo(() => games.filter((g) => g.maxPlayers >= 6), [games]);

  const createRoom = (game: GameMeta) =>
    handleAction({ type: 'create', gameId: game.id, playerToken: createPlayerToken() });
  const canJoin = joinCode.length === 6 || isAdminJoinCode(joinCode);
  const joinRoom = () => {
    const code = normalizeRoomCode(joinCode);
    const token = getStoredPlayerToken(code) ?? createPlayerToken();
    handleAction({ type: 'join', code, playerToken: token });
  };

  return (
    <div className="page app-night-page stream-page">
      <SiteNav
        variant="overlay"
        actions={
          <>
            <button
              type="button"
              className="site-nav-icon"
              onClick={() => setNotifSettingsOpen(true)}
              aria-label="ตั้งค่าการแจ้งเตือน"
              title="ตั้งค่าการแจ้งเตือน"
            >
              <Icon name={notifSettings.enabled ? 'bell' : 'bellOff'} size={18} />
            </button>
            <AuthNavControls />
            {user ? null : (
              <button
                type="button"
                className="site-nav-profile"
                onClick={openProfileEditor}
                aria-label="แก้ไขชื่อและ avatar"
                title={profileLabel}
              >
                <PlayerAvatar
                  playerId={profileUserId ?? 'home-profile'}
                  name={playerName.trim() || 'คุณ'}
                  avatar={playerAvatar}
                  avatarUrl={playerAvatarUrl}
                  avatarDisplay={playerAvatarDisplay}
                  size={36}
                  decorative
                />
              </button>
            )}
          </>
        }
      />

      <main>
        <section
          className="billboard"
          aria-labelledby="home-heading"
          onPointerEnter={() => setBillboardPaused(true)}
          onPointerLeave={() => setBillboardPaused(false)}
          onFocus={() => setBillboardPaused(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setBillboardPaused(false);
          }}
        >
          {heroCover ? (
            <img
              key={hero.id}
              className="billboard-art"
              src={heroCover}
              alt=""
              fetchPriority="high"
              draggable={false}
              onError={(e) => catalogCoverImgOnError(hero.id, e)}
            />
          ) : null}
          <div className="billboard-shade" aria-hidden />
          <div className="billboard-copy" key={`copy-${hero?.id ?? 'empty'}`}>
            <p className="billboard-kicker">เกมแนะนำคืนนี้</p>
            <h1 id="home-heading">{hero ? hero.name : 'คืนนี้เล่นเกมอะไรดี?'}</h1>
            <p className="billboard-lede">
              {hero
                ? hero.description
                : 'เลือกเกมแล้วสร้างห้องได้เลย จากนั้นส่งรหัสให้เพื่อนเข้ามาร่วมโต๊ะ'}
            </p>
            {hero ? (
              <p className="billboard-meta">
                <span>
                  {hero.minPlayers === hero.maxPlayers
                    ? `${hero.minPlayers} คน`
                    : `${hero.minPlayers}–${hero.maxPlayers} คน`}
                </span>
                {(hero.playCount ?? 0) > 0 ? <span>เล่นไปแล้ว {hero.playCount} ครั้ง</span> : null}
              </p>
            ) : null}
            <div className="billboard-cta">
              <Button
                size="lg"
                disabled={!hero || loading}
                onClick={() => hero && createRoom(hero)}
              >
                <Icon name="play" size={18} />
                สร้างห้อง
              </Button>
              {hero ? (
                <Link to={`/games/${hero.id}/leaderboard`} className="btn btn-lg btn-veil">
                  <Icon name="trophy" size={18} />
                  ดูอันดับ
                </Link>
              ) : null}
            </div>
            {featured.length > 1 ? (
              <div className="billboard-picks" role="tablist" aria-label="เลือกเกมแนะนำ">
                {featured.map((game, i) => (
                  <button
                    key={game.id}
                    type="button"
                    role="tab"
                    aria-selected={i === featuredIndex}
                    aria-label={`แสดง ${game.name}`}
                    className={cn(
                      'billboard-pick',
                      i === featuredIndex && 'is-active',
                      i === featuredIndex && autoAdvance && 'is-running',
                    )}
                    onClick={() => setFeaturedIndex(i)}
                  />
                ))}
              </div>
            ) : null}
          </div>

          <form
            className="billboard-join"
            role="search"
            aria-label="เข้าร่วมห้องด้วยรหัส"
            onSubmit={(e) => {
              e.preventDefault();
              if (canJoin && !loading) joinRoom();
            }}
          >
            <label htmlFor="home-room-code">มีรหัสห้องแล้ว?</label>
            <Input
              id="home-room-code"
              className="input-code"
              type="text"
              placeholder="ABC123"
              maxLength={adminJoinInputMaxLength}
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              aria-label="รหัสห้อง 6 ตัวอักษร หรือรหัสแอดมินจาก VITE_ADMIN_SECRET"
              autoComplete="off"
            />
            <Button
              type="submit"
              className="btn-accent"
              disabled={loading || !canJoin}
              aria-busy={loading}
            >
              {loading ? 'กำลังเข้า…' : 'เข้าห้อง'}
            </Button>
          </form>
        </section>

        <div className="browse-rows" ref={rowsRef}>
          {accountRoomsError && user && (
            <section className="browse-notice" aria-live="polite">
              <p>{accountRoomsError}</p>
              <Button type="button" variant="secondary" size="sm" onClick={refreshAccountRooms}>
                ลองใหม่
              </Button>
            </section>
          )}

          {homeRooms.length > 0 && (
            <BrowseRow
              id="saved-rooms-heading"
              title="กลับไปที่โต๊ะเดิม"
              hint={
                user
                  ? 'รวมห้องที่กำลังเล่นจากบัญชีนี้บนเครื่องอื่น'
                  : 'กลับเข้าห้องด้วยชื่อเดิมจากเครื่องนี้'
              }
              action={
                hasLocalSavedRooms ? (
                  <button
                    type="button"
                    className="browse-row-link"
                    onClick={() => {
                      clearAllStoredRoomSessions();
                      refreshSavedRooms();
                    }}
                    title="ลบ token และชื่อที่เก็บไว้ทุกห้องในเบราว์เซอร์นี้"
                  >
                    <Icon name="trash" size={16} />
                    ตัดการจำทั้งหมด
                  </button>
                ) : null
              }
            >
              {homeRooms.map((session) => {
                const liveLabel =
                  session.liveStatus === 'playing' || session.liveStatus === 'finished'
                    ? 'กำลังเล่น'
                    : session.liveStatus === 'waiting'
                      ? 'ในล็อบบี้'
                      : null;
                return (
                  <article key={session.code} className="room-tile">
                    <div className="room-tile-head">
                      <span className="room-tile-code">{session.code}</span>
                      {liveLabel ? <span className="room-tile-live">{liveLabel}</span> : null}
                    </div>
                    <p className="room-tile-name">เล่นในชื่อ {session.displayName}</p>
                    <div className="room-tile-actions">
                      <Button size="sm" onClick={() => navigate(`/room/${session.code}`)}>
                        <Icon name="door" size={16} />
                        เข้าต่อ
                      </Button>
                      {session.storedLocally && !session.liveStatus ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            clearStoredRoomSession(session.code);
                            refreshSavedRooms();
                          }}
                          aria-label={`ตัดการจำห้อง ${session.code} ออกจากเครื่องนี้`}
                          title="ลบ token ของห้องนี้ — จะไม่กลับเข้าอัตโนมัติในชื่อเดิม"
                        >
                          <Icon name="unplug" size={16} />
                          ตัดการจำ
                        </Button>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </BrowseRow>
          )}

          {friendRooms.length > 0 && (
            <BrowseRow
              id="friend-rooms-heading"
              title="ห้องที่เพื่อนเปิดอยู่"
              hint="กดเพื่อเข้าร่วมได้เลย"
            >
              {friendRooms.map((room) => {
                const cover = getGameCoverById(room.gameId);
                return (
                  <button
                    key={room.code}
                    type="button"
                    className="friend-room"
                    disabled={loading}
                    onClick={() =>
                      handleAction({
                        type: 'join',
                        code: room.code,
                        playerToken: getStoredPlayerToken(room.code) ?? createPlayerToken(),
                      })
                    }
                    aria-label={`เข้าห้อง ${room.gameName} ของ ${room.friendNames.join(', ')}`}
                  >
                    {cover ? (
                      <img
                        src={cover}
                        alt=""
                        loading="lazy"
                        draggable={false}
                        onError={(e) => catalogCoverImgOnError(room.gameId, e)}
                      />
                    ) : null}
                    <span className="friend-room-live">{room.code}</span>
                    <span className="friend-room-info">
                      <strong>ห้องของ {room.friendNames.join(', ')}</strong>
                      <span>
                        {room.gameName} · {room.playerCount}/{room.maxPlayers} คน
                      </span>
                    </span>
                  </button>
                );
              })}
            </BrowseRow>
          )}

          {games.length === 0 ? <p className="browse-loading">กำลังโหลดรายการเกม…</p> : null}

          {[
            { id: 'row-popular', title: 'เล่นกันบ่อย', list: popular },
            { id: 'row-duo', title: 'เล่นได้ตั้งแต่ 2 คน', list: duo },
            { id: 'row-crowd', title: 'วงใหญ่ 6 คนขึ้นไป', list: crowd },
            { id: 'row-all', title: 'ทุกเกมบนชั้น', list: games },
          ]
            .filter((row) => row.list.length > 0)
            .map((row) => (
              <BrowseRow
                key={row.id}
                id={row.id}
                title={row.title}
                action={
                  row.id === 'row-all' ? (
                    <Link to="/games" className="browse-row-link">
                      ดูทั้งหมด {games.length} เกม
                      <Icon name="arrowRight" size={16} />
                    </Link>
                  ) : null
                }
              >
                {row.list.map((game) => (
                  <GameTile key={game.id} game={game} onPick={createRoom} disabled={loading} />
                ))}
              </BrowseRow>
            ))}
        </div>
      </main>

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
