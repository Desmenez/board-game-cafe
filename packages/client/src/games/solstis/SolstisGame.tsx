import { useEffect, useMemo, useState } from 'react';
import {
  SOLSTIS_SPIRIT_DEFS,
  SOLSTIS_TITLE,
  landMatchesDisplay,
  solstisHandSelectMode,
  solstisUnmatchedHandPrompt,
  type SolstisAction,
  type SolstisLandTileId,
  type SolstisPlayerView,
  type SolstisSpiritId,
} from 'shared';
import { GameSoundButton } from '../../components/game-motion/GameSoundButton';
import { GameOverModal, GamePlayHeader, GameShell } from '../../components/game-shell';
import { PlayerHand, useHandOrder } from '../../components/player-hand';
import { PlayerIdentity } from '../../components/player-avatar';
import { PlayerStatusRail } from '../../components/player-status';
import type { RosterSeat } from '../../components/player-roster';
import { Badge, Button, Dialog } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
import {
  SOLSTIS_UI_TITLE_TH,
  solstisImgOnError,
  solstisLandBack,
  solstisLandLabel,
  solstisLandUrl,
  solstisRainbowUrl,
  solstisSpiritBack,
  solstisSpiritEffect,
  solstisSpiritLabel,
  solstisSpiritUrl,
  solstisSpiritsReference,
} from './art';
import { DEFAULT_SOLSTIS_LAYOUT } from './boardLayout';
import { SolstisPanorama } from './components/SolstisPanorama';
import { SolstisPile } from './components/SolstisPile';
import { SolstisSpiritCard } from './components/SolstisSpiritCard';
import { SolstisTile } from './components/SolstisTile';
import { useSolstisMotion } from './useSolstisMotion';
import './solstis.css';

