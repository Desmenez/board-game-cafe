/**
 * Game leaderboard: podium for ranks 1–3 (tap a pedestal to cheer), rows for the rest.
 * nav: SiteNav · footer: none
 */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import confetti from 'canvas-confetti';
import { useNavigate, useParams } from 'react-router-dom';
import type { GameMeta } from 'shared';
import { normalizePlayerAvatar, normalizePlayerAvatarDisplay } from 'shared';
import { useAuth } from '../auth/useAuth';
import { fetchGameLeaderboard, type LeaderboardEntry } from '../auth/leaderboardApi';
import {
  CosmeticSeat,
  PlayerAvatar,
  PlayerAvatarIconBadge,
  PlayerNameplate,
  NameplateFrameVideo,
  nameplateFrameProps,
} from '../components/player-avatar';
import {
  PlayerPublicProfileDialog,
  type PlayerPublicProfileIdentity,
  type ProfileAnchorRect,
} from '../components/profile/PlayerPublicProfileDialog';
import { SiteNav } from '../components/site';
import { Badge, Button, Icon } from '../components/ui';
import { cn } from '../utils/cn';
import './leaderboard.css';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

type PodiumRank = 1 | 2 | 3;

type RankedEntry = LeaderboardEntry & { rank: number };

const PODIUM_RANKS: PodiumRank[] = [1, 2, 3];

/** Confetti colour per medal, read from the design tokens at burst time. */
const MEDAL_TOKEN: Record<PodiumRank, string> = {
  1: '--color-pear',
  2: '--color-ink-2',
  3: '--color-card-back',
};

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** canvas-confetti only takes hex, so paint the token on a 1px canvas and read it back. */
function tokenHex(token: string): string | null {
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  const ctx = document.createElement('canvas').getContext('2d');
  if (!value || !ctx) return null;
  ctx.fillStyle = value;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return `#${[r, g, b].map((n) => (n ?? 0).toString(16).padStart(2, '0')).join('')}`;
}

function burstFrom(el: Element, tokens: string[], particleCount: number): void {
  const rect = el.getBoundingClientRect();
  const colors = tokens.map(tokenHex).filter((c): c is string => c != null);
  const layer = Number.parseInt(
    getComputedStyle(document.documentElement).getPropertyValue('--z-rail'),
    10,
  );
  void confetti({
    particleCount,
    spread: 70,
    startVelocity: 32,
    gravity: 1,
    ticks: 160,
    scalar: 0.9,
    origin: {
      x: (rect.left + rect.width / 2) / window.innerWidth,
      y: rect.top / window.innerHeight,
    },
    ...(colors.length > 0 ? { colors } : {}),
    ...(Number.isFinite(layer) ? { zIndex: layer } : {}),
    disableForReducedMotion: true,
  });
}

/** Counts up to `value` once, after `delayMs`; shows the value at once with reduced motion. */
function CountUp({ value, delayMs = 0 }: { value: number; delayMs?: number }) {
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? value : 0));

  useEffect(() => {
    if (prefersReducedMotion()) {
      setShown(value);
      return undefined;
    }
    const duration = 900;
    let frame = 0;
    const timer = window.setTimeout(() => {
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        setShown(Math.round(value * (1 - (1 - t) ** 3)));
        if (t < 1) frame = window.requestAnimationFrame(tick);
      };
      frame = window.requestAnimationFrame(tick);
    }, delayMs);
    return () => {
      window.clearTimeout(timer);
      window.cancelAnimationFrame(frame);
    };
  }, [value, delayMs]);

  return <>{shown}</>;
}

function winRatePercent(rate: number): number {
  return Math.round(rate * 100);
}

function sameStanding(a: LeaderboardEntry, b: LeaderboardEntry): boolean {
  return a.wins === b.wins && a.winRate === b.winRate && a.gamesPlayed === b.gamesPlayed;
}

