import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  buildUpOrDownPlayerScore,
  type UpOrDownColumn,
  type UpOrDownPlayerScore,
  type UpOrDownPlayerView,
  type UpOrDownPublicPlayer,
} from 'shared';
import { GameOverModal, GamePlayHeader, GameShell } from '../components/game-shell';
import { PlayerHand, PLAYER_HAND_DOCK_RESERVE_PX, useHandOrder } from '../components/player-hand';
import { PlayerStatusRail } from '../components/player-status';
import { Button, Slider } from '../components/ui';
import { UOD_TITLE } from '../games/up-or-down/art';
import {
  DEFAULT_UP_OR_DOWN_LAYOUT,
  MOBILE_UP_OR_DOWN_LAYOUT,
  type UpOrDownBoardLayout,
} from '../games/up-or-down/boardLayout';
import { UpOrDownCardFace } from '../games/up-or-down/components/UpOrDownCardFace';
import { UpOrDownColumns } from '../games/up-or-down/components/UpOrDownColumns';
import { UpOrDownDisplay } from '../games/up-or-down/components/UpOrDownDisplay';
import { UpOrDownGameOverBody } from '../games/up-or-down/components/UpOrDownGameOverBody';
import { buildUpOrDownRosterSeats } from '../games/up-or-down/components/upOrDownRosterSeats';
import { cn } from '../utils/cn';
import '../games/up-or-down/up-or-down.css';

type EditTarget = keyof UpOrDownBoardLayout;
type Scenario = 'lab' | '2p' | '4p' | 'neighbor' | 'place' | 'scoring';

const TARGETS: { id: EditTarget; label: string; min: number; max: number; step: number }[] = [
  { id: 'ringRadiusPct', label: 'Ring radius %', min: 28, max: 46, step: 0.5 },
  { id: 'cardWidthRem', label: 'Card width (rem)', min: 2.4, max: 4.5, step: 0.05 },
  { id: 'pileGapRem', label: 'Pile gap (rem)', min: 0.2, max: 1.2, step: 0.05 },
  { id: 'ovalRatio', label: 'Oval ratio', min: 1, max: 1.8, step: 0.05 },
];

function cols(...specs: UpOrDownColumn[]): UpOrDownColumn[] {
  return specs;
}

function mockSeat(
  id: string,
  name: string,
  columns: UpOrDownColumn[],
  discardCount: number,
  handCount: number,
): UpOrDownPublicPlayer {
  const discard = Array.from({ length: discardCount }, (_, i) => 100 + i);
  const scored = buildUpOrDownPlayerScore({
    id,
    name,
    hand: [],
    columns,
    discard,
  });
  return {
    id,
    name,
    handCount,
    columns,
    discardCount,
    projectedScore: scored.total,
  };
}