type Props = {
  gameState: SolstisPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

type ZoomTarget =
  | { kind: 'land'; tileId: SolstisLandTileId; label: string }
  | { kind: 'rainbow'; label: string }
  | { kind: 'spirit'; spiritId: SolstisSpiritId; label: string }
  | { kind: 'reference' };

const PHASE_LABEL: Record<string, string> = {
  turn: 'เลือกกระเบื้องจากมือ',
  capture: 'เลือกกระเบื้องที่จะจับ',
  second_chance_capture: 'โอกาสที่สอง — เลือกกระเบื้องที่จะจับ',
  place_rainbow: 'วางสายรุ้ง',
  spirit_encounter: 'พบวิญญาณ',
  spirit_choose: 'เลือกวิญญาณ',
  place_spirit: 'วางวิญญาณบนสี่เหลี่ยม',
  spirit_effect: 'ใช้พลังวิญญาณ',
  end_evil_cover: 'เลือกวิญญาณที่ถูกทับ',
  game_over: 'เกมจบ',
};

export function SolstisGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const layout = DEFAULT_SOLSTIS_LAYOUT;
  const isGameOver = view.phase === 'game_over';
  const awaitingMe = view.canAct && !isGameOver;
  useYourTurnToast(awaitingMe, !isGameOver);
  const motion = useSolstisMotion(view);

  const [selectedHand, setSelectedHand] = useState<string | null>(null);
  const [zoom, setZoom] = useState<ZoomTarget | null>(null);
  const [showReference, setShowReference] = useState(false);

  useEffect(() => {
    setSelectedHand(null);
  }, [view.phase, view.eventSeq, view.pending?.kind]);

  const send = (action: SolstisAction) => sendAction(action);
  const handOrder = useHandOrder();

  const eligibleForSelected = useMemo(() => {
    if (!selectedHand) return new Set<number>();
    const set = new Set<number>();
    view.display.forEach((d, i) => {
      if (landMatchesDisplay(selectedHand as SolstisLandTileId, d.faceUp)) set.add(i);
    });
    return set;
  }, [selectedHand, view.display]);

  const pendingCaptureIndexes = useMemo(() => {
    if (view.pending?.kind === 'capture' && view.pending.playerId === myId) {
      return new Set(view.pending.eligibleStackIndexes);
    }
    if (view.pending?.kind === 'spirit_effect' && view.pending.effect.type === 'beetle') {
      return new Set(view.pending.effect.eligibleStackIndexes);
    }
    return new Set<number>();
  }, [view.pending, myId]);

  const currentSeat = view.seats.find((s) => s.id === view.currentPlayerId);
  const rosterSeats: RosterSeat[] = view.seats.map((s) => ({
    id: s.id,
    name: s.name,
    active: view.canAct ? s.id === myId && awaitingMe : s.isCurrent,
    badges: (
      <span className="flex flex-wrap gap-1">
        {s.id === myId ? (
          <Badge size="sm" variant="outline">
            คุณ
          </Badge>
        ) : null}
        <Badge size="sm" variant="outline">
          มือ {s.handCount}
        </Badge>
        {view.evilHolderId === s.id ? (
          <Badge size="sm" variant="outline">
            วิญญาณชั่วร้าย
          </Badge>
        ) : null}
      </span>
    ),
    status: (
      <span className="text-xs text-[var(--text-muted)]">
        วิญญาณ {s.placedSpirits.length}
        {s.asideRainbows > 0 ? ` · สายรุ้งพัก ${s.asideRainbows}` : ''}
      </span>
    ),
    compact: (
      <span className="tabular-nums">
        {s.handCount}·{s.placedSpirits.length}
      </span>
    ),
  }));

  const handMode = solstisHandSelectMode(view.phase, view.pending);
  const deerHandActive = handMode === 'deer_play';

  const onHandSelect = (tileId: string) => {
    if (!awaitingMe) return;
    if (handMode === 'deer_play') {
      send({ type: 'deer_play', tileId: tileId as SolstisLandTileId });
      return;
    }
    if (handMode !== 'select') return;
    setSelectedHand((cur) => (cur === tileId ? null : tileId));
  };

  const playSelected = () => {
    if (!selectedHand || !awaitingMe) return;
    send({ type: 'play_tile', tileId: selectedHand as SolstisLandTileId });
  };

  const prompt = (() => {
    if (!awaitingMe) return null;
    if (view.phase === 'turn') {
      if (!selectedHand) return 'เลือกกระเบื้องจากมือ';
      if (eligibleForSelected.size > 0) {
        return 'มีกระเบื้องที่จับได้ — กด «เล่น» แล้วเลือกจากแถวแสดง';
      }
      return solstisUnmatchedHandPrompt(view.landDrawCount);
    }
    if (view.pending?.kind === 'capture') return 'เลือกกระเบื้องหน้าขึ้นจากแถวแสดงเพื่อจับ';
    if (view.pending?.kind === 'place_rainbow') return 'คลิกช่องว่างที่ไฮไลต์เพื่อวางสายรุ้ง';
    if (view.pending?.kind === 'spirit_encounter') return 'จั่ววิญญาณ 2 ตน หรือเลือกจากกองหน้าขึ้น';
    if (view.pending?.kind === 'spirit_choose') return 'เลือกวิญญาณที่จะเก็บ';
    if (view.pending?.kind === 'place_spirit') return 'คลิกสี่เหลี่ยม 2×2 เพื่อวางวิญญาณ';
    if (view.pending?.kind === 'spirit_effect') {
      if (view.pending.effect.type === 'deer') return 'เลือกกระเบื้องจากมือวางลงพาโนรามา';
      if (view.pending.effect.type === 'beetle') return 'เลือกกระเบื้องจากแถวแสดง';
    }
    if (view.pending?.kind === 'end_evil_cover') return 'เลือกวิญญาณของคู่แข่งที่จะถูกทับ';
    return PHASE_LABEL[view.phase] ?? null;
  })();

  const iWon = Boolean(view.result?.winners.includes(myId));
  const zoomSrc =
    zoom?.kind === 'land'
      ? solstisLandUrl(zoom.tileId)
      : zoom?.kind === 'rainbow'
        ? solstisRainbowUrl()
        : zoom?.kind === 'spirit'
          ? solstisSpiritUrl(zoom.spiritId)
          : zoom?.kind === 'reference'
            ? solstisSpiritsReference()
            : '';

  return (
    <GameShell className="solstis-page min-w-0 overflow-x-clip">
      <GamePlayHeader
        title={SOLSTIS_TITLE}
        subtitle={
          <span className="inline-flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
            {currentSeat ? (
              <>
                <span className="truncate sm:hidden">
                  {currentSeat.name}
                  {awaitingMe ? ' · ตาคุณ' : ''}
                </span>
                <span className="hidden sm:inline-flex">
                  <PlayerIdentity
                    playerId={currentSeat.id}
                    name={currentSeat.name}
                    avatarSize={28}
                    secondary={awaitingMe ? 'ตาของคุณ' : undefined}
                  />
                </span>
              </>
            ) : null}
            <span className="truncate text-[var(--text-muted)] sm:text-[var(--text-secondary)]">
              <span className="hidden sm:inline">{SOLSTIS_UI_TITLE_TH} · </span>
              {PHASE_LABEL[view.phase] ?? view.phase}
            </span>
          </span>
        }
        trailing={
          <span className="inline-flex items-center gap-1.5 sm:gap-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setShowReference(true)}
            >
              คู่มือวิญญาณ
            </Button>
            <GameSoundButton sound={motion.sound} mute={motion.mute} />
            {view.lastEvent ? (
              <p className="hidden max-w-xs text-xs opacity-70 line-clamp-2 sm:block">
                {view.lastEvent}
              </p>
            ) : null}
          </span>
        }
        onLeave={onLeave}
        onRestart={onRestart}
      />

      <PlayerStatusRail
        myId={myId}
        ariaLabel="สถานะผู้เล่น Solstis"
        seats={rosterSeats}
        storageKey="solstis.player-status.compact"
      />

      {prompt ? (
        <div className="mb-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm">
          {prompt}
          {view.phase === 'turn' && awaitingMe && selectedHand ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {eligibleForSelected.size > 0 || view.landDrawCount > 0 ? (
                <Button type="button" size="sm" onClick={playSelected}>
                  เล่น {solstisLandLabel(selectedHand as SolstisLandTileId)}
                </Button>
              ) : null}
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => setSelectedHand(null)}
              >
                ยกเลิก
              </Button>
            </div>
          ) : null}
          {view.phase === 'turn' &&
          awaitingMe &&
          view.landDrawCount === 0 &&
          !view.you?.hand.some((t) => view.display.some((d) => landMatchesDisplay(t, d.faceUp))) ? (
            <div className="mt-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => send({ type: 'skip_turn' })}
              >
                ข้ามเทิร์น
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="solstis-piles mb-3">
        <SolstisPile
          kind="land"
          count={view.landDrawCount}
          backUrl={solstisLandBack()}
          label="กองทิวทัศน์"
          widthRem={layout.pileWidthRem}
        />
        <SolstisPile
          kind="spirit"
          count={view.spiritDrawCount}
          backUrl={solstisSpiritBack()}
          label="กองวิญญาณ"
          widthRem={layout.pileWidthRem}
        />
        <SolstisPile
          kind="rainbow"
          count={view.rainbowSupply}
          backUrl={solstisRainbowUrl()}
          label="สายรุ้ง"
          widthRem={layout.pileWidthRem}
        />
        {view.deerDrawBonus ? (
          <span className="shrink-0 self-center text-xs text-[var(--text-muted)] sm:text-sm">
            กวาง: จั่ว 2 ท้ายเทิร์น
          </span>
        ) : null}
        {view.marmotExtraTurn ? (
          <span className="shrink-0 self-center text-xs text-[var(--text-muted)] sm:text-sm">
            มาร์มอต: เทิร์นพิเศษรออยู่
          </span>
        ) : null}
      </div>

      <section className="card mb-3 min-w-0 space-y-3 p-3 sm:p-4">
        <h3 className="text-sm font-semibold sm:text-base">แถวแสดง</h3>
        {/* Mobile: swipe ~108px tiles (fit above peek dock); tablet 3-across; desktop 6-across. */}
        <div className="solstis-display -mx-1 flex gap-2.5 overflow-x-auto overscroll-x-contain px-1 pb-2 sm:gap-3 sm:pb-3 md:mx-0 md:grid md:grid-cols-3 md:gap-3 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-6">
          {view.display.map((stack, i) => {
            const eligible =
              pendingCaptureIndexes.has(i) ||
              (view.phase === 'turn' && selectedHand !== null && eligibleForSelected.has(i));
            const clickable =
              awaitingMe &&
              ((view.pending?.kind === 'capture' && pendingCaptureIndexes.has(i)) ||
                (view.pending?.kind === 'spirit_effect' &&
                  view.pending.effect.type === 'beetle' &&
                  pendingCaptureIndexes.has(i)));
            const label = solstisLandLabel(stack.faceUp);
            return (
              <div
                key={`${stack.faceUp}-${i}`}
                className="solstis-display__tile relative w-[6.75rem] shrink-0 sm:w-[8.5rem] md:mx-auto md:w-full md:min-w-0"
                style={{ maxWidth: `${layout.displayTileWidthRem}rem` }}
              >
                {stack.hasFaceDown ? (
                  <div
                    className="pointer-events-none absolute -bottom-1 left-1 right-1 z-0 overflow-hidden rounded-md opacity-80"
                    style={{ aspectRatio: '763/1140' }}
                    aria-hidden
                  >
                    <img
                      src={solstisLandBack()}
                      alt=""
                      className="h-full w-full object-cover"
                      onError={solstisImgOnError}
                    />
                  </div>
                ) : null}
                <div className="relative z-[1]">
                  <SolstisTile
                    tileId={stack.faceUp}
                    eligible={eligible}
                    onClick={
                      clickable
                        ? () => {
                            if (view.pending?.kind === 'spirit_effect') {
                              send({ type: 'beetle_take', displayIndex: i });
                            } else {
                              send({ type: 'choose_capture', displayIndex: i });
                            }
                          }
                        : undefined
                    }
                    onZoom={() =>
                      setZoom({
                        kind: 'land',
                        tileId: stack.faceUp,
                        label,
                      })
                    }
                  />
                  {/* Caption on-tile so overflow-x scroll does not clip it. */}
                  <span className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] bg-black/60 px-1 py-1 text-center text-[0.7rem] font-medium leading-tight text-white sm:text-xs">
                    {label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        {view.display.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">แถวแสดงว่าง</p>
        ) : null}
      </section>

      {(view.spiritFaceUp.length > 0 ||
        view.pending?.kind === 'spirit_encounter' ||
        view.pending?.kind === 'spirit_choose' ||
        view.pending?.kind === 'place_spirit') && (
        <section className="card mb-3 space-y-2 p-3">
          <h3 className="text-sm font-semibold">วิญญาณ</h3>
          {view.pending?.kind === 'spirit_encounter' && view.pending.playerId === myId ? (
            <div className="flex flex-wrap items-start gap-2">
              {view.spiritDrawCount > 0 ? (
                <Button type="button" size="sm" onClick={() => send({ type: 'spirit_draw_two' })}>
                  จั่ว 2 ตน
                </Button>
              ) : null}
              {view.spiritFaceUp.map((id) => (
                <SolstisSpiritCard
                  key={id}
                  spiritId={id}
                  showEffect
                  widthRem={7}
                  onClick={() => send({ type: 'spirit_take_face_up', spiritId: id })}
                />
              ))}
            </div>
          ) : null}
          {view.pending?.kind === 'spirit_choose' && view.pending.playerId === myId ? (
            <div className="flex flex-wrap gap-3">
              {view.pending.drawn.map((id) => (
                <SolstisSpiritCard
                  key={id}
                  spiritId={id}
                  showEffect
                  widthRem={7.5}
                  onClick={() => send({ type: 'spirit_keep', spiritId: id })}
                />
              ))}
            </div>
          ) : null}
          {view.pending?.kind === 'place_spirit' && view.pending.playerId === myId ? (
            <div className="flex flex-wrap items-center gap-3">
              <SolstisSpiritCard spiritId={view.pending.spiritId} showEffect widthRem={7} />
              <p className="text-sm text-[var(--text-muted)]">เลือกสี่เหลี่ยม 2×2 บนพาโนรามา</p>
            </div>
          ) : null}
          {view.spiritFaceUp.length > 0 && view.pending?.kind !== 'spirit_encounter' ? (
            <div className="flex flex-wrap gap-2.5">
              {view.spiritFaceUp.map((id) => (
                <SolstisSpiritCard
                  key={`fu-${id}`}
                  spiritId={id}
                  widthRem={5.5}
                  onClick={() =>
                    setZoom({ kind: 'spirit', spiritId: id, label: solstisSpiritLabel(id) })
                  }
                />
              ))}
            </div>
          ) : null}
        </section>
      )}

      {view.pending?.kind === 'end_evil_cover' && view.pending.chooserId === myId ? (
        <section className="card mb-3 space-y-2 p-3">
          <h3 className="text-sm font-semibold">เลือกวิญญาณที่ถูกทับ</h3>
          <div className="flex flex-wrap gap-3">
            {view.seats
              .find((s) => s.id === (view.pending as { holderId: string }).holderId)
              ?.placedSpirits.filter((p) => p.spiritId !== 'evil')
              .map((p) => (
                <SolstisSpiritCard
                  key={p.squareKey}
                  spiritId={p.spiritId}
                  showEffect
                  widthRem={7}
                  onClick={() => send({ type: 'evil_cover', spiritId: p.spiritId })}
                />
              ))}
          </div>
        </section>
      ) : null}

      <div className="grid min-w-0 gap-3 lg:grid-cols-2">
        {view.seats.map((s) => {
          const isMe = s.id === myId;
          const rainbowTargets =
            isMe && view.pending?.kind === 'place_rainbow' ? view.validRainbowPositions : [];
          const spiritTargets =
            isMe && view.pending?.kind === 'place_spirit' ? view.validSpiritSquares : [];
          return (
            <SolstisPanorama
              key={s.id}
              className="min-w-0"
              title={isMe ? `พาโนรามาของคุณ (${s.name})` : `พาโนรามาของ ${s.name}`}
              panorama={s.panorama}
              placedSpirits={s.placedSpirits}
              layout={layout}
              highlightPositions={rainbowTargets}
              highlightSquares={spiritTargets}
              onCellClick={
                isMe && view.pending?.kind === 'place_rainbow'
                  ? (row, column) => send({ type: 'place_rainbow', row, column })
                  : undefined
              }
              onSquareClick={
                isMe && view.pending?.kind === 'place_spirit'
                  ? (squareKey) => send({ type: 'place_spirit', squareKey })
                  : undefined
              }
              onTileZoom={(payload) => {
                if (payload.kind === 'rainbow') {
                  setZoom({ kind: 'rainbow', label: 'สายรุ้ง' });
                } else if (payload.tileId) {
                  setZoom({
                    kind: 'land',
                    tileId: payload.tileId,
                    label: solstisLandLabel(payload.tileId),
                  });
                }
              }}
            />
          );
        })}
      </div>

      <details className="mt-3 text-xs text-[var(--text-muted)]">
        <summary className="cursor-pointer">คำอธิบายวิญญาณ</summary>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => setShowReference(true)}
          >
            เปิดภาพอ้างอิงวิญญาณ
          </Button>
        </div>
        <ul className="mt-2 grid gap-1 sm:grid-cols-2">
          {(Object.keys(SOLSTIS_SPIRIT_DEFS) as SolstisSpiritId[]).map((id) => (
            <li key={id}>
              <button
                type="button"
                className="text-left hover:underline"
                onClick={() =>
                  setZoom({ kind: 'spirit', spiritId: id, label: solstisSpiritLabel(id) })
                }
              >
                <span className="font-medium text-[var(--text-primary)]">
                  {solstisSpiritLabel(id)}
                </span>
                {' — '}
                {solstisSpiritEffect(id)}
              </button>
            </li>
          ))}
        </ul>
      </details>

      {view.you ? (
        <PlayerHand
          {...handOrder}
          cards={view.you.hand}
          getCardId={(c) => c}
          dragMode="none"
          dockPeek
          selectedIds={selectedHand ? [selectedHand] : []}
          onSelectToggle={(id) => onHandSelect(id)}
          disabledCardIds={
            awaitingMe && (view.phase === 'turn' || deerHandActive) ? [] : view.you.hand
          }
          getPreview={(c) => ({
            src: solstisLandUrl(c),
            alt: solstisLandLabel(c),
            caption: solstisLandLabel(c),
          })}
          renderCard={({ card, isSelected }) => (
            <div className={cn('h-full w-full p-1', isSelected && 'ring-2 ring-amber-400')}>
              <SolstisTile tileId={card} selected={isSelected} className="h-full w-full" />
            </div>
          )}
          aria-label="มือของคุณ"
        />
      ) : null}

      <Dialog
        open={showReference || zoom?.kind === 'reference'}
        onOpenChange={(open) => {
          if (!open) {
            setShowReference(false);
            if (zoom?.kind === 'reference') setZoom(null);
          }
        }}
        aria-labelledby="solstis-spirits-ref-title"
        overlayClassName="room-night-dialog-overlay"
        contentClassName="room-night-dialog max-w-3xl rounded-card border border-rule bg-paper-2 p-4"
      >
        <h2 id="solstis-spirits-ref-title" className="mb-2 text-lg font-semibold">
          คู่มือวิญญาณ
        </h2>
        <img
          src={solstisSpiritsReference()}
          alt="ภาพอ้างอิงวิญญาณ Solstis"
          className="max-h-[70vh] w-full rounded-md object-contain"
          onError={solstisImgOnError}
        />
      </Dialog>

      <Dialog
        open={Boolean(zoom && zoom.kind !== 'reference')}
        onOpenChange={(open) => {
          if (!open) setZoom(null);
        }}
        aria-labelledby="solstis-zoom-title"
        overlayClassName="room-night-dialog-overlay"
        contentClassName="room-night-dialog max-w-md rounded-card border border-rule bg-paper-2 p-4"
      >
        {zoom && zoom.kind !== 'reference' ? (
          <>
            <h2 id="solstis-zoom-title" className="mb-2 text-lg font-semibold">
              {zoom.label}
            </h2>
            {zoom.kind === 'spirit' ? (
              <p className="mb-2 text-sm text-[var(--text-muted)]">
                {solstisSpiritEffect(zoom.spiritId)}
              </p>
            ) : null}
            {zoomSrc ? (
              <img
                src={zoomSrc}
                alt={zoom.label}
                className="mx-auto max-h-[60vh] w-auto rounded-md object-contain"
                onError={solstisImgOnError}
              />
            ) : null}
          </>
        ) : null}
      </Dialog>

      {isGameOver && view.scores ? (
        <GameOverModal
          titleId="solstis-game-over"
          gameId="solstis"
          onLeave={onLeave}
          onRestart={onRestart}
          tone={iWon ? 'win' : 'default'}
        >
          <div className="space-y-3 text-sm">
            <h2 id="solstis-game-over" className="font-display text-xl font-bold">
              {iWon ? 'คุณชนะ!' : 'เกมจบแล้ว'}
            </h2>
            {view.result?.reason ? (
              <p className="text-[var(--text-muted)]">{view.result.reason}</p>
            ) : null}
            {view.scores.map((sc) => (
              <div
                key={sc.playerId}
                className={cn(
                  'rounded-md border border-[var(--border-subtle)] p-3',
                  view.winners.includes(sc.playerId) && 'border-amber-400/50',
                )}
              >
                <div className="mb-1 flex items-center justify-between font-semibold">
                  <span>{sc.name}</span>
                  <span>{sc.total} ดาว</span>
                </div>
                <ul className="space-y-0.5 text-xs text-[var(--text-muted)]">
                  <li>สำรวจใหญ่สุด: {sc.exploration}</li>
                  <li>ไฟที่ติด: {sc.litFires}</li>
                  <li>วิญญาณ (ฐาน): {sc.spiritBase}</li>
                  {sc.spiritBonuses.map((b) => (
                    <li key={b.spiritId}>
                      {b.nameTh}: +{b.points}
                    </li>
                  ))}
                  {sc.evilCoveredSpiritId ? (
                    <li>ถูกทับ: {solstisSpiritLabel(sc.evilCoveredSpiritId)}</li>
                  ) : null}
                </ul>
              </div>
            ))}
          </div>
        </GameOverModal>
      ) : null}
    </GameShell>
  );
}