/** Olympic / competition ranking: ties share a place; next place skips (1, 1, 3…). */
function withCompetitionRanks(entries: LeaderboardEntry[]): RankedEntry[] {
  const ranked: RankedEntry[] = [];
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i]!;
    if (i === 0) {
      ranked.push({ ...entry, rank: 1 });
      continue;
    }
    const prev = ranked[i - 1]!;
    if (sameStanding(prev, entry)) {
      ranked.push({ ...entry, rank: prev.rank });
    } else {
      ranked.push({ ...entry, rank: i + 1 });
    }
  }
  return ranked;
}

function entryToIdentity(entry: LeaderboardEntry): PlayerPublicProfileIdentity {
  return {
    playerId: entry.userId,
    userId: entry.userId,
    name: entry.displayName,
    handle: entry.handle,
    avatar: normalizePlayerAvatar(entry.avatarConfig, entry.userId),
    avatarUrl: entry.avatarUrl,
    avatarDisplay: normalizePlayerAvatarDisplay(entry.avatarDisplay),
    nameplateId: entry.equippedNameplateId,
    titleId: entry.equippedTitleId,
    iconId: entry.equippedIconId,
    chipId: entry.equippedChipId,
  };
}

function PodiumCard({
  entry,
  rank,
  big,
  isMe,
  onSelect,
}: {
  entry: RankedEntry;
  rank: PodiumRank;
  big: boolean;
  isMe: boolean;
  onSelect: (entry: RankedEntry, anchor: ProfileAnchorRect) => void;
}) {
  const avatarSize = big ? 64 : 48;
  const frame = nameplateFrameProps(entry.equippedNameplateId);
  const rate = winRatePercent(entry.winRate);
  const countDelay = 1100 - rank * 150;

  return (
    <button
      type="button"
      className="lb-card"
      aria-label={`ดูโปรไฟล์ ${entry.displayName}${isMe ? ' (คุณ)' : ''} ชนะ ${entry.wins} จาก ${entry.gamesPlayed} แมตช์ อัตราชนะ ${rate}%`}
      onClick={(e) => onSelect(entry, e.currentTarget.getBoundingClientRect())}
    >
      <span className={cn('lb-card__plate', frame.className)} style={frame.style}>
        <NameplateFrameVideo nameplateId={entry.equippedNameplateId} />
        <span className="lb-card__medal">
          <Icon name={rank === 1 ? 'crown' : 'trophy'} size={big ? 28 : 20} />
        </span>
        <span className="lb-card__avatar">
          <PlayerAvatar
            playerId={entry.userId}
            name={entry.displayName}
            avatar={normalizePlayerAvatar(entry.avatarConfig, entry.userId)}
            avatarUrl={entry.avatarUrl}
            avatarDisplay={normalizePlayerAvatarDisplay(entry.avatarDisplay)}
            size={avatarSize}
            decorative
          />
          <PlayerAvatarIconBadge iconId={entry.equippedIconId} avatarSize={avatarSize} />
        </span>
        <PlayerNameplate
          name={entry.displayName}
          nameplateId={entry.equippedNameplateId}
          titleId={entry.equippedTitleId}
          chipId={entry.equippedChipId}
          surface="text"
          className="lb-card__name"
          nameClassName="font-bold"
        />
        {isMe ? (
          <Badge variant="accent" size="sm" className="lb-card__you">
            คุณ
          </Badge>
        ) : null}
      </span>
      <span className="lb-card__stats" aria-hidden>
        <span className="lb-card__wins">
          <b>
            <CountUp value={entry.wins} delayMs={countDelay} />
          </b>
          ชนะ
        </span>
        <span className="lb-card__sub">
          <CountUp value={entry.gamesPlayed} delayMs={countDelay} /> แมตช์ ·{' '}
          <CountUp value={rate} delayMs={countDelay} />%
        </span>
      </span>
    </button>
  );
}

interface CheerFloat {
  id: number;
  x: number;
  tilt: number;
}

