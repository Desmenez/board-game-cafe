/* Hallmark · macrostructure: Workbench (timeline ledger)
 * tone: warm retrospective · theme: Charcoal · enrichment: game covers
 * nav: SiteNav · footer: none
 * pre-emit critique: P4 H5 E4 S4 R5 V4
 */
import { SiteNav } from '../components/site';
import { useEffect, useMemo, useRef } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import type { GameMeta } from 'shared';
import { Swords, Trophy } from 'lucide-react';
import { useAuth } from '../auth/useAuth';
import {
  fetchMyMatchHistoryPage,
  fetchMyMatchHistoryStats,
  MATCH_HISTORY_PAGE_SIZE,
  type MatchHistoryItem,
} from '../auth/matchHistoryApi';
import { getCatalogThumb } from '../gameCatalogDisplay';
import { cn } from '../utils/cn';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

function formatWhen(iso: string): string {
  try {
    return new Intl.DateTimeFormat('th-TH', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function MatchCard({ item, game }: { item: MatchHistoryItem; game: GameMeta | undefined }) {
  const title = game?.name ?? item.game_id;
  const cover = game ? getCatalogThumb(game) : '';

  return (
    <article className={cn('match-card', item.iWon && 'is-win')}>
      <div className="match-card-cover" aria-hidden>
        {cover ? (
          <img src={cover} alt="" loading="lazy" decoding="async" />
        ) : (
          <Swords size={22} strokeWidth={1.75} />
        )}
      </div>

      <div className="match-card-body">
        <div className="flex items-start gap-2">
          <h2 className="match-card-title">{title}</h2>
          {item.iWon ? (
            <span className="match-card-result">
              <Trophy size={12} aria-hidden />
              ชนะ
            </span>
          ) : null}
        </div>

        <p className="match-card-meta">
          <span>{formatWhen(item.ended_at)}</span>
          <span>ห้อง {item.room_code}</span>
        </p>
        {item.result_reason ? <p className="match-card-reason">{item.result_reason}</p> : null}

        <ul className="match-card-players">
          {item.players.map((player, index) => (
            <li
              key={`${item.id}-${player.user_id ?? player.display_name}-${index}`}
              className={cn(player.is_winner && 'is-winner')}
              title={player.display_name}
            >
              {player.is_winner ? <Trophy size={11} aria-label="ชนะ" /> : null}
              {player.display_name}
            </li>
          ))}
        </ul>

        <Link to={`/games/${item.game_id}/leaderboard`} className="match-card-link">
          อันดับเกม
        </Link>
      </div>
    </article>
  );
}

export function HistoryPage() {
  const { configured, loading, user } = useAuth();
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const gamesQuery = useQuery({
    queryKey: ['games-catalog'],
    queryFn: async () => {
      const res = await fetch(`${SERVER_URL}/api/games`);
      const list = (await res.json()) as GameMeta[];
      return Array.isArray(list) ? list : [];
    },
    staleTime: 5 * 60_000,
  });

  const statsQuery = useQuery({
    queryKey: ['match-history-stats', user?.id],
    queryFn: () => fetchMyMatchHistoryStats(user!.id),
    enabled: Boolean(user),
  });

  const historyQuery = useInfiniteQuery({
    queryKey: ['match-history', user?.id],
    queryFn: ({ pageParam }) => fetchMyMatchHistoryPage(user!.id, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextOffset,
    enabled: Boolean(user),
  });

  const {
    data: historyData,
    isLoading: fetchingFirstPage,
    isFetchingNextPage: fetchingMore,
    hasNextPage: hasMore,
    fetchNextPage,
    isError: historyError,
  } = historyQuery;

  const gamesById = useMemo(
    () => new Map((gamesQuery.data ?? []).map((g) => [g.id, g])),
    [gamesQuery.data],
  );

  const items = useMemo(
    () => historyData?.pages.flatMap((page) => page.items) ?? [],
    [historyData],
  );

  const stats = useMemo(() => {
    const total = statsQuery.data?.total ?? 0;
    const wins = statsQuery.data?.wins ?? 0;
    const rate = total > 0 ? Math.round((wins / total) * 100) : 0;
    return { total, wins, rate };
  }, [statsQuery.data]);

  useEffect(() => {
    const node = loadMoreRef.current;
    if (!node || !user) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        if (!hasMore || fetchingMore) return;
        void fetchNextPage();
      },
      { root: null, rootMargin: '240px 0px', threshold: 0 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [user, hasMore, fetchingMore, fetchNextPage]);

  if (!configured) return <Navigate to="/" replace />;
  if (loading) {
    return (
      <div className="page app-night-page">
        <p className="p-8 text-ink-2">กำลังโหลด…</p>
      </div>
    );
  }
  if (!user) return <Navigate to="/" replace />;

  return (
    <div className="page app-night-page stream-page">
      <SiteNav />
      <header className="profile-hero">
        <div className="history-hero">
          <div className="min-w-0">
            <p className="billboard-kicker">บัญชีของคุณ</p>
            <h1>ประวัติการเล่น</h1>
            <p className="history-hero-lede">แมตช์ที่บันทึกไว้เมื่อคุณเข้าสู่ระบบตอนจบเกม</p>
          </div>
          {!fetchingFirstPage && stats.total > 0 ? (
            <dl className="history-stats" aria-label="สรุปประวัติ">
              {[
                { label: 'แมตช์', value: String(stats.total) },
                { label: 'ชนะ', value: String(stats.wins) },
                { label: 'อัตราชนะ', value: `${stats.rate}%` },
              ].map((stat) => (
                <div key={stat.label}>
                  <dt>{stat.label}</dt>
                  <dd>{stat.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      </header>

      <div className="site-body">
        {fetchingFirstPage ? (
          <div className="match-grid" aria-busy="true" aria-label="กำลังโหลดประวัติ">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="match-card match-card--loading" />
            ))}
          </div>
        ) : null}

        {!fetchingFirstPage && items.length === 0 ? (
          <div className="history-empty">
            <p className="m-0 font-display text-lg font-bold text-ink">ยังไม่มีประวัติ</p>
            <p className="m-0 max-w-[40ch] text-sm leading-6 text-ink-2">
              เล่นเกมให้จบขณะล็อกอินไว้ แล้วกลับมาดูแมตช์ของคุณที่นี่
            </p>
            <Link to="/games" className="btn btn-primary mt-3 no-underline">
              ไปชั้นเกม
            </Link>
          </div>
        ) : null}

        {items.length > 0 ? (
          <>
            <ul className="match-grid">
              {items.map((item) => (
                <li key={item.id}>
                  <MatchCard item={item} game={gamesById.get(item.game_id)} />
                </li>
              ))}
            </ul>

            <div
              ref={loadMoreRef}
              className="mt-6 flex min-h-10 items-center justify-center"
              aria-hidden={!hasMore}
            >
              {fetchingMore ? (
                <p className="m-0 text-sm text-ink-2">กำลังโหลดเพิ่ม…</p>
              ) : hasMore ? (
                <p className="m-0 text-sm text-ink-2">เลื่อนเพื่อโหลดต่อ</p>
              ) : (
                <p className="m-0 text-sm text-ink-2">ครบทุกแมตช์แล้ว</p>
              )}
            </div>
          </>
        ) : null}

        {historyError ? (
          <p className="mt-4 text-sm text-error">โหลดประวัติไม่สำเร็จ ลองรีเฟรชหน้าอีกครั้ง</p>
        ) : null}

        <p className="sr-only" aria-live="polite">
          แสดง {items.length} จาก {stats.total || items.length} แมตช์
          {hasMore ? ` (หน้าละประมาณ ${MATCH_HISTORY_PAGE_SIZE})` : ''}
        </p>
      </div>
    </div>
  );
}
