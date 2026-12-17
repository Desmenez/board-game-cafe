import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CANT_STOP_COLUMNS,
  CANT_STOP_COLUMN_LENGTH,
  type CantStopBustInfo,
  type CantStopColumn,
  type CantStopPairingOption,
  type CantStopPlayerView,
  type CantStopPublicPlayer,
} from 'shared';
import { Button, Slider } from '../components/ui';
import '../games/cant-stop/cant-stop.css';
import {
  DEFAULT_CANT_STOP_LAYOUT,
  type CantStopBoardLayout,
  type PercentPos,
} from '../games/cant-stop/boardLayout';
import { GameHistoryDisclosure } from '../components/game-shell';
import { PlayerRosterStrip } from '../components/player-roster';
import { CantStopActionPanel } from '../games/cant-stop/components/CantStopActionPanel';
import { CantStopActivityPanel } from '../games/cant-stop/components/CantStopActivityPanel';
import { CantStopBoard } from '../games/cant-stop/components/CantStopBoard';
import { CantStopBustOverlay } from '../games/cant-stop/components/CantStopBustOverlay';
import { buildCantStopRosterSeats } from '../games/cant-stop/components/cantStopRosterSeats';

type EditTarget =
  | { kind: 'pieceSize' }
  | { kind: 'space'; column: CantStopColumn; space: number; axis: 'left' | 'top' };

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Mid-board crowded space (col 7 · space 6) = 4 colors stacked for offset QA. */
function mockPlayers(): CantStopPublicPlayer[] {
  return [
    {
      id: 'p1',
      name: 'อลิซ',
      color: 'red',
      markers: { 3: 1, 7: 6, 10: 2 },
      claimed: [2],
      claimCount: 1,
    },
    {
      id: 'p2',
      name: 'บ๊อบ',
      color: 'blue',
      markers: { 5: 3, 7: 6, 11: 1 },
      claimed: [12],
      claimCount: 1,
    },
    {
      id: 'p3',
      name: 'ชาลี',
      color: 'green',
      markers: { 4: 2, 7: 6, 8: 5 },
      claimed: [],
      claimCount: 0,
    },
    {
      id: 'p4',
      name: 'ดาณ',
      color: 'yellow',
      markers: { 6: 3, 7: 6, 9: 1 },
      claimed: [],
      claimCount: 0,
    },
  ];
}

function mockBustInfo(
  seq: number,
  lost: Partial<Record<CantStopColumn, number>>,
): CantStopBustInfo {
  return {
    seq,
    playerId: 'p2',
    playerName: 'บ๊อบ',
    color: 'blue',
    dice: [2, 3, 4, 5],
    lostRunners: lost,
  };
}

const DEMO_PAIRINGS: CantStopPairingOption[] = [
  {
    id: 'opt-6-11',
    pairs: [
      [1, 5],
      [5, 6],
    ],
    sums: [6, 11],
    moves: [6, 11],
  },
  {
    id: 'opt-7-10',
    pairs: [
      [2, 5],
      [4, 6],
    ],
    sums: [7, 10],
    moves: [7, 10],
  },
];

function targetValue(layout: CantStopBoardLayout, target: EditTarget): number {
  if (target.kind === 'pieceSize') return layout.pieceSize;
  const pos = layout.columns[target.column]?.[target.space];
  return pos?.[target.axis] ?? 0;
}

function withTarget(
  layout: CantStopBoardLayout,
  target: EditTarget,
  value: number,
): CantStopBoardLayout {
  const next = round(value);
  if (target.kind === 'pieceSize') return { ...layout, pieceSize: next };
  const colSpaces = layout.columns[target.column] ?? [];
  const spaces = colSpaces.map((pos, i) =>
    i === target.space ? ({ ...pos, [target.axis]: next } as PercentPos) : pos,
  );
  return {
    ...layout,
    columns: { ...layout.columns, [target.column]: spaces },
  };
}

