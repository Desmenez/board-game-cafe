/* Hallmark · macrostructure: Workbench (split identity / friends)
 * tone: warm social · theme: Midnight (design.md) · enrichment: none
 * nav: route-local back + utility History · footer: none
 */
import { SiteNav } from '../components/site';
import { useCallback, useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  DEFAULT_NAMEPLATE_ID,
  NO_CHIP_ID,
  NO_ICON_ID,
  NO_TITLE_ID,
  effectiveUnlockedAchievementIds,
  getProfileDisplayNameValidationError,
  normalizeFriendCode,
  normalizeChipId,
  normalizeIconId,
  normalizeNameplateId,
  normalizePlayerAvatar,
  normalizePlayerAvatarDisplay,
  normalizeTitleId,
  type AchievementStats,
  type PlayerAvatarConfig,
  type PlayerAvatarDisplay,
} from 'shared';
import { Check, Copy, History, Pencil, UserPlus } from 'lucide-react';
import {
  Button,
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  Input,
} from '../components/ui';
import { AvatarEditor } from '../components/player-avatar/AvatarEditor';
import { CosmeticSeat, PlayerAvatar } from '../components/player-avatar';
import { CosmeticsPicker } from '../components/profile/CosmeticsPicker';
import { CosmeticsLobbyPreview } from '../components/profile/CosmeticsLobbyPreview';
import {
  PlayerPublicProfileDialog,
  type PlayerPublicProfileIdentity,
  type ProfileAnchorRect,
} from '../components/profile/PlayerPublicProfileDialog';
import { useAuth } from '../auth/useAuth';
import {
  fetchOwnAchievementStats,
  fetchOwnAchievementUnlocks,
  updateOwnProfile,
} from '../auth/profileApi';
import {
  listMyFriendships,
  lookupProfileByFriendCode,
  removeFriendship,
  respondFriendRequest,
  sendFriendRequest,
  type FriendListItem,
} from '../auth/friendsApi';
import {
  listIncomingInvites,
  respondGameInvite,
  type IncomingInviteItem,
} from '../auth/invitesApi';
import { acceptGameInviteAndJoin } from '../auth/acceptGameInvite';
import { writeGlobalPlayerNameToStorage } from '../utils/playerDisplayName';
import { writeGlobalPlayerAvatarToStorage } from '../utils/playerAvatar';
import { cn } from '../utils/cn';
import type { SocketState } from '../types';
import { useResponsiveSize } from '../hooks/useResponsiveSize';

type Props = {
  socket: SocketState;
};

/** Friends shown before "show all"; enough for two or three rows of cards. */
const FRIENDS_PREVIEW = 12;