function buildScenario(scenario: Scenario): UpOrDownPlayerView {
  if (scenario === '4p') {
    const players = [
      mockSeat(
        'p1',
        'อลิซ',
        cols(
          { cards: [7, 19, 31], direction: 'ascending' },
          { cards: [40, 28], direction: 'descending' },
          { cards: [12], direction: null },
        ),
        2,
        3,
      ),
      mockSeat(
        'p2',
        'บ๊อบ',
        cols({ cards: [3, 15], direction: 'ascending' }, { cards: [50], direction: null }),
        0,
        3,
      ),
      mockSeat('p3', 'ชาญ', cols({ cards: [8, 2], direction: 'descending' }), 1, 2),
      mockSeat(
        'p4',
        'ดาว',
        cols({ cards: [18], direction: null }, { cards: [22, 34], direction: 'ascending' }),
        4,
        3,
      ),
    ];
    return {
      phase: 'playing',
      gameLength: 'full',
      deckMax: 102,
      playerOrder: players.map((p) => p.id),
      players,
      currentPlayerId: 'p1',
      turnStep: 'play',
      myId: 'p1',
      canAct: true,
      myHand: [8, 22, 41],
      display: [5, 14, 27, 33, 48, 55],
      justPlayedIndex: null,
      legalNeighborIndices: [],
      pendingCard: null,
      faceDownCount: 18,
      faceUpCount: 17,
      faceUpTopCard: 61,
      legalColumnIndices: [],
      canStartNewColumn: false,
      mustDiscardColumn: false,
      lastEvent: 'ตาของอลิซ — เลือกการ์ดจากมือ',
      result: null,
      finalScores: null,
    };
  }

  if (scenario === 'neighbor' || scenario === 'lab') {
    const players = [
      mockSeat(
        'p1',
        'อลิซ',
        cols({ cards: [7, 19], direction: 'ascending' }, { cards: [40], direction: null }),
        1,
        2,
      ),
      mockSeat('p2', 'บ๊อบ', cols({ cards: [3, 15], direction: 'ascending' }), 0, 3),
    ];
    return {
      phase: 'playing',
      gameLength: 'full',
      deckMax: 54,
      playerOrder: players.map((p) => p.id),
      players,
      currentPlayerId: 'p1',
      turnStep: 'take',
      myId: 'p1',
      canAct: true,
      myHand: [22, 41],
      display: [5, 14, 27, 33, 48, 55, 61],
      justPlayedIndex: 3,
      legalNeighborIndices: [2, 4],
      pendingCard: null,
      faceDownCount: 12,
      faceUpCount: 11,
      faceUpTopCard: 18,
      legalColumnIndices: [],
      canStartNewColumn: false,
      mustDiscardColumn: false,
      lastEvent: 'อลิซ เล่น 33 ลงวงแสดง',
      result: null,
      finalScores: null,
    };
  }

  if (scenario === 'place') {
    const players = [
      mockSeat(
        'p1',
        'อลิซ',
        cols(
          { cards: [7, 19, 31], direction: 'ascending' },
          { cards: [40, 28], direction: 'descending' },
          { cards: [12], direction: null },
        ),
        2,
        2,
      ),
      mockSeat('p2', 'บ๊อบ', cols({ cards: [3, 15], direction: 'ascending' }), 0, 3),
    ];
    return {
      phase: 'playing',
      gameLength: 'full',
      deckMax: 54,
      playerOrder: players.map((p) => p.id),
      players,
      currentPlayerId: 'p1',
      turnStep: 'place',
      myId: 'p1',
      canAct: true,
      myHand: [22, 41],
      display: [5, 14, 27, 48, 55, 61],
      justPlayedIndex: null,
      legalNeighborIndices: [],
      pendingCard: 33,
      faceDownCount: 12,
      faceUpCount: 11,
      faceUpTopCard: 18,
      legalColumnIndices: [0, 2],
      canStartNewColumn: false,
      mustDiscardColumn: false,
      lastEvent: 'อลิซ เก็บ 33 จากวงแสดง',
      result: null,
      finalScores: null,
    };
  }

  if (scenario === 'scoring') {
    const seats = [
      {
        id: 'p1',
        name: 'อลิซ',
        hand: [] as number[],
        columns: cols(
          { cards: [1, 7, 13, 19], direction: 'ascending' as const },
          { cards: [40, 28, 16], direction: 'descending' as const },
        ),
        discard: [50, 51, 52],
      },
      {
        id: 'p2',
        name: 'บ๊อบ',
        hand: [] as number[],
        columns: cols(
          { cards: [2, 8, 14], direction: 'ascending' as const },
          { cards: [30], direction: null },
        ),
        discard: [60],
      },
    ];
    const finalScores: UpOrDownPlayerScore[] = seats.map(buildUpOrDownPlayerScore);
    const players = seats.map((s) => mockSeat(s.id, s.name, s.columns, s.discard.length, 0));
    return {
      phase: 'game_over',
      gameLength: 'full',
      deckMax: 54,
      playerOrder: players.map((p) => p.id),
      players,
      currentPlayerId: 'p1',
      turnStep: 'play',
      myId: 'p1',
      canAct: false,
      myHand: [],
      display: [5, 14, 27, 33, 48, 55],
      justPlayedIndex: null,
      legalNeighborIndices: [],
      pendingCard: null,
      faceDownCount: 0,
      faceUpCount: 0,
      faceUpTopCard: null,
      legalColumnIndices: [],
      canStartNewColumn: false,
      mustDiscardColumn: false,
      lastEvent: `เกมจบ — ${finalScores[0]!.name} ชนะด้วย ${finalScores[0]!.total} แต้ม`,
      result: {
        winners: ['p1'],
        reason: `${finalScores[0]!.name} ชนะด้วย ${finalScores[0]!.total} แต้ม`,
      },
      finalScores,
    };
  }

  const players = [
    mockSeat(
      'p1',
      'อลิซ',
      cols(
        { cards: [7, 19, 31], direction: 'ascending' },
        { cards: [40, 28], direction: 'descending' },
        { cards: [12], direction: null },
      ),
      2,
      3,
    ),
    mockSeat(
      'p2',
      'บ๊อบ',
      cols({ cards: [3, 15], direction: 'ascending' }, { cards: [50], direction: null }),
      0,
      3,
    ),
  ];
  return {
    phase: 'playing',
    gameLength: 'full',
    deckMax: 54,
    playerOrder: players.map((p) => p.id),
    players,
    currentPlayerId: 'p1',
    turnStep: 'play',
    myId: 'p1',
    canAct: true,
    myHand: [8, 22, 41],
    display: [5, 14, 27, 33, 48, 55],
    justPlayedIndex: null,
    legalNeighborIndices: [],
    pendingCard: null,
    faceDownCount: 12,
    faceUpCount: 11,
    faceUpTopCard: 18,
    legalColumnIndices: [],
    canStartNewColumn: false,
    mustDiscardColumn: false,
    lastEvent: 'ตาของอลิซ — เลือกการ์ดจากมือ',
    result: null,
    finalScores: null,
  };
}

