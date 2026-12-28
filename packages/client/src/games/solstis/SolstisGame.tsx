import { useEffect, useMemo, useState } from 'react';
import {
  SOLSTIS_SPIRIT_DEFS,
  SOLSTIS_TITLE,
  landMatchesDisplay,
  type SolstisAction,
  type SolstisLandTileId,
  type SolstisPlayerView,
  type SolstisSpiritId,
} from 'shared';
import { GameSoundButton } from '../../components/game-motion/GameSoundButton';
import { GameOverModal, GamePlayHeader, GameShell } from '../../components/game-shell';
import {
  PLAYER_HAND_DOCK_RESERVE_PX,
  PlayerHand,
  useHandOrder,
} from '../../components/player-hand';
import { PlayerIdentity } from '../../components/player-avatar';
import { PlayerStatusRail } from '../../components/player-status';
import type { RosterSeat } from '../../components/player-roster';
import { Badge, Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
import {
  SOLSTIS_UI_TITLE_TH,
  solstisLandLabel,
  solstisSpiritEffect,
  solstisSpiritLabel,
} from './art';
import { DEFAULT_SOLSTIS_LAYOUT } from './boardLayout';
import { SolstisPanorama } from './components/SolstisPanorama';
import { SolstisTile } from './components/SolstisTile';
import { useSolstisMotion } from './useSolstisMotion';

type Props = {
  gameState: SolstisPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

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

  // Clear stale selections when phase / event changes.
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

  const onHandSelect = (tileId: string) => {
    if (!awaitingMe || view.phase !== 'turn') return;
    if (view.pending?.kind === 'spirit_effect' && view.pending.effect.type === 'deer') {
      send({ type: 'deer_play', tileId: tileId as SolstisLandTileId });
      return;
    }
    setSelectedHand((cur) => (cur === tileId ? null : tileId));
  };

  const playSelected = () => {
    if (!selectedHand || !awaitingMe) return;
    send({ type: 'play_tile', tileId: selectedHand as SolstisLandTileId });
  };

  const prompt = (() => {
    if (!awaitingMe) return null;
    if (view.phase === 'turn') {
      return selectedHand
        ? eligibleForSelected.size > 0
          ? 'มีกระเบื้องที่จับได้ — กด «เล่น» แล้วเลือกจากแถวแสดง'
          : 'จับคู่ไม่ได้ — กด «เล่น» เพื่อใช้โอกาสที่สอง'
        : 'เลือกกระเบื้องจากมือ';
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

  return (
    <GameShell className="solstis-page" style={{ paddingBottom: PLAYER_HAND_DOCK_RESERVE_PX }}>
      <GamePlayHeader
        title={SOLSTIS_TITLE}
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-2">
            {currentSeat ? (
              <PlayerIdentity
                playerId={currentSeat.id}
                name={currentSeat.name}
                avatarSize={28}
                secondary={awaitingMe ? 'ตาของคุณ' : undefined}
              />
            ) : null}
            <span>
              {SOLSTIS_UI_TITLE_TH} · {PHASE_LABEL[view.phase] ?? view.phase}
            </span>
          </span>
        }
        trailing={
          <span className="inline-flex items-center gap-2">
            <GameSoundButton sound={motion.sound} mute={motion.mute} />
            <p className="max-w-xs text-xs opacity-70 line-clamp-2">{view.lastEvent}</p>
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
              <Button type="button" size="sm" onClick={playSelected}>
                เล่น {solstisLandLabel(selectedHand as SolstisLandTileId)}
              </Button>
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

      <div className="mb-3 flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
        <span>กองทิวทัศน์ {view.landDrawCount}</span>
        <span>สายรุ้งเหลือ {view.rainbowSupply}</span>
        <span>กองวิญญาณ {view.spiritDrawCount}</span>
        {view.deerDrawBonus ? <span>กวาง: จั่ว 2 ท้ายเทิร์น</span> : null}
        {view.marmotExtraTurn ? <span>มาร์มอต: เทิร์นพิเศษรออยู่</span> : null}
      </div>

      {/* Display row */}
      <section className="card mb-3 space-y-2 p-3">
        <h3 className="text-sm font-semibold">แถวแสดง</h3>
        <div className="flex flex-wrap gap-2">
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
            return (
              <div
                key={`${stack.faceUp}-${i}`}
                className="relative"
                style={{ width: `${layout.displayTileWidthRem}rem` }}
              >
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
                />
                {stack.hasFaceDown ? (
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded bg-[var(--bg-elevated)] px-1 text-[0.6rem] text-[var(--text-muted)]">
                    มีใต้
                  </span>
                ) : null}
              </div>
            );
          })}
          {view.display.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">แถวแสดงว่าง</p>
          ) : null}
        </div>
      </section>

      {/* Spirit face-up + encounter UI */}
      {(view.spiritFaceUp.length > 0 ||
        view.pending?.kind === 'spirit_encounter' ||
        view.pending?.kind === 'spirit_choose') && (
        <section className="card mb-3 space-y-2 p-3">
          <h3 className="text-sm font-semibold">วิญญาณ</h3>
          {view.pending?.kind === 'spirit_encounter' && view.pending.playerId === myId ? (
            <div className="flex flex-wrap gap-2">
              {view.spiritDrawCount > 0 ? (
                <Button type="button" size="sm" onClick={() => send({ type: 'spirit_draw_two' })}>
                  จั่ว 2 ตน
                </Button>
              ) : null}
              {view.spiritFaceUp.map((id) => (
                <Button
                  key={id}
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => send({ type: 'spirit_take_face_up', spiritId: id })}
                >
                  หยิบ {solstisSpiritLabel(id)}
                </Button>
              ))}
            </div>
          ) : null}
          {view.pending?.kind === 'spirit_choose' && view.pending.playerId === myId ? (
            <div className="flex flex-wrap gap-2">
              {view.pending.drawn.map((id) => (
                <button
                  key={id}
                  type="button"
                  className="card max-w-[12rem] space-y-1 p-2 text-left hover:brightness-110"
                  onClick={() => send({ type: 'spirit_keep', spiritId: id })}
                >
                  <div className="font-medium">{solstisSpiritLabel(id)}</div>
                  <div className="text-xs text-[var(--text-muted)]">{solstisSpiritEffect(id)}</div>
                </button>
              ))}
            </div>
          ) : null}
          {view.spiritFaceUp.length > 0 ? (
            <div className="flex flex-wrap gap-2 text-xs">
              {view.spiritFaceUp.map((id) => (
                <Badge key={id} size="sm" variant="outline">
                  {solstisSpiritLabel(id)}
                </Badge>
              ))}
            </div>
          ) : null}
        </section>
      )}

      {/* Evil cover */}
      {view.pending?.kind === 'end_evil_cover' && view.pending.chooserId === myId ? (
        <section className="card mb-3 space-y-2 p-3">
          <h3 className="text-sm font-semibold">เลือกวิญญาณที่ถูกทับ</h3>
          <div className="flex flex-wrap gap-2">
            {view.seats
              .find((s) => s.id === (view.pending as { holderId: string }).holderId)
              ?.placedSpirits.filter((p) => p.spiritId !== 'evil')
              .map((p) => (
                <Button
                  key={p.squareKey}
                  type="button"
                  size="sm"
                  onClick={() => send({ type: 'evil_cover', spiritId: p.spiritId })}
                >
                  {solstisSpiritLabel(p.spiritId)}
                </Button>
              ))}
          </div>
        </section>
      ) : null}

      {/* Panoramas */}
      <div className="grid gap-3 lg:grid-cols-2">
        {view.seats.map((s) => {
          const isMe = s.id === myId;
          const rainbowTargets =
            isMe && view.pending?.kind === 'place_rainbow' ? view.validRainbowPositions : [];
          const spiritTargets =
            isMe && view.pending?.kind === 'place_spirit' ? view.validSpiritSquares : [];
          return (
            <SolstisPanorama
              key={s.id}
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
            />
          );
        })}
      </div>

      {/* Spirit legend (compact) */}
      <details className="mt-3 text-xs text-[var(--text-muted)]">
        <summary className="cursor-pointer">คำอธิบายวิญญาณ</summary>
        <ul className="mt-2 grid gap-1 sm:grid-cols-2">
          {(Object.keys(SOLSTIS_SPIRIT_DEFS) as SolstisSpiritId[]).map((id) => (
            <li key={id}>
              <span className="font-medium text-[var(--text-primary)]">
                {solstisSpiritLabel(id)}
              </span>
              {' — '}
              {solstisSpiritEffect(id)}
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
          dockPeek={false}
          selectedIds={selectedHand ? [selectedHand] : []}
          onSelectToggle={(id) => onHandSelect(id)}
          disabledCardIds={
            awaitingMe &&
            (view.phase === 'turn' ||
              (view.pending?.kind === 'spirit_effect' && view.pending.effect.type === 'deer'))
              ? []
              : view.you.hand
          }
          getPreview={(c) => ({
            src: '',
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
