import { useMemo, useState } from 'react';
import { LogOut, RotateCcw } from 'lucide-react';
import {
  BREAK_THE_CODE_TITLE,
  btcQuestionById,
  type BreakTheCodeAction,
  type BreakTheCodePlayerView,
} from 'shared';
import { GameSoundButton } from '../../components/game-motion/GameSoundButton';
import { GameOverModal, GamePlayHeader, GameShell } from '../../components/game-shell';
import { PlayerAvatar, PlayerIdentity } from '../../components/player-avatar';
import { PlayerStatusRail } from '../../components/player-status';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
import {
  BTC_PHASE_LABEL,
  BTC_TITLE_TH,
  btcGuideUrl,
  btcImgOnError,
  btcQuestionBackUrl,
  btcTileBackUrl,
} from './art';
import { DEFAULT_BREAK_THE_CODE_LAYOUT } from './boardLayout';
import { BtcCipherTile } from './components/BtcCipherTile';
import { BtcGuessModal } from './components/BtcGuessModal';
import { BtcNotepad } from './components/BtcNotepad';
import { BtcPlayerScreen } from './components/BtcPlayerScreen';
import { BtcQuestionCard } from './components/BtcQuestionCard';
import { buildBtcRosterSeats } from './components/btcRosterSeats';
import { BTC_QUESTION_BACK_DATA_URL, BTC_TILE_BACK_DATA_URL } from './placeholders';

import { useBreakTheCodeMotion } from './useBreakTheCodeMotion';
import './break-the-code.css';