/** One podium step: the player cards, and a pedestal that is the cheer button. */
function PodiumSlot({
  rank,
  group,
  myUserId,
  onSelect,
}: {
  rank: PodiumRank;
  group: RankedEntry[];
  myUserId: string | null;
  onSelect: (entry: RankedEntry, anchor: ProfileAnchorRect) => void;
}) {
  const tied = group.length > 1;
  const names = group.map((e) => e.displayName).join(', ');
  const stackRef = useRef<HTMLDivElement>(null);
  const nextFloatId = useRef(0);
  const [cheers, setCheers] = useState(0);
  const [floats, setFloats] = useState<CheerFloat[]>([]);

  const cheer = () => {
    const next = cheers + 1;
    setCheers(next);
    const stack = stackRef.current;
    if (!stack || prefersReducedMotion()) return;

    // Every tenth cheer is a bigger jump and a bigger burst.
    const big = next % 10 === 0;
    const lift = big ? -34 : -18;
    stack.animate(
      [
        { transform: 'translateY(0) rotate(0deg) scale(1)' },
        { transform: `translateY(${lift}px) rotate(-3deg) scale(1.04)`, offset: 0.3 },
        { transform: 'translateY(0) rotate(0deg) scale(1.03, 0.96)', offset: 0.6 },
        { transform: `translateY(${lift / 4}px) rotate(2deg) scale(1)`, offset: 0.8 },
        { transform: 'translateY(0) rotate(0deg) scale(1)' },
      ],
      { duration: big ? 700 : 480, easing: 'ease-out' },
    );
    burstFrom(stack, [MEDAL_TOKEN[rank], '--color-ink'], big ? 90 : 26);
    setFloats((list) => [
      ...list.slice(-7),
      {
        id: nextFloatId.current++,
        x: Math.round((Math.random() - 0.5) * 40) / 10,
        tilt: Math.round((Math.random() - 0.5) * 50),
      },
    ]);
  };

  return (
    <li className={cn('lb-slot', `lb-slot--${rank}`, tied && 'lb-slot--tied')}>
      <div className="lb-slot__stack" ref={stackRef}>
        {group.map((entry) => (
          <PodiumCard
            key={entry.userId}
            entry={entry}
            rank={rank}
            big={rank === 1 && !tied}
            isMe={entry.userId === myUserId}
            onSelect={onSelect}
          />
        ))}
      </div>
      <button
        type="button"
        className="lb-pedestal"
        aria-label={`เชียร์อันดับ ${rank}${tied ? ' ร่วม' : ''} ${names} — เชียร์แล้ว ${cheers} ครั้ง`}
        onClick={cheer}
      >
        <span className="lb-pedestal__rank">
          {rank}
          {tied ? <span className="lb-pedestal__tie">ร่วม</span> : null}
        </span>
        <span className={cn('lb-pedestal__cheer', cheers > 0 && 'is-cheered')}>
          <Icon name="heart" size={14} animated={false} active={cheers > 0} />
          {cheers > 0 ? (
            <span key={cheers} className="lb-pedestal__count">
              {cheers}
            </span>
          ) : (
            'เชียร์'
          )}
        </span>
        {floats.map((f) => (
          <span
            key={f.id}
            className="lb-float"
            style={
              { '--lb-float-x': `${f.x}rem`, '--lb-float-tilt': `${f.tilt}deg` } as CSSProperties
            }
            onAnimationEnd={() => setFloats((list) => list.filter((x) => x.id !== f.id))}
            aria-hidden
          >
            <Icon name="heart" size={18} animated={false} active />
          </span>
        ))}
      </button>
    </li>
  );
}

