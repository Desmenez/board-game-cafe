import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import type {
  CoupAction,
  CoupActionKind,
  CoupCard,
  CoupPlayerView,
  CoupRole,
  CoupTurnStep,
} from 'shared';
import { COUP_ACTION_LABEL_TH, COUP_ROLE_LABEL_TH } from 'shared';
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
import { coupCardImage, coupCardLabel, coupRoleArtUrl } from './art';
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

const SETUP_STEPS = [
  { id: 'setup', label: 'เลือกเก็บ' },
  { id: 'play', label: 'เริ่มเล่น' },
] as const;

const ROLE_EN: Record<CoupRole, string> = {
  duke: 'Duke',
  assassin: 'Assassin',
  captain: 'Captain',
  ambassador: 'Ambassador',
  contessa: 'Contessa',
  inquisitor: 'Inquisitor',
};

function actionButtonLabel(kind: CoupActionKind, inquisitor: boolean): string {
  switch (kind) {
    case 'income':
      return 'รายได้ +1';
    case 'foreign_aid':
      return 'ช่วยเหลือ +2';
    case 'coup':
      return 'รัฐประหาร −7';
    case 'tax':
      return 'เก็บภาษี +3 · Duke';
    case 'assassinate':
      return 'ลอบสังหาร −3 · Assassin';
    case 'steal':
      return 'ขโมย 2 · Captain';
    case 'exchange':
      return inquisitor ? 'แลกเปลี่ยน · Inquisitor' : 'แลกเปลี่ยน · Ambassador';
    case 'examine':
      return 'ตรวจสอบ · Inquisitor';
  }
}

function needsTarget(kind: CoupActionKind): boolean {
  return kind === 'coup' || kind === 'assassinate' || kind === 'steal' || kind === 'examine';
}

function declareActions(inquisitor: boolean): CoupActionKind[] {
  const list: CoupActionKind[] = [
    'income',
    'foreign_aid',
    'coup',
    'tax',
    'assassinate',
    'steal',
    'exchange',
  ];
  if (inquisitor) list.push('examine');
  return list;
}

