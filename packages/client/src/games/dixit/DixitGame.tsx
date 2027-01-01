import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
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
import { PLAYER_HAND_DOCK_RESERVE_PX, PlayerHand } from '../../components/player-hand';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
import { DIXIT_UI_TITLE, dixitCardAlt, dixitCardFaceSrc } from './art';
import { DixitCardFace } from './DixitCardFace';
import { DixitGameOver } from './DixitEndings';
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

/** Below this face width on tablet/desktop, wrap into 2 even rows (Odyssey 9–12). */
const TABLE_MIN_CARD_WIDTH_PX = 130;
const TABLE_GAP_PX = 12;
/** Owner label + voter chips under each face. */
const TABLE_CARD_CHROME_PX = 44;

/**
 * Phone uses CSS 2-col grid.
 * Tablet/desktop: one row of `count` cards. Wrap into 2 even rows only when a
 * single row would fall below ~130px *and* there are many cards (Odyssey 9–12).
 */
function tableColsForWidth(count: number, widthPx: number): number {
  if (count <= 1) return 1;
  const gaps = TABLE_GAP_PX * (count - 1);
  const oneRow = (widthPx - gaps) / count;
  if (oneRow >= TABLE_MIN_CARD_WIDTH_PX) return count;
  if (count >= 9) return Math.ceil(count / 2);
  return count;
}

