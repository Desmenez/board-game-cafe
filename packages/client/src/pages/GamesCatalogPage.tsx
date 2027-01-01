import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { GameMeta } from 'shared';
import type { SocketState } from '../types';
import { Chip, Icon, Input } from '../components/ui';
import { AppearItems, GameTile, SiteNav } from '../components/site';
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

/** Player counts offered as filters; the last one means "this many or more". */
const PLAYER_COUNTS = [2, 3, 4, 5, 6, 7, 8, 9];
const PLAYER_COUNT_MORE = PLAYER_COUNTS[PLAYER_COUNTS.length - 1]!;

function fitsPlayerCount(game: GameMeta, count: number) {
  if (count >= PLAYER_COUNT_MORE) return game.maxPlayers >= count;
  return game.minPlayers <= count && count <= game.maxPlayers;
}

export function GamesCatalogPage({ socket }: Props) {
  const [games, setGames] = useState<GameMeta[]>([]);
  const [query, setQuery] = useState('');
  /** Show only games playable with this many players; null = any. */
  const [playerCount, setPlayerCount] = useState<number | null>(null);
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
    return games.filter(
      (g) =>
        (playerCount == null || fitsPlayerCount(g, playerCount)) &&
        (!q ||
          g.name.toLowerCase().includes(q) ||
          g.description.toLowerCase().includes(q) ||
          g.id.toLowerCase().includes(q)),
    );
  }, [games, query, playerCount]);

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

        <div
          className="mb-6 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="กรองตามจำนวนผู้เล่น"
        >
          <span className="mr-1 inline-flex items-center gap-1.5 font-label text-xs font-bold text-ink-2">
            <Icon name="users" size={16} />
            จำนวนผู้เล่น
          </span>
          <Chip selected={playerCount == null} onClick={() => setPlayerCount(null)}>
            ทั้งหมด
          </Chip>
          {PLAYER_COUNTS.map((count) => (
            <Chip
              key={count}
              selected={playerCount === count}
              aria-label={count >= PLAYER_COUNT_MORE ? `${count} คนขึ้นไป` : `${count} คน`}
              onClick={() => setPlayerCount(playerCount === count ? null : count)}
            >
              {count >= PLAYER_COUNT_MORE ? `${count}+` : count}
            </Chip>
          ))}
        </div>

        <div className="tile-grid relative">
          <AppearItems items={filtered} getKey={(game) => game.id} itemClassName="min-w-0">
            {(game) => (
              <GameTile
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
            )}
          </AppearItems>
        </div>

        {filtered.length === 0 && games.length > 0 && (
          <p className="mt-10 rounded-card border border-dashed border-rule-2 bg-paper-2 p-10 text-center text-ink-2">
            {normalizeSearch(query) ? (
              <>ไม่พบเกมที่ตรงกับ &ldquo;{query}&rdquo;</>
            ) : (
              'ไม่พบเกมสำหรับจำนวนผู้เล่นนี้'
            )}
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