export function CantStopLayoutDemoPage() {
  const [layout, setLayout] = useState(() => structuredClone(DEFAULT_CANT_STOP_LAYOUT));
  const [column, setColumn] = useState<CantStopColumn>(7);
  const [space, setSpace] = useState(0);
  const [axis, setAxis] = useState<'left' | 'top'>('top');
  const [editPiece, setEditPiece] = useState(false);
  const [showGuides, setShowGuides] = useState(true);
  const [bustPreview, setBustPreview] = useState(false);
  const [copied, setCopied] = useState(false);
  const [players, setPlayers] = useState(mockPlayers);
  const [runners, setRunners] = useState(
    () => ({ 7: 6, 5: 4, 9: 3 }) as Partial<Record<CantStopColumn, number>>,
  );
  const [bustInfo, setBustInfo] = useState<CantStopBustInfo | null>(null);
  const [bustSeq, setBustSeq] = useState(1);
  const [turnPhase, setTurnPhase] = useState<'roll' | 'choose' | 'decide'>('decide');
  const [hoverOption, setHoverOption] = useState<CantStopPairingOption | null>(null);

  const claimedColumns = useMemo(
    () => ({ 2: 'p1', 12: 'p2' }) as Partial<Record<CantStopColumn, string>>,
    [],
  );

  const view = useMemo((): CantStopPlayerView => {
    const bust = bustPreview ? mockBustInfo(99, { 5: 4, 7: 6, 9: 3 }) : bustInfo;
    return {
      phase: 'playing',
      turnPhase,
      playerOrder: players.map((p) => p.id),
      currentPlayerId: 'p2',
      canAct: true,
      players,
      claimedColumns,
      runners,
      runnerCount: Object.keys(runners).length,
      dice: turnPhase === 'choose' ? [1, 5, 5, 6] : null,
      lastDice: [5, 3, 5, 3],
      pairingOptions: turnPhase === 'choose' ? DEMO_PAIRINGS : [],
      hasRolledThisTurn: true,
      canStop: Object.keys(runners).length > 0,
      canRoll: turnPhase !== 'choose',
      lastEvent: bust
        ? 'บ๊อบ ทอยได้ 2-3-4-5 — บัส! ตัววิ่งหาย หมดตา'
        : 'บ๊อบ หยุด — บันทึกคอลัมน์ 5, 11',
      lastBust: Boolean(bust),
      lastBustInfo: bust,
      log: [],
      result: null,
    };
  }, [players, claimedColumns, runners, bustPreview, bustInfo, turnPhase]);

  const maxSpace = CANT_STOP_COLUMN_LENGTH[column] - 1;
  const safeSpace = Math.min(space, maxSpace);

  const target: EditTarget = editPiece
    ? { kind: 'pieceSize' }
    : { kind: 'space', column, space: safeSpace, axis };

  const bounds = editPiece
    ? { min: 1.5, max: 6, label: 'Piece size %' }
    : {
        min: 0,
        max: 100,
        label: `Col ${column} space ${safeSpace} (${safeSpace === maxSpace ? 'capture' : 'track'}) ${axis}`,
      };

  const updateValue = useCallback(
    (value: number) => setLayout((current) => withTarget(current, target, value)),
    [target],
  );

  const nudge = useCallback(
    (amount: number) => {
      setLayout((current) => {
        const next = Math.min(
          bounds.max,
          Math.max(bounds.min, targetValue(current, target) + amount),
        );
        return withTarget(current, target, next);
      });
    },
    [bounds.max, bounds.min, target],
  );

  const copyJson = useCallback(async () => {
    const body = `export const DEFAULT_CANT_STOP_LAYOUT: CantStopBoardLayout = ${JSON.stringify(layout, null, 2)};\n`;
    await navigator.clipboard.writeText(body);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }, [layout]);

  const advanceRunner = useCallback((col: CantStopColumn) => {
    setRunners((prev) => {
      const max = CANT_STOP_COLUMN_LENGTH[col] - 1;
      const cur = prev[col];
      if (cur == null) return { ...prev, [col]: 1 };
      if (cur >= max) return prev;
      return { ...prev, [col]: cur + 1 };
    });
    setTurnPhase('decide');
    setBustInfo(null);
  }, []);

  const demoStop = useCallback(() => {
    setPlayers((prev) =>
      prev.map((p) => {
        if (p.id !== 'p2') return p;
        const markers = { ...p.markers };
        for (const [colStr, space] of Object.entries(runners)) {
          markers[Number(colStr) as CantStopColumn] = space;
        }
        return { ...p, markers };
      }),
    );
    setRunners({});
    setBustInfo(null);
    setTurnPhase('roll');
  }, [runners]);

  const demoBust = useCallback(() => {
    const lost = { ...runners };
    const seq = bustSeq + 1;
    setBustSeq(seq);
    setBustInfo(mockBustInfo(seq, lost));
    setRunners({});
    setTurnPhase('roll');
  }, [runners, bustSeq]);

  const actionProps = {
    view,
    isMyTurn: true,
    myId: 'p2',
    onRoll: () => setTurnPhase('choose'),
    onStop: demoStop,
    onChoose: (optionId: string) => {
      const option = DEMO_PAIRINGS.find((o) => o.id === optionId);
      if (!option) return;
      for (const col of option.moves) advanceRunner(col);
      setTurnPhase('decide');
    },
    onHighlightOption: setHoverOption,
  };

  const highlightColumns = hoverOption
    ? ([...new Set(hoverOption.moves)] as CantStopColumn[])
    : ([7, 5, 9] as CantStopColumn[]);

  return (
    <div className="cant-stop-demo app-night-page min-h-dvh p-4 text-[var(--text-1)]">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs uppercase tracking-wide text-ink-3">Layout lab</p>
            <h1 className="text-2xl font-semibold">Can&apos;t Stop</h1>
            <p className="text-sm text-ink-3">
              /dev/cant-stop-layout · roster ด้านบน · actions ในแผงขวา (เดสก์ท็อป) / sticky
              ใต้กระดาน (มือถือ)
            </p>
          </div>
          <Link className="text-sm text-[var(--color-pear)] underline" to="/">
            ← Home
          </Link>
        </header>

        <GameHistoryDisclosure
          title={`ผู้เล่น · ${view.players.length} คน`}
          defaultOpen
          className="sticky top-4 z-20"
        >
          <PlayerRosterStrip
            layout="grid"
            myId="p2"
            ariaLabel="สถานะผู้เล่น Can't Stop (demo)"
            seats={buildCantStopRosterSeats(view)}
          />
        </GameHistoryDisclosure>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
          <section className="card min-w-0 flex-1 space-y-3 p-3 sm:p-4">
            <CantStopBoard
              layout={layout}
              players={players}
              claimedColumns={claimedColumns}
              runners={runners}
              currentPlayerId="p2"
              lastBustInfo={view.lastBustInfo}
              showGuides={showGuides}
              highlightColumns={highlightColumns}
              className="mx-auto max-w-2xl"
            >
              <CantStopBustOverlay
                bustInfo={bustPreview || bustInfo ? view.lastBustInfo : null}
                layout={layout}
                forceShow={bustPreview}
              />
            </CantStopBoard>
            <div className="cant-stop-action-dock lg:hidden">
              <CantStopActionPanel {...actionProps} variant="dock" />
            </div>
          </section>

          <CantStopActivityPanel
            view={view}
            actions={<CantStopActionPanel {...actionProps} variant="panel" />}
          />
        </div>

        <section className="card space-y-3 p-4">
          <div className="flex flex-wrap gap-2">
            <Button
              size="xs"
              variant={editPiece ? 'primary' : 'ghost'}
              onClick={() => setEditPiece(true)}
            >
              Piece size
            </Button>
            <Button
              size="xs"
              variant={!editPiece ? 'primary' : 'ghost'}
              onClick={() => setEditPiece(false)}
            >
              Space position
            </Button>
            <Button size="xs" variant="ghost" onClick={() => setShowGuides((v) => !v)}>
              {showGuides ? 'Hide guides' : 'Show guides'}
            </Button>
            <Button
              size="xs"
              variant={bustPreview ? 'primary' : 'ghost'}
              onClick={() => setBustPreview((v) => !v)}
            >
              {bustPreview ? 'Hide bust banner' : 'Preview bust banner'}
            </Button>
            <Button size="xs" variant="ghost" onClick={() => advanceRunner(7)}>
              Advance runner 7
            </Button>
            <Button size="xs" variant="ghost" onClick={() => advanceRunner(5)}>
              Advance runner 5
            </Button>
            <Button
              size="xs"
              variant="ghost"
              onClick={() => {
                setRunners((prev) => {
                  const next = { ...prev };
                  delete next[4];
                  return next;
                });
                window.setTimeout(() => advanceRunner(4), 50);
              }}
            >
              Spawn runner 4 (enter)
            </Button>
            <Button size="xs" variant="ghost" onClick={demoStop}>
              Demo stop → pulse
            </Button>
            <Button size="xs" variant="ghost" onClick={demoBust}>
              Demo bust → fade
            </Button>
            <Button
              size="xs"
              variant="ghost"
              onClick={() => {
                setPlayers(mockPlayers());
                setRunners({ 7: 6, 5: 4, 9: 3 });
                setBustInfo(null);
                setTurnPhase('decide');
              }}
            >
              Reset markers
            </Button>
          </div>

          {!editPiece ? (
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-sm text-ink-2">
                Column{' '}
                <select
                  className="ml-1 rounded border border-rule bg-paper-2 px-2 py-1"
                  value={column}
                  onChange={(e) => {
                    const next = Number(e.target.value) as CantStopColumn;
                    setColumn(next);
                    setSpace(0);
                  }}
                >
                  {CANT_STOP_COLUMNS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm text-ink-2">
                Space{' '}
                <select
                  className="ml-1 rounded border border-rule bg-paper-2 px-2 py-1"
                  value={safeSpace}
                  onChange={(e) => setSpace(Number(e.target.value))}
                >
                  {Array.from({ length: maxSpace + 1 }, (_, i) => (
                    <option key={i} value={i}>
                      {i}
                      {i === maxSpace ? ' (capture)' : i === 0 ? ' (bottom)' : ''}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex gap-1">
                <Button
                  size="xs"
                  variant={axis === 'left' ? 'primary' : 'ghost'}
                  onClick={() => setAxis('left')}
                >
                  left
                </Button>
                <Button
                  size="xs"
                  variant={axis === 'top' ? 'primary' : 'ghost'}
                  onClick={() => setAxis('top')}
                >
                  top
                </Button>
              </div>
            </div>
          ) : null}

          <Slider
            label={bounds.label}
            valueLabel={String(targetValue(layout, target))}
            min={bounds.min}
            max={bounds.max}
            step={0.1}
            value={targetValue(layout, target)}
            onChange={(e) => updateValue(Number(e.target.value))}
            className="max-w-md"
          />

          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="ghost" onClick={() => nudge(-0.5)}>
              −0.5
            </Button>
            <Button size="sm" variant="ghost" onClick={() => nudge(0.5)}>
              +0.5
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setLayout(structuredClone(DEFAULT_CANT_STOP_LAYOUT))}
            >
              Reset
            </Button>
            <Button size="sm" variant="primary" onClick={() => void copyJson()}>
              {copied ? 'Copied!' : 'Copy JSON'}
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
