import { useEffect, useMemo, useState } from 'react';
import {
  GOODCRITTERS_ACTION_KINDS,
  goodCrittersPhaseLabelTh,
  type GoodCrittersAction,
  type GoodCrittersActionKind,
  type GoodCrittersPayoffOffer,
  type GoodCrittersPlayerView,
} from 'shared';
import { GameSoundButton } from '../../components/game-motion/GameSoundButton';
import { GameOverModal, GamePlayHeader, GameShell } from '../../components/game-shell';
import { PLAYER_HAND_DOCK_RESERVE_PX, PlayerHand } from '../../components/player-hand';
import { PlayerStatusRail } from '../../components/player-status';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
import {
  gcActionBackUrl,
  gcActionLabel,
  gcActionUrl,
  gcBossRingUrl,
  gcCritterLabel,
  gcFuzzUrl,
  gcImgOnError,
  gcLootBackUrl,
  gcStandeeUrl,
  GC_TITLE,
} from './art';
import { DEFAULT_GOODCRITTERS_LAYOUT } from './boardLayout';
import { GcLootCard } from './components/GcLootCard';
import { GcPayoffsPanel } from './components/GcPayoffsPanel';
import { buildGcRosterSeats } from './components/gcRosterSeats';
import { useGoodCrittersMotion } from './useGoodCrittersMotion';

