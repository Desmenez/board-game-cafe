import { useMemo, useState } from 'react';
import { TTD_CAMEL_COLOURS, type TtdAction, type TtdCamelColour, type TtdPlayerView } from 'shared';
import {
  GameHistoryDisclosure,
  GameOverModal,
  GamePlayHeader,
  GameShell,
} from '../../components/game-shell';
import { PlayerIdentity } from '../../components/player-avatar';
import { PlayerRosterStrip } from '../../components/player-roster';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
import { TTD_CAMEL_HEX, TTD_CAMEL_LABEL_TH } from './art';
import { DEFAULT_THROUGH_THE_DESERT_LAYOUT } from './boardLayout';
import { ThroughTheDesertBoard } from './components/ThroughTheDesertBoard';
import { ThroughTheDesertGameOverBody } from './components/ThroughTheDesertGameOverBody';
import { buildThroughTheDesertRosterSeats } from './components/throughTheDesertRosterSeats';
import './through-the-desert.css';

type Props = {
  gameState: TtdPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

function phaseSubtitle(view: TtdPlayerView): string {
  if (view.phase === 'game_over') return 'เกมจบแล้ว';
  if (view.pendingColourBans.length > 0) {
    const ban = view.players.find((p) => p.id === view.pendingColourBans[0]);
    return `${ban?.name ?? '…'} เลือกสีคาราวานที่จะไม่ใช้`;
  }
  const active = view.players.find((p) => p.id === view.activePlayerId);
  const name = active?.name ?? '…';
  if (view.phase === 'place_leaders') return `${name} วางลีดเดอร์`;
  return `${name} วางอูฐ · เหลือ ${view.camelsLeftThisTurn} ตัวในตา`;
}

export function ThroughTheDesertGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const isMe = view.canAct && view.phase !== 'game_over';
  useYourTurnToast(isMe, view.phase !== 'game_over');

  const [selectedColour, setSelectedColour] = useState<TtdCamelColour | null>(null);

  const me = view.players.find((p) => p.id === myId);
  const rosterSeats = useMemo(() => buildThroughTheDesertRosterSeats(view), [view]);
  const riderByPlayer = useMemo(
    () => Object.fromEntries(view.players.map((p) => [p.id, p.riderColour])),
    [view.players],
  );

  const activeColour: TtdCamelColour | null = (() => {
    if (!isMe) return null;
    if (view.phase === 'place_leaders' && view.pendingColourBans.length === 0) {
      if (selectedColour && view.legalLeaderColours.includes(selectedColour)) return selectedColour;
      return view.legalLeaderColours[0] ?? null;
    }
    if (view.phase === 'place_camels') {
      if (selectedColour && view.legalCamelHexIdsByColour[selectedColour]?.length) {
        return selectedColour;
      }
      const first = TTD_CAMEL_COLOURS.find((c) => view.legalCamelHexIdsByColour[c]?.length);
      return first ?? null;
    }
    return null;
  })();

  const legalHexIds = useMemo(() => {
    if (!isMe || !activeColour) return [] as number[];
    if (view.phase === 'place_leaders') return view.legalLeaderHexIds;
    return view.legalCamelHexIdsByColour[activeColour] ?? [];
  }, [isMe, activeColour, view]);

  const send = (action: TtdAction) => sendAction(action);

  const onHexClick = (hexId: number) => {
    if (!isMe || !activeColour) return;
    if (view.phase === 'place_leaders') {
      if (!view.legalLeaderHexIds.includes(hexId)) return;
      send({ type: 'place-leader', colour: activeColour, hexId });
      return;
    }
    if (view.phase === 'place_camels') {
      if (!view.legalCamelHexIdsByColour[activeColour]?.includes(hexId)) return;
      send({ type: 'place-camel', colour: activeColour, hexId });
    }
  };

  const iWon = Boolean(view.result?.winners.includes(myId));

  return (
    <GameShell className="ttd-page">
      <GamePlayHeader
        title="Through the Desert"
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-2">
            <span>{phaseSubtitle(view)}</span>
            {view.phase !== 'game_over' && view.lastEvent ? (
              <span className="text-xs opacity-70 line-clamp-1">{view.lastEvent}</span>
            ) : null}
          </span>
        }
        onLeave={onLeave}
        onRestart={onRestart}
      />

      <GameHistoryDisclosure
        title={`ผู้เล่น · ${view.players.length} คน`}
        defaultOpen
        className="ttd-roster sticky top-4 z-20"
      >
        <div
          className="ttd-roster-fit"
          data-roster-count={Math.min(Math.max(view.players.length, 1), 5)}
        >
          <PlayerRosterStrip
            layout="grid"
            myId={myId}
            ariaLabel="สถานะผู้เล่น Through the Desert"
            seats={rosterSeats}
          />
        </div>
      </GameHistoryDisclosure>

      <div className="flex flex-col gap-3 md:flex-row md:items-start">
        <div className="min-w-0 flex-1">
          <ThroughTheDesertBoard
            layout={DEFAULT_THROUGH_THE_DESERT_LAYOUT}
            hexes={view.hexes}
            riderByPlayer={riderByPlayer}
            smallMap={view.smallMap}
            legalHexIds={legalHexIds}
            showWaterValues
            onHexClick={isMe ? onHexClick : undefined}
          />
        </div>

        <aside className="flex w-full shrink-0 flex-col gap-3 md:w-72 lg:w-80">
          <section className="card space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="m-0 text-sm font-semibold">กองอูฐร่วม</h3>
              {view.phase === 'place_camels' ? (
                <span className="text-xs opacity-70">เหลือในตา {view.camelsLeftThisTurn}</span>
              ) : null}
            </div>
            <div className="ttd-supply">
              {TTD_CAMEL_COLOURS.map((c) => {
                const count = view.supply[c];
                const selectable =
                  isMe &&
                  ((view.phase === 'place_leaders' &&
                    view.pendingColourBans.length === 0 &&
                    view.legalLeaderColours.includes(c)) ||
                    (view.phase === 'place_camels' &&
                      Boolean(view.legalCamelHexIdsByColour[c]?.length)) ||
                    (view.pendingColourBans[0] === myId && !view.bannedColours.includes(c)));
                const selected = activeColour === c;
                return (
                  <button
                    key={c}
                    type="button"
                    className={cn(
                      'ttd-supply__chip',
                      selected && 'ttd-supply__chip--selected',
                      !selectable && 'ttd-supply__chip--disabled',
                    )}
                    disabled={!selectable}
                    onClick={() => {
                      if (view.pendingColourBans[0] === myId) {
                        send({ type: 'ban-colour', colour: c });
                        return;
                      }
                      setSelectedColour(c);
                    }}
                    title={TTD_CAMEL_LABEL_TH[c]}
                  >
                    <span
                      className="ttd-supply__swatch"
                      style={{ background: TTD_CAMEL_HEX[c] }}
                      aria-hidden
                    />
                    <span className="text-[0.65rem]">{TTD_CAMEL_LABEL_TH[c]}</span>
                    <span className="text-sm font-semibold tabular-nums">{count}</span>
                  </button>
                );
              })}
            </div>
            {view.pendingColourBans[0] === myId ? (
              <p className="m-0 text-xs text-[var(--text-muted)]">
                แตะสีคาราวานด้านบนเพื่อเลือกสีที่จะไม่ใช้ในเกมนี้
              </p>
            ) : null}
          </section>

          <section className="card space-y-2">
            <h3 className="m-0 text-sm font-semibold">คะแนนที่เห็นได้</h3>
            <ul className="m-0 list-none space-y-1 p-0 text-sm">
              {view.players.map((p) => (
                <li key={p.id} className="flex justify-between gap-2">
                  <PlayerIdentity playerId={p.id} name={p.name} avatarSize={22} />
                  <span className="tabular-nums opacity-90">
                    โอเอซิส {p.oasisPoints}
                    {p.areaPointsPreview > 0 ? ` · พื้นที่ ~${p.areaPointsPreview}` : ''}
                    {p.id === myId && p.waterTokenCount > 0
                      ? ` · น้ำ ${view.privateWaterTokens.reduce((a, b) => a + b, 0)}`
                      : p.waterTokenCount > 0
                        ? ` · น้ำ×${p.waterTokenCount}`
                        : ''}
                  </span>
                </li>
              ))}
            </ul>
            {me ? (
              <p className="m-0 text-[0.7rem] opacity-60">
                โทเคนน้ำของคนอื่นซ่อนค่าไว้จนจบเกม — คุณเห็นค่าของตัวเอง
              </p>
            ) : null}
          </section>

          {isMe && view.phase === 'place_camels' && activeColour ? (
            <section className="card">
              <p className="m-0 text-sm">
                เลือกสี <strong>{TTD_CAMEL_LABEL_TH[activeColour]}</strong> แล้วแตะช่องที่ไฮไลต์
              </p>
            </section>
          ) : null}

          {!isMe && view.phase !== 'game_over' ? (
            <section className="card">
              <p className="m-0 text-sm opacity-70">รอผู้เล่นคนอื่น…</p>
            </section>
          ) : null}

          {view.endAfterTurn ? (
            <section className="card">
              <p className="m-0 text-sm text-amber-200">กองอูฐสีหนึ่งหมด — จบหลังจบตานี้</p>
            </section>
          ) : null}
        </aside>
      </div>

      {view.phase === 'game_over' ? (
        <GameOverModal
          titleId="ttd-game-over-title"
          gameId="through-the-desert"
          onLeave={onLeave}
          onRestart={onRestart}
          tone={iWon ? 'win' : 'lose'}
        >
          <h2 id="ttd-game-over-title" className="font-display text-xl font-extrabold">
            {iWon ? 'คุณชนะ!' : 'เกมจบแล้ว'}
          </h2>
          <ThroughTheDesertGameOverBody view={view} myId={myId} />
        </GameOverModal>
      ) : null}
    </GameShell>
  );
}
