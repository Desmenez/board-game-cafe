import { useMemo, useState } from 'react';
import {
  BREAK_THE_CODE_TITLE,
  btcQuestionById,
  type BreakTheCodeAction,
  type BreakTheCodePlayerView,
  type BtcTile,
} from 'shared';
import { GameSoundButton } from '../../components/game-motion/GameSoundButton';
import { GameOverModal, GamePlayHeader, GameShell } from '../../components/game-shell';
import { PlayerIdentity } from '../../components/player-avatar';
import { PLAYER_HAND_DOCK_RESERVE_PX, PlayerHand } from '../../components/player-hand';
import { PlayerStatusRail } from '../../components/player-status';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
import {
  BTC_COLOR_LABEL_TH,
  BTC_PHASE_LABEL,
  BTC_TITLE_TH,
  btcGuideUrl,
  btcImgOnError,
  btcQuestionBackUrl,
  btcScreenUrl,
  btcTileBackUrl,
  btcTileUrl,
} from './art';
import { DEFAULT_BREAK_THE_CODE_LAYOUT } from './boardLayout';
import { BtcCipherTile } from './components/BtcCipherTile';
import { BtcGuessModal } from './components/BtcGuessModal';
import { BtcNotepad } from './components/BtcNotepad';
import { BtcQuestionCard } from './components/BtcQuestionCard';
import { buildBtcRosterSeats } from './components/btcRosterSeats';
import {
  BTC_QUESTION_BACK_DATA_URL,
  BTC_TILE_BACK_DATA_URL,
  btcTilePlaceholderDataUrl,
} from './placeholders';

import { useBreakTheCodeMotion } from './useBreakTheCodeMotion';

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

  return (
    <GameShell className="btc-page" style={{ paddingBottom: PLAYER_HAND_DOCK_RESERVE_PX }}>
      <GamePlayHeader
        title={BREAK_THE_CODE_TITLE}
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-2">
            {activeSeat ? (
              <PlayerIdentity
                playerId={activeSeat.id}
                name={activeSeat.name}
                avatarSize={28}
                secondary={awaitingMe ? 'ตาของคุณ' : undefined}
              />
            ) : null}
            <span>
              {BTC_TITLE_TH} · {subtitle}
            </span>
          </span>
        }
        trailing={
          <span className="inline-flex items-center gap-2">
            <GameSoundButton sound={motion.sound} mute={motion.mute} />
            <Button type="button" size="sm" variant="ghost" onClick={() => setNotepadOpen(true)}>
              สมุดจด
            </Button>
            <p className="max-w-xs text-xs opacity-70 line-clamp-2">{view.lastEvent}</p>
          </span>
        }
        onLeave={onLeave}
        onRestart={onRestart}
      />

      <PlayerStatusRail
        myId={myId}
        ariaLabel="สถานะผู้เล่น Break the Code"
        seats={rosterSeats}
        storageKey="break-the-code.player-status.compact"
        meta={
          <span>
            การ์ดเหลือกอง {view.drawPileCount} · บนโต๊ะ {view.faceUpQuestions.length}
          </span>
        }
      />

      {view.phase === 'final_chance' && view.finalChancePlayerId === myId ? (
        <div className="mb-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm">
          คู่แข่งเดาถูกแล้ว — คุณมีโอกาสเดาครั้งสุดท้าย หรือยอมแพ้
        </div>
      ) : null}

      {view.finalRound && !isGameOver ? (
        <div className="mb-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm">
          รอบสุดท้าย — เล่นให้ครบจำนวนตาเท่ากันหลังมีผู้ถอดรหัสสำเร็จ
        </div>
      ) : null}

      {btcScreenUrl() ? (
        <div className="mb-1 overflow-hidden rounded-lg border border-[var(--border-subtle)]">
          <img
            src={btcScreenUrl()}
            alt="ฉากกั้นผู้เล่น a–e"
            className="w-full object-contain"
            style={{ maxHeight: layout.screenHeight }}
            draggable={false}
          />
        </div>
      ) : null}

      <div className="grid gap-3 lg:grid-cols-[1fr_min(22rem,100%)]">
        <section className="card space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">คำถามบนโต๊ะ</h2>
            <span className="inline-flex items-center gap-2 text-xs text-[var(--text-muted)]">
              {view.drawPileCount > 0 ? (
                <img
                  src={btcQuestionBackUrl()}
                  alt={`กองจั่ว ${view.drawPileCount} ใบ`}
                  className="h-10 w-auto rounded shadow-sm"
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
          <div className="flex flex-wrap justify-center" style={{ gap: layout.questionGap }}>
            {view.faceUpQuestions.map((qid) => (
              <BtcQuestionCard
                key={qid}
                questionId={qid}
                layout={layout}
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
                  variant={choice === c ? 'primary' : 'ghost'}
                  onClick={() => setChoice(c)}
                >
                  {c}
                </Button>
              ))}
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2">
            {view.canAsk ? (
              <Button
                type="button"
                disabled={selectedQuestionId == null || (needsChoice && choice == null)}
                onClick={ask}
              >
                ถามคำถาม
              </Button>
            ) : null}
            {view.canGuess ? (
              <Button type="button" variant="secondary" onClick={() => setGuessOpen(true)}>
                เดา
              </Button>
            ) : null}
            {view.canDeclineFinalChance ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => send({ type: 'decline_final_chance' })}
              >
                ยอมแพ้โอกาสสุดท้าย
              </Button>
            ) : null}
          </div>
        </section>

        <aside className="card space-y-3">
          <h2 className="text-sm font-semibold">ประวัติคำถาม</h2>
          <ul className="max-h-64 space-y-2 overflow-auto text-sm">
            {[...view.history].reverse().map((h) => {
              const def = btcQuestionById(h.questionId);
              return (
                <li
                  key={h.id}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-page)] px-2 py-1.5"
                >
                  <div className="font-medium">
                    {h.askerName} · #{h.questionId}
                    {h.choice != null ? ` (${h.choice})` : ''}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] line-clamp-2">
                    {def?.textTh.split('\n')[0]}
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
                      const letterSrc = btcGuideUrl(
                        `letter-${col}` as
                          | 'letter-a'
                          | 'letter-b'
                          | 'letter-c'
                          | 'letter-d'
                          | 'letter-e',
                      );
                      const slotSrc = btcGuideUrl('slot-placeholder');
                      return (
                        <div key={col} className="flex flex-col items-center gap-0.5">
                          {letterSrc ? (
                            <img src={letterSrc} alt={col} className="h-4 w-auto" />
                          ) : (
                            <span className="text-[0.65rem] text-[var(--text-muted)]">{col}</span>
                          )}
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

      <PlayerHand
        cards={view.myTiles}
        getCardId={(c: BtcTile) => c.id}
        dragMode="none"
        dockPeek
        getPreview={(card) => ({
          src: btcTileUrl(card),
          alt: `${BTC_COLOR_LABEL_TH[card.color]} ${card.value}`,
          caption: `${BTC_COLOR_LABEL_TH[card.color]} ${card.value}`,
        })}
        renderCard={({ card }) => (
          <img
            src={btcTileUrl(card)}
            alt={`${BTC_COLOR_LABEL_TH[card.color]} ${card.value}`}
            className="h-full w-auto rounded-md object-contain"
            draggable={false}
            onError={(e) => btcImgOnError(e, btcTilePlaceholderDataUrl(card.color, card.value))}
          />
        )}
        aria-label={`กระเบื้องของคุณ (${view.myTiles.length} ใบ)`}
        className="btc-player-hand-dock"
      />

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
