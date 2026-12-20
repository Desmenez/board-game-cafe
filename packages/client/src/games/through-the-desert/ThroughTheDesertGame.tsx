import { useEffect, useMemo, useState } from 'react';
import { TTD_CAMEL_COLOURS, type TtdAction, type TtdCamelColour, type TtdPlayerView } from 'shared';
import { GameOverModal, GamePlayHeader, GameShell } from '../../components/game-shell';
import { PlayerIdentity } from '../../components/player-avatar';
import { PlayerStatusRail } from '../../components/player-status';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
import { TTD_CAMEL_HEX, TTD_CAMEL_LABEL_TH, TTD_RIDER_HEX, TTD_RIDER_LABEL_TH } from './art';
import { layoutForBoardSide } from './boardLayout';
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

  useEffect(() => {
    if (!isMe || view.phase !== 'place_camels') setSelectedColour(null);
  }, [isMe, view.phase]);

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
      return null;
    }
    return null;
  })();

  const legalHexIds = useMemo(() => {
    if (!isMe) return [] as number[];
    if (view.phase === 'place_leaders') return view.legalLeaderHexIds;
    if (view.phase !== 'place_camels' || !activeColour) return [] as number[];
    return [...(view.legalCamelHexIdsByColour[activeColour] ?? [])];
  }, [activeColour, isMe, view]);

  const selectedLeaderHexId = useMemo(() => {
    if (!activeColour || view.phase !== 'place_camels') return null;
    return (
      view.hexes.find(
        (hex) =>
          hex.piece?.isLeader && hex.piece.playerId === myId && hex.piece.colour === activeColour,
      )?.id ?? null
    );
  }, [activeColour, myId, view.hexes, view.phase]);

  const send = (action: TtdAction) => sendAction(action);

  const onHexClick = (hexId: number) => {
    if (!isMe) return;
    if (view.phase === 'place_leaders') {
      if (!activeColour || !view.legalLeaderHexIds.includes(hexId)) return;
      send({ type: 'place-leader', colour: activeColour, hexId });
      return;
    }
    if (view.phase !== 'place_camels') return;

    const piece = view.hexes.find((hex) => hex.id === hexId)?.piece;
    if (piece?.isLeader && piece.playerId === myId) {
      if (view.legalCamelHexIdsByColour[piece.colour]?.length) {
        setSelectedColour(piece.colour);
      }
      return;
    }

    if (!activeColour || !view.legalCamelHexIdsByColour[activeColour]?.includes(hexId)) return;
    send({ type: 'place-camel', colour: activeColour, hexId });
  };

  const supplyPanel = (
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
              (view.pendingColourBans[0] === myId && !view.bannedColours.includes(c)));
          const selected = activeColour === c;
          const camelPhaseDisplay = view.phase === 'place_camels';
          return (
            <button
              key={c}
              type="button"
              className={cn(
                'ttd-supply__chip',
                selected && 'ttd-supply__chip--selected',
                !selectable && !camelPhaseDisplay && 'ttd-supply__chip--disabled',
                camelPhaseDisplay && 'ttd-supply__chip--display',
              )}
              disabled={!selectable}
              aria-pressed={selected}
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
              <span className="ttd-supply__label">{TTD_CAMEL_LABEL_TH[c]}</span>
              <span className="text-sm font-semibold tabular-nums">{count}</span>
            </button>
          );
        })}
      </div>
      {view.pendingColourBans[0] === myId ? (
        <p className="m-0 text-xs text-[var(--text-muted)]">
          แตะสีคาราวานด้านบนเพื่อเลือกสีที่จะไม่ใช้ในเกมนี้
        </p>
      ) : isMe && view.phase === 'place_leaders' ? (
        <p className="m-0 text-xs text-[var(--text-muted)]">
          แตะสีเพื่อเลือกคาราวาน แล้วแตะช่องที่ไฮไลต์
        </p>
      ) : isMe && view.phase === 'place_camels' ? (
        <p className="m-0 text-xs text-[var(--text-muted)]">
          แตะหัวหน้าอูฐของตัวเองเพื่อเลือกสี แล้วแตะช่องที่ไฮไลต์ — วางต่อจากคาราวานสีเดียวกัน
        </p>
      ) : null}
    </section>
  );

  const iWon = Boolean(view.result?.winners.includes(myId));

  return (
    <GameShell className="ttd-page">
      <GamePlayHeader
        title="Through the Desert"
        className="ttd-header"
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
        leaveLabel="short"
      />

      <PlayerStatusRail
        myId={myId}
        ariaLabel="สถานะผู้เล่น Through the Desert"
        seats={rosterSeats}
      />

      <div className="ttd-layout">
        {supplyPanel}

        <div className="ttd-layout__map min-w-0">
          <ThroughTheDesertBoard
            layout={layoutForBoardSide(view.boardSide)}
            boardSide={view.boardSide}
            smallMap={view.smallMap}
            hexes={view.hexes}
            riderByPlayer={riderByPlayer}
            myId={myId}
            selectedLeaderHexId={selectedLeaderHexId}
            enclosures={view.enclosures}
            legalHexIds={legalHexIds}
            onHexClick={isMe ? onHexClick : undefined}
          />
        </div>

        <div className="ttd-layout__dock">
          <section className="card space-y-2">
            <h3 className="m-0 text-sm font-semibold">คะแนนที่เห็นได้</h3>
            <ul className="m-0 list-none space-y-1 p-0 text-sm">
              {view.players.map((p) => (
                <li key={p.id} className="flex justify-between gap-2">
                  <span className="inline-flex min-w-0 items-center gap-1.5">
                    <span
                      className="ttd-roster-dot"
                      style={{ background: TTD_RIDER_HEX[p.riderColour] }}
                      title={TTD_RIDER_LABEL_TH[p.riderColour]}
                      aria-label={`สีผู้เล่น ${TTD_RIDER_LABEL_TH[p.riderColour]}`}
                    />
                    <PlayerIdentity playerId={p.id} name={p.name} avatarSize={22} />
                  </span>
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
            <section className="card ttd-layout__hint">
              <p className="m-0 text-sm">
                เลือกคาราวานสี <strong>{TTD_CAMEL_LABEL_TH[activeColour]}</strong>{' '}
                แล้วแตะช่องที่ไฮไลต์
              </p>
            </section>
          ) : isMe && view.phase === 'place_camels' ? (
            <section className="card ttd-layout__hint">
              <p className="m-0 text-sm">แตะหัวหน้าอูฐของตัวเองเพื่อดูช่องที่วางได้</p>
            </section>
          ) : null}

          {!isMe && view.phase !== 'game_over' ? (
            <section className="card ttd-layout__hint">
              <p className="m-0 text-sm opacity-70">รอผู้เล่นคนอื่น…</p>
            </section>
          ) : null}

          {view.endAfterTurn ? (
            <section className="card ttd-layout__hint">
              <p className="m-0 text-sm text-amber-200">กองอูฐสีหนึ่งหมด — จบหลังจบตานี้</p>
            </section>
          ) : null}
        </div>
      </div>

      {view.phase === 'game_over' ? (
        <GameOverModal
          titleId="ttd-game-over-title"
          gameId="through-the-desert"
          onLeave={onLeave}
          onRestart={onRestart}
          tone={iWon ? 'win' : 'lose'}
          panelClassName="ttd-game-over-modal"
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