export function CoupGame({ gameState: view, myId, sendAction, onLeave, onRestart }: Props) {
  const send = useCallback((action: CoupAction) => sendAction(action), [sendAction]);
  const deckRef = useRef<HTMLDivElement>(null);

  const gameOver = view.phase === 'game_over';
  const inSetup = view.phase === 'setup';
  const myTurn = view.canAct && !gameOver;
  useYourTurnToast(myTurn && !inSetup, !gameOver && !inSetup);

  const me = view.players.find((p) => p.id === myId);
  const isSpectator = !me;
  const setupOptions = view.setupOptions ?? [];
  const showSetupSheet = inSetup && !isSpectator && setupOptions.length > 0;
  const showHand = !gameOver && !inSetup && !isSpectator && me.alive && view.myHand.length > 0;
  const inquisitor = view.options.inquisitor;

  const choosingCards =
    view.resolveMode === 'lose_influence' ||
    view.resolveMode === 'reveal_for_challenge' ||
    view.resolveMode === 'exchange' ||
    view.resolveMode === 'inquisitor_exchange' ||
    view.resolveMode === 'examine_offer';

  const selectable = useMemo(() => new Set(view.selectableCardIds), [view.selectableCardIds]);

  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [targetId, setTargetId] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const stepKey = `${view.phase}:${view.turnStep}:${view.resolveMode}:${view.actionKind}:${view.challengedId}:${view.endsAtMs}:${view.setupSelectedCardId}:${view.setupConfirmed}`;
  const [uiKey, setUiKey] = useState(stepKey);
  if (uiKey !== stepKey) {
    setUiKey(stepKey);
    setPickedIds(view.setupSelectedCardId ? [view.setupSelectedCardId] : []);
    setTargetId(null);
    setActionNotice(null);
  }

  const declaring = view.turnStep === 'declare' && view.currentPlayerId === myId && view.canAct;
  const pickingExamineTarget =
    view.resolveMode === 'examine_pick_target' && view.resolvePlayerId === myId && view.canAct;

  const seatTargetIds = useMemo(() => {
    if (declaring) return new Set(view.legalTargetIds);
    if (pickingExamineTarget) return new Set(view.legalTargetIds);
    return new Set<string>();
  }, [declaring, pickingExamineTarget, view.legalTargetIds]);

  const nameOf = (id: string | null | undefined) =>
    view.players.find((p) => p.id === id)?.name ?? '—';

  const disableReason = (kind: CoupActionKind): string | null => {
    if (!declaring || !me) return null;
    const legal = new Set(view.legalActions);
    if (me.coins >= 10 && kind !== 'coup') return 'มี ≥10 เหรียญ — ต้องรัฐประหาร';
    if (kind === 'coup' && me.coins < 7) return 'เหรียญไม่พอ (ต้อง ≥7)';
    if (kind === 'assassinate' && me.coins < 3) return 'เหรียญไม่พอ (ต้อง ≥3)';
    if (needsTarget(kind)) {
      if (!targetId) return 'แตะที่นั่งเพื่อเลือกเป้าหมาย';
      if (!view.legalTargetIds.includes(targetId)) return 'เป้าหมายนี้ใช้กับแอ็กชันนี้ไม่ได้';
      if (kind === 'steal') {
        const t = view.players.find((p) => p.id === targetId);
        if (!t || t.coins <= 0) return 'เป้าหมายไม่มีเหรียญให้ขโมย';
      }
    }
    if (!legal.has(kind)) return 'แอ็กชันนี้ใช้ไม่ได้ตอนนี้';
    return null;
  };

  /* ── Turn banner ── */
  let tone: TurnBannerTone = 'other';
  let turnText: string;
  if (gameOver) {
    tone = 'waiting';
    turnText = 'เกมจบแล้ว';
  } else if (inSetup) {
    tone = view.setupConfirmed ? 'waiting' : 'you';
    turnText = view.setupConfirmed ? 'คุณเลือกแล้ว — รอผู้เล่นอีกคน' : 'เลือกลักษณะ 1 จาก 5 (ลับ)';
  } else if (
    view.turnStep === 'challenge' ||
    view.turnStep === 'block' ||
    view.turnStep === 'challenge_block'
  ) {
    const pending = view.pendingResponderIds;
    const iAmPending = pending.includes(myId) && !view.passedIds.includes(myId);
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
        turnText = mine ? 'แตะที่นั่งเป้าหมายเพื่อตรวจสอบ' : `รอ ${who} เลือกเป้าหมาย`;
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
  } else if (declaring) {
    tone = 'you';
    turnText =
      (me?.coins ?? 0) >= 10 ? 'คุณมี ≥10 เหรียญ — ต้องรัฐประหาร' : 'ตาของคุณ — เลือกแอ็กชัน';
  } else if (view.turnStep === 'declare') {
    turnText = `ตาของ ${nameOf(view.currentPlayerId)}`;
  } else {
    turnText = view.lastEvent || 'กำลังดำเนินเทิร์น';
  }

  const onHandSelect = (cardId: string) => {
    if (!choosingCards || !selectable.has(cardId) || view.resolvePlayerId !== myId) return;
    if (view.resolveMode === 'exchange') return;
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

  const onSeatTarget = (playerId: string) => {
    if (!seatTargetIds.has(playerId)) return;
    if (pickingExamineTarget) {
      send({ type: 'examine_pick_target', targetId: playerId });
      return;
    }
    setTargetId((prev) => (prev === playerId ? null : playerId));
    setActionNotice(null);
  };

  /* ── Action bar ── */
  let hint: ReactNode = actionNotice ?? view.lastEvent ?? null;
  let buttons: ReactNode = null;
  let tray: ReactNode = undefined;

  if (inSetup && !gameOver && !isSpectator) {
    const waitingOthers = view.players.filter((p) => p.id !== myId && !p.setupConfirmed).length;
    if (view.setupConfirmed) {
      hint = waitingOthers > 0 ? 'รอผู้เล่นอีกคนเลือก (ลับ)' : 'กำลังเตรียมกองกลาง…';
    } else {
      hint = view.setupSelectedCardId
        ? 'ยืนยันการ์ดที่เลือก — คู่แข่งจะไม่เห็นชุดของคุณ'
        : 'แตะการ์ด 1 ใบจากชุดลับของคุณ แล้วกดยืนยัน';
      buttons = (
        <Button
          type="button"
          size="lg"
          disabled={!view.setupSelectedCardId}
          onClick={() => send({ type: 'setup_confirm' })}
        >
          ยืนยันเก็บใบนี้
        </Button>
      );
    }
  } else if (!gameOver && view.canAct) {
    if (declaring) {
      hint =
        actionNotice ??
        ((me?.coins ?? 0) >= 10
          ? 'มีเหรียญ ≥10 ต้องรัฐประหาร'
          : targetId
            ? `เป้าหมาย: ${nameOf(targetId)} — กดแอ็กชันเพื่อยืนยัน`
            : seatTargetIds.size > 0
              ? 'แตะที่นั่งเพื่อเลือกเป้าหมาย (ถ้าแอ็กชันต้องการ) แล้วกดแอ็กชัน'
              : 'เลือกแอ็กชัน');

      // Spec §11: with ≥10 coins the only legal action is Coup — hide the rest.
      const forcedCoup = (me?.coins ?? 0) >= 10;
      const kinds = forcedCoup ? (['coup'] as CoupActionKind[]) : declareActions(inquisitor);
      buttons = (
        <>
          {kinds.map((kind) => {
            const reason = disableReason(kind);
            const blocked = reason != null;
            return (
              <Button
                key={kind}
                type="button"
                size="lg"
                variant={kind === 'coup' || kind === 'assassinate' ? 'primary' : 'secondary'}
                aria-disabled={blocked}
                className={cn(blocked && 'coup-action--blocked')}
                title={reason ?? actionButtonLabel(kind, inquisitor)}
                onClick={() => {
                  if (reason) {
                    setActionNotice(reason);
                    return;
                  }
                  setActionNotice(null);
                  send({
                    type: 'declare',
                    action: kind,
                    ...(needsTarget(kind) && targetId ? { targetId } : {}),
                  });
                }}
              >
                {actionButtonLabel(kind, inquisitor)}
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
    } else if (pickingExamineTarget) {
      hint = 'แตะที่นั่งของผู้เล่นที่จะตรวจสอบ';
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
    const downCount = p.influence.length;
    const canTarget = seatTargetIds.has(p.id);
    const selected = targetId === p.id;
    let status: string | undefined;
    if (!p.alive) status = 'ตกรอบ';
    else if (inSetup) status = p.setupConfirmed ? 'เลือกแล้ว' : 'กำลังเลือก…';
    else if (selected) status = 'เป้าหมาย';
    else if (canTarget) status = 'แตะเลือก';
    return {
      id: p.id,
      name: p.name,
      active: !gameOver && !inSetup && p.id === view.currentPlayerId && !selected,
      status,
      className: cn(
        'coup-seat-card',
        canTarget && 'coup-seat-card--targetable',
        selected && 'coup-seat-card--selected',
      ),
      onClick: canTarget ? () => onSeatTarget(p.id) : undefined,
      trailing: (
        <div className="coup-seat">
          <span className="coup-seat__coins" aria-label={`เหรียญ ${p.coins}`}>
            <span className="coup-seat__coin-mark" aria-hidden>
              ●
            </span>
            {p.coins}
          </span>
          <div className="coup-seat__cards" aria-label={`การ์ดของ ${p.name}`}>
            {Array.from({ length: downCount }).map((_, i) => (
              <CoupCardFace key={`d-${p.id}-${i}`} faceDown size="seat" />
            ))}
            {p.revealed.map((card) => (
              <CoupCardFace key={card.id} card={card} size="seat" className="coup-card--revealed" />
            ))}
          </div>
        </div>
      ),
    };
  });

  const showDeclaration =
    !gameOver && view.actionKind != null && view.turnStep != null && view.turnStep !== 'declare';

  const claimRole = view.blockClaimedRole ?? view.claimedRole;
  const declarationTitle = view.actionKind
    ? `${nameOf(view.actorId)} · ${COUP_ACTION_LABEL_TH[view.actionKind]}`
    : null;

  return (
    <>
      <GameTable
        className={cn('coup-page')}
        topBar={
          <GameTopBar
            title="Coup"
            meta={`กองกลาง ${view.courtCount} ใบ${inquisitor ? ' · ผู้ไต่สวน' : ''}`}
            turn={
              <TurnBanner tone={tone} endsAtMs={view.endsAtMs ?? undefined}>
                {turnText}
              </TurnBanner>
            }
            steps={
              inSetup ? (
                <TurnSteps current="setup" steps={[...SETUP_STEPS]} label="ตั้งค่า 2 ผู้เล่น" />
              ) : (
                <TurnSteps
                  current={gameOver ? null : view.turnStep}
                  steps={TURN_STEPS}
                  label="ลำดับในหนึ่งเทิร์น"
                />
              )
            }
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={
          <SeatList
            myId={myId}
            className={cn('coup-seats', `coup-seats--n${view.players.length}`)}
            seats={seats}
          />
        }
        actions={
          <ActionBar hint={hint} tray={tray} steady>
            {buttons}
          </ActionBar>
        }
        dock={showHand ? <div className="coup-hand-space" /> : undefined}
      >
        <section className="coup-table">
          {showSetupSheet ? (
            <div className="coup-setup" aria-live="polite">
              <p className="coup-setup__eyebrow">ชุดลับของคุณ · เลือกเก็บ 1 ใบ</p>
              <p className="coup-setup__note">
                คู่แข่งไม่เห็นชุดนี้ และไม่รู้ว่าคุณเก็บใบไหน — อีก 4 ใบออกจากเกม
              </p>
              <div className="coup-setup__grid" role="listbox" aria-label="เลือกลักษณะที่จะเก็บ">
                {setupOptions.map((card) => {
                  const selected = view.setupSelectedCardId === card.id;
                  const locked = view.setupConfirmed;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      disabled={locked}
                      className={cn(
                        'coup-setup__pick',
                        selected && 'coup-setup__pick--selected',
                        locked && 'coup-setup__pick--locked',
                      )}
                      onClick={() => {
                        if (locked) return;
                        send({ type: 'setup_select', cardId: card.id });
                      }}
                    >
                      <CoupCardFace card={card} size="hand" />
                      <span className="coup-setup__pick-label">
                        {COUP_ROLE_LABEL_TH[card.role]}
                        {selected ? (locked ? ' · เก็บ' : ' · เลือก') : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : showDeclaration ? (
            <div className="coup-declaration" aria-live="polite">
              <div className="coup-declaration__copy">
                <p className="coup-declaration__eyebrow">ประกาศในเทิร์นนี้</p>
                <h2 className="coup-declaration__title">{declarationTitle}</h2>
                {view.targetId ? (
                  <p className="coup-declaration__meta">เป้าหมาย · {nameOf(view.targetId)}</p>
                ) : null}
                {claimRole ? (
                  <p className="coup-declaration__meta">
                    อ้าง · {COUP_ROLE_LABEL_TH[claimRole]} ({ROLE_EN[claimRole]})
                  </p>
                ) : null}
                {view.blockerId && view.blockClaimedRole ? (
                  <p className="coup-declaration__meta">
                    ขวางโดย {nameOf(view.blockerId)} · {COUP_ROLE_LABEL_TH[view.blockClaimedRole]}
                  </p>
                ) : null}
              </div>
              {claimRole ? (
                <div className="coup-declaration__art">
                  <img
                    src={coupRoleArtUrl(claimRole, 1)}
                    alt={COUP_ROLE_LABEL_TH[claimRole]}
                    className="coup-declaration__img"
                    draggable={false}
                  />
                </div>
              ) : (
                <div className="coup-declaration__art coup-declaration__art--deck" ref={deckRef}>
                  <CoupCardFace faceDown size="table" />
                </div>
              )}
            </div>
          ) : (
            <div className="coup-court" ref={deckRef}>
              <p className="coup-court__label">กองราชสำนัก · {view.courtCount} ใบ</p>
              <div className="coup-court__stack" aria-hidden>
                <CoupCardFace faceDown size="table" />
                <CoupCardFace faceDown size="table" />
              </div>
            </div>
          )}
          {!inSetup ? <p className="coup-court__count">กองกลางเหลือ {view.courtCount} ใบ</p> : null}
          {/* Avoid stacking a second event line under the declaration card (clips on phone). */}
          {!showDeclaration && !inSetup && view.lastEvent ? (
            <p className="coup-event">{view.lastEvent}</p>
          ) : null}
          {inSetup && view.setupConfirmed && view.lastEvent ? (
            <p className="coup-event">{view.lastEvent}</p>
          ) : null}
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