type Props = {
  gameState: GoodCrittersPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

type HandCard = { id: GoodCrittersActionKind; kind: GoodCrittersActionKind };

export function GoodCrittersGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const layout = DEFAULT_GOODCRITTERS_LAYOUT;
  const isGameOver = view.phase === 'game_over';
  const isBoss = view.bossId === myId;
  const you = view.you;
  const motion = useGoodCrittersMotion();
  const rosterSeats = useMemo(() => buildGcRosterSeats(view, myId), [view, myId]);

  const isYourTurn = you.canAct && !isGameOver;
  useYourTurnToast(isYourTurn, !isGameOver);

  const [selectedCenterIds, setSelectedCenterIds] = useState<string[]>([]);
  const [assignTargetId, setAssignTargetId] = useState<string | null>(null);
  const [draftAssignments, setDraftAssignments] = useState<Record<string, string[]>>({});

  // Reset local Step 2 draft whenever the round/phase changes (prevents Round 2+ soft-lock).
  useEffect(() => {
    setSelectedCenterIds([]);
    setAssignTargetId(null);
    const fromServer: Record<string, string[]> = {};
    for (const seat of view.seats) {
      if (seat.assignedLoot.length) fromServer[seat.id] = seat.assignedLoot.map((c) => c.id);
    }
    setDraftAssignments(fromServer);
    // Only re-seed on round/phase — not when seats update mid-draft.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional
  }, [view.round, view.phase]);

  const handCards: HandCard[] = useMemo(
    () => GOODCRITTERS_ACTION_KINDS.map((kind) => ({ id: kind, kind })),
    [],
  );

  const send = (action: GoodCrittersAction) => sendAction(action);

  /** Boss drafts locally; everyone else mirrors server seat.assignedLoot. */
  const effectiveAssignments = useMemo(() => {
    if (view.phase === 'distribute' && isBoss) return draftAssignments;
    const fromServer: Record<string, string[]> = {};
    for (const seat of view.seats) {
      if (seat.assignedLoot.length) fromServer[seat.id] = seat.assignedLoot.map((c) => c.id);
    }
    return fromServer;
  }, [draftAssignments, view.seats, view.phase, isBoss]);

  const subtitle = (() => {
    const phase = goodCrittersPhaseLabelTh(view.phase);
    if (isGameOver) return 'เกมจบแล้ว';
    const boss = view.seats.find((s) => s.id === view.bossId)?.name ?? '…';
    return `${phase} · รอบ ${view.round} · Boss ${boss} · กอง ${view.lootPileCount}`;
  })();

  const iWon = Boolean(view.result?.winners.includes(myId));

  const showHand = view.phase === 'choose_actions';

  const assignedIds = useMemo(() => {
    const ids = new Set<string>();
    for (const list of Object.values(effectiveAssignments)) {
      for (const id of list) ids.add(id);
    }
    return ids;
  }, [effectiveAssignments]);

  /** Center cards not yet assigned (hide duplicates during distribute / choose_actions). */
  const unassignedCenter = useMemo(
    () => view.centerLoot.filter((c) => !assignedIds.has(c.id)),
    [view.centerLoot, assignedIds],
  );

  const assignedLootBySeat = useMemo(() => {
    const map: Record<string, typeof view.centerLoot> = {};
    for (const seat of view.seats) {
      const ids = effectiveAssignments[seat.id] ?? [];
      map[seat.id] = ids
        .map(
          (id) =>
            view.centerLoot.find((c) => c.id === id) ?? seat.assignedLoot.find((c) => c.id === id),
        )
        .filter((c): c is NonNullable<typeof c> => c != null);
    }
    return map;
  }, [effectiveAssignments, view]);

  const syncAssign = (next: Record<string, string[]>) => {
    const cleaned: Record<string, string[]> = {};
    for (const [id, list] of Object.entries(next)) {
      if (list.length) cleaned[id] = list;
    }
    setDraftAssignments(cleaned);
    send({ type: 'assign_loot', assignments: cleaned });
  };

  const assignSelectedTo = (targetId: string) => {
    if (!isBoss || view.phase !== 'distribute' || selectedCenterIds.length === 0) return;
    const next: Record<string, string[]> = { ...effectiveAssignments };
    for (const id of Object.keys(next)) {
      next[id] = (next[id] ?? []).filter((cid) => !selectedCenterIds.includes(cid));
    }
    next[targetId] = [...(next[targetId] ?? []), ...selectedCenterIds];
    setSelectedCenterIds([]);
    setAssignTargetId(targetId);
    syncAssign(next);
  };

  const returnAssignedCard = (ownerId: string, cardId: string) => {
    if (!isBoss || view.phase !== 'distribute') return;
    const next: Record<string, string[]> = { ...effectiveAssignments };
    next[ownerId] = (next[ownerId] ?? []).filter((id) => id !== cardId);
    setSelectedCenterIds([]);
    syncAssign(next);
  };

  const clearDistribution = () => {
    if (!isBoss || view.phase !== 'distribute') return;
    setSelectedCenterIds([]);
    setAssignTargetId(null);
    syncAssign({});
  };

  const confirmDistribution = () => {
    if (!isBoss || view.phase !== 'distribute') return;
    if (unassignedCenter.length > 0) return;
    syncAssign(effectiveAssignments);
    send({ type: 'confirm_distribution' });
    setSelectedCenterIds([]);
    setAssignTargetId(null);
    setDraftAssignments({});
  };

  const seatAngle = (index: number, total: number) => {
    const start = -90;
    return start + (360 / total) * index;
  };

  return (
    <GameShell
      className="gc-page"
      style={showHand ? { paddingBottom: PLAYER_HAND_DOCK_RESERVE_PX } : undefined}
    >
      <GamePlayHeader
        title={GC_TITLE}
        subtitle={subtitle}
        onLeave={onLeave}
        onRestart={onRestart}
        leaveLabel="full"
        trailing={<GameSoundButton sound={motion.sound} mute={motion.mute} />}
      />

      <PlayerStatusRail
        myId={myId}
        seats={rosterSeats}
        ariaLabel="สถานะผู้เล่น GoodCritters"
        meta={
          <span className="text-xs text-[var(--text-muted)]">
            {view.lastEvent}
            {view.options.limitedBossTerms ? ' · Limited Boss' : ''}
            {view.options.payoffs ? ' · Payoffs' : ''}
          </span>
        }
        headerActions={<GameSoundButton sound={motion.sound} mute={motion.mute} />}
        storageKey="goodcritters.player-status.compact"
      />

      <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-3 pb-4 pt-2">
        {/* Table */}
        <section className="relative mx-auto aspect-[4/3] w-full max-w-3xl overflow-hidden rounded-xl border border-[var(--border-1)] bg-[linear-gradient(160deg,#1a2f28_0%,#243b32_45%,#1a2520_100%)]">
          {/* Loot pile */}
          <div
            className="absolute flex flex-col items-center gap-1"
            style={{
              left: `${layout.pile.left}%`,
              top: `${layout.pile.top}%`,
              width: `${layout.pileSize}%`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            <img
              src={view.fuzzRevealed && view.fuzzTriggered ? gcFuzzUrl() : gcLootBackUrl()}
              alt="Loot pile"
              className="w-full rounded shadow"
              onError={gcImgOnError}
            />
            <span className="rounded bg-black/40 px-1.5 text-[10px] text-white">
              {view.lootPileCount}
            </span>
          </div>

          {/* Boss ring */}
          <div
            className="absolute"
            style={{
              left: `${layout.bossRing.left}%`,
              top: `${layout.bossRing.top}%`,
              width: `${layout.bossRingSize}%`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            <img
              src={gcBossRingUrl()}
              alt="Boss"
              className="w-full drop-shadow"
              onError={gcImgOnError}
            />
          </div>

          {/* Center loot — hide already-assigned cards during distribute / choose_actions */}
          <div
            className="absolute flex flex-wrap items-center justify-center gap-1.5"
            style={{
              left: `${layout.centerLoot.left}%`,
              top: `${layout.centerLoot.top}%`,
              width: `${layout.centerLootWidth}%`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            {unassignedCenter.map((card) => (
              <GcLootCard
                key={card.id}
                card={card}
                size="sm"
                selected={selectedCenterIds.includes(card.id)}
                onClick={
                  view.phase === 'distribute' && isBoss
                    ? () =>
                        setSelectedCenterIds((prev) =>
                          prev.includes(card.id)
                            ? prev.filter((id) => id !== card.id)
                            : [...prev, card.id],
                        )
                    : undefined
                }
              />
            ))}
            {unassignedCenter.length === 0 &&
            view.phase !== 'choose_actions' &&
            view.phase !== 'resolve' ? (
              <span className="text-xs text-white/60">ไม่มีของกลาง</span>
            ) : null}
          </div>

          {/* Seats around table */}
          {view.seats.map((seat, i) => {
            const angle = seatAngle(i, view.seats.length);
            const rad = (angle * Math.PI) / 180;
            const left = 50 + layout.seatRingRadius * Math.cos(rad);
            const top = 50 + layout.seatRingRadius * Math.sin(rad);
            const threatenedBy = view.seats.filter((s) => s.threatTargetId === seat.id);
            return (
              <div
                key={seat.id}
                className={cn(
                  'absolute flex w-[22%] flex-col items-center gap-1',
                  assignTargetId === seat.id && 'z-10',
                )}
                style={{
                  left: `${left}%`,
                  top: `${top}%`,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                <button
                  type="button"
                  className={cn(
                    'relative flex flex-col items-center rounded-lg p-1 transition',
                    view.phase === 'distribute' && isBoss && selectedCenterIds.length > 0
                      ? 'cursor-pointer ring-2 ring-[var(--accent)]'
                      : '',
                    seat.isBoss && 'bg-amber-500/10',
                  )}
                  onClick={() => {
                    if (view.phase === 'distribute' && isBoss && selectedCenterIds.length > 0) {
                      assignSelectedTo(seat.id);
                    } else if (view.phase === 'choose_actions' && !you.lockedIn) {
                      if (seat.id === myId) {
                        send({ type: 'set_threat', targetId: null });
                      } else {
                        send({
                          type: 'set_threat',
                          targetId: you.threatTargetId === seat.id ? null : seat.id,
                        });
                      }
                    }
                  }}
                >
                  <img
                    src={gcStandeeUrl(seat.critterId)}
                    alt={gcCritterLabel(seat.critterId)}
                    style={{ width: `${layout.seatStandeeSize * 4}px` }}
                    className="max-h-16 object-contain drop-shadow"
                    onError={gcImgOnError}
                  />
                  {seat.isBoss ? (
                    <img
                      src={gcBossRingUrl()}
                      alt=""
                      className="absolute -right-1 -top-1 h-5 w-5"
                      onError={gcImgOnError}
                      aria-hidden
                    />
                  ) : null}
                  <span className="max-w-full truncate text-[10px] font-medium text-white">
                    {seat.name}
                  </span>
                  <span className="text-[9px] text-white/70">Stash {seat.stashCount}</span>
                </button>

                {/* Assigned loot — Boss can click to return a card to center during Step 2 */}
                {(assignedLootBySeat[seat.id]?.length ?? 0) > 0 ? (
                  <div className="flex max-w-full flex-wrap justify-center gap-0.5">
                    {(assignedLootBySeat[seat.id] ?? []).map((c) => (
                      <GcLootCard
                        key={c.id}
                        card={c}
                        size="sm"
                        className="!h-12 !w-8"
                        onClick={
                          view.phase === 'distribute' && isBoss
                            ? () => returnAssignedCard(seat.id, c.id)
                            : undefined
                        }
                      />
                    ))}
                  </div>
                ) : null}

                {/* Threat markers on this seat */}
                {threatenedBy.length > 0 ? (
                  <div className="flex gap-0.5">
                    {threatenedBy.map((s) => (
                      <img
                        key={s.id}
                        src={gcStandeeUrl(s.critterId)}
                        alt={`Threat from ${s.name}`}
                        className="h-5 w-auto rounded-sm border border-red-400/80"
                        title={`Threat: ${s.name}`}
                        onError={gcImgOnError}
                      />
                    ))}
                  </div>
                ) : null}

                {seat.revealedAction ? (
                  <img
                    src={gcActionUrl(seat.critterId, seat.revealedAction)}
                    alt={gcActionLabel(seat.revealedAction)}
                    className="h-10 w-auto rounded shadow"
                    onError={gcImgOnError}
                  />
                ) : null}
              </div>
            );
          })}
        </section>

        {/* Phase controls */}
        {view.phase === 'distribute' && isBoss ? (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--border-1)] bg-[var(--bg-elevated)] p-3">
            <p className="text-sm text-[var(--text-2)]">
              เลือกของกลาง แล้วแตะที่นั่งผู้เล่นเพื่อแจก — เหลือ {unassignedCenter.length} ใบ ·
              แตะการ์ดที่แจกแล้วเพื่อดึงกลับ
            </p>
            <Button
              size="sm"
              variant="secondary"
              disabled={assignedIds.size === 0}
              onClick={clearDistribution}
            >
              ล้างการแจก
            </Button>
            <Button size="sm" disabled={unassignedCenter.length > 0} onClick={confirmDistribution}>
              ยืนยันการแจก
            </Button>
          </div>
        ) : null}

        {view.phase === 'distribute' && !isBoss ? (
          <p className="text-center text-sm text-[var(--text-muted)]">รอ Boss แจกของกลาง…</p>
        ) : null}

        {view.phase === 'choose_actions' ? (
          <div className="flex flex-col gap-2 rounded-lg border border-[var(--border-1)] bg-[var(--bg-elevated)] p-3">
            <p className="text-sm">
              เลือกแอ็กชันด้านล่าง · แตะผู้เล่นอื่นเพื่อวาง Threat
              {you.threatTargetId
                ? ` (Threat → ${view.seats.find((s) => s.id === you.threatTargetId)?.name})`
                : ' (ยังไม่วาง Threat)'}
            </p>
            {view.options.payoffs ? (
              <GcPayoffsPanel
                view={view}
                myId={myId}
                lockedIn={you.lockedIn}
                onChangeOffers={(offers: GoodCrittersPayoffOffer[]) =>
                  send({ type: 'set_payoff_offers', offers })
                }
              />
            ) : null}
            <div className="flex flex-wrap gap-2">
              {!you.lockedIn ? (
                <Button
                  size="sm"
                  disabled={!you.selectedAction}
                  onClick={() => send({ type: 'lock_in' })}
                >
                  ล็อกแอ็กชัน
                </Button>
              ) : (
                <Button size="sm" variant="secondary" onClick={() => send({ type: 'unlock' })}>
                  ปลดล็อก
                </Button>
              )}
              <span className="self-center text-xs text-[var(--text-muted)]">
                รออีก {view.awaitingPlayerIds.length} คน
              </span>
            </div>
          </div>
        ) : null}

        {view.phase === 'resolve' && (view.resolveLog || view.lastResolveLog) ? (
          <div className="rounded-lg border border-[var(--border-1)] bg-[var(--bg-elevated)] p-3 text-sm">
            <p className="mb-1 font-medium">ผลการเปิดแอ็กชัน</p>
            {(() => {
              const log = view.resolveLog ?? view.lastResolveLog!;
              return (
                <>
                  <p>
                    Yes {log.yesVotes} · No {log.noVotes}
                    {log.voteResult ? ` → ${log.voteResult}` : ''}
                  </p>
                  {log.skim && !log.skim.noop ? (
                    <p>
                      Skim: {view.seats.find((s) => s.id === log.skim!.playerId)?.name}
                      {log.skim.hitFuzz ? ' (The Fuzz!)' : ''}
                    </p>
                  ) : null}
                  {log.steals.map((s, i) => (
                    <p key={i}>
                      {s.via === 'rob' ? 'Rob' : 'Guard'}:{' '}
                      {view.seats.find((x) => x.id === s.robberId)?.name} →{' '}
                      {view.seats.find((x) => x.id === s.targetId)?.name}
                      {s.blocked ? ' (กันได้)' : ''}
                      {s.card ? ` · $${s.card.value}` : ''}
                    </p>
                  ))}
                  {you.privateSteals.length > 0 ? (
                    <div className="mt-2 rounded border border-amber-500/30 bg-amber-500/10 p-2 text-xs">
                      <p className="mb-1 font-medium">การ์ดที่คุณเห็นจากการขโมย</p>
                      {you.privateSteals.map((s, i) => {
                        // Rob: card target → robber. Guard: card robber → guarder (target).
                        const receiverId = s.via === 'guard' ? s.targetId : s.robberId;
                        const giverId = s.via === 'guard' ? s.robberId : s.targetId;
                        return (
                          <p key={i}>
                            {s.via === 'rob' ? 'Rob' : 'Guard'}:{' '}
                            {view.seats.find((x) => x.id === receiverId)?.name} ←{' '}
                            {view.seats.find((x) => x.id === giverId)?.name}
                            {s.card ? ` · $${s.card.value}` : ''}
                          </p>
                        );
                      })}
                    </div>
                  ) : null}
                </>
              );
            })()}
            {!you.hasAckedResolve ? (
              <Button size="sm" className="mt-2" onClick={() => send({ type: 'ack_resolve' })}>
                รับทราบ ไปรอบถัดไป
              </Button>
            ) : (
              <p className="mt-2 text-xs text-[var(--text-muted)]">
                รอผู้เล่นอื่น… ({view.resolveAckPending.length} คน)
              </p>
            )}
          </div>
        ) : null}

        {/* Own stash peek */}
        <details className="rounded-lg border border-[var(--border-1)] bg-[var(--bg-elevated)] p-3">
          <summary className="cursor-pointer text-sm font-medium">
            Stash ของคุณ · ${you.stashTotal.toLocaleString('en-US')} ({you.stash.length} ใบ)
          </summary>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {you.stash.map((c) => (
              <GcLootCard key={c.id} card={c} size="sm" />
            ))}
          </div>
          {view.options.payoffs ? (
            <p className="mt-2 text-xs text-[var(--text-muted)]">
              Payoff {you.payoffCards.length} × $1,000
            </p>
          ) : null}
        </details>
      </div>

      {showHand ? (
        <PlayerHand
          cards={handCards}
          getCardId={(c) => c.id}
          dragMode="none"
          selectedIds={you.selectedAction ? [you.selectedAction] : []}
          disabledCardIds={you.lockedIn ? GOODCRITTERS_ACTION_KINDS : []}
          onSelectToggle={(id) => {
            if (you.lockedIn) return;
            send({ type: 'select_action', action: id as GoodCrittersActionKind });
          }}
          aria-label="การ์ดแอ็กชัน GoodCritters"
          renderCard={({ card, isSelected, isDisabled }) => (
            <div
              className={cn(
                'h-full w-full overflow-hidden rounded-md border border-[var(--border-1)] bg-[var(--bg-elevated)]',
                isSelected && 'ring-2 ring-[var(--accent)]',
                isDisabled && 'opacity-60',
              )}
            >
              <img
                src={
                  isSelected || !you.lockedIn
                    ? gcActionUrl(you.critterId, card.kind)
                    : gcActionBackUrl(you.critterId)
                }
                alt={gcActionLabel(card.kind)}
                className="h-full w-full object-cover"
                onError={gcImgOnError}
                draggable={false}
              />
            </div>
          )}
          getPreview={(card) => ({
            src: gcActionUrl(you.critterId, card.kind),
            alt: gcActionLabel(card.kind),
            caption: gcActionLabel(card.kind),
          })}
        />
      ) : null}

      {isGameOver && view.result ? (
        <GameOverModal
          titleId="gc-game-over-title"
          gameId="goodcritters"
          tone={iWon ? 'win' : 'lose'}
          onLeave={onLeave}
          onRestart={onRestart}
        >
          <h2 id="gc-game-over-title" className="font-display text-xl font-extrabold">
            {iWon ? 'คุณชนะ!' : 'เกมจบแล้ว'}
          </h2>
          <p className="mb-3 text-sm text-[var(--text-muted)]">{view.result.reason}</p>
          <ol className="m-0 list-none space-y-2 p-0">
            {[...view.seats]
              .sort((a, b) => (b.total ?? 0) - (a.total ?? 0))
              .map((seat, i) => (
                <li
                  key={seat.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-[var(--border-1)] px-3 py-2"
                >
                  <span className="flex items-center gap-2">
                    <span className="text-[var(--text-muted)]">#{i + 1}</span>
                    <img
                      src={gcStandeeUrl(seat.critterId)}
                      alt=""
                      className="h-8 w-auto"
                      onError={gcImgOnError}
                    />
                    <span>
                      {seat.name}
                      {view.result?.winners.includes(seat.id) ? ' ★' : ''}
                    </span>
                  </span>
                  <span className="font-semibold">
                    ${(seat.total ?? 0).toLocaleString('en-US')}
                  </span>
                </li>
              ))}
          </ol>
          <div className="mt-3 grid gap-3">
            {view.seats.map((seat) => (
              <div key={seat.id}>
                <p className="mb-1 text-xs text-[var(--text-muted)]">
                  {seat.name} · Stash {seat.stash?.length ?? 0}
                </p>
                <div className="flex flex-wrap gap-1">
                  {(seat.stash ?? []).map((c) => (
                    <GcLootCard key={c.id} card={c} size="sm" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </GameOverModal>
      ) : null}
    </GameShell>
  );
}
