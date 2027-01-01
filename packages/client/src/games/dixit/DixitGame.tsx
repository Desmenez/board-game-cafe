import { useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import {
  DIXIT_CLUE_MAX_LENGTH,
  dixitModeLabel,
  type DixitAction,
  type DixitPlayerView,
} from 'shared';
import {
  ActionBar,
  GameTable,
  GameTopBar,
  Notice,
  SeatList,
  TurnBanner,
  TurnSteps,
  type TurnBannerTone,
} from '../../components/game-kit';
import { PlayerHand } from '../../components/player-hand';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
import { DIXIT_UI_TITLE, dixitCardAlt, dixitCardFaceSrc } from './art';
import { DixitCardFace } from './DixitCardFace';
import { DixitGameOver, DixitScoreDialog } from './DixitEndings';
import { DixitZoom } from './DixitZoom';
import './dixit.css';

type Props = {
  gameState: DixitPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

const TURN_STEPS = [
  { id: 'clue', label: 'ให้คำใบ้' },
  { id: 'submit', label: 'ส่งไพ่' },
  { id: 'vote', label: 'โหวต' },
  { id: 'score', label: 'คะแนน' },
] as const;

export function DixitGame({ gameState: view, myId, sendAction, onLeave, onRestart }: Props) {
  const send = (action: DixitAction) => sendAction(action);
  const gameOver = view.phase === 'game_over';
  const myTurn = view.canAct && !gameOver;
  useYourTurnToast(myTurn, !gameOver);

  const storyteller = view.players.find((p) => p.id === view.storytellerId);
  const isStoryteller = view.storytellerId === myId;

  const stepKey = `${view.phase}:${view.turnNo}:${view.eventSeq}`;
  const [pickKey, setPickKey] = useState(stepKey);
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [voteSlots, setVoteSlots] = useState<number[]>([]);
  const [clueText, setClueText] = useState('');
  const [zoomId, setZoomId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (pickKey !== stepKey) {
    setPickKey(stepKey);
    setPickedIds([]);
    setVoteSlots([]);
    setClueText('');
    setNotice(null);
  }

  const showHand =
    !gameOver &&
    !view.handHidden &&
    (view.phase === 'clue' || view.phase === 'submit') &&
    view.hand.length > 0;

  const needSubmit = view.submitsNeeded;
  const needVotes = view.votesNeeded;

  const togglePick = (id: string) => {
    if (!(view.phase === 'clue' || view.phase === 'submit') || !view.canAct) return;
    const max = view.phase === 'clue' ? 1 : Math.max(needSubmit, 1);
    setPickedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= max) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const toggleVote = (slot: number) => {
    if (view.phase !== 'vote' || !view.canAct) return;
    const card = view.tableCards?.find((c) => c.slotNumber === slot);
    if (!card) return;
    if (view.mode !== 'party' && card.isMine) {
      setNotice('โหวตไพ่ของตัวเองไม่ได้');
      return;
    }
    setVoteSlots((prev) => {
      if (needVotes === 1) return prev[0] === slot ? [] : [slot];
      // Odyssey: up to 2, may repeat same slot
      if (prev.length >= 2) return [slot];
      return [...prev, slot];
    });
    setNotice(null);
  };

  const giveClue = () => {
    const clue = clueText.trim();
    if (clue.length < 1) {
      setNotice('พิมพ์คำใบ้ก่อน');
      return;
    }
    if (view.mode === 'party') {
      send({ type: 'give_clue', clue });
      return;
    }
    if (pickedIds.length !== 1) {
      setNotice('เลือกไพ่ 1 ใบประกอบคำใบ้');
      return;
    }
    send({ type: 'give_clue', clue, cardId: pickedIds[0] });
  };

  const submitCards = () => {
    if (pickedIds.length !== needSubmit) {
      setNotice(`เลือกไพ่ ${needSubmit} ใบ`);
      return;
    }
    send({ type: 'submit', cardIds: pickedIds });
  };

  const castVotes = () => {
    if (voteSlots.length !== needVotes) {
      setNotice(needVotes === 2 ? 'เลือกโหวต 2 ครั้ง' : 'เลือกช่องที่จะโหวต');
      return;
    }
    send({ type: 'vote', slotNumbers: voteSlots });
  };

  const trapCard = (slot: number) => {
    send({ type: 'trap', slotNumber: slot });
  };

  /* ── Banner ── */
  let tone: TurnBannerTone = 'other';
  let turnText: string;
  if (gameOver) {
    tone = 'waiting';
    turnText = 'เกมจบแล้ว';
  } else if (view.phase === 'clue') {
    tone = isStoryteller && view.canAct ? 'you' : 'waiting';
    turnText =
      isStoryteller && view.canAct
        ? view.mode === 'party'
          ? 'ให้คำใบ้ (ยังไม่ดูไพ่ในมือ)'
          : 'เลือกไพ่แล้วให้คำใบ้'
        : `รอ ${storyteller?.name ?? 'ผู้เล่า'} ให้คำใบ้`;
  } else if (view.phase === 'submit') {
    tone = view.canAct ? 'you' : 'waiting';
    turnText = view.canAct
      ? needSubmit === 2
        ? 'เลือกไพ่ 2 ใบที่เข้ากับคำใบ้'
        : 'เลือกไพ่ 1 ใบที่เข้ากับคำใบ้'
      : 'รอผู้เล่นอื่นส่งไพ่';
  } else if (view.phase === 'vote') {
    tone = view.canAct ? 'you' : 'waiting';
    turnText = view.canAct
      ? needVotes === 2
        ? 'โหวต 2 ครั้ง (ซ้ำช่องเดียวกันได้)'
        : 'โหวตหาไพ่ของผู้เล่า'
      : isStoryteller
        ? 'รอผู้เล่นโหวต'
        : 'รอผู้เล่นอื่นโหวต';
  } else if (view.phase === 'trap') {
    tone = view.canAct ? 'you' : 'waiting';
    turnText = view.canAct ? 'เลือกไพ่กับดัก' : 'รอผู้เล่าเลือกกับดัก';
  } else if (view.phase === 'score') {
    tone = 'waiting';
    turnText = 'สรุปคะแนนรอบนี้';
  } else {
    turnText = view.lastEvent;
  }

  /* ── Actions ── */
  let hint: ReactNode = null;
  let buttons: ReactNode = null;

  if (view.phase === 'clue' && view.canAct) {
    hint =
      view.mode === 'party'
        ? 'พิมพ์คำใบ้ก่อน — ยังห้ามดูไพ่ในมือ'
        : 'เลือกไพ่ในมือ แล้วพิมพ์คำใบ้ (1–80 ตัวอักษร)';
    buttons = (
      <Button type="button" size="lg" onClick={giveClue} disabled={clueText.trim().length < 1}>
        ส่งคำใบ้
      </Button>
    );
  } else if (view.phase === 'submit' && view.canAct) {
    hint = `แตะไพ่ในมือเพื่อเลือก (${pickedIds.length}/${needSubmit})`;
    buttons = (
      <Button
        type="button"
        size="lg"
        disabled={pickedIds.length !== needSubmit}
        onClick={submitCards}
      >
        ส่งไพ่
      </Button>
    );
  } else if (view.phase === 'vote' && view.canAct) {
    hint =
      needVotes === 2
        ? `แตะช่องเพื่อโหวต (${voteSlots.length}/2) — แตะช่องเดิมซ้ำได้`
        : 'แตะช่องที่คิดว่าเป็นไพ่ของผู้เล่า';
    buttons = (
      <Button type="button" size="lg" disabled={voteSlots.length !== needVotes} onClick={castVotes}>
        ยืนยันโหวต
      </Button>
    );
  } else if (view.phase === 'trap' && view.canAct) {
    hint = 'แตะไพ่ใบใดก็ได้เพื่อวางกับดัก';
  } else if (view.phase === 'submit') {
    const left = view.players.filter((p) => !p.hasSubmitted && p.id !== view.storytellerId).length;
    hint = `คำใบ้: «${view.clue ?? '…'}» · รอส่งไพ่เหลือ ${left} คน`;
  } else if (view.phase === 'vote') {
    const left = view.players.filter((p) => !p.hasVoted).length;
    hint = `คำใบ้: «${view.clue ?? '…'}» · รอโหวต`;
    if (left > 0 && !isStoryteller) hint = `รอผู้เล่นโหวต · เหลือประมาณ ${left} คน`;
  }

  const seatStatus = (p: DixitPlayerView['players'][number]): string => {
    if (p.id === view.storytellerId) return 'ผู้เล่า';
    if (view.phase === 'submit') return p.hasSubmitted ? 'ส่งแล้ว' : 'กำลังเลือก';
    if (view.phase === 'vote' || view.phase === 'trap') return p.hasVoted ? 'โหวตแล้ว' : 'รอโหวต';
    if (view.phase === 'score') return p.scoreAcked ? 'พร้อม' : 'ดูคะแนน';
    return `${p.handCount} ใบ`;
  };

  const meta = useMemo(() => {
    const mode = dixitModeLabel(view.mode);
    return `${mode} · รอบ ${view.turnNo} · เป้า ${view.targetScore}`;
  }, [view.mode, view.turnNo, view.targetScore]);

  return (
    <>
      <GameTable
        className={cn('dx-page')}
        topBar={
          <GameTopBar
            title={DIXIT_UI_TITLE}
            meta={meta}
            turn={<TurnBanner tone={tone}>{turnText}</TurnBanner>}
            steps={<TurnSteps current={gameOver ? null : view.turnStep} steps={[...TURN_STEPS]} />}
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={
          <SeatList
            myId={myId}
            seats={view.players.map((p) => ({
              id: p.id,
              name: p.name,
              active: p.id === view.storytellerId && !gameOver,
              status: seatStatus(p),
              trailing: <span className="dx-score-chip">{p.score}</span>,
            }))}
          />
        }
        notice={notice ? <Notice tone="error">{notice}</Notice> : undefined}
        actions={
          <ActionBar hint={hint} steady>
            {view.phase === 'clue' && view.canAct ? (
              <label className="dx-clue-field">
                <span className="sr-only">คำใบ้</span>
                <input
                  className="dx-clue-input"
                  value={clueText}
                  maxLength={DIXIT_CLUE_MAX_LENGTH}
                  placeholder="พิมพ์คำใบ้…"
                  onChange={(e) => setClueText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') giveClue();
                  }}
                />
              </label>
            ) : null}
            {buttons}
          </ActionBar>
        }
        dock={showHand ? <div className="dx-hand-space" /> : undefined}
        side={
          view.teams ? (
            <div className="dx-teams">
              <h3 className="dx-teams__title">ทีม</h3>
              <ul>
                {view.teams.map((t) => (
                  <li key={t.id}>
                    <strong>{t.name}</strong> · {t.score} แต้ม
                    <div className="dx-teams__members">
                      {t.memberIds
                        .map((id) => view.players.find((p) => p.id === id)?.name ?? id)
                        .join(' · ')}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : undefined
        }
        sideLabel={view.teams ? 'ทีม' : undefined}
      >
        <div className="dx-table">
          {view.clue && view.phase !== 'clue' ? (
            <p className="dx-clue-banner" aria-live="polite">
              คำใบ้: <strong>«{view.clue}»</strong>
            </p>
          ) : null}

          {view.handHidden ? (
            <p className="dx-hidden-hand">มือของคุณถูกคว่ำไว้ — รอคำใบ้ก่อนค่อยเปิดดู</p>
          ) : null}

          {view.tableCards && view.tableCards.length > 0 ? (
            <div
              className="dx-table-cards"
              style={{ '--dx-count': view.tableCards.length } as CSSProperties}
            >
              {view.tableCards.map((c) => {
                const selectedVotes = voteSlots.filter((s) => s === c.slotNumber).length;
                return (
                  <DixitCardFace
                    key={c.slotId}
                    cardId={c.artKey}
                    cardSets={view.cardSets}
                    slotNumber={c.slotNumber}
                    size="lg"
                    selected={selectedVotes > 0}
                    disabled={
                      (view.phase === 'vote' && !view.canAct) ||
                      (view.phase === 'vote' && view.mode !== 'party' && c.isMine)
                    }
                    badge={
                      view.phase === 'score' || view.phase === 'trap'
                        ? c.isStorytellerCard
                          ? 'ผู้เล่า'
                          : c.isTrapped
                            ? 'กับดัก'
                            : c.voteCount != null
                              ? `${c.voteCount}`
                              : selectedVotes > 0
                                ? `×${selectedVotes}`
                                : undefined
                        : selectedVotes > 0
                          ? needVotes === 2
                            ? `โหวต ×${selectedVotes}`
                            : 'เลือกแล้ว'
                          : c.isMine
                            ? 'ไพ่คุณ'
                            : undefined
                    }
                    onClick={() => {
                      if (view.phase === 'vote' && view.canAct) toggleVote(c.slotNumber);
                      else if (view.phase === 'trap' && view.canAct) trapCard(c.slotNumber);
                      else if (c.artKey) setZoomId(c.artKey);
                    }}
                    onZoom={c.artKey ? () => setZoomId(c.artKey!) : undefined}
                  />
                );
              })}
            </div>
          ) : (
            <div className="dx-empty">
              <p>
                {view.phase === 'clue'
                  ? 'ผู้เล่าเรื่องกำลังคิดคำใบ้…'
                  : view.phase === 'submit'
                    ? 'กำลังรวบรวมไพ่จากผู้เล่น…'
                    : 'โต๊ะว่าง'}
              </p>
              <p className="dx-empty__meta">
                กองจั่ว {view.drawCount} · ทิ้ง {view.discardCount}
              </p>
            </div>
          )}
        </div>
      </GameTable>

      {showHand ? (
        <PlayerHand
          cards={view.hand}
          getCardId={(id) => id}
          dragMode="none"
          selectedIds={pickedIds}
          onSelectToggle={togglePick}
          getPreview={(id) => ({
            src: dixitCardFaceSrc(id, 'zoom'),
            alt: dixitCardAlt(id),
          })}
          renderCard={({ card, isSelected, isDisabled }) => (
            <DixitCardFace
              cardId={card}
              cardSets={view.cardSets}
              selected={isSelected}
              disabled={isDisabled}
              size="md"
              onClick={() => togglePick(card)}
              onZoom={() => setZoomId(card)}
            />
          )}
          aria-label="มือของคุณ"
        />
      ) : null}

      {view.phase === 'score' ? (
        <DixitScoreDialog
          view={view}
          myId={myId}
          onAck={() => send({ type: 'ack_score' })}
          onZoom={setZoomId}
        />
      ) : null}

      {gameOver ? (
        <DixitGameOver view={view} myId={myId} onLeave={onLeave} onRestart={onRestart} />
      ) : null}

      <DixitZoom cardId={zoomId} onClose={() => setZoomId(null)} />
    </>
  );
}
