import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type {
  QuoridorCoord,
  QuoridorLastMove,
  QuoridorPlayer,
  QuoridorPlayerView,
  QuoridorSeat,
  QuoridorWall,
  QuoridorWallOrientation,
} from 'shared';
import {
  QUORIDOR_COLORS,
  quoridorLegalMoves,
  quoridorSeatSetup,
  quoridorSeatsForPlayerCount,
} from 'shared';
import { GameHistoryDisclosure } from '../components/game-shell';
import { PlayerRosterStrip } from '../components/player-roster';
import { Button, Slider } from '../components/ui';
import { DEFAULT_QUORIDOR_LAYOUT, type QuoridorBoardLayout } from '../games/quoridor/boardLayout';
import { QuoridorBoard } from '../games/quoridor/components/QuoridorBoard';
import { buildQuoridorRosterSeats } from '../games/quoridor/components/quoridorRosterSeats';

type ScalarField = keyof QuoridorBoardLayout;

const TARGETS: ReadonlyArray<{ id: ScalarField; label: string; min: number; max: number }> = [
  { id: 'pad', label: 'Pad %', min: 0, max: 8 },
  { id: 'cellGap', label: 'Cell gap %', min: 0.4, max: 4 },
  { id: 'pawnSize', label: 'Pawn size % of cell', min: 40, max: 90 },
  { id: 'wallThickness', label: 'Wall thickness %', min: 0.5, max: 3 },
];

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function mockPlayers(count: 2 | 4): QuoridorPlayer[] {
  const seats = quoridorSeatsForPlayerCount(count) as QuoridorSeat[];
  const names = ['อลิซ', 'บ๊อบ', 'ชาลี', 'ดาณ'];
  return seats.map((seat, i) => ({
    id: `p${i + 1}`,
    name: names[i]!,
    color: QUORIDOR_COLORS[i]!,
    seat,
    wallsLeft: count === 2 ? 10 : 5,
    position: { ...quoridorSeatSetup(seat).start },
  }));
}