export function ProfilePage({ socket }: Props) {
  const actionButtonSize = useResponsiveSize({ base: 'sm', md: 'md' });
  const navigate = useNavigate();
  const location = useLocation();
  const { leaveRoom, room: socketRoom, updatePlayerAvatar } = socket;
  const { configured, loading, user, profile, refreshProfile, signOut } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [avatar, setAvatar] = useState<PlayerAvatarConfig | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarDisplay, setAvatarDisplay] = useState<PlayerAvatarDisplay>('character');
  const [equippedNameplateId, setEquippedNameplateId] = useState(DEFAULT_NAMEPLATE_ID);
  const [equippedTitleId, setEquippedTitleId] = useState(NO_TITLE_ID);
  const [equippedIconId, setEquippedIconId] = useState(NO_ICON_ID);
  const [equippedChipId, setEquippedChipId] = useState(NO_CHIP_ID);
  const [unlockedAchievements, setUnlockedAchievements] = useState<Set<string>>(new Set());
  const [matchStats, setMatchStats] = useState<AchievementStats>({
    wins: 0,
    matchesPlayed: 0,
    winsByGame: {},
    matchesByGame: {},
  });
  const [showOnLeaderboard, setShowOnLeaderboard] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [friendQuery, setFriendQuery] = useState('');
  const [showAllFriends, setShowAllFriends] = useState(false);
  const [cosmeticsOpen, setCosmeticsOpen] = useState(false);
  const [draftTitleId, setDraftTitleId] = useState(NO_TITLE_ID);
  const [draftIconId, setDraftIconId] = useState(NO_ICON_ID);
  const [draftChipId, setDraftChipId] = useState(NO_CHIP_ID);
  const [draftNameplateId, setDraftNameplateId] = useState(DEFAULT_NAMEPLATE_ID);
  const [viewingFriend, setViewingFriend] = useState<FriendListItem | null>(null);
  const [viewingAnchor, setViewingAnchor] = useState<ProfileAnchorRect | null>(null);

  const [friendItems, setFriendItems] = useState<FriendListItem[]>([]);
  const [invites, setInvites] = useState<IncomingInviteItem[]>([]);
  const [fetchingFriends, setFetchingFriends] = useState(false);
  const [friendCodeInput, setFriendCodeInput] = useState('');
  const [sendingFriend, setSendingFriend] = useState(false);
  const [friendFormError, setFriendFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.display_name);
    setAvatar(normalizePlayerAvatar(profile.avatar_config, profile.id));
    setAvatarUrl(profile.avatar_url ?? null);
    setAvatarDisplay(normalizePlayerAvatarDisplay(profile.avatar_display));
    setEquippedNameplateId(normalizeNameplateId(profile.equipped_nameplate_id));
    setEquippedTitleId(normalizeTitleId(profile.equipped_title_id));
    setEquippedIconId(normalizeIconId(profile.equipped_icon_id));
    setEquippedChipId(normalizeChipId(profile.equipped_chip_id));
    setShowOnLeaderboard(profile.show_on_leaderboard);
  }, [profile]);

  useEffect(() => {
    if (!user) {
      setUnlockedAchievements(new Set());
      setMatchStats({ wins: 0, matchesPlayed: 0, winsByGame: {}, matchesByGame: {} });
      return;
    }
    let cancelled = false;
    void Promise.all([fetchOwnAchievementUnlocks(user.id), fetchOwnAchievementStats(user.id)]).then(
      ([ids, stats]) => {
        if (cancelled) return;
        setUnlockedAchievements(ids);
        setMatchStats(stats);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [user, profile?.updated_at]);

  const reloadFriends = useCallback(async () => {
    if (!user) return;
    setFetchingFriends(true);
    try {
      const [friends, incoming] = await Promise.all([
        listMyFriendships(user.id),
        listIncomingInvites(user.id),
      ]);
      setFriendItems(friends);
      setInvites(incoming);
      for (const inv of incoming) {
        if (inv.expired) {
          void respondGameInvite(inv.invite.id, 'expired');
        }
      }
    } finally {
      setFetchingFriends(false);
    }
  }, [user]);

  useEffect(() => {
    void reloadFriends();
  }, [reloadFriends]);

  useEffect(() => {
    if (!user) return;
    const id = window.setInterval(() => void reloadFriends(), 30_000);
    return () => window.clearInterval(id);
  }, [user, reloadFriends]);

  useEffect(() => {
    if (loading || location.hash !== '#friends') return;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById('friends')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [loading, location.hash, friendItems.length, invites.length]);

  if (!configured) {
    return <Navigate to="/" replace />;
  }

  if (loading) {
    return (
      <div className="page app-night-page">
        <p className="p-8 text-ink-2">กำลังโหลด…</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  const friendCode = profile?.handle ?? '';
  const pendingIn = friendItems.filter((i) => i.status === 'pending' && i.incoming);
  const pendingOut = friendItems.filter((i) => i.status === 'pending' && !i.incoming);
  const accepted = friendItems
    .filter((i) => i.status === 'accepted')
    .sort((a, b) => a.other.display_name.localeCompare(b.other.display_name, 'th'));
  const friendNeedle = friendQuery.trim().toLowerCase();
  const matchedFriends = friendNeedle
    ? accepted.filter(
        (i) =>
          i.other.display_name.toLowerCase().includes(friendNeedle) ||
          i.other.handle.toLowerCase().includes(friendNeedle),
      )
    : accepted;
  // A long list stays short until asked for; searching always shows every match.
  const friendsCollapsed = !friendNeedle && !showAllFriends && accepted.length > FRIENDS_PREVIEW;
  const shownFriends = friendsCollapsed ? matchedFriends.slice(0, FRIENDS_PREVIEW) : matchedFriends;
  const activeInvites = invites.filter((i) => !i.expired);

  const copyFriendCode = () => {
    if (!friendCode) return;
    void navigator.clipboard.writeText(friendCode).then(
      () => {
        setCopiedCode(true);
        toast.success('คัดลอกรหัสเพื่อนแล้ว');
        window.setTimeout(() => setCopiedCode(false), 1600);
      },
      () => toast.error('คัดลอกไม่สำเร็จ'),
    );
  };

  return (
    <div className="page app-night-page stream-page">
      <SiteNav />
      <header className="profile-hero">
        <div className="profile-hero-id">
          {avatar ? (
            <PlayerAvatar
              playerId={user.id}
              name={displayName}
              avatar={avatar}
              avatarUrl={avatarUrl}
              avatarDisplay={avatarDisplay}
              size={112}
              decorative
              className="profile-hero-avatar"
            />
          ) : null}
          <div className="min-w-0">
            <p className="billboard-kicker">โปรไฟล์ของคุณ</p>
            <h1>{displayName.trim() || 'โปรไฟล์'}</h1>
            <p className="billboard-meta">
              <span>เล่น {matchStats.matchesPlayed} เกม</span>
              <span>ชนะ {matchStats.wins}</span>
              <span>เพื่อน {accepted.length} คน</span>
            </p>
            {user.email ? <p className="profile-hero-account">Google · {user.email}</p> : null}
            <div className="billboard-cta">
              <button type="button" className="btn btn-veil" onClick={() => navigate('/history')}>
                <History size={17} aria-hidden />
                ประวัติการเล่น
              </button>
            </div>
          </div>
        </div>
        {friendCode ? (
          <div className="billboard-join">
            <span className="billboard-join-label">รหัสเพื่อน</span>
            <button
              type="button"
              className="btn btn-accent room-code-btn"
              onClick={copyFriendCode}
              title="คลิกเพื่อคัดลอกรหัสเพื่อน"
              aria-label={`คัดลอกรหัสเพื่อน ${friendCode}`}
            >
              <span>{friendCode}</span>
              {copiedCode ? (
                <Check size={17} strokeWidth={2.25} aria-hidden />
              ) : (
                <Copy size={17} strokeWidth={2.25} aria-hidden />
              )}
            </button>
          </div>
        ) : null}
      </header>

      <div className="site-body">
        <div className="grid min-w-0 grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,38rem)_minmax(0,1fr)] lg:gap-10">
          <main className="grid min-w-0 gap-6">
            <section
              className="min-w-0 rounded-card bg-paper-2 p-4 sm:p-6"
              aria-labelledby="profile-identity-heading"
            >
              <div className="mb-6">
                <h2
                  className="m-0 font-display text-lg font-bold text-ink"
                  id="profile-identity-heading"
                >
                  ชื่อและหน้าตัวละคร
                </h2>
              </div>

              <form
                className="flex flex-col gap-6"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!avatar || !user) return;
                  const nameErr = getProfileDisplayNameValidationError(displayName);
                  if (nameErr) {
                    setFormError(nameErr);
                    return;
                  }
                  setFormError(null);
                  setSaving(true);
                  void updateOwnProfile(
                    user.id,
                    {
                      display_name: displayName.trim(),
                      avatar_config: avatar,
                      avatar_url: avatarUrl,
                      avatar_display: avatarDisplay,
                      show_on_leaderboard: showOnLeaderboard,
                      equipped_nameplate_id: equippedNameplateId,
                      equipped_title_id: equippedTitleId,
                      equipped_icon_id: equippedIconId,
                      equipped_chip_id: equippedChipId,
                    },
                    {
                      unlockedAchievementIds: effectiveUnlockedAchievementIds(
                        unlockedAchievements,
                        matchStats,
                      ),
                    },
                  )
                    .then(async (result) => {
                      if (!result.ok) {
                        setFormError(result.error);
                        return;
                      }
                      writeGlobalPlayerNameToStorage(result.profile.display_name);
                      writeGlobalPlayerAvatarToStorage(
                        normalizePlayerAvatar(result.profile.avatar_config, result.profile.id),
                      );
                      setAvatarUrl(result.profile.avatar_url ?? null);
                      setAvatarDisplay(normalizePlayerAvatarDisplay(result.profile.avatar_display));
                      setEquippedNameplateId(
                        normalizeNameplateId(result.profile.equipped_nameplate_id),
                      );
                      setEquippedTitleId(normalizeTitleId(result.profile.equipped_title_id));
                      setEquippedIconId(normalizeIconId(result.profile.equipped_icon_id));
                      setEquippedChipId(normalizeChipId(result.profile.equipped_chip_id));
                      await refreshProfile();
                      const mySeat = socketRoom?.players.find((p) => p.userId === user.id);
                      if (mySeat && socketRoom?.status === 'waiting') {
                        void updatePlayerAvatar(
                          normalizePlayerAvatar(result.profile.avatar_config, result.profile.id),
                          result.profile.avatar_url ?? null,
                          normalizePlayerAvatarDisplay(result.profile.avatar_display),
                          normalizeNameplateId(result.profile.equipped_nameplate_id),
                          normalizeTitleId(result.profile.equipped_title_id),
                          normalizeIconId(result.profile.equipped_icon_id),
                          normalizeChipId(result.profile.equipped_chip_id),
                        );
                      }
                      toast.success('บันทึกโปรไฟล์แล้ว');
                    })
                    .finally(() => setSaving(false));
                }}
              >
                <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
                  <label className="flex min-w-0 flex-1 basis-56 flex-col gap-2">
                    <span className="text-sm font-bold text-ink">ชื่อที่แสดงในเกม</span>
                    <Input
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      maxLength={48}
                      required
                      autoComplete="nickname"
                    />
                  </label>

                  <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink">
                    <input
                      type="checkbox"
                      className="size-4 accent-[var(--color-pear)]"
                      checked={showOnLeaderboard}
                      onChange={(e) => setShowOnLeaderboard(e.target.checked)}
                    />
                    แสดงบน leaderboard
                  </label>
                </div>

                {avatar ? (
                  <div>
                    <p className="mb-3 text-sm font-bold text-ink">Avatar</p>
                    <AvatarEditor
                      value={avatar}
                      onChange={setAvatar}
                      photoUpload={
                        user
                          ? {
                              userId: user.id,
                              avatarUrl,
                              avatarDisplay,
                              onAvatarUrlChange: setAvatarUrl,
                              onAvatarDisplayChange: setAvatarDisplay,
                            }
                          : null
                      }
                    />
                  </div>
                ) : null}

                <div>
                  <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="mb-1 text-sm font-bold text-ink">ของตกแต่งโปรไฟล์</p>
                      <p className="m-0 text-sm leading-6 text-ink-2">
                        ฉายา ไอคอน ชิปชื่อ และพื้นหลังกล่องชื่อ — ปลดล็อกจากการชนะแมตช์
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size={actionButtonSize}
                      className="shrink-0 gap-2"
                      onClick={() => {
                        setDraftTitleId(equippedTitleId);
                        setDraftIconId(equippedIconId);
                        setDraftChipId(equippedChipId);
                        setDraftNameplateId(equippedNameplateId);
                        setCosmeticsOpen(true);
                      }}
                    >
                      <Pencil size={16} aria-hidden />
                      แก้ไขของตกแต่ง
                    </Button>
                  </div>
                  <CosmeticsLobbyPreview
                    playerId={user?.id ?? 'preview'}
                    name={displayName}
                    avatar={avatar}
                    avatarUrl={avatarUrl}
                    avatarDisplay={avatarDisplay}
                    nameplateId={equippedNameplateId}
                    titleId={equippedTitleId}
                    iconId={equippedIconId}
                    chipId={equippedChipId}
                  />
                </div>

                {formError ? <p className="m-0 text-sm text-error">{formError}</p> : null}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <Button type="submit" size={actionButtonSize} disabled={saving}>
                    {saving ? 'กำลังบันทึก…' : 'บันทึก'}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size={actionButtonSize}
                    onClick={() => {
                      void signOut().then(() => toast.success('ออกจากระบบแล้ว'));
                    }}
                  >
                    ออกจากระบบ
                  </Button>
                </div>
              </form>
            </section>
          </main>

          <aside className="grid min-w-0 scroll-mt-24 gap-8" id="friends">
            <section
              className="min-w-0 rounded-card bg-paper-2 p-4"
              aria-labelledby="profile-add-friend-heading"
            >
              <h2 className="sr-only" id="profile-add-friend-heading">
                เพิ่มเพื่อน
              </h2>

              <form
                className="flex flex-wrap items-center gap-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!user || sendingFriend) return;
                  setFriendFormError(null);
                  setSendingFriend(true);
                  void lookupProfileByFriendCode(friendCodeInput)
                    .then(async (found) => {
                      if (!found.ok) {
                        setFriendFormError(found.error);
                        return;
                      }
                      if (found.profile.id === user.id) {
                        setFriendFormError('เพิ่มตัวเองเป็นเพื่อนไม่ได้');
                        return;
                      }
                      const sent = await sendFriendRequest(user.id, found.profile.id);
                      if (!sent.ok) {
                        setFriendFormError(sent.error);
                        return;
                      }
                      setFriendCodeInput('');
                      toast.success(`ส่งคำขอถึง ${found.profile.display_name} แล้ว`);
                      await reloadFriends();
                    })
                    .finally(() => setSendingFriend(false));
                }}
              >
                <label htmlFor="profile-friend-code" className="text-sm font-bold text-ink">
                  เพิ่มเพื่อนด้วยรหัส
                </label>
                <Input
                  id="profile-friend-code"
                  value={friendCodeInput}
                  onChange={(e) =>
                    setFriendCodeInput(normalizeFriendCode(e.target.value).slice(0, 6))
                  }
                  maxLength={6}
                  placeholder="เช่น K7H2MP"
                  aria-label="รหัสเพื่อน"
                  className="min-w-0 flex-1 basis-40 font-label tracking-[0.14em] uppercase"
                  autoComplete="off"
                  spellCheck={false}
                />
                <Button
                  type="submit"
                  size={actionButtonSize}
                  disabled={sendingFriend || friendCodeInput.length < 6}
                >
                  <UserPlus size={17} aria-hidden />
                  {sendingFriend ? 'กำลังส่ง…' : 'ส่งคำขอ'}
                </Button>
              </form>
              {friendFormError ? (
                <p className="mt-3 mb-0 text-sm text-error">{friendFormError}</p>
              ) : null}
            </section>

            {activeInvites.length > 0 ? (
              <section className="min-w-0" aria-labelledby="profile-invites-heading">
                <h2
                  className="mt-0 mb-4 font-display text-lg font-bold text-ink"
                  id="profile-invites-heading"
                >
                  คำเชิญเข้าห้อง
                </h2>
                <ul className="m-0 flex list-none flex-col gap-3 p-0">
                  {activeInvites.map((item) => (
                    <li
                      key={item.invite.id}
                      className="rounded-input border border-rule bg-paper-3 px-3 py-3"
                    >
                      <p className="m-0 text-sm leading-6 text-ink">
                        <strong>{item.from.display_name}</strong>
                        <span className="text-ink-2">
                          {' '}
                          ชวนเล่น {item.invite.game_id} · ห้อง {item.invite.room_code}
                        </span>
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            void (async () => {
                              const res = await acceptGameInviteAndJoin({
                                inviteId: item.invite.id,
                                roomCode: item.invite.room_code,
                                currentRoomCode: socketRoom?.code,
                                leaveRoom,
                                navigate,
                              });
                              if (!res.ok) {
                                toast.error(res.error);
                                return;
                              }
                              toast.success('รับคำเชิญแล้ว — กำลังไปที่ห้อง');
                            })();
                          }}
                        >
                          เข้าห้อง
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            void respondGameInvite(item.invite.id, 'declined').then(async (res) => {
                              if (!res.ok) toast.error(res.error);
                              else {
                                toast.success('ปฏิเสธคำเชิญแล้ว');
                                await reloadFriends();
                              }
                            });
                          }}
                        >
                          ปฏิเสธ
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {pendingIn.length > 0 ? (
              <section className="min-w-0" aria-labelledby="profile-pending-in-heading">
                <h2
                  className="mt-0 mb-4 font-display text-lg font-bold text-ink"
                  id="profile-pending-in-heading"
                >
                  คำขอที่ได้รับ
                </h2>
                <FriendRows
                  items={pendingIn}
                  onView={(item, anchor) => {
                    setViewingFriend(item);
                    setViewingAnchor(anchor);
                  }}
                  onAccept={(id) => {
                    void respondFriendRequest(id, 'accepted').then(async (res) => {
                      if (!res.ok) toast.error(res.error);
                      else {
                        toast.success('เป็นเพื่อนกันแล้ว');
                        await reloadFriends();
                      }
                    });
                  }}
                  onDecline={(id) => {
                    void respondFriendRequest(id, 'declined').then(async (res) => {
                      if (!res.ok) toast.error(res.error);
                      else await reloadFriends();
                    });
                  }}
                />
              </section>
            ) : null}

            {pendingOut.length > 0 ? (
              <section className="min-w-0" aria-labelledby="profile-pending-out-heading">
                <h2
                  className="mt-0 mb-4 font-display text-lg font-bold text-ink"
                  id="profile-pending-out-heading"
                >
                  คำขอที่ส่งไป
                </h2>
                <FriendRows
                  items={pendingOut}
                  onView={(item, anchor) => {
                    setViewingFriend(item);
                    setViewingAnchor(anchor);
                  }}
                  onCancel={(id) => {
                    void removeFriendship(id).then(async (res) => {
                      if (!res.ok) toast.error(res.error);
                      else await reloadFriends();
                    });
                  }}
                />
              </section>
            ) : null}

            <section className="min-w-0" aria-labelledby="profile-friends-list-heading">
              <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
                <h2
                  className="m-0 font-display text-lg font-bold text-ink"
                  id="profile-friends-list-heading"
                >
                  เพื่อนของคุณ
                </h2>
                {fetchingFriends ? (
                  <span className="font-label text-xs text-ink-2">กำลังโหลด…</span>
                ) : (
                  <span className="font-label text-xs text-ink-2">{accepted.length} คน</span>
                )}
                {accepted.length > FRIENDS_PREVIEW ? (
                  <Input
                    type="search"
                    value={friendQuery}
                    onChange={(e) => setFriendQuery(e.target.value)}
                    placeholder="ค้นหาชื่อหรือรหัสเพื่อน"
                    aria-label="ค้นหาเพื่อน"
                    className="ml-auto w-full sm:w-64"
                  />
                ) : null}
              </div>
              {!fetchingFriends && accepted.length === 0 ? (
                <p className="m-0 text-sm leading-6 text-ink-2">
                  ยังไม่มีเพื่อน — ใส่รหัสด้านบนเพื่อส่งคำขอ
                </p>
              ) : (
                <FriendRows
                  items={shownFriends}
                  onView={(item, anchor) => {
                    setViewingFriend(item);
                    setViewingAnchor(anchor);
                  }}
                  onRemove={(id) => {
                    void removeFriendship(id).then(async (res) => {
                      if (!res.ok) toast.error(res.error);
                      else {
                        toast.success('เลิกเป็นเพื่อนแล้ว');
                        await reloadFriends();
                      }
                    });
                  }}
                />
              )}
              {friendNeedle && matchedFriends.length === 0 ? (
                <p className="m-0 text-sm leading-6 text-ink-2">
                  ไม่พบเพื่อนที่ตรงกับ “{friendQuery.trim()}”
                </p>
              ) : null}
              {friendsCollapsed ||
              (showAllFriends && !friendNeedle && accepted.length > FRIENDS_PREVIEW) ? (
                <div className="mt-4 flex justify-center">
                  <Button
                    type="button"
                    variant="secondary"
                    size={actionButtonSize}
                    aria-expanded={showAllFriends}
                    onClick={() => setShowAllFriends((v) => !v)}
                  >
                    {showAllFriends ? 'แสดงน้อยลง' : `แสดงทั้งหมด ${accepted.length} คน`}
                  </Button>
                </div>
              ) : null}
            </section>
          </aside>
        </div>
      </div>

      <Dialog
        open={cosmeticsOpen}
        onOpenChange={(open) => {
          if (!open) setCosmeticsOpen(false);
        }}
        className="room-night-dialog flex max-h-[min(90dvh,44rem)] w-[min(100%,56rem)]! max-w-4xl! flex-col overflow-hidden p-4! sm:p-8!"
        overlayClassName="room-night-dialog-overlay"
        aria-labelledby="cosmetics-dialog-title"
        aria-describedby="cosmetics-dialog-desc"
      >
        <DialogTitle id="cosmetics-dialog-title" className="mb-2!">
          แก้ไขของตกแต่ง
        </DialogTitle>
        <DialogDescription id="cosmetics-dialog-desc" className="mb-4! text-ink-2">
          เลือกหมวดทางขวา แล้วเลือกของตกแต่ง — กดใช้แล้วอย่าลืมบันทึก
        </DialogDescription>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-1 pr-1">
          <CosmeticsPicker
            titleId={draftTitleId}
            iconId={draftIconId}
            chipId={draftChipId}
            nameplateId={draftNameplateId}
            onTitleChange={setDraftTitleId}
            onIconChange={setDraftIconId}
            onChipChange={setDraftChipId}
            onNameplateChange={setDraftNameplateId}
            unlockedAchievements={unlockedAchievements}
            matchStats={matchStats}
            previewName={displayName}
            previewPlayerId={user?.id ?? 'preview'}
            previewAvatar={avatar}
            previewAvatarUrl={avatarUrl}
            previewAvatarDisplay={avatarDisplay}
            previewHandle={friendCode || null}
          />
        </div>
        <DialogFooter className="mt-5! shrink-0 border-t border-rule pt-4">
          <div className="flex w-full gap-3">
            <Button
              type="button"
              variant="secondary"
              block
              size={actionButtonSize}
              onClick={() => setCosmeticsOpen(false)}
            >
              ยกเลิก
            </Button>
            <Button
              type="button"
              block
              size={actionButtonSize}
              onClick={() => {
                setEquippedTitleId(draftTitleId);
                setEquippedIconId(draftIconId);
                setEquippedChipId(draftChipId);
                setEquippedNameplateId(draftNameplateId);
                setCosmeticsOpen(false);
              }}
            >
              ใช้
            </Button>
          </div>
        </DialogFooter>
      </Dialog>

      <PlayerPublicProfileDialog
        open={viewingFriend != null}
        onOpenChange={(next) => {
          if (!next) {
            setViewingFriend(null);
            setViewingAnchor(null);
          }
        }}
        anchorRect={viewingAnchor}
        identity={
          viewingFriend
            ? ({
                playerId: viewingFriend.other.id,
                userId: viewingFriend.other.id,
                name: viewingFriend.other.display_name,
                handle: viewingFriend.other.handle,
                avatar: normalizePlayerAvatar(
                  viewingFriend.other.avatar_config,
                  viewingFriend.other.id,
                ),
                avatarUrl: viewingFriend.other.avatar_url,
                avatarDisplay: normalizePlayerAvatarDisplay(viewingFriend.other.avatar_display),
                nameplateId: viewingFriend.other.equipped_nameplate_id,
                titleId: viewingFriend.other.equipped_title_id,
                iconId: viewingFriend.other.equipped_icon_id,
                chipId: viewingFriend.other.equipped_chip_id,
              } satisfies PlayerPublicProfileIdentity)
            : null
        }
        footer={
          viewingFriend ? (
            <>
              {viewingFriend.status === 'accepted' ? (
                <Button
                  type="button"
                  variant="danger"
                  block
                  size={actionButtonSize}
                  onClick={() => {
                    const id = viewingFriend.friendshipId;
                    void removeFriendship(id).then(async (res) => {
                      if (!res.ok) toast.error(res.error);
                      else {
                        toast.success('เลิกเป็นเพื่อนแล้ว');
                        setViewingFriend(null);
                        setViewingAnchor(null);
                        await reloadFriends();
                      }
                    });
                  }}
                >
                  เลิกเป็นเพื่อน
                </Button>
              ) : null}
              {viewingFriend.status === 'pending' && viewingFriend.incoming ? (
                <div className="flex gap-2">
                  <Button
                    type="button"
                    block
                    size={actionButtonSize}
                    onClick={() => {
                      const id = viewingFriend.friendshipId;
                      void respondFriendRequest(id, 'accepted').then(async (res) => {
                        if (!res.ok) toast.error(res.error);
                        else {
                          toast.success('เป็นเพื่อนกันแล้ว');
                          setViewingFriend(null);
                          setViewingAnchor(null);
                          await reloadFriends();
                        }
                      });
                    }}
                  >
                    ยอมรับ
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    block
                    size={actionButtonSize}
                    onClick={() => {
                      const id = viewingFriend.friendshipId;
                      void respondFriendRequest(id, 'declined').then(async (res) => {
                        if (!res.ok) toast.error(res.error);
                        else {
                          setViewingFriend(null);
                          setViewingAnchor(null);
                          await reloadFriends();
                        }
                      });
                    }}
                  >
                    ปฏิเสธ
                  </Button>
                </div>
              ) : null}
              {viewingFriend.status === 'pending' && !viewingFriend.incoming ? (
                <Button
                  type="button"
                  variant="ghost"
                  block
                  size={actionButtonSize}
                  onClick={() => {
                    const id = viewingFriend.friendshipId;
                    void removeFriendship(id).then(async (res) => {
                      if (!res.ok) toast.error(res.error);
                      else {
                        setViewingFriend(null);
                        setViewingAnchor(null);
                        await reloadFriends();
                      }
                    });
                  }}
                >
                  ยกเลิกคำขอ
                </Button>
              ) : null}
              <Button
                type="button"
                variant="secondary"
                block
                size={actionButtonSize}
                onClick={() => {
                  setViewingFriend(null);
                  setViewingAnchor(null);
                }}
              >
                ปิด
              </Button>
            </>
          ) : null
        }
      />
    </div>
  );
}

function FriendRows({
  items,
  onView,
  onAccept,
  onDecline,
  onCancel,
  onRemove,
}: {
  items: FriendListItem[];
  onView?: (item: FriendListItem, anchor: ProfileAnchorRect) => void;
  onAccept?: (friendshipId: string) => void;
  onDecline?: (friendshipId: string) => void;
  onCancel?: (friendshipId: string) => void;
  onRemove?: (friendshipId: string) => void;
}) {
  const actionButtonSize = useResponsiveSize({ base: 'xs', md: 'sm' });
  return (
    <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,20rem),1fr))] gap-3 p-0">
      {items.map((item) => (
        <li key={item.friendshipId} className="friend-card min-w-0">
          <CosmeticSeat
            playerId={item.other.id}
            name={item.other.display_name}
            avatar={normalizePlayerAvatar(item.other.avatar_config, item.other.id)}
            avatarUrl={item.other.avatar_url}
            avatarDisplay={normalizePlayerAvatarDisplay(item.other.avatar_display)}
            nameplateId={item.other.equipped_nameplate_id}
            titleId={item.other.equipped_title_id}
            iconId={item.other.equipped_icon_id}
            chipId={item.other.equipped_chip_id}
            avatarSize={40}
            className={cn(
              'flex-wrap justify-between text-left',
              onView &&
                'cursor-pointer transition hover:border-pear/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
            )}
            role={onView ? 'button' : undefined}
            tabIndex={onView ? 0 : undefined}
            aria-label={onView ? `ดูโปรไฟล์ ${item.other.display_name}` : undefined}
            onClick={
              onView ? (e) => onView(item, e.currentTarget.getBoundingClientRect()) : undefined
            }
            onKeyDown={
              onView
                ? (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onView(item, e.currentTarget.getBoundingClientRect());
                    }
                  }
                : undefined
            }
            secondary={
              <span className="font-mono text-xs tracking-wide text-ink-2">
                @{item.other.handle}
              </span>
            }
            trailing={
              <div
                className="flex flex-wrap gap-2"
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => e.stopPropagation()}
              >
                {onAccept ? (
                  <Button
                    type="button"
                    size={actionButtonSize}
                    onClick={() => onAccept(item.friendshipId)}
                  >
                    ยอมรับ
                  </Button>
                ) : null}
                {onDecline ? (
                  <Button
                    type="button"
                    size={actionButtonSize}
                    variant="ghost"
                    onClick={() => onDecline(item.friendshipId)}
                  >
                    ปฏิเสธ
                  </Button>
                ) : null}
                {onCancel ? (
                  <Button
                    type="button"
                    size={actionButtonSize}
                    variant="ghost"
                    onClick={() => onCancel(item.friendshipId)}
                  >
                    ยกเลิก
                  </Button>
                ) : null}
                {onRemove ? (
                  <Button
                    type="button"
                    size={actionButtonSize}
                    variant="ghost"
                    className="friend-card-remove"
                    onClick={() => onRemove(item.friendshipId)}
                  >
                    เลิกเป็นเพื่อน
                  </Button>
                ) : null}
              </div>
            }
          />
        </li>
      ))}
    </ul>
  );
}
