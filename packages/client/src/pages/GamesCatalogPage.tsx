import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { GameMeta } from 'shared';
import type { SocketState } from '../types';
import { Icon, Input } from '../components/ui';
import { GameTile, SiteNav } from '../components/site';
import { PlayerProfileModal } from '../components/PlayerProfileModal';
import { usePlayerRoomFlow } from '../hooks/usePlayerRoomFlow';
import { createPlayerToken } from '../utils/playerToken';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

interface Props {
  socket: SocketState;
}

function normalizeSearch(s: string) {
  return s.trim().toLowerCase();
}

export function GamesCatalogPage({ socket }: Props) {
  const [games, setGames] = useState<GameMeta[]>([]);
  const [query, setQuery] = useState('');
  const [openingGameId, setOpeningGameId] = useState<string | null>(null);
  const {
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
  } = usePlayerRoomFlow(socket);

  useEffect(() => {
    fetch(`${SERVER_URL}/api/games`)
      .then((r) => r.json())
      .then(setGames)
      .catch(console.error);
  }, []);

  // Create failed (or the profile modal opened) — let the card be clickable again.
  useEffect(() => {
    if (!loading) setOpeningGameId(null);
  }, [loading]);

  const filtered = useMemo(() => {
    const q = normalizeSearch(query);
    if (!q) return games;
    return games.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q) ||
        g.id.toLowerCase().includes(q),
    );
  }, [games, query]);

  return (
    <div className="page app-night-page stream-page">
      <SiteNav />
      <div className="px-(--site-gutter) pt-6 pb-24">
        <header className="mb-8 grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] sm:items-end">
          <div>
            <h1 className="m-0 wrap-anywhere font-display text-[clamp(1.953rem,4vw,2.441rem)] leading-[1.1] font-bold tracking-[-0.03em] text-ink">
              เกมทั้งหมด
            </h1>
            <p className="mt-2 mb-0 font-label text-xs text-ink-2" aria-live="polite">
              แสดง {filtered.length} จาก {games.length} เกม · กดปกเพื่อสร้างห้อง
            </p>
          </div>
          <label className="flex min-w-0 items-center gap-3" htmlFor="game-search-input">
            <Icon name="search" size={20} className="text-ink-2" />
            <Input
              id="game-search-input"
              type="search"
              className="min-w-0"
              placeholder="ค้นหาชื่อเกม หรือคำอธิบาย…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoComplete="off"
            />
          </label>
        </header>

        <div className="tile-grid">
          {filtered.map((game) => (
            <GameTile
              key={game.id}
              game={game}
              disabled={loading}
              busy={openingGameId === game.id}
              onPick={(picked) => {
                if (loading) return;
                setOpeningGameId(picked.id);
                handleAction({
                  type: 'create',
                  gameId: picked.id,
                  playerToken: createPlayerToken(),
                });
              }}
              footer={
                <Link to={`/games/${game.id}/leaderboard`} className="game-tile-link">
                  <Icon name="trophy" size={14} />
                  ดูอันดับ
                </Link>
              }
            />
          ))}
        </div>

        {filtered.length === 0 && games.length > 0 && (
          <p className="mt-10 rounded-card border border-dashed border-rule-2 bg-paper-2 p-10 text-center text-ink-2">
            ไม่พบเกมที่ตรงกับ &ldquo;{query}&rdquo;
          </p>
        )}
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
    </div>
  );
}