export function GameLeaderboardPage() {
  const { gameId = '' } = useParams<{ gameId: string }>();
  const navigate = useNavigate();
  const { configured, user } = useAuth();
  const [games, setGames] = useState<GameMeta[]>([]);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [fetching, setFetching] = useState(false);
  const [viewingEntry, setViewingEntry] = useState<LeaderboardEntry | null>(null);
  const [viewingAnchor, setViewingAnchor] = useState<ProfileAnchorRect | null>(null);
  const podiumRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    fetch(`${SERVER_URL}/api/games`)
      .then((r) => r.json())
      .then((list: GameMeta[]) => setGames(Array.isArray(list) ? list : []))
      .catch(console.error);
  }, []);

  useEffect(() => {
    if (!gameId || !configured) {
      setEntries([]);
      return;
    }
    setFetching(true);
    void fetchGameLeaderboard(gameId)
      .then(setEntries)
      .finally(() => setFetching(false));
  }, [gameId, configured]);

  const game = useMemo(() => games.find((g) => g.id === gameId), [games, gameId]);
  const title = game?.name ?? gameId;
  const coverUrl = game?.thumbnail?.trim() || '';
  const myUserId = user?.id ?? null;

  const ranked = useMemo(() => withCompetitionRanks(entries), [entries]);
  const podiumGroups = useMemo(
    () =>
      PODIUM_RANKS.flatMap((rank) => {
        const group = ranked.filter((e) => e.rank === rank);
        return group.length > 0 ? [{ rank, entries: group }] : [];
      }),
    [ranked],
  );
  const rest = useMemo(() => ranked.filter((e) => e.rank > 3), [ranked]);
  const tiedRankNumbers = useMemo(() => {
    const counts = new Map<number, number>();
    for (const entry of ranked) {
      counts.set(entry.rank, (counts.get(entry.rank) ?? 0) + 1);
    }
    return new Set([...counts.entries()].filter(([, n]) => n > 1).map(([r]) => r));
  }, [ranked]);

  // One burst from the winner's step as it lands; cheering is up to the visitor after that.
  const hasEntries = entries.length > 0;
  useEffect(() => {
    if (!hasEntries) return undefined;
    const timer = window.setTimeout(() => {
      const winner = podiumRef.current?.querySelector('.lb-slot--1 .lb-slot__stack');
      if (winner) burstFrom(winner, ['--color-pear', '--color-ink', '--color-card-back'], 80);
    }, 950);
    return () => window.clearTimeout(timer);
  }, [hasEntries, gameId]);

  const openProfile = useCallback((entry: LeaderboardEntry, anchor: ProfileAnchorRect) => {
    setViewingEntry(entry);
    setViewingAnchor(anchor);
  }, []);

  const closeProfile = () => {
    setViewingEntry(null);
    setViewingAnchor(null);
  };

  const viewingIsMe = Boolean(user && viewingEntry && user.id === viewingEntry.userId);

  return (
    <div className="page app-night-page stream-page lb-page">
      {coverUrl ? (
        <div className="lb-page__backdrop" aria-hidden>
          <img className="lb-page__cover" src={coverUrl} alt="" decoding="async" />
          <div className="lb-page__scrim" />
        </div>
      ) : null}

      <SiteNav />

      <main className="lb-column">
        <header className="lb-hero">
          <p className="lb-hero__kicker">อันดับผู้เล่น</p>
          <h1>{title}</h1>
          <p className="lb-hero__lede">
            นับเฉพาะบัญชีที่ล็อกอินตอนจบเกม และเปิดแสดงบน leaderboard ในโปรไฟล์ — guest
            ไม่ขึ้นกระดาน
          </p>
          {hasEntries ? (
            <p className="lb-hero__count">
              <Icon name="users" size={16} animated={false} />
              {entries.length} ผู้เล่น · เรียงตามจำนวนชนะ
            </p>
          ) : null}
        </header>

        {!configured ? (
          <div className="lb-empty">
            <span className="lb-empty__icon">
              <Icon name="unplug" size={32} />
            </span>
            <p>ยังไม่ได้ตั้งค่า Supabase — leaderboard ใช้ไม่ได้ในโหมด guest-only</p>
          </div>
        ) : null}

        {configured && fetching ? (
          <div role="status" aria-label="กำลังโหลดอันดับ…" className="lb-skeleton">
            <span />
            <span />
            <span />
          </div>
        ) : null}

        {configured && !fetching && !hasEntries ? (
          <div className="lb-empty">
            <span className="lb-empty__icon">
              <Icon name="trophy" size={32} />
            </span>
            <p>ยังไม่มีสถิติสำหรับเกมนี้ — เล่นให้จบขณะล็อกอินแล้วกลับมาดู</p>
          </div>
        ) : null}

        {hasEntries && !fetching ? (
          <div className="lb-board">
            <div>
              <ol className="lb-podium" ref={podiumRef} aria-label="อันดับ 1 ถึง 3">
                {podiumGroups.map(({ rank, entries: group }) => (
                  <PodiumSlot
                    key={rank}
                    rank={rank}
                    group={group}
                    myUserId={myUserId}
                    onSelect={openProfile}
                  />
                ))}
              </ol>
              <p className="lb-hint">แตะแท่นเพื่อเชียร์ · แตะการ์ดเพื่อดูโปรไฟล์</p>
            </div>

            {rest.length > 0 ? (
              <ol className="lb-rows" aria-label="อันดับ 4 ลงไป">
                {rest.map((entry, i) => {
                  const isMe = entry.userId === myUserId;
                  return (
                    <li
                      key={entry.userId}
                      className={cn('lb-row', isMe && 'is-me')}
                      style={{ '--lb-i': Math.min(i, 12) } as CSSProperties}
                    >
                      <span className="lb-row__rank" aria-label={`อันดับ ${entry.rank}`}>
                        {entry.rank}
                        {tiedRankNumbers.has(entry.rank) ? <small>ร่วม</small> : null}
                      </span>
                      <CosmeticSeat
                        playerId={entry.userId}
                        name={entry.displayName}
                        avatar={normalizePlayerAvatar(entry.avatarConfig, entry.userId)}
                        avatarUrl={entry.avatarUrl}
                        avatarDisplay={normalizePlayerAvatarDisplay(entry.avatarDisplay)}
                        nameplateId={entry.equippedNameplateId}
                        titleId={entry.equippedTitleId}
                        iconId={entry.equippedIconId}
                        chipId={entry.equippedChipId}
                        avatarSize={36}
                        showYouLabel={isMe}
                        emptyBg="transparent"
                        className="lb-row__seat border-0 px-2 py-1.5"
                        role="button"
                        tabIndex={0}
                        aria-label={`ดูโปรไฟล์ ${entry.displayName}`}
                        onClick={(e) => openProfile(entry, e.currentTarget.getBoundingClientRect())}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openProfile(entry, e.currentTarget.getBoundingClientRect());
                          }
                        }}
                      />
                      <dl className="lb-row__stats">
                        <div>
                          <dt>ชนะ</dt>
                          <dd>{entry.wins}</dd>
                        </div>
                        <div>
                          <dt>แมตช์</dt>
                          <dd>{entry.gamesPlayed}</dd>
                        </div>
                        <div>
                          <dt>อัตราชนะ</dt>
                          <dd>{winRatePercent(entry.winRate)}%</dd>
                        </div>
                      </dl>
                    </li>
                  );
                })}
              </ol>
            ) : null}
          </div>
        ) : null}
      </main>

      <PlayerPublicProfileDialog
        open={viewingEntry != null}
        onOpenChange={(next) => {
          if (!next) closeProfile();
        }}
        anchorRect={viewingAnchor}
        identity={viewingEntry ? entryToIdentity(viewingEntry) : null}
        footer={
          viewingEntry ? (
            <>
              {viewingIsMe ? (
                <Button
                  type="button"
                  block
                  onClick={() => {
                    closeProfile();
                    navigate('/profile');
                  }}
                >
                  <Icon name="edit" size={16} />
                  แก้ไขโปรไฟล์
                </Button>
              ) : null}
              <Button type="button" variant="secondary" block onClick={closeProfile}>
                ปิด
              </Button>
            </>
          ) : null
        }
      />
    </div>
  );
}