function roundGainByPlayer(view: DixitPlayerView): Map<string, number> {
  const map = new Map<string, number>();
  for (const g of view.scoreGains) {
    if (g.teamId) {
      const team = view.teams?.find((t) => t.id === g.teamId);
      for (const id of team?.memberIds ?? []) {
        map.set(id, (map.get(id) ?? 0) + g.points);
      }
    } else {
      map.set(g.playerId, (map.get(g.playerId) ?? 0) + g.points);
    }
  }
  return map;
}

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
  const gains = useMemo(
    () =>
      view.phase === 'score' || gameOver ? roundGainByPlayer(view) : new Map<string, number>(),
    [view, gameOver],
  );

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
  const meAcked = view.players.find((p) => p.id === myId)?.scoreAcked ?? false;
  const waitingAck = view.players.filter((p) => !p.scoreAcked).map((p) => p.name);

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
        ? `แตะไพ่เพื่อโหวต (${voteSlots.length}/2) — แตะช่องเดิมซ้ำได้ · ปุ่มแว่นขยายเพื่อขยาย`
        : 'แตะไพ่ที่คิดว่าเป็นของผู้เล่า · ปุ่มแว่นขยายเพื่อขยาย';
    buttons = (
      <Button type="button" size="lg" disabled={voteSlots.length !== needVotes} onClick={castVotes}>
        ยืนยันโหวต
      </Button>
    );
  } else if (view.phase === 'trap' && view.canAct) {
    hint = 'แตะไพ่ใบใดก็ได้เพื่อวางกับดัก';
  } else if (view.phase === 'score') {
    hint = meAcked
      ? `รอ ${waitingAck.length > 0 ? waitingAck.join(', ') : 'ผู้เล่นอื่น'}…`
      : 'ดูผลรอบนี้แล้วกดรอบถัดไป';
    buttons = (
      <Button
        type="button"
        size="lg"
        disabled={meAcked}
        onClick={() => send({ type: 'ack_score' })}
      >
        {meAcked ? 'รอผู้เล่นอื่น…' : 'รอบถัดไป'}
      </Button>
    );
  } else if (view.phase === 'submit') {
    const left = view.players.filter((p) => !p.hasSubmitted && p.id !== view.storytellerId).length;
    hint = `รอส่งไพ่เหลือ ${left} คน`;
  } else if (view.phase === 'vote') {
    hint = isStoryteller ? 'รอผู้เล่นโหวต' : 'รอผู้เล่นอื่นโหวต';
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

  const tableCount = view.tableCards?.length ?? 0;
  const showClueBanner = Boolean(view.clue) && view.phase !== 'clue';
  const tableCardsRef = useRef<HTMLDivElement>(null);
  const [tableCols, setTableCols] = useState(() => Math.max(tableCount, 1));

  useEffect(() => {
    const el = tableCardsRef.current;
    if (!el || tableCount < 1) return;

    const apply = () => {
      const phone = window.matchMedia('(max-width: 47.99rem)').matches;
      if (phone) {
        setTableCols(2);
        el.style.removeProperty('--dx-card-face-max');
        return;
      }
      const width = el.clientWidth;
      // Prefer parent remaining height — self clientHeight can collapse to content
      // size and create a shrink feedback loop with --dx-card-face-max.
      const parent = el.parentElement;
      const siblingH = parent
        ? [...parent.children]
            .filter((c) => c !== el)
            .reduce((sum, c) => sum + (c as HTMLElement).offsetHeight, 0)
        : 0;
      const parentGap = parent ? Number.parseFloat(getComputedStyle(parent).rowGap || '0') || 0 : 0;
      const siblingCount = parent ? Math.max(0, parent.children.length - 1) : 0;
      const height = Math.max(
        el.clientHeight,
        (parent?.clientHeight ?? 0) - siblingH - parentGap * siblingCount,
      );
      const cols = tableColsForWidth(tableCount, width);
      setTableCols(cols);
      const rows = Math.ceil(tableCount / cols);
      const gapY = TABLE_GAP_PX * Math.max(0, rows - 1);
      const cellW = (width - TABLE_GAP_PX * Math.max(0, cols - 1)) / cols;
      const naturalFaceH = cellW * (3 / 2);
      const naturalBlockH = rows * (naturalFaceH + TABLE_CARD_CHROME_PX) + gapY;
      if (height < 48 || naturalBlockH <= height) {
        // Wide enough vertically: fill the row width.
        el.style.setProperty('--dx-card-face-max', `${Math.max(72, cellW)}px`);
        return;
      }
      const cellH = (height - gapY) / rows;
      const faceMaxFromHeight = Math.max(72, cellH - TABLE_CARD_CHROME_PX) * (2 / 3);
      const faceMax = Math.max(72, Math.min(cellW, faceMaxFromHeight));
      el.style.setProperty('--dx-card-face-max', `${faceMax}px`);
    };

    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    window.addEventListener('resize', apply);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', apply);
    };
  }, [tableCount, view.phase, showClueBanner]);

  const previewId =
    showHand && view.canAct && pickedIds.length > 0 ? pickedIds[pickedIds.length - 1]! : null;

  const gainSummary =
    view.phase === 'score' ? (
      <ul className="dx-score-summary" aria-label="คะแนนรอบนี้">
        {view.players.map((p) => {
          const pts = gains.get(p.id) ?? 0;
          return (
            <li key={p.id}>
              {p.name} <strong>+{pts}</strong>
            </li>
          );
        })}
      </ul>
    ) : null;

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
            seats={view.players.map((p) => {
              const delta = gains.get(p.id) ?? 0;
              return {
                id: p.id,
                name: p.name,
                active: p.id === view.storytellerId && !gameOver,
                status: seatStatus(p),
                trailing: (
                  <span className="dx-score-chip">
                    {p.score}
                    {view.phase === 'score' ? (
                      <span className="dx-score-delta">+{delta}</span>
                    ) : null}
                  </span>
                ),
              };
            })}
          />
        }
        notice={notice ? <Notice tone="error">{notice}</Notice> : undefined}
        actions={
          <ActionBar
            hint={(view.phase === 'clue' || view.phase === 'submit') && view.canAct ? null : hint}
            steady
          >
            {/* Clue/submit composer lives on the table so the hand cannot cover it. */}
            {(view.phase === 'clue' || view.phase === 'submit') && view.canAct ? null : buttons}
          </ActionBar>
        }
        dock={
          showHand ? (
            <div
              className="dx-hand-space"
              style={{ ['--dx-hand-reserve' as string]: `${PLAYER_HAND_DOCK_RESERVE_PX}px` }}
              aria-hidden
            />
          ) : undefined
        }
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
          {showClueBanner ? (
            <p className="dx-clue-banner" role="status" aria-live="polite">
              <span className="dx-clue-banner__label">คำใบ้</span> <strong>«{view.clue}»</strong>
            </p>
          ) : null}

          {gainSummary}

          {view.handHidden ? (
            <p className="dx-hidden-hand">มือของคุณถูกคว่ำไว้ — รอคำใบ้ก่อนค่อยเปิดดู</p>
          ) : null}

          {view.phase === 'clue' && view.canAct ? (
            <div className="dx-composer" aria-label="ให้คำใบ้">
              <p className="dx-composer__hint">{hint}</p>
              <div className="dx-composer__row">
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
                <Button
                  type="button"
                  size="lg"
                  onClick={giveClue}
                  disabled={clueText.trim().length < 1}
                >
                  ส่งคำใบ้
                </Button>
              </div>
            </div>
          ) : null}

          {view.phase === 'submit' && view.canAct ? (
            <div className="dx-composer" aria-label="ส่งไพ่">
              <p className="dx-composer__hint">{hint}</p>
              <div className="dx-composer__row dx-composer__row--end">
                <Button
                  type="button"
                  size="lg"
                  disabled={pickedIds.length !== needSubmit}
                  onClick={submitCards}
                >
                  ส่งไพ่
                </Button>
              </div>
            </div>
          ) : null}

          {previewId ? (
            <div className="dx-pick-preview" aria-label="ไพ่ที่เลือก">
              <DixitCardFace
                cardId={previewId}
                cardSets={view.cardSets}
                size="lg"
                selected
                onZoom={() => setZoomId(previewId)}
              />
            </div>
          ) : null}

          {view.tableCards && view.tableCards.length > 0 ? (
            <div
              ref={tableCardsRef}
              className="dx-table-cards"
              style={
                {
                  '--dx-cols': tableCols,
                } as CSSProperties
              }
            >
              {view.tableCards.map((c) => {
                const selectedVotes = voteSlots.filter((s) => s === c.slotNumber).length;
                const reveal = view.phase === 'score' || view.phase === 'trap' || gameOver;
                const voters =
                  reveal && c.voterIds
                    ? c.voterIds.map((id) => ({
                        id,
                        name: view.players.find((p) => p.id === id)?.name ?? id,
                      }))
                    : null;
                return (
                  <DixitCardFace
                    key={c.slotId}
                    cardId={c.artKey}
                    cardSets={view.cardSets}
                    slotNumber={c.slotNumber}
                    size="table"
                    selected={selectedVotes > 0}
                    disabled={
                      (view.phase === 'vote' && !view.canAct) ||
                      (view.phase === 'vote' && view.mode !== 'party' && c.isMine)
                    }
                    storyteller={Boolean(reveal && c.isStorytellerCard)}
                    trapped={Boolean(reveal && c.isTrapped)}
                    ownerLabel={reveal ? (c.ownerName ?? undefined) : undefined}
                    voters={voters}
                    showVoteMarks={view.mode === 'odyssey'}
                    badge={
                      !reveal && selectedVotes > 0
                        ? needVotes === 2
                          ? `โหวต ×${selectedVotes}`
                          : 'เลือกแล้ว'
                        : !reveal && c.isMine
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
          ) : !previewId ? (
            <div className="dx-empty">
              <p>
                {view.phase === 'clue'
                  ? isStoryteller && view.canAct
                    ? 'เลือกไพ่ด้านล่าง แล้วพิมพ์คำใบ้'
                    : 'ผู้เล่าเรื่องกำลังคิดคำใบ้…'
                  : view.phase === 'submit'
                    ? 'กำลังรวบรวมไพ่จากผู้เล่น…'
                    : 'โต๊ะว่าง'}
              </p>
              <p className="dx-empty__meta">
                กองจั่ว {view.drawCount} · ทิ้ง {view.discardCount}
              </p>
            </div>
          ) : null}
        </div>
      </GameTable>

      {showHand ? (
        <PlayerHand
          cards={view.hand}
          getCardId={(id) => id}
          dragMode="none"
          layout="flat"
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
            />
          )}
          aria-label="มือของคุณ"
        />
      ) : null}

      {gameOver ? (
        <DixitGameOver view={view} myId={myId} onLeave={onLeave} onRestart={onRestart} />
      ) : null}

      <DixitZoom cardId={zoomId} onClose={() => setZoomId(null)} />
    </>
  );
}