export function QuoridorLayoutDemoPage() {
  const [layout, setLayout] = useState(() => structuredClone(DEFAULT_QUORIDOR_LAYOUT));
  const [target, setTarget] = useState<ScalarField>('cellGap');
  const [playerCount, setPlayerCount] = useState<2 | 4>(2);
  const [viewerSeat, setViewerSeat] = useState<QuoridorSeat>('bottom');
  const [mode, setMode] = useState<'move' | 'wall'>('move');
  const [wallOrientation, setWallOrientation] = useState<QuoridorWallOrientation>('H');
  const [walls, setWalls] = useState<QuoridorWall[]>([]);
  const [players, setPlayers] = useState(() => mockPlayers(2));
  const [lastMove, setLastMove] = useState<QuoridorLastMove | null>(null);
  const [showGuides, setShowGuides] = useState(true);
  const [copied, setCopied] = useState(false);

  const activeTarget = TARGETS.find((t) => t.id === target) ?? TARGETS[0]!;
  const me = players.find((p) => p.seat === viewerSeat) ?? players[0]!;

  /** Same helper the server engine uses — not a mock neighbourhood. */
  const legalMoves = useMemo(
    () => quoridorLegalMoves(walls, players, me.position),
    [walls, players, me.position],
  );

  const moveViewerPawn = useCallback(
    (to: QuoridorCoord) => {
      const from = me.position;
      setLastMove({ kind: 'move', playerId: me.id, from: { ...from }, to: { ...to } });
      setPlayers((prev) =>
        prev.map((p) => (p.seat === viewerSeat ? { ...p, position: { ...to } } : p)),
      );
    },
    [me.id, me.position, viewerSeat],
  );

  /**
   * Stage a legal jump for animation QA: park an opponent one step ahead,
   * optionally block the straight landing with a wall (diagonal case), then jump.
   */
  const demoJump = useCallback(
    (kind: 'straight' | 'diagonal') => {
      const start = { ...quoridorSeatSetup(viewerSeat).start };
      const ahead = { r: start.r - 1, c: start.c };
      const landStraight = { r: start.r - 2, c: start.c };
      const landDiag = { r: start.r - 1, c: start.c + 1 };
      if (ahead.r < 0 || landStraight.r < 0) return;

      const blockWall: QuoridorWall = { r: ahead.r - 1, c: Math.min(ahead.c, 7), orientation: 'H' };
      const nextWalls = kind === 'diagonal' ? [blockWall] : [];
      const staged = players.map((p) => {
        if (p.seat === viewerSeat) return { ...p, position: { ...start } };
        if (p.id === me.id) return p;
        // First other player becomes the jumpee; park others back at their starts.
        const isJumper = p.id === players.find((o) => o.id !== me.id)?.id;
        return {
          ...p,
          position: isJumper ? { ...ahead } : { ...quoridorSeatSetup(p.seat).start },
        };
      });

      setWalls(nextWalls);
      setPlayers(staged);

      window.setTimeout(() => {
        const to = kind === 'straight' ? landStraight : landDiag;
        const legal = quoridorLegalMoves(nextWalls, staged, start);
        if (!legal.some((m) => m.r === to.r && m.c === to.c)) return;
        setLastMove({ kind: 'move', playerId: me.id, from: { ...start }, to: { ...to } });
        setPlayers((prev) =>
          prev.map((p) => (p.seat === viewerSeat ? { ...p, position: { ...to } } : p)),
        );
      }, 40);
    },
    [me.id, players, viewerSeat],
  );

  const resetPlayers = useCallback((count: 2 | 4) => {
    setPlayerCount(count);
    setPlayers(mockPlayers(count));
    setWalls([]);
    setViewerSeat('bottom');
    setLastMove(null);
  }, []);

  const updateScalar = useCallback(
    (value: number) => {
      setLayout((current) => ({ ...current, [target]: round(value) }));
    },
    [target],
  );

  const nudge = useCallback(
    (amount: number) => {
      setLayout((current) => {
        const next = Math.min(
          activeTarget.max,
          Math.max(activeTarget.min, current[target] + amount),
        );
        return { ...current, [target]: round(next) };
      });
    },
    [activeTarget.max, activeTarget.min, target],
  );

  const copyJson = useCallback(async () => {
    const body = `export const DEFAULT_QUORIDOR_LAYOUT: QuoridorBoardLayout = ${JSON.stringify(layout, null, 2)};\n`;
    await navigator.clipboard.writeText(body);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }, [layout]);

  return (
    <div className="app-night-page min-h-dvh p-4 text-[var(--text-1)]">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs text-ink-3">
              <Link to="/" className="underline">
                Home
              </Link>{' '}
              · /dev/quoridor-layout
            </p>
            <h1 className="text-2xl font-semibold">ทางตันแล้วจ้า! · layout lab</h1>
            <p className="text-sm text-ink-3">
              จูนช่องว่าง / ขนาดหมาก / ความหนาของกำแพง · ไฮไลต์ใช้ quoridorLegalMoves จริง · Demo
              jump จัดหมากคู่ต่อสู้แล้วกระโดดถูกกฎ
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" onClick={copyJson}>
              {copied ? 'Copied!' : 'Copy JSON'}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setLayout(structuredClone(DEFAULT_QUORIDOR_LAYOUT))}
            >
              Reset
            </Button>
          </div>
        </header>

        <GameHistoryDisclosure
          title={`ผู้เล่น · ${players.length} คน`}
          defaultOpen
          className="sticky top-4 z-20"
        >
          <PlayerRosterStrip
            layout="grid"
            myId={me.id}
            ariaLabel="สถานะผู้เล่นควอริดอร์ (demo)"
            seats={buildQuoridorRosterSeats({
              phase: 'playing',
              players,
              walls,
              currentPlayerId: me.id,
              canAct: true,
              myId: me.id,
              mySeat: viewerSeat,
              wallsLeft: me.wallsLeft,
              legalMoves: mode === 'move' ? legalMoves : [],
              lastMove,
              result: null,
            } satisfies QuoridorPlayerView)}
          />
        </GameHistoryDisclosure>

        <QuoridorBoard
          layout={layout}
          players={players}
          walls={walls}
          mySeat={viewerSeat}
          currentPlayerId={me.id}
          legalMoves={mode === 'move' ? legalMoves : []}
          lastMove={lastMove}
          canAct
          mode={mode}
          wallOrientation={wallOrientation}
          showGuides={showGuides}
          onMove={moveViewerPawn}
          onPlaceWall={(wall) => {
            setWalls((prev) => [...prev, wall]);
            setLastMove({ kind: 'wall', playerId: me.id, wall });
          }}
          className="mx-auto max-w-xl"
        />

        <section className="card space-y-4 p-4 text-sm">
          <div className="flex flex-wrap gap-2">
            {TARGETS.map((t) => (
              <Button
                key={t.id}
                size="xs"
                variant={target === t.id ? 'primary' : 'ghost'}
                onClick={() => setTarget(t.id)}
              >
                {t.label}
              </Button>
            ))}
          </div>

          <div className="space-y-2">
            <Slider
              label={activeTarget.label}
              valueLabel={String(layout[target])}
              min={activeTarget.min}
              max={activeTarget.max}
              step={0.05}
              value={layout[target]}
              onChange={(e) => updateScalar(Number(e.target.value))}
              className="max-w-md"
            />
            <div className="flex gap-2">
              <Button size="xs" variant="secondary" onClick={() => nudge(-0.1)}>
                −0.1
              </Button>
              <Button size="xs" variant="secondary" onClick={() => nudge(0.1)}>
                +0.1
              </Button>
            </div>
          </div>

          <fieldset className="flex flex-wrap gap-3">
            <legend className="font-semibold">Preview</legend>
            <label className="flex items-center gap-2">
              ผู้เล่น
              <select
                className="rounded-md border border-rule bg-transparent px-2 py-1"
                value={playerCount}
                onChange={(e) => resetPlayers(Number(e.target.value) as 2 | 4)}
              >
                <option value={2}>2</option>
                <option value={4}>4</option>
              </select>
            </label>
            <label className="flex items-center gap-2">
              มุมมอง
              <select
                className="rounded-md border border-rule bg-transparent px-2 py-1"
                value={viewerSeat}
                onChange={(e) => setViewerSeat(e.target.value as QuoridorSeat)}
              >
                {players.map((p) => (
                  <option key={p.seat} value={p.seat}>
                    {p.seat} ({p.name})
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={showGuides}
                onChange={(e) => setShowGuides(e.target.checked)}
              />
              Show wall guides
            </label>
          </fieldset>

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={mode === 'move' ? 'primary' : 'secondary'}
              onClick={() => setMode('move')}
            >
              Move mode
            </Button>
            <Button
              size="sm"
              variant={mode === 'wall' ? 'primary' : 'secondary'}
              onClick={() => setMode('wall')}
            >
              Wall mode
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setWallOrientation((o) => (o === 'H' ? 'V' : 'H'))}
            >
              Ori: {wallOrientation}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setWalls([])}>
              Clear walls
            </Button>
            <Button size="sm" variant="ghost" onClick={() => demoJump('straight')}>
              Demo jump
            </Button>
            <Button size="sm" variant="ghost" onClick={() => demoJump('diagonal')}>
              Demo diagonal
            </Button>
            <Button size="sm" variant="ghost" onClick={() => resetPlayers(playerCount)}>
              Reset pawns
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
