import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  SSAP_EVENT_RULE_TH,
  SSAP_TYPE_LABEL_TH,
  type SeaSaltAndPaperAction,
  type SeaSaltAndPaperPlayerView,
  type SsapCard,
  type SsapDiscardPileId,
} from 'shared';
import { GameOverModal, GamePlayHeader, GameShell } from '../../components/game-shell';
import { GameSoundButton } from '../../components/game-motion/GameSoundButton';
import {
  PLAYER_HAND_DOCK_RESERVE_PX,
  PlayerHand,
  useHandOrder,
  useNewlyDrawnCardIds,
} from '../../components/player-hand';
import { PlayerStatusRail } from '../../components/player-status';
import { Button, Dialog } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
import {
  SSAP_TITLE,
  ssapCardAlt,
  ssapCardBack,
  ssapCardImage,
  ssapFallbackOnError,
  ssapTableBg,
} from './art';
import { DEFAULT_SSAP_LAYOUT } from './boardLayout';
import { SsapCardFace } from './components/SsapCardFace';
import { buildSsapRosterSeats } from './components/ssapRosterSeats';
import { useSeaSaltAndPaperMotion } from './useSeaSaltAndPaperMotion';

type Props = {
  gameState: SeaSaltAndPaperPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

function hasEvent(view: SeaSaltAndPaperPlayerView, myId: string, type: string): boolean {
  if (view.activeEvent?.type === type) return true;
  const me = view.players.find((p) => p.id === myId);
  return me?.personalEvent?.type === type;
}

export function SeaSaltAndPaperGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const motion = useSeaSaltAndPaperMotion(view, myId);
  const handOrder = useHandOrder();
  const handIds = useMemo(() => view.myHand.map((c) => c.id), [view.myHand]);
  const newlyDrawn = useNewlyDrawnCardIds(handIds);
  const rosterSeats = useMemo(() => buildSsapRosterSeats(view), [view]);
  const layout = DEFAULT_SSAP_LAYOUT;

  const isGameOver = view.phase === 'game_over';
  const isMyTurn = view.canAct && view.phase === 'playing';
  useYourTurnToast(isMyTurn && !isGameOver, !isGameOver);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [starfishId, setStarfishId] = useState<string | null>(null);
  const [discardPick, setDiscardPick] = useState<SsapDiscardPileId | null>(null);

  useEffect(() => {
    setSelectedIds([]);
    setStarfishId(null);
    setDiscardPick(null);
  }, [view.currentPlayerId, view.turnStep, view.roundNumber, view.phase, view.eventSeq]);

  const send = (action: SeaSaltAndPaperAction) => sendAction(action);
  const me = view.players.find((p) => p.id === myId);
  const activePlayer = view.players.find((p) => p.id === view.currentPlayerId);
  const iWon = Boolean(view.result?.winners.includes(myId));

  const subtitle =
    view.phase === 'game_over'
      ? 'เกมจบแล้ว'
      : view.phase === 'round_end'
        ? `จบรอบ ${view.roundNumber}`
        : view.lastChance
          ? `LAST CHANCE · ${activePlayer?.name ?? '…'}`
          : isMyTurn
            ? view.turnStep === 'draw' || view.turnStep === 'draw_choose'
              ? 'จั่วการ์ด'
              : view.turnStep === 'end_choice'
                ? 'STOP หรือ LAST CHANCE?'
                : 'เล่นดูโอ หรือจบตา'
            : `ตาของ ${activePlayer?.name ?? '…'}`;

  const canSelectHand = isMyTurn && view.turnStep === 'play';
  const selectedHandIds = [...selectedIds, ...(starfishId ? [starfishId] : [])];

  const toggleSelect = (cardId: string) => {
    if (!canSelectHand) return;
    const card = view.myHand.find((c) => c.id === cardId);
    if (!card) return;
    if (card.type === 'starfish') {
      setStarfishId((prev) => (prev === cardId ? null : cardId));
      return;
    }
    setSelectedIds((prev) => {
      if (prev.includes(cardId)) return prev.filter((id) => id !== cardId);
      if (prev.length >= 2) return [prev[1]!, cardId];
      return [...prev, cardId];
    });
  };

  const playSelectedDuo = () => {
    if (selectedIds.length !== 2) return;
    send({
      type: 'play_duo',
      cardIdA: selectedIds[0]!,
      cardIdB: selectedIds[1]!,
      starfishCardId: starfishId,
    });
    setSelectedIds([]);
    setStarfishId(null);
  };

  const coralShieldAvailable = hasEvent(view, myId, 'coral_shield') && !me?.hasCoralShield;

  return (
    <GameShell className="ssap-page" style={{ paddingBottom: PLAYER_HAND_DOCK_RESERVE_PX }}>
      <GamePlayHeader
        title={SSAP_TITLE}
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-2">
            <span>
              รอบ {view.roundNumber} · เป้า {view.victoryTarget}
            </span>
            <span aria-hidden>·</span>
            <span>{subtitle}</span>
          </span>
        }
        onLeave={onLeave}
        onRestart={onRestart}
        leaveLabel={isGameOver ? 'full' : 'short'}
        trailing={
          <span
            className="max-w-[12rem] truncate text-sm text-[var(--text-muted)]"
            title={view.lastEvent}
          >
            {view.lastEvent}
          </span>
        }
      />

      <PlayerStatusRail
        ref={motion.ref}
        seats={rosterSeats}
        myId={myId}
        storageKey="sea-salt-and-paper.rail"
        headerActions={<GameSoundButton sound={motion.sound} mute={motion.mute} />}
        meta={
          <p className="m-0 text-sm text-[var(--text-muted)]">
            คะแนนการ์ดของคุณ: <strong>{view.myScore.cardPoints}</strong>
            {view.myScore.cardPoints >= view.endThreshold
              ? ` ≥ ${view.endThreshold} พร้อมจบรอบ`
              : ''}
            {view.extraSalt ? ' · Extra Salt' : ''}
            {view.extraPepper ? ' · Extra Pepper' : ''}
          </p>
        }
      />

      <div
        data-ssap-table
        className="card relative mt-2 overflow-hidden"
        style={{
          backgroundImage: `linear-gradient(180deg, rgba(8,20,30,0.55), rgba(8,20,30,0.72)), url(${ssapTableBg()})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          padding: `${layout.tablePadRem}rem`,
        }}
      >
        {view.activeEvent ? (
          <div className="mb-3 flex flex-wrap items-center gap-3 rounded-lg bg-black/35 p-2 text-white">
            <img
              src={ssapCardImage(view.activeEvent.artId)}
              alt={SSAP_TYPE_LABEL_TH[view.activeEvent.type]}
              className="h-16 w-auto rounded shadow"
              style={{ maxWidth: `${layout.eventBannerMaxRem}rem` }}
              onError={ssapFallbackOnError}
            />
            <div className="min-w-0 flex-1">
              <div className="font-semibold">{SSAP_TYPE_LABEL_TH[view.activeEvent.type]}</div>
              <div className="text-sm opacity-90">{SSAP_EVENT_RULE_TH[view.activeEvent.type]}</div>
            </div>
          </div>
        ) : null}

        <div
          className="flex flex-wrap items-end justify-center"
          style={{ gap: `${layout.discardGapRem}rem` }}
        >
          <PileButton
            label="กองทิ้งซ้าย"
            top={view.discardTops[0].top}
            count={view.discardTops[0].count}
            widthRem={layout.cardWidthRem}
            highlighted={
              (view.turnStep === 'draw' && isMyTurn && view.discardTops[0].count > 0) ||
              (view.turnStep === 'draw_choose' &&
                isMyTurn &&
                view.validDiscardTargets.includes('left')) ||
              (view.turnStep === 'angelfish' && isMyTurn) ||
              (view.pending?.kind === 'crab_inspect' && isMyTurn)
            }
            onClick={() => {
              if (!isMyTurn) return;
              if (view.turnStep === 'draw') send({ type: 'take_discard', pileId: 'left' });
              else if (view.turnStep === 'draw_choose') setDiscardPick('left');
              else if (view.turnStep === 'angelfish')
                send({ type: 'angelfish_pick', pileId: 'left' });
              else if (view.pending?.kind === 'crab_inspect')
                send({ type: 'crab_select_pile', pileId: 'left' });
            }}
          />

          <button
            type="button"
            className={cn(
              'relative rounded-md border border-white/20 bg-black/30 p-0 shadow transition',
              view.turnStep === 'draw' && isMyTurn && view.deckCount > 0
                ? 'ring-2 ring-amber-300/80 hover:brightness-110'
                : 'opacity-90',
            )}
            style={{ width: `${layout.cardWidthRem}rem` }}
            disabled={!(view.turnStep === 'draw' && isMyTurn && view.deckCount > 0)}
            onClick={() => send({ type: 'draw_from_deck' })}
            aria-label={`สำรับ ${view.deckCount} ใบ`}
          >
            <img
              src={ssapCardBack()}
              alt="หลังการ์ด"
              className="aspect-[596/832] w-full rounded-md object-cover"
              onError={ssapFallbackOnError}
            />
            <span className="absolute right-1 top-1 rounded bg-black/60 px-1 text-[0.65rem] text-white">
              {view.deckCount}
            </span>
            <span className="mt-1 block text-center text-[0.7rem] text-white/90">สำรับ</span>
          </button>

          <PileButton
            label="กองทิ้งขวา"
            top={view.discardTops[1].top}
            count={view.discardTops[1].count}
            widthRem={layout.cardWidthRem}
            highlighted={
              (view.turnStep === 'draw' && isMyTurn && view.discardTops[1].count > 0) ||
              (view.turnStep === 'draw_choose' &&
                isMyTurn &&
                view.validDiscardTargets.includes('right')) ||
              (view.turnStep === 'angelfish' && isMyTurn) ||
              (view.pending?.kind === 'crab_inspect' && isMyTurn)
            }
            onClick={() => {
              if (!isMyTurn) return;
              if (view.turnStep === 'draw') send({ type: 'take_discard', pileId: 'right' });
              else if (view.turnStep === 'draw_choose') setDiscardPick('right');
              else if (view.turnStep === 'angelfish')
                send({ type: 'angelfish_pick', pileId: 'right' });
              else if (view.pending?.kind === 'crab_inspect')
                send({ type: 'crab_select_pile', pileId: 'right' });
            }}
          />
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {view.players.map((p) => (
            <div key={p.id} className="rounded-lg bg-black/25 p-2 text-white">
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="font-medium">
                  {p.name}
                  {p.id === myId ? ' (คุณ)' : ''}
                </span>
                <span className="opacity-80">{p.totalScore} แต้ม</span>
              </div>
              {p.id !== myId ? (
                <div className="mb-2 flex flex-wrap items-end gap-1">
                  {p.revealedHand
                    ? p.revealedHand.map((c) => (
                        <SsapCardFace key={c.id} card={c} className="w-14" />
                      ))
                    : Array.from({ length: p.handCount }, (_, i) => (
                        <img
                          key={`${p.id}-hand-${i}`}
                          src={ssapCardBack()}
                          alt=""
                          className="h-14 w-10 rounded-[3px] border border-white/20 object-cover shadow"
                          onError={ssapFallbackOnError}
                          aria-hidden
                        />
                      ))}
                  <span className="ml-1 text-xs opacity-80">{p.handCount} ใบในมือ</span>
                </div>
              ) : null}
              <div className="flex min-h-12 flex-wrap gap-2">
                {p.playedDuos.length === 0 && !p.hasCoralShield ? (
                  <span className="text-xs opacity-70">ยังไม่มีดูโอ</span>
                ) : null}
                {p.playedDuos.map((duo) => (
                  <div
                    key={duo.id}
                    className="relative"
                    style={{
                      width: `${layout.cardWidthRem * 0.72 + (duo.cards.length + (duo.starfishCard ? 1 : 0) - 1) * layout.duoStackOffsetRem}rem`,
                      height: `${layout.cardWidthRem * 0.72 * (832 / 596)}rem`,
                    }}
                  >
                    {duo.cards.map((c, i) => (
                      <img
                        key={c.id}
                        src={ssapCardImage(c.artId)}
                        alt={ssapCardAlt(c)}
                        className="absolute top-0 rounded border border-white/20 object-cover shadow"
                        style={{
                          width: `${layout.cardWidthRem * 0.72}rem`,
                          left: `${i * layout.duoStackOffsetRem}rem`,
                          zIndex: i + 1,
                        }}
                        onError={ssapFallbackOnError}
                      />
                    ))}
                    {duo.starfishCard ? (
                      <img
                        src={ssapCardImage(duo.starfishCard.artId)}
                        alt="ปลาดาว"
                        className="absolute top-0 rounded border border-amber-300/50 object-cover shadow"
                        style={{
                          width: `${layout.cardWidthRem * 0.72}rem`,
                          left: `${duo.cards.length * layout.duoStackOffsetRem}rem`,
                          zIndex: 5,
                        }}
                        onError={ssapFallbackOnError}
                      />
                    ) : null}
                  </div>
                ))}
                {p.hasCoralShield ? (
                  <img
                    src={ssapCardBack()}
                    alt="โล่ปะการัง"
                    className="rounded border border-cyan-300/40 object-cover opacity-90"
                    style={{ width: `${layout.cardWidthRem * 0.72}rem` }}
                    title="โล่ปะการัง"
                  />
                ) : null}
              </div>
              {p.personalEvent ? (
                <div className="mt-1 text-xs opacity-90">
                  อีเวนต์ส่วนตัว: {SSAP_TYPE_LABEL_TH[p.personalEvent.type]}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </div>

      <section className="card mt-2 p-3" aria-label="มือของคุณ">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="m-0 text-base font-semibold">มือของคุณ</h2>
          <span className="text-sm text-[var(--text-muted)]">
            {view.myHand.length} ใบ
            {canSelectHand ? ' · แตะ 2 ใบเพื่อเล่นดูโอ' : ''}
          </span>
        </div>
        {view.myHand.length === 0 ? (
          <p className="m-0 text-sm text-[var(--text-muted)]">
            {view.turnStep === 'draw' && isMyTurn
              ? 'มือว่าง — จั่วจากสำรับ หรือหยิบกองทิ้ง'
              : 'ยังไม่มีการ์ดในมือ'}
          </p>
        ) : (
          <div className="flex flex-wrap items-end gap-2">
            {view.myHand.map((card) => (
              <SsapCardFace
                key={card.id}
                card={card}
                className="w-[5.5rem] sm:w-28"
                selected={selectedHandIds.includes(card.id)}
                dimmed={!canSelectHand}
                onClick={canSelectHand ? () => toggleSelect(card.id) : undefined}
              />
            ))}
          </div>
        )}
      </section>

      {isMyTurn && view.phase === 'playing' ? (
        <div className="card mt-2 flex flex-wrap items-center gap-2 p-2">
          {view.turnStep === 'play' ? (
            <>
              <Button
                type="button"
                size="sm"
                disabled={selectedIds.length !== 2}
                onClick={playSelectedDuo}
              >
                เล่นดูโอ{starfishId ? ' + ปลาดาว' : ''}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => send({ type: 'skip_play' })}
              >
                จบตา
              </Button>
              {view.canCallStop || view.canCallLastChance ? (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => send({ type: 'open_end_choice' })}
                >
                  จบรอบ ({view.myScore.cardPoints} แต้ม)
                </Button>
              ) : null}
              {coralShieldAvailable ? (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={
                    selectedIds.length !== 1 ||
                    view.myHand.find((c) => c.id === selectedIds[0])?.type !== 'shell'
                  }
                  onClick={() => {
                    if (selectedIds[0])
                      send({ type: 'place_coral_shield', shellCardId: selectedIds[0] });
                  }}
                >
                  วางโล่ปะการัง
                </Button>
              ) : null}
            </>
          ) : null}
          {view.turnStep === 'angelfish' ? (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => send({ type: 'angelfish_skip' })}
            >
              ข้ามปลาเทวดา
            </Button>
          ) : null}
        </div>
      ) : null}

      <div className="card mt-2 p-3 text-sm">
        <div className="mb-1 font-medium">คะแนนของคุณตอนนี้</div>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[var(--text-muted)]">
          <span>ดูโอ {view.myScore.duoPoints}</span>
          <span>สะสม {view.myScore.collectorPoints}</span>
          <span>คูณ {view.myScore.multiplierPoints}</span>
          <span>นางเงือก {view.myScore.mermaidPoints}</span>
          {view.myScore.starfishPoints > 0 ? (
            <span>ปลาดาว {view.myScore.starfishPoints}</span>
          ) : null}
          <span className="font-semibold text-[var(--text-primary)]">
            รวมการ์ด {view.myScore.cardPoints}
          </span>
          <span>โบนัสสี {view.myScore.colorBonus}</span>
          {view.myScore.seahorseAs ? <span>ม้าน้ำ→{view.myScore.seahorseAs}</span> : null}
        </div>
      </div>

      <PlayerHand
        {...handOrder}
        cards={view.myHand}
        getCardId={(c) => c.id}
        dragMode="reorder"
        dockPeek={false}
        selectedIds={selectedHandIds}
        onSelectToggle={(id) => toggleSelect(id)}
        disabledCardIds={canSelectHand ? [] : view.myHand.map((c) => c.id)}
        getPreview={(c) => ({
          src: ssapCardImage(c.artId),
          alt: ssapCardAlt(c),
          caption: SSAP_TYPE_LABEL_TH[c.type],
        })}
        renderCard={({ card, isSelected }) => (
          <img
            src={ssapCardImage(card.artId)}
            alt={ssapCardAlt(card)}
            className={cn(
              'h-full w-full rounded object-cover',
              isSelected || starfishId === card.id ? 'ring-2 ring-amber-400' : '',
            )}
            onError={ssapFallbackOnError}
          />
        )}
        drawAnimation={{ newlyDrawnIds: newlyDrawn }}
        aria-label="มือของคุณ"
      />

      {view.drawChoice ? (
        <Dialog
          open
          onOpenChange={() => {}}
          dismissible={false}
          aria-labelledby="ssap-draw-title"
          overlayClassName="room-night-dialog-overlay"
          contentClassName="room-night-dialog max-w-md rounded-card border border-rule bg-paper-2 p-4"
        >
          <h2 id="ssap-draw-title" className="mb-2 text-lg font-semibold">
            เลือกเก็บ 1 ใบ
          </h2>
          <p className="mb-3 text-sm text-[var(--text-muted)]">
            เลือกกองทิ้งก่อน
            {discardPick ? ` (กอง${discardPick === 'left' ? 'ซ้าย' : 'ขวา'})` : ''}{' '}
            แล้วแตะการ์ดที่จะเก็บ
          </p>
          <div className="mb-3 flex gap-2">
            {view.validDiscardTargets.map((pid) => (
              <Button
                key={pid}
                type="button"
                size="sm"
                variant={discardPick === pid ? 'primary' : 'secondary'}
                onClick={() => setDiscardPick(pid)}
              >
                ทิ้งลงกอง{pid === 'left' ? 'ซ้าย' : 'ขวา'}
              </Button>
            ))}
          </div>
          <div className="flex justify-center gap-3">
            {view.drawChoice.map((c) => (
              <SsapCardFace
                key={c.id}
                card={c}
                className="w-32"
                onClick={() => {
                  if (!discardPick) return;
                  send({
                    type: 'choose_draw_keep',
                    keepCardId: c.id,
                    discardPileId: discardPick,
                  });
                }}
              />
            ))}
          </div>
        </Dialog>
      ) : null}

      {view.turnStep === 'end_choice' && isMyTurn ? (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) send({ type: 'cancel_end_choice' });
          }}
          aria-labelledby="ssap-end-title"
          overlayClassName="room-night-dialog-overlay"
          contentClassName="room-night-dialog max-w-md rounded-card border border-rule bg-paper-2 p-4"
        >
          <h2 id="ssap-end-title" className="mb-2 text-lg font-semibold">
            จบรอบ?
          </h2>
          <p className="mb-3 text-sm">
            คุณมี {view.myScore.cardPoints} แต้มการ์ด (ต้อง ≥ {view.endThreshold})
          </p>
          <div className="flex flex-wrap gap-2">
            {view.canCallStop ? (
              <Button type="button" onClick={() => send({ type: 'call_stop' })}>
                STOP — จบรอบทันที
              </Button>
            ) : (
              <span className="text-sm text-[var(--text-muted)]">ห้าม STOP (ปลามีพิษ)</span>
            )}
            {view.canCallLastChance ? (
              <Button
                type="button"
                variant="secondary"
                onClick={() => send({ type: 'call_last_chance' })}
              >
                LAST CHANCE — ท้าเดิมพัน
              </Button>
            ) : null}
            <Button
              type="button"
              variant="secondary"
              onClick={() => send({ type: 'cancel_end_choice' })}
            >
              ยกเลิก
            </Button>
          </div>
        </Dialog>
      ) : null}

      <EffectModals view={view} myId={myId} send={send} />

      {view.phase === 'round_end' && view.currentRoundSummary ? (
        <Dialog
          open
          onOpenChange={() => {}}
          dismissible={false}
          aria-labelledby="ssap-round-title"
          overlayClassName="room-night-dialog-overlay"
          contentClassName="room-night-dialog max-w-lg rounded-card border border-rule bg-paper-2 p-4"
        >
          <h2 id="ssap-round-title" className="mb-2 text-center text-lg font-semibold">
            สรุปรอบ {view.currentRoundSummary.roundNumber}
          </h2>
          <RoundSummaryBody view={view} />
          {view.pending?.kind === 'keep_event' && view.pending.playerId === myId ? (
            <div className="mt-3 space-y-2">
              <p className="text-sm">เลือกเก็บอีเวนต์ 1 ใบ</p>
              <div className="flex flex-wrap gap-2">
                {view.pending.options.map((e) => (
                  <Button
                    key={e.id}
                    type="button"
                    size="sm"
                    onClick={() => send({ type: 'keep_personal_event', eventId: e.id })}
                  >
                    {SSAP_TYPE_LABEL_TH[e.type]}
                  </Button>
                ))}
              </div>
            </div>
          ) : (
            <Button
              type="button"
              className="mt-3 w-full"
              disabled={view.roundAcks.includes(myId)}
              onClick={() => send({ type: 'ack_round' })}
            >
              {view.roundAcks.includes(myId) ? 'รอผู้เล่นอื่น…' : 'รับทราบ'}
            </Button>
          )}
        </Dialog>
      ) : null}

      {isGameOver && view.result ? (
        <GameOverModal
          titleId="ssap-game-over"
          onLeave={onLeave}
          onRestart={onRestart}
          gameId="sea-salt-and-paper"
          tone={iWon ? 'win' : 'lose'}
        >
          <h2 id="ssap-game-over" className="mb-2 text-center text-lg font-semibold">
            {iWon ? 'คุณชนะ!' : 'เกมจบ'}
          </h2>
          <p className="mb-3 text-center text-sm">{view.result.reason}</p>
          <ul className="space-y-1 text-sm">
            {[...view.players]
              .sort((a, b) => b.totalScore - a.totalScore)
              .map((p) => (
                <li key={p.id}>
                  {p.name}: {p.totalScore} แต้ม
                  {view.result?.winners.includes(p.id) ? ' 🏆' : ''}
                </li>
              ))}
          </ul>
        </GameOverModal>
      ) : null}
    </GameShell>
  );
}

function PileButton({
  label,
  top,
  count,
  widthRem,
  highlighted,
  onClick,
}: {
  label: string;
  top: SsapCard | null;
  count: number;
  widthRem: number;
  highlighted?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={cn(
        'relative rounded-md border border-dashed border-white/30 bg-black/20 p-0 text-left transition',
        highlighted && 'ring-2 ring-emerald-300/80',
        count === 0 && 'opacity-70',
      )}
      style={{ width: `${widthRem}rem` }}
      onClick={onClick}
      aria-label={`${label} ${count} ใบ`}
    >
      {top ? (
        <img
          src={ssapCardImage(top.artId)}
          alt={ssapCardAlt(top)}
          className="aspect-[596/832] w-full rounded-md object-cover"
          onError={ssapFallbackOnError}
        />
      ) : (
        <div className="flex aspect-[596/832] w-full items-center justify-center rounded-md bg-white/5 text-xs text-white/70">
          ว่าง
        </div>
      )}
      <span className="absolute right-1 top-1 rounded bg-black/60 px-1 text-[0.65rem] text-white">
        {count}
      </span>
      <span className="mt-1 block text-center text-[0.7rem] text-white/90">{label}</span>
    </button>
  );
}

function RoundSummaryBody({ view }: { view: SeaSaltAndPaperPlayerView }) {
  const summary = view.currentRoundSummary!;
  const reasonLabel =
    summary.reason === 'stop'
      ? 'STOP'
      : summary.reason === 'last_chance_won'
        ? 'LAST CHANCE ชนะเดิมพัน'
        : summary.reason === 'last_chance_lost'
          ? 'LAST CHANCE แพ้เดิมพัน'
          : summary.reason === 'empty_deck'
            ? 'สำรับหมด (0 แต้ม)'
            : 'นางเงือก';
  return (
    <div className="max-h-[50vh] space-y-3 overflow-y-auto text-sm">
      <p className="text-center">{reasonLabel}</p>
      {summary.players.map((p) => (
        <div key={p.playerId} className="rounded border border-rule p-2">
          <div className="font-medium">
            {p.name}: +{p.roundPoints} → รวม {p.cumulativeTotal}
          </div>
          <div className="text-[var(--text-muted)]">
            ดูโอ {p.breakdown.duoPoints} · สะสม {p.breakdown.collectorPoints} · คูณ{' '}
            {p.breakdown.multiplierPoints} · นางเงือก {p.breakdown.mermaidPoints}
            {p.breakdown.starfishPoints ? ` · ปลาดาว ${p.breakdown.starfishPoints}` : ''} · การ์ด{' '}
            {p.breakdown.cardPoints} · โบนัสสี {p.breakdown.colorBonus}
          </div>
        </div>
      ))}
    </div>
  );
}

function EffectModals({
  view,
  myId,
  send,
}: {
  view: SeaSaltAndPaperPlayerView;
  myId: string;
  send: (a: SeaSaltAndPaperAction) => void;
}) {
  if (!view.canAct || view.currentPlayerId !== myId) return null;
  const pending = view.pending;
  if (!pending) return null;

  const shell = (title: string, titleId: string, body: ReactNode) => (
    <Dialog
      open
      onOpenChange={() => {}}
      dismissible={false}
      aria-labelledby={titleId}
      overlayClassName="room-night-dialog-overlay"
      contentClassName="room-night-dialog max-w-md rounded-card border border-rule bg-paper-2 p-4"
    >
      <h2 id={titleId} className="mb-2 text-lg font-semibold">
        {title}
      </h2>
      {body}
    </Dialog>
  );

  if (pending.kind === 'crab_inspect') {
    return shell(
      'เอฟเฟกต์ปู',
      'ssap-crab',
      <>
        {!pending.pileId ? (
          <>
            <p className="mb-2 text-sm">เลือกกองทิ้งเพื่อดูการ์ดทั้งหมด</p>
            <div className="flex flex-wrap gap-2">
              {(['left', 'right'] as const).map((pileId) => {
                const idx = pileId === 'left' ? 0 : 1;
                const { top, count } = view.discardTops[idx];
                const alreadyTaken = pending.takenFrom.includes(pileId);
                const disabled = count < 1 || alreadyTaken;
                return (
                  <Button
                    key={pileId}
                    type="button"
                    size="sm"
                    disabled={disabled}
                    onClick={() => send({ type: 'crab_select_pile', pileId })}
                  >
                    กองทิ้ง{pileId === 'left' ? 'ซ้าย' : 'ขวา'}
                    {count > 0 ? ` · ${count} ใบ` : ' · ว่าง'}
                    {top ? ` · ${SSAP_TYPE_LABEL_TH[top.type]}` : ''}
                    {alreadyTaken ? ' (เลือกแล้ว)' : ''}
                  </Button>
                );
              })}
            </div>
          </>
        ) : (
          <>
            <p className="mb-2 text-sm">เลือก 1 ใบเข้ามือ</p>
            <div className="flex max-h-64 flex-wrap gap-2 overflow-y-auto">
              {(view.discardInspect?.cards ?? []).map((c) => (
                <SsapCardFace
                  key={c.id}
                  card={c}
                  className="w-20"
                  onClick={() => send({ type: 'crab_take_card', cardId: c.id })}
                />
              ))}
            </div>
          </>
        )}
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="mt-2"
          onClick={() => send({ type: 'crab_done' })}
        >
          ข้าม / เสร็จสิ้น
        </Button>
      </>,
    );
  }

  if (pending.kind === 'lobster_reveal') {
    return shell(
      'เอฟเฟกต์ล็อบสเตอร์',
      'ssap-lobster',
      <>
        <p className="mb-2 text-sm">เลือก 1 ใบเข้ามือ ที่เหลือสับกลับสำรับ</p>
        <div className="flex flex-wrap justify-center gap-2">
          {(view.lobsterReveal ?? []).map((c) => (
            <SsapCardFace
              key={c.id}
              card={c}
              className="w-24"
              onClick={() => send({ type: 'lobster_pick', cardId: c.id })}
            />
          ))}
        </div>
      </>,
    );
  }

  if (pending.kind === 'steal_target') {
    const targets = view.players.filter((p) => p.id !== myId);
    return shell(
      'เลือกเป้าหมาย',
      'ssap-steal',
      <>
        <div className="flex flex-wrap gap-2">
          {targets.map((p) => (
            <Button
              key={p.id}
              type="button"
              size="sm"
              disabled={
                ((pending.mode === 'steal_hand' || pending.mode === 'swap_hand') &&
                  p.handCount < 1) ||
                (pending.mode === 'steal_duo' && p.playedDuos.length < 1) ||
                p.hasCoralShield ||
                p.handRevealed
              }
              onClick={() => send({ type: 'pick_steal_target', targetId: p.id })}
            >
              {p.name}
              {p.hasCoralShield || p.handRevealed
                ? ' (ป้องกัน)'
                : pending.mode === 'steal_duo' && p.playedDuos.length < 1
                  ? ' (ไม่มีดูโอ)'
                  : ''}
            </Button>
          ))}
        </div>
        {pending.mode === 'swap_hand' ? (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="mt-2"
            onClick={() => send({ type: 'swap_skip' })}
          >
            ไม่สลับ
          </Button>
        ) : null}
      </>,
    );
  }

  if (pending.kind === 'steal_duo_pick') {
    const target = view.players.find((p) => p.id === pending.targetId);
    return shell(
      'ขโมยดูโอ',
      'ssap-steal-duo',
      <div className="flex flex-wrap gap-2">
        {target?.playedDuos.map((d) => (
          <Button
            key={d.id}
            type="button"
            size="sm"
            onClick={() => send({ type: 'confirm_steal_duo', duoId: d.id })}
          >
            {d.duoKind} ({d.cards.map((c) => SSAP_TYPE_LABEL_TH[c.type]).join('+')})
          </Button>
        ))}
      </div>,
    );
  }

  if (pending.kind === 'swap_pick') {
    return shell(
      'สลับการ์ด',
      'ssap-swap',
      <>
        <p className="mb-2 text-sm">เลือกการ์ดของคุณ 1 ใบ และการ์ดคู่ต่อสู้ 1 ใบ</p>
        <div className="mb-2 text-xs text-[var(--text-muted)]">มือคุณ</div>
        <div className="mb-3 flex flex-wrap gap-2">
          {view.myHand.map((c) => (
            <SsapCardFace
              key={c.id}
              card={c}
              className="w-16"
              selected={pending.myCardId === c.id}
              onClick={() => send({ type: 'swap_select_my_card', cardId: c.id })}
            />
          ))}
        </div>
        <div className="mb-2 text-xs text-[var(--text-muted)]">มือคู่ต่อสู้</div>
        <div className="mb-3 flex flex-wrap gap-2">
          {pending.opponentHand.map((c) => (
            <SsapCardFace
              key={c.id}
              card={c}
              className="w-16"
              selected={pending.theirCardId === c.id}
              onClick={() => send({ type: 'swap_select_their_card', cardId: c.id })}
            />
          ))}
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            disabled={!pending.myCardId || !pending.theirCardId}
            onClick={() => send({ type: 'swap_confirm' })}
          >
            ยืนยันสลับ
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => send({ type: 'swap_skip' })}
          >
            ไม่สลับ
          </Button>
        </div>
      </>,
    );
  }

  return null;
}
