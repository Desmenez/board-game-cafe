import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { normalizePlayerAvatar, normalizePlayerAvatarDisplay } from 'shared';
import { Button, Icon } from '../components/ui';
import { PlayerAvatar } from './player-avatar';
import { useAuth } from '../auth/useAuth';
import { listMyFriendships } from '../auth/friendsApi';
import { listIncomingInvites } from '../auth/invitesApi';
import { cn } from '../utils/cn';

interface Props {
  className?: string;
}

export function AuthNavControls({ className }: Props) {
  const { configured, loading, user, profile, signInWithGoogle, signOut } = useAuth();
  const [badgeCount, setBadgeCount] = useState(0);

  const refreshBadge = useCallback(async () => {
    if (!user) {
      setBadgeCount(0);
      return;
    }
    const [friends, invites] = await Promise.all([
      listMyFriendships(user.id),
      listIncomingInvites(user.id),
    ]);
    const pendingFriends = friends.filter((f) => f.status === 'pending' && f.incoming).length;
    const pendingInvites = invites.filter((i) => !i.expired).length;
    setBadgeCount(pendingFriends + pendingInvites);
  }, [user]);

  useEffect(() => {
    void refreshBadge();
    if (!user) return;
    const id = window.setInterval(() => void refreshBadge(), 30_000);
    return () => window.clearInterval(id);
  }, [user, refreshBadge]);

  if (!configured) return null;

  if (loading) {
    return (
      <span className={className} aria-busy="true">
        …
      </span>
    );
  }

  if (!user) {
    return (
      <Button
        type="button"
        variant="secondary"
        className={className}
        onClick={() => {
          void signInWithGoogle().catch((err: unknown) => {
            toast.error(err instanceof Error ? err.message : 'เข้าสู่ระบบไม่สำเร็จ');
          });
        }}
      >
        <Icon name="logIn" size={17} className="hidden md:inline-flex" />
        <span className="hidden md:inline">เข้าสู่ระบบด้วย</span>
        <img src="/google-icon.svg" alt="" width={17} height={17} aria-hidden />
      </Button>
    );
  }

  const label = profile?.display_name?.trim() || profile?.handle || 'โปรไฟล์';
  const profileTo = badgeCount > 0 ? '/profile#friends' : '/profile';
  const profileAria =
    badgeCount > 0
      ? `โปรไฟล์ (${badgeCount} รายการรอดำเนินการ — คำขอเพื่อนหรือคำเชิญเข้าห้อง)`
      : 'โปรไฟล์';

  return (
    <div className={cn('site-nav-account', className)}>
      <Link to={profileTo} className="site-nav-chip" aria-label={profileAria} title={label}>
        <PlayerAvatar
          playerId={user.id}
          name={label}
          avatar={profile ? normalizePlayerAvatar(profile.avatar_config, profile.id) : undefined}
          avatarUrl={profile?.avatar_url}
          avatarDisplay={normalizePlayerAvatarDisplay(profile?.avatar_display)}
          size={28}
          decorative
          className="site-nav-chip-avatar"
        />
        <span className="site-nav-chip-name">{label}</span>
        {badgeCount > 0 ? (
          <span className="site-nav-chip-badge" aria-hidden>
            {badgeCount > 9 ? '9+' : badgeCount}
          </span>
        ) : null}
      </Link>
      <button
        type="button"
        className="site-nav-icon"
        onClick={() => {
          void signOut().catch((err: unknown) => {
            toast.error(err instanceof Error ? err.message : 'ออกจากระบบไม่สำเร็จ');
          });
        }}
        aria-label="ออกจากระบบ"
        title="ออกจากระบบ"
      >
        <Icon name="logOut" size={18} />
      </button>
    </div>
  );
}
