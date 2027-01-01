import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import type { CoupAction, CoupActionKind, CoupCard, CoupPlayerView, CoupTurnStep } from 'shared';
import { COUP_ROLE_LABEL_TH } from 'shared';
import {
  ActionBar,
  GameTable,
  GameTopBar,
  SeatList,
  TurnBanner,
  type TurnBannerTone,
  TurnSteps,
} from '../../components/game-kit';
import { PlayerHand } from '../../components/player-hand';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
import { coupCardImage, coupCardLabel } from './art';
import { CoupCardFace } from './CoupCardFace';
import { CoupGameOver } from './CoupGameOver';
import './coup.css';

type Props = {
  gameState: CoupPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

const TURN_STEPS: { id: CoupTurnStep; label: string }[] = [
  { id: 'declare', label: 'ประกาศ' },
  { id: 'challenge', label: 'ท้าทาย' },
  { id: 'block', label: 'ขวาง' },
  { id: 'challenge_block', label: 'ท้าทายการขวาง' },
  { id: 'resolve', label: 'ผล' },
];

const ACTION_HINT: Record<CoupActionKind, string> = {
  income: '+1 เหรียญ',
  foreign_aid: '+2 เหรียญ (ขวางด้วยดยุคได้)',
  coup: 'จ่าย 7 — เป้าหมายเสียอิทธิพล 1',
  tax: '+3 เหรียญ · อ้างดยุค',
  assassinate: 'จ่าย 3 · อ้างนักฆ่า',
  steal: 'เอาเหรียญสูงสุด 2 · อ้างกัปตัน',
  exchange: 'แลกเปลี่ยนการ์ดกับกองกลาง',
  examine: 'ดูการ์ดของเป้าหมาย · อ้างผู้ไต่สวน',
};

/** Short button labels — longer explanations live in ACTION_HINT. */
const ACTION_BUTTON_LABEL: Record<CoupActionKind, string> = {
  income: 'รายได้',
  foreign_aid: 'ช่วยเหลือ',
  coup: 'รัฐประหาร',
  tax: 'เก็บภาษี',
  assassinate: 'ลอบสังหาร',
  steal: 'ขโมย',
  exchange: 'แลกเปลี่ยน',
  examine: 'ตรวจสอบ',
};

export function CoupGame({ gameState: view, myId, sendAction, onLeave, onRestart }: Props) {
  const send = useCallback((action: CoupAction) => sendAction(action), [sendAction]);
  const deckRef = useRef<HTMLDivElement>(null);

  const gameOver = view.phase === 'game_over';
  const myTurn = view.canAct && !gameOver;
  useYourTurnToast(myTurn, !gameOver);

  const me = view.players.find((p) => p.id === myId);
  const isSpectator = !me;
  const showHand = !gameOver && !isSpectator && me.alive && view.myHand.length > 0;

  const choosingCards =
    view.resolveMode === 'lose_influence' ||
    view.resolveMode === 'reveal_for_challenge' ||
    view.resolveMode === 'exchange' ||
    view.resolveMode === 'inquisitor_exchange' ||
    view.resolveMode === 'examine_offer';

  const selectable = useMemo(() => new Set(view.selectableCardIds), [view.selectableCardIds]);

  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [targetId, setTargetId] = useState<string | null>(null);
  const stepKey = `${view.turnStep}:${view.resolveMode}:${view.actionKind}:${view.challengedId}:${view.endsAtMs}`;
  const [uiKey, setUiKey] = useState(stepKey);
  if (uiKey !== stepKey) {
    setUiKey(stepKey);
    setPickedIds([]);
    setTargetId(null);
  }

  const needsTarget = (kind: CoupActionKind) =>
    kind === 'coup' || kind === 'assassinate' || kind === 'steal' || kind === 'examine';

  const nameOf = (id: string | null | undefined) =>
    view.players.find((p) => p.id === id)?.name ?? '—';

  /* ── Turn banner (cup-the-crab: waiting when several may act) ── */
  let tone: TurnBannerTone = 'other';
  let turnText: string;
  if (gameOver) {
    tone = 'waiting';
    turnText = 'เกมจบแล้ว';
  } else if (
    view.turnStep === 'challenge' ||
    view.turnStep === 'block' ||
    view.turnStep === 'challenge_block'
  ) {
    const pending = view.pendingResponderIds;
    const iAmPending = pending.includes(myId);
    tone = iAmPending ? 'you' : 'waiting';
    if (view.turnStep === 'challenge') {
      turnText = iAmPending
        ? `ท้าทาย${view.claimedRole ? ` ${COUP_ROLE_LABEL_TH[view.claimedRole]}` : ''} หรือผ่าน`
        : 'รอผู้เล่นท้าทายหรือผ่าน';
    } else if (view.turnStep === 'block') {
      turnText = iAmPending ? 'ขวางหรือผ่าน' : 'รอผู้เล่นขวางหรือผ่าน';
    } else {
      turnText = iAmPending ? 'ท้าทายการขวางหรือผ่าน' : 'รอท้าทายการขวาง';
    }
  } else if (view.resolveMode && view.resolvePlayerId) {
    const mine = view.resolvePlayerId === myId;
    tone = mine ? 'you' : 'other';
    const who = nameOf(view.resolvePlayerId);
    switch (view.resolveMode) {
      case 'lose_influence':
        turnText = mine ? 'เลือกการ์ดที่จะเสียอิทธิพล' : `รอ ${who} เลือกการ์ดที่จะหงาย`;
        break;
      case 'reveal_for_challenge':
        turnText = mine ? 'โชว์ตัวละครที่อ้าง หรือยอมเสียอิทธิพล' : `รอ ${who} ตอบการท้าทาย`;
        break;
      case 'exchange':
        turnText = mine ? 'เลือกการ์ดที่จะเก็บ' : `รอ ${who} แลกเปลี่ยนการ์ด`;
        break;
      case 'inquisitor_exchange':
        turnText = mine ? 'เลือกจะสลับกับใบที่จั่วหรือไม่' : `รอ ${who} แลกเปลี่ยน`;
        break;
      case 'examine_pick_target':
        turnText = mine ? 'เลือกเป้าหมายที่จะตรวจสอบ' : `รอ ${who} เลือกเป้าหมาย`;
        break;
      case 'examine_offer':
        turnText = mine ? 'เลือกการ์ดให้ดู' : `รอ ${who} เลือกการ์ดให้ดู`;
        break;
      case 'examine_decision':
        turnText = mine ? 'คืนการ์ด หรือบังคับเปลี่ยน' : `รอ ${who} ตัดสินใจหลังตรวจสอบ`;
        break;
      default:
        turnText = mine ? 'ตาของคุณ' : `รอ ${who}`;
    }
  } else if (view.turnStep === 'declare' && view.currentPlayerId === myId) {
    tone = 'you';
    turnText =
      (me?.coins ?? 0) >= 10 ? 'คุณมี ≥10 เหรียญ — ต้องรัฐประหาร' : 'ตาของคุณ — เลือกแอ็กชัน';
  } else if (view.turnStep === 'declare') {
    turnText = `ตาของ ${nameOf(view.currentPlayerId)}`;
  } else {
    turnText = view.lastEvent || 'กำลังดำเนินเทิร์น';
  }

  /* ── Hand selection ── */
  const onHandSelect = (cardId: string) => {
    if (!choosingCards || !selectable.has(cardId) || view.resolvePlayerId !== myId) return;

    if (view.resolveMode === 'exchange') {
      // Exchange picks happen on the table tray, not the hand.
      return;
    }

    if (view.resolveMode === 'inquisitor_exchange') {
      setPickedIds((prev) => (prev[0] === cardId ? [] : [cardId]));
      return;
    }

    if (view.resolveMode === 'lose_influence') {
      send({ type: 'choose_lose_influence', cardId });
      return;
    }
    if (view.resolveMode === 'reveal_for_challenge') {
      send({ type: 'reveal_for_challenge', cardId });
      return;
    }
    if (view.resolveMode === 'examine_offer') {
      send({ type: 'examine_offer_card', cardId });
    }
  };

  const disabledCardIds = choosingCards
    ? view.myHand.filter((c) => !selectable.has(c.id)).map((c) => c.id)
    : view.myHand.map((c) => c.id);

  /* ── Action bar ── */
  let hint: ReactNode = view.lastEvent || null;
  let buttons: ReactNode = null;
  let tray: ReactNode = undefined;

  if (!gameOver && view.canAct) {
    if (view.turnStep === 'declare' && view.currentPlayerId === myId) {
      const actions = view.legalActions;
      hint =
        (me?.coins ?? 0) >= 10
          ? 'มีเหรียญ ≥10 ต้องรัฐประหาร'
          : targetId
            ? `เป้าหมาย: ${nameOf(targetId)} — กดแอ็กชันเพื่อยืนยัน`
            : 'เลือกเป้าหมาย (ถ้าต้อง) แล้วกดแอ็กชัน';

      // Keep targets + actions as direct ActionBar children (no tray):
      // `data-tray` forces `flex: none` and blocks wrapping on many buttons.
      buttons = (
        <>
          {view.legalTargetIds.map((id) => (
            <Button
              key={`t-${id}`}
              type="button"
              size="lg"
              variant={targetId === id ? 'primary' : 'secondary'}
              onClick={() => setTargetId(id)}
            >
              เป้าหมาย: {nameOf(id)}
            </Button>
          ))}
          {actions.map((kind) => {
            const needT = needsTarget(kind);
            let disabled = needT && (!targetId || !view.legalTargetIds.includes(targetId));
            if (!disabled && kind === 'steal' && targetId) {
              const t = view.players.find((p) => p.id === targetId);
              if (!t || t.coins <= 0) disabled = true;
            }
            return (
              <Button
                key={kind}
                type="button"
                size="lg"
                variant={kind === 'coup' || kind === 'assassinate' ? 'primary' : 'secondary'}
                disabled={disabled}
                title={ACTION_HINT[kind]}
                onClick={() =>
                  send({
                    type: 'declare',
                    action: kind,
                    ...(needT && targetId ? { targetId } : {}),
                  })
                }
              >
                {ACTION_BUTTON_LABEL[kind]}
              </Button>
            );
          })}
        </>
      );
    } else if (
      view.turnStep === 'challenge' ||
      view.turnStep === 'block' ||
      view.turnStep === 'challenge_block'
    ) {
      const parts: ReactNode[] = [];
      if (view.canChallenge) {
        parts.push(
          <Button
            key="ch"
            type="button"
            size="lg"
            variant="secondary"
            onClick={() => send({ type: 'challenge' })}
          >
            ท้าทาย
          </Button>,
        );
      }
      for (const role of view.legalBlockRoles) {
        parts.push(
          <Button
            key={`b-${role}`}
            type="button"
            size="lg"
            variant="secondary"
            onClick={() => send({ type: 'block', withRole: role })}
          >
            ขวางด้วย{COUP_ROLE_LABEL_TH[role]}
          </Button>,
        );
      }
      if (view.canPass) {
        parts.push(
          <Button key="pass" type="button" size="lg" onClick={() => send({ type: 'pass' })}>
            ผ่าน
          </Button>,
        );
      }
      buttons = parts;
      const waiting = view.pendingResponderIds.filter((id) => !view.passedIds.includes(id));
      hint = `รออีก ${waiting.length} คน · หรือหมดเวลา`;
    } else if (view.resolveMode === 'reveal_for_challenge' && view.resolvePlayerId === myId) {
      hint = view.canRevealClaimedRole
        ? `โชว์${view.claimedRole ? COUP_ROLE_LABEL_TH[view.claimedRole] : 'ตัวละคร'} หรือยอมเสียอิทธิพล`
        : 'คุณไม่มีตัวละครที่อ้าง — ต้องเสียอิทธิพล';
      buttons = (
        <>
          {view.canRevealClaimedRole && view.claimedRole ? (
            <Button
              type="button"
              size="lg"
              variant="secondary"
              onClick={() => {
                const card = view.myHand.find((c) => c.role === view.claimedRole);
                if (card) send({ type: 'reveal_for_challenge', cardId: card.id });
              }}
            >
              โชว์{COUP_ROLE_LABEL_TH[view.claimedRole]}
            </Button>
          ) : null}
          <Button type="button" size="lg" onClick={() => send({ type: 'concede_challenge' })}>
            ยอมเสียอิทธิพล
          </Button>
        </>
      );
    } else if (view.resolveMode === 'lose_influence' && view.resolvePlayerId === myId) {
      hint = 'แตะการ์ดบนมือเพื่อหงายเสียอิทธิพล';
    } else if (view.resolveMode === 'exchange' && view.resolvePlayerId === myId) {
      const pool = view.exchangePool ?? [];
      const need = view.myHand.length;
      hint = `เลือกเก็บ ${need} ใบ จาก ${pool.length} ใบ แล้วกดยืนยัน`;
      tray = (
        <div className="coup-exchange" aria-label="การ์ดสำหรับแลกเปลี่ยน">
          {pool.map((card) => {
            const pressed = pickedIds.includes(card.id);
            return (
              <button
                key={card.id}
                type="button"
                className="coup-exchange__pick"
                aria-pressed={pressed}
                onClick={() => {
                  setPickedIds((prev) => {
                    if (prev.includes(card.id)) return prev.filter((id) => id !== card.id);
                    if (prev.length >= need) return [...prev.slice(1), card.id];
                    return [...prev, card.id];
                  });
                }}
              >
                <CoupCardFace card={card} size="table" />
              </button>
            );
          })}
        </div>
      );
      buttons = (
        <Button
          type="button"
          size="lg"
          disabled={pickedIds.length !== need}
          onClick={() => send({ type: 'exchange_keep', keepCardIds: pickedIds })}
        >
          เก็บการ์ดที่เลือก
        </Button>
      );
    } else if (view.resolveMode === 'inquisitor_exchange' && view.resolvePlayerId === myId) {
      const drawn = view.inquisitorDrawn;
      hint = drawn
        ? `จั่วได้${coupCardLabel(drawn)} — แตะการ์ดบนมือเพื่อสลับ หรือกดไม่สลับ`
        : 'เลือกการ์ด';
      tray = drawn ? (
        <div className="coup-exchange">
          <div className="coup-exchange__pick" aria-label={coupCardLabel(drawn)}>
            <CoupCardFace card={drawn} size="table" />
          </div>
        </div>
      ) : null;
      buttons = (
        <>
          <Button
            type="button"
            size="lg"
            variant="secondary"
            onClick={() => send({ type: 'inquisitor_exchange', swapCardId: null })}
          >
            ไม่สลับ · คืนใบที่จั่ว
          </Button>
          <Button
            type="button"
            size="lg"
            disabled={pickedIds.length !== 1}
            onClick={() =>
              pickedIds[0]
                ? send({ type: 'inquisitor_exchange', swapCardId: pickedIds[0] })
                : undefined
            }
          >
            สลับกับใบที่เลือก
          </Button>
        </>
      );
    } else if (view.resolveMode === 'examine_pick_target' && view.resolvePlayerId === myId) {
      hint = 'เลือกผู้เล่นที่จะตรวจสอบ';
      buttons = view.legalTargetIds.map((id) => (
        <Button
          key={id}
          type="button"
          size="lg"
          onClick={() => send({ type: 'examine_pick_target', targetId: id })}
        >
          ตรวจสอบ {nameOf(id)}
        </Button>
      ));
    } else if (view.resolveMode === 'examine_offer' && view.resolvePlayerId === myId) {
      hint = 'แตะการ์ดบนมือให้ผู้ไต่สวนดู';
    } else if (view.resolveMode === 'examine_decision' && view.resolvePlayerId === myId) {
      const card = view.examineCard;
      hint = card ? `เห็น${coupCardLabel(card)} ของ ${nameOf(view.examineTargetId)}` : 'ตัดสินใจ';
      tray = card ? (
        <div className="coup-exchange">
          <div className="coup-exchange__pick">
            <CoupCardFace card={card} size="table" />
          </div>
        </div>
      ) : null;
      buttons = (
        <>
          <Button
            type="button"
            size="lg"
            variant="secondary"
            onClick={() => send({ type: 'examine_decision', forceSwap: false })}
          >
            คืนให้เก็บไว้
          </Button>
          <Button
            type="button"
            size="lg"
            onClick={() => send({ type: 'examine_decision', forceSwap: true })}
          >
            บังคับเปลี่ยน
          </Button>
        </>
      );
    }
  }

  const seats = view.players.map((p) => {
    // Seat rail: face-down as backs (faces live in PlayerHand for self). Revealed face-up.
    const downCount = p.influence.length;
    return {
      id: p.id,
      name: p.name,
      active: !gameOver && p.id === view.currentPlayerId,
      status: p.alive ? undefined : 'ตกรอบ',
      trailing: (
        <div className="coup-seat">
          <span className="coup-seat__coins" aria-label={`เหรียญ ${p.coins}`}>
            {p.coins}
          </span>
          <div className="coup-seat__cards" aria-label={`การ์ดของ ${p.name}`}>
            {Array.from({ length: downCount }).map((_, i) => (
              <CoupCardFace key={`d-${p.id}-${i}`} faceDown size="seat" />
            ))}
            {p.revealed.map((card) => (
              <CoupCardFace key={card.id} card={card} size="seat" />
            ))}
          </div>
          {!p.alive ? <span className="coup-seat__out">ตกรอบ</span> : null}
        </div>
      ),
    };
  });

  return (
    <>
      <GameTable
        className={cn('coup-page')}
        topBar={
          <GameTopBar
            title="Coup"
            meta={`กองกลาง ${view.courtCount} ใบ${view.options.inquisitor ? ' · ผู้ไต่สวน' : ''}`}
            turn={
              <TurnBanner tone={tone} endsAtMs={view.endsAtMs ?? undefined}>
                {turnText}
              </TurnBanner>
            }
            steps={
              <TurnSteps
                current={gameOver ? null : view.turnStep}
                steps={TURN_STEPS}
                label="ลำดับในหนึ่งเทิร์น"
              />
            }
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={<SeatList myId={myId} seats={seats} />}
        notice={undefined}
        actions={
          <ActionBar hint={hint} tray={tray} steady>
            {buttons}
          </ActionBar>
        }
        dock={showHand ? <div className="coup-hand-space" /> : undefined}
      >
        <section className="coup-table">
          <div className="coup-court" ref={deckRef}>
            <p className="coup-court__label">กองราชสำนัก · {view.courtCount} ใบ</p>
            <div className="coup-court__stack" aria-hidden>
              <CoupCardFace faceDown size="table" />
              <CoupCardFace faceDown size="table" />
            </div>
          </div>
          {view.lastEvent ? <p className="coup-event">{view.lastEvent}</p> : null}
        </section>
      </GameTable>

      {showHand ? (
        <PlayerHand
          className="coup-hand"
          cards={view.myHand}
          getCardId={(c: CoupCard) => c.id}
          dockPeek
          dragMode="none"
          selectedIds={pickedIds}
          onSelectToggle={
            choosingCards && view.resolvePlayerId === myId ? (id) => onHandSelect(id) : undefined
          }
          disabledCardIds={disabledCardIds}
          getPreview={(c) => ({
            src: coupCardImage(c),
            alt: coupCardLabel(c),
            caption: coupCardLabel(c),
          })}
          renderCard={({ card }) => <CoupCardFace card={card} size="hand" />}
          aria-label="อิทธิพลของคุณ"
        />
      ) : null}

      {gameOver ? (
        <CoupGameOver view={view} myId={myId} onLeave={onLeave} onRestart={onRestart} />
      ) : null}
    </>
  );
}