function useIsNarrow(max = 640) {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${max}px)`);
    const sync = () => setNarrow(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, [max]);
  return narrow;
}

function ScenarioPlay({
  view,
  layoutOverride,
}: {
  view: UpOrDownPlayerView;
  layoutOverride?: UpOrDownBoardLayout;
}) {
  const handOrder = useHandOrder();
  const rosterSeats = useMemo(() => buildUpOrDownRosterSeats(view), [view]);
  const me = view.players.find((p) => p.id === view.myId);
  const opponents = view.players.filter((p) => p.id !== view.myId);
  const narrow = useIsNarrow();
  const layout = layoutOverride ?? (narrow ? MOBILE_UP_OR_DOWN_LAYOUT : DEFAULT_UP_OR_DOWN_LAYOUT);
  const canTake = view.turnStep === 'take' && view.canAct;
  const canPlace = view.turnStep === 'place' && view.canAct;
  const canDraw = view.turnStep === 'draw' && view.canAct;
  const isGameOver = view.phase === 'game_over';
  const showHand = view.myHand.length > 0;

  return (
    <GameShell className="uod-page">
      <GamePlayHeader
        title={UOD_TITLE}
        subtitle={view.lastEvent}
        onLeave={() => {}}
        onRestart={() => {}}
        leaveLabel="short"
      />
      <PlayerStatusRail
        myId={view.myId}
        ariaLabel="สถานะผู้เล่น Up or Down?"
        seats={rosterSeats}
        storageKey="up-or-down.demo.rail"
      />
      <section className="card uod-table space-y-3 p-3 sm:p-4">
        {opponents.length > 0 ? (
          <div className={cn('uod-opponents', `uod-opponents--n${Math.min(opponents.length, 5)}`)}>
            {opponents.map((opp) => (
              <div key={opp.id} className="uod-opp">
                <div className="flex justify-between text-sm">
                  <span className="font-medium">{opp.name}</span>
                  <span className="text-xs text-[var(--text-muted)]">
                    ≈ {opp.projectedScore} · ทิ้ง {opp.discardCount}
                  </span>
                </div>
                <UpOrDownColumns
                  columns={opp.columns}
                  discardCount={opp.discardCount}
                  pendingCard={null}
                  legalColumnIndices={[]}
                  canStartNew={false}
                  mustDiscard={false}
                  interactive={false}
                  compact
                  onPlace={() => {}}
                  onStart={() => {}}
                  onDiscardColumn={() => {}}
                />
              </div>
            ))}
          </div>
        ) : null}
        <UpOrDownDisplay
          layout={layout}
          display={view.display}
          justPlayedIndex={view.justPlayedIndex}
          legalNeighborIndices={view.legalNeighborIndices}
          faceDownCount={view.faceDownCount}
          faceUpCount={view.faceUpCount}
          faceUpTopCard={view.faceUpTopCard}
          canTake={canTake}
          canDraw={canDraw}
          stacksOnMobile={narrow && !layoutOverride}
          onTake={() => {}}
          onDrawFaceDown={() => {}}
          onDrawFaceUp={() => {}}
        />
        {canPlace && view.pendingCard != null ? (
          <div className="uod-pending">
            <UpOrDownCardFace n={view.pendingCard} />
            <div className="text-sm font-medium">ใบที่เก็บ: {view.pendingCard}</div>
          </div>
        ) : null}
        {me ? (
          <div className="uod-me">
            <UpOrDownColumns
              columns={me.columns}
              discardCount={me.discardCount}
              pendingCard={canPlace ? view.pendingCard : null}
              legalColumnIndices={canPlace ? view.legalColumnIndices : []}
              canStartNew={canPlace && view.canStartNewColumn}
              mustDiscard={canPlace && view.mustDiscardColumn}
              interactive={canPlace}
              onPlace={() => {}}
              onStart={() => {}}
              onDiscardColumn={() => {}}
            />
          </div>
        ) : null}
      </section>
      {showHand ? (
        <>
          <div
            className="uod-hand-clearance"
            style={{
              ['--uod-hand-reserve' as string]: `${PLAYER_HAND_DOCK_RESERVE_PX + 96}px`,
            }}
            aria-hidden
          />
          <PlayerHand
            {...handOrder}
            cards={view.myHand}
            getCardId={(n: number) => String(n)}
            dragMode="reorder"
            dockPeek={false}
            className="uod-player-hand"
            renderCard={({ card }) => <UpOrDownCardFace n={card} className="!w-full" />}
            aria-label="มือของคุณ"
          />
        </>
      ) : null}
      {isGameOver ? (
        <GameOverModal
          titleId="uod-demo-over"
          gameId="up-or-down"
          onLeave={() => {}}
          onRestart={() => {}}
          tone="win"
        >
          <UpOrDownGameOverBody view={view} myId={view.myId} />
        </GameOverModal>
      ) : null}
    </GameShell>
  );
}

export function UpOrDownLayoutDemoPage() {
  const [params] = useSearchParams();
  const scenario = (params.get('scenario') as Scenario | null) ?? 'lab';
  const [layout, setLayout] = useState<UpOrDownBoardLayout>({ ...DEFAULT_UP_OR_DOWN_LAYOUT });
  const [target, setTarget] = useState<EditTarget>('ringRadiusPct');
  const [copied, setCopied] = useState(false);
  const labView = useMemo(() => buildScenario('neighbor'), []);

  const onCopy = useCallback(async () => {
    const json = JSON.stringify(layout, null, 2);
    await navigator.clipboard.writeText(json);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }, [layout]);

  if (scenario !== 'lab') {
    return (
      <div data-scenario={scenario}>
        <ScenarioPlay view={buildScenario(scenario)} />
      </div>
    );
  }

  const meta = TARGETS.find((t) => t.id === target)!;

  return (
    <div className="page app-night-page uod-page min-h-dvh p-4">
      <div className="mx-auto flex max-w-5xl flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-xl font-extrabold">Up or Down? · Layout lab</h1>
            <p className="text-sm text-[var(--text-muted)]">
              ปรับวงแสดง / ขนาดการ์ด แล้ว Copy JSON ไปวางใน <code>boardLayout.ts</code>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setLayout({ ...DEFAULT_UP_OR_DOWN_LAYOUT })}
            >
              Reset
            </Button>
            <Button type="button" onClick={() => void onCopy()}>
              {copied ? 'Copied!' : 'Copy JSON'}
            </Button>
            <Link className="ui-btn ui-btn--outline" to="/">
              Home
            </Link>
          </div>
        </div>

        <div className="card space-y-3 p-3">
          <div className="flex flex-wrap gap-2">
            {TARGETS.map((t) => (
              <Button
                key={t.id}
                type="button"
                size="sm"
                variant={target === t.id ? 'primary' : 'secondary'}
                onClick={() => setTarget(t.id)}
              >
                {t.label}
              </Button>
            ))}
          </div>
          <Slider
            label={meta.label}
            valueLabel={String(layout[target])}
            min={meta.min}
            max={meta.max}
            step={meta.step}
            value={layout[target]}
            onChange={(e) => setLayout((prev) => ({ ...prev, [target]: Number(e.target.value) }))}
          />
        </div>

        <div className="card space-y-3 p-3">
          <p className="text-sm font-medium">วงแสดง (mock · ขั้นเลือกข้างเคียง)</p>
          <UpOrDownDisplay
            layout={layout}
            display={labView.display}
            justPlayedIndex={labView.justPlayedIndex}
            legalNeighborIndices={labView.legalNeighborIndices}
            faceDownCount={labView.faceDownCount}
            faceUpCount={labView.faceUpCount}
            faceUpTopCard={labView.faceUpTopCard}
            canTake
            canDraw={false}
            onTake={() => {}}
            onDrawFaceDown={() => {}}
            onDrawFaceUp={() => {}}
          />
        </div>

        <pre className="overflow-auto rounded-md bg-black/30 p-3 text-xs">
          {JSON.stringify(layout, null, 2)}
        </pre>
      </div>
    </div>
  );
}