type Props = {
  gameState: BreakTheCodePlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

export function BreakTheCodeGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const layout = DEFAULT_BREAK_THE_CODE_LAYOUT;
  const isGameOver = view.phase === 'game_over';
  const awaitingMe = view.canAct && !isGameOver;
  useYourTurnToast(awaitingMe, !isGameOver);

  const rosterSeats = useMemo(() => buildBtcRosterSeats(view, myId), [view, myId]);
  const motion = useBreakTheCodeMotion(view);

  const [selectedQuestionId, setSelectedQuestionId] = useState<number | null>(null);
  const [choice, setChoice] = useState<number | null>(null);
  const [guessOpen, setGuessOpen] = useState(false);
  const [notepadOpen, setNotepadOpen] = useState(false);

  const send = (action: BreakTheCodeAction) => sendAction(action);

  const selectedDef = selectedQuestionId != null ? btcQuestionById(selectedQuestionId) : undefined;
  const needsChoice = Boolean(selectedDef?.choices);

  const activeSeat = view.seats.find(
    (s) => s.id === view.currentPlayerId || s.id === view.finalChancePlayerId,
  );

  const subtitle = isGameOver
    ? 'เกมจบแล้ว'
    : `${BTC_PHASE_LABEL[view.phase] ?? view.phase}${view.finalRound ? ' · รอบสุดท้าย' : ''}`;

  const iWon = Boolean(view.result?.winners.includes(myId));

  const ask = () => {
    if (selectedQuestionId == null) return;
    if (needsChoice && choice == null) return;
    send({
      type: 'ask_question',
      questionId: selectedQuestionId,
      choice: needsChoice ? (choice ?? undefined) : undefined,
    });
    setSelectedQuestionId(null);
    setChoice(null);
  };

  const actionBar = (
    <div className="flex flex-wrap gap-2">
      {view.canAsk ? (
        <Button
          type="button"
          className="min-h-11 flex-1 sm:flex-none"
          disabled={selectedQuestionId == null || (needsChoice && choice == null)}
          onClick={ask}
        >
          ถามคำถาม
        </Button>
      ) : null}
      {view.canGuess ? (
        <Button
          type="button"
          variant="secondary"
          className="min-h-11 flex-1 sm:flex-none"
          onClick={() => setGuessOpen(true)}
        >
          เดา
        </Button>
      ) : null}
      {view.canDeclineFinalChance ? (
        <Button
          type="button"
          variant="ghost"
          className="min-h-11"
          onClick={() => send({ type: 'decline_final_chance' })}
        >
          ยอมแพ้โอกาสสุดท้าย
        </Button>
      ) : null}
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className="min-h-11 sm:hidden"
        onClick={() => setNotepadOpen(true)}
      >
        สมุดจด
      </Button>
    </div>
  );

  return (
    <GameShell className="btc-page min-w-0 overflow-x-hidden !gap-2 !px-2! !pb-20! !pt-2! sm:!gap-3 sm:!px-4! sm:!pb-3! md:!pt-6!">
      {/* Fixed desktop rail — kept outside the padded play column so content never sits under it. */}
      <div className="hidden sm:contents">
        <PlayerStatusRail
          myId={myId}
          ariaLabel="สถานะผู้เล่น Break the Code"
          seats={rosterSeats}
          storageKey="break-the-code.player-status.compact"
          meta={
            <span className="text-xs">
              กอง {view.drawPileCount} · โต๊ะ {view.faceUpQuestions.length}
            </span>
          }
        />
      </div>

      {/* Play column: desktop pr clears the floating rail (~266+14+16). Mobile unchanged. */}
      <div className="btc-play-column flex min-w-0 w-full flex-col gap-2 sm:gap-3 min-[1440px]:pr-[18.75rem]">
        {/* Mobile: one compact chrome row (title + controls), leave center clear for status pill. */}
        <header className="flex items-center gap-1 rounded-lg border border-[var(--border-1)] bg-[var(--bg-secondary)] px-2 py-1 sm:hidden">
          <h1 className="min-w-0 flex-1 truncate pr-10 text-left text-[0.95rem] font-extrabold leading-tight tracking-tight">
            {BREAK_THE_CODE_TITLE}
          </h1>
          <GameSoundButton sound={motion.sound} mute={motion.mute} />
          {onRestart ? (
            <Button
              type="button"
              size="xs"
              variant="secondary"
              className="!min-h-8 !px-2"
              onClick={onRestart}
              aria-label="รีห้อง"
            >
              <RotateCcw size={14} aria-hidden />
            </Button>
          ) : null}
          <Button
            type="button"
            size="xs"
            variant="danger"
            className="!min-h-8 !px-2"
            onClick={onLeave}
            aria-label="ออก"
          >
            <LogOut size={14} aria-hidden />
          </Button>
        </header>

        {/* Mobile: single horizontal status strip */}
        <div
          className="flex min-w-0 items-center gap-1.5 overflow-x-auto pb-0.5 sm:hidden"
          role="group"
          aria-label="สถานะผู้เล่น Break the Code"
        >
          {view.seats.map((seat) => {
            const active = view.awaitingPlayerIds.includes(seat.id);
            return (
              <div
                key={seat.id}
                className={cn(
                  'flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-0.5',
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent)]/15'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)]',
                )}
              >
                <PlayerAvatar playerId={seat.id} name={seat.name} size={22} />
                <span className="max-w-[4.5rem] truncate text-[0.7rem] font-medium">
                  {seat.name}
                </span>
                <span className="text-[0.65rem] tabular-nums text-[var(--text-muted)]">
                  {seat.tileCount} ใบ
                </span>
              </div>
            );
          })}
          <span className="shrink-0 text-[0.65rem] text-[var(--text-muted)]">
            กอง {view.drawPileCount}
            {awaitingMe ? ' · ตาคุณ' : activeSeat ? ` · ${activeSeat.name}` : ''}
          </span>
        </div>

        {/* Desktop header */}
        <div className="hidden sm:block">
          <GamePlayHeader
            className="!px-4 !py-3"
            title={BREAK_THE_CODE_TITLE}
            subtitle={
              <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5">
                {activeSeat ? (
                  <PlayerIdentity
                    playerId={activeSeat.id}
                    name={activeSeat.name}
                    avatarSize={24}
                    secondary={awaitingMe ? 'ตาของคุณ' : undefined}
                  />
                ) : null}
                <span className="text-sm">
                  {BTC_TITLE_TH} · {subtitle}
                </span>
              </span>
            }
            trailing={
              <span className="inline-flex flex-wrap items-center gap-2">
                <GameSoundButton sound={motion.sound} mute={motion.mute} />
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setNotepadOpen(true)}
                >
                  สมุดจด
                </Button>
                <p className="max-w-md text-xs opacity-70 line-clamp-2">{view.lastEvent}</p>
              </span>
            }
            onLeave={onLeave}
            onRestart={onRestart}
          />
        </div>

        {view.phase === 'final_chance' && view.finalChancePlayerId === myId ? (
          <div className="mb-1 rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-xs sm:mb-2 sm:px-3 sm:py-2 sm:text-sm">
            คู่แข่งเดาถูกแล้ว — คุณมีโอกาสเดาครั้งสุดท้าย หรือยอมแพ้
          </div>
        ) : null}

        {view.finalRound && !isGameOver ? (
          <div className="mb-1 rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-xs sm:mb-2 sm:px-3 sm:py-2 sm:text-sm">
            รอบสุดท้าย — เล่นให้ครบจำนวนตาเท่ากันหลังมีผู้ถอดรหัสสำเร็จ
          </div>
        ) : null}

        <div className="mb-1.5 min-w-0 sm:mb-3">
          <BtcPlayerScreen layout={layout} tiles={view.myTiles} columns={view.columns} />
        </div>

        <p className="mb-1.5 line-clamp-1 px-0.5 text-[0.65rem] text-[var(--text-muted)] sm:hidden">
          {view.lastEvent}
        </p>

        <div className="grid min-w-0 gap-3">
          <section className="card min-w-0 space-y-2 p-2 sm:space-y-3 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">คำถามบนโต๊ะ</h2>
              <span className="inline-flex items-center gap-2 text-xs text-[var(--text-muted)]">
                {view.drawPileCount > 0 ? (
                  <img
                    src={btcQuestionBackUrl()}
                    alt={`กองจั่ว ${view.drawPileCount} ใบ`}
                    className="h-8 w-auto rounded shadow-sm sm:h-10"
                    onError={(e) => btcImgOnError(e, BTC_QUESTION_BACK_DATA_URL)}
                    draggable={false}
                  />
                ) : null}
                {awaitingMe && view.canAsk ? (
                  <span className="text-[var(--accent)]">เลือกการ์ดแล้วกดถาม</span>
                ) : (
                  <span>กองจั่ว {view.drawPileCount}</span>
                )}
              </span>
            </div>
            <div
              className="mx-auto grid w-full min-w-0 max-w-[52rem] grid-cols-2 justify-items-center sm:grid-cols-3"
              style={{ gap: Math.max(8, layout.questionGap - 2) }}
            >
              {view.faceUpQuestions.map((qid) => (
                <BtcQuestionCard
                  key={qid}
                  questionId={qid}
                  layout={layout}
                  className="w-full !max-w-[16.5rem]"
                  selected={selectedQuestionId === qid}
                  disabled={!view.canAsk}
                  onClick={
                    view.canAsk
                      ? () => {
                          setSelectedQuestionId(qid);
                          setChoice(null);
                        }
                      : undefined
                  }
                />
              ))}
              {view.faceUpQuestions.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)]">ไม่เหลือการ์ดคำถาม</p>
              ) : null}
            </div>

            {selectedDef?.choices && view.canAsk ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm">เลือกเลข:</span>
                {selectedDef.choices.map((c) => (
                  <Button
                    key={c}
                    type="button"
                    size="sm"
                    className="min-h-10 min-w-10"
                    variant={choice === c ? 'primary' : 'ghost'}
                    onClick={() => setChoice(c)}
                  >
                    {c}
                  </Button>
                ))}
              </div>
            ) : null}

            <div className="hidden sm:block">{actionBar}</div>
          </section>

          <aside className="card space-y-3 p-2 sm:p-4">
            <details className="sm:hidden" open={view.history.length > 0}>
              <summary className="cursor-pointer text-sm font-semibold">
                ประวัติคำถาม ({view.history.length})
              </summary>
              <HistoryList view={view} />
            </details>
            <div className="hidden sm:block">
              <h2 className="mb-1 text-sm font-semibold">ประวัติคำถาม</h2>
              <HistoryList view={view} />
            </div>

            {view.playerCount >= 3 ? (
              <div>
                <h3 className="mb-1 flex items-center gap-2 text-sm font-semibold">
                  {btcGuideUrl('center-tiles') ? (
                    <img
                      src={btcGuideUrl('center-tiles')}
                      alt=""
                      className="h-6 w-auto"
                      aria-hidden
                    />
                  ) : null}
                  กระเบื้องศูนย์กลาง
                </h3>
                <div className="flex flex-wrap items-end" style={{ gap: layout.tileGap }}>
                  {view.centerTiles
                    ? view.centerTiles.map((t) => <BtcCipherTile key={t.id} tile={t} size="sm" />)
                    : Array.from({ length: view.tilesPerPlayer }, (_, i) => {
                        const col = view.columns[i]!;
                        const slotSrc = btcGuideUrl('slot-placeholder');
                        return (
                          <div key={col} className="flex flex-col items-center gap-0.5">
                            <span className="text-xs font-bold lowercase tracking-wide text-[var(--text-1)]">
                              {col}
                            </span>
                            {slotSrc ? (
                              <img
                                src={slotSrc}
                                alt="กระเบื้องคว่ำ"
                                className="h-12 w-auto rounded-sm object-contain opacity-90"
                                draggable={false}
                              />
                            ) : (
                              <BtcCipherTile
                                tile={{ color: 'black', value: 0 }}
                                faceDown
                                backSrc={btcTileBackUrl() || BTC_TILE_BACK_DATA_URL}
                                size="sm"
                              />
                            )}
                          </div>
                        );
                      })}
                </div>
                {!view.centerTiles ? (
                  <p className="mt-1 text-[0.65rem] text-[var(--text-muted)]">
                    ซ่อนอยู่ — เห็นได้หลังเดาหรือจบเกม (ไม่เปิดหน้าไทล์ให้คนอื่น)
                  </p>
                ) : null}
              </div>
            ) : null}

            {view.guessHistory.length > 0 ? (
              <div>
                <h3 className="mb-1 text-sm font-semibold">ประวัติการเดา</h3>
                <ul className="space-y-1 text-xs">
                  {[...view.guessHistory].reverse().map((g) => (
                    <li key={g.id}>
                      {g.playerName}: {g.correct ? 'ถูก' : 'ผิด'}
                      {g.tiles ? (
                        <span className="ml-1 inline-flex gap-0.5 align-middle">
                          {g.tiles.map((t, i) => (
                            <BtcCipherTile
                              key={`${g.id}-${i}`}
                              tile={t}
                              size="sm"
                              className="!h-8 !w-6"
                            />
                          ))}
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </aside>
        </div>

        {isGameOver && view.revealedTiles ? (
          <section className="card mt-3">
            <h2 className="mb-2 text-sm font-semibold">เปิดกระเบื้องทั้งหมด</h2>
            <div className="space-y-2">
              {view.playerOrder.map((pid) => {
                const seat = view.seats.find((s) => s.id === pid);
                const tiles = view.revealedTiles?.[pid] ?? [];
                return (
                  <div key={pid} className="flex flex-wrap items-center gap-2">
                    <span className="min-w-24 text-sm">{seat?.name}</span>
                    {tiles.map((t) => (
                      <BtcCipherTile key={t.id} tile={t} size="sm" />
                    ))}
                  </div>
                );
              })}
              {view.revealedCenter ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="min-w-24 text-sm">ศูนย์กลาง</span>
                  {view.revealedCenter.map((t) => (
                    <BtcCipherTile key={t.id} tile={t} size="sm" />
                  ))}
                </div>
              ) : null}
              {view.unusedTiles ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="min-w-24 text-sm">ไม่ได้ใช้</span>
                  {view.unusedTiles.map((t) => (
                    <BtcCipherTile key={t.id} tile={t} size="sm" dimmed />
                  ))}
                </div>
              ) : null}
            </div>
          </section>
        ) : null}

        {/* Mobile sticky one-hand actions */}
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]/95 p-2 backdrop-blur-sm sm:hidden">
          {actionBar}
        </div>
      </div>

      <BtcGuessModal
        open={guessOpen}
        tileCount={view.tilesPerPlayer}
        columns={view.columns}
        onClose={() => setGuessOpen(false)}
        onSubmit={(tiles) => {
          setGuessOpen(false);
          send({ type: 'submit_guess', tiles });
        }}
      />

      <BtcNotepad
        view={view}
        layout={layout}
        open={notepadOpen}
        onClose={() => setNotepadOpen(false)}
      />

      {isGameOver ? (
        <GameOverModal
          titleId="btc-game-over"
          gameId="break-the-code"
          onLeave={onLeave}
          onRestart={onRestart}
          tone={iWon ? 'win' : 'default'}
          coverUrl={undefined}
        >
          <div className="space-y-3 text-sm">
            <h2 id="btc-game-over" className="font-display text-xl font-bold">
              {iWon ? 'คุณถอดรหัสสำเร็จ!' : 'จบเกม'}
            </h2>
            <p className="text-[var(--text-muted)]">{view.result?.reason}</p>
            <ul className="space-y-1">
              {view.seats.map((s) => (
                <li
                  key={s.id}
                  className={cn(view.result?.winners.includes(s.id) && 'font-semibold')}
                >
                  {s.name}
                  {view.result?.winners.includes(s.id) ? ' — ผู้ชนะ' : ''}
                  {s.guessStatus === 'incorrect' ? ' — เดาผิด' : ''}
                </li>
              ))}
            </ul>
          </div>
        </GameOverModal>
      ) : null}
    </GameShell>
  );
}

function HistoryList({ view }: { view: BreakTheCodePlayerView }) {
  return (
    <ul className="mt-1 max-h-48 space-y-2 overflow-auto text-sm sm:max-h-64">
      {[...view.history].reverse().map((h) => {
        const def = btcQuestionById(h.questionId);
        return (
          <li
            key={h.id}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2 py-1.5"
          >
            <div className="font-medium">
              {h.askerName} · #{h.questionId}
              {h.choice != null ? ` (${h.choice})` : ''}
            </div>
            <div className="whitespace-pre-line text-xs text-[var(--text-muted)]">
              {def?.textTh ?? `คำถาม #${h.questionId}`}
            </div>
            <ul className="mt-1 space-y-0.5 text-xs">
              {h.answers.map((a) => (
                <li key={a.playerId}>
                  <span className="text-[var(--text-muted)]">{a.playerName}:</span> {a.answer}
                </li>
              ))}
            </ul>
          </li>
        );
      })}
      {view.history.length === 0 ? (
        <li className="text-xs text-[var(--text-muted)]">ยังไม่มีการถาม</li>
      ) : null}
    </ul>
  );
}
