import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type {
  Flip7Action,
  Flip7Card,
  Flip7LastRoundSummary,
  Flip7ModalScript,
  Flip7ModalScriptItem,
  Flip7PlayerView,
  Flip7PublicPlayer,
} from 'shared';
import {
  ActionBar,
  GameTable,
  GameTopBar,
  SeatList,
  TurnBanner,
  type TurnBannerTone,
} from '../../components/game-kit';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { fireFlip7BonusConfetti } from '../../utils/winCelebration';
import './flip7.css';
import { Flip7BustModal, type Flip7BustModalState } from './components/Flip7BustModal';
import { Flip7BustSecondChanceModal } from './components/Flip7BustSecondChanceModal';
import { Flip7DrawToast } from './components/Flip7DrawToast';
import { Flip7FlipRevealModal } from './components/Flip7FlipRevealModal';
import { Flip7GameOverModal } from './components/Flip7GameOverModal';
import { Flip7PlayerBoard } from './components/Flip7PlayerBoard';
import { Flip7RoundRecap } from './components/Flip7RoundRecap';
import { Flip7RoundWinModal, type Flip7RoundWinModalState } from './components/Flip7RoundWinModal';
import { Flip7TargetPrompt } from './components/Flip7TargetPrompt';
import { Flip7SpecialModal } from './components/Flip7SpecialModal';
import {
  F7_FORCED_FLIP_DURATION_SEC,
  F7_FORCED_FLIP_END_DWELL_MS,
  F7_FORCED_FLIP_INTRO_MS,
  cardImage,
  cardLabel,
  computeLineRevealFromScript,
  isFlip7ModifierStackCard,
  pendingActionToDrawnCard,
  type Flip7FlipCardItem,
  type Flip7LineRevealPlan,
  type Flip7SpecialUi,
} from './lib/flip7Ui';

type Props = {
  gameState: Flip7PlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

export function Flip7Game({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const canAct = gameState.phase === 'playing' && gameState.canAct && gameState.myId === myId;
  useYourTurnToast(canAct, gameState.phase === 'playing');
  const myForcedDrawRemaining = gameState.myForcedDrawRemaining ?? 0;
  const blockHitStayPendingSc =
    gameState.pendingAction?.mode === 'bust_second_chance' &&
    gameState.pendingAction.playerId === myId;
  const me = gameState.players.find((p) => p.id === myId) ?? null;
  const prevLinesRef = useRef<Record<string, Flip7Card[]>>({});
  const mountedRef = useRef(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevBustedRef = useRef<Record<string, boolean>>({});
  /** ผู้เล่นที่ผู้ใช้ปิด bust modal แล้ว — กัน bust-detect เปิดซ้ำเมื่อ tableLines อัปเดต */
  const manualDismissedBustIdsRef = useRef<Set<string>>(new Set());
  const openBustModalPlayerIdRef = useRef<string | null>(null);
  const bustCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recapCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const processedRoundRecapKeyRef = useRef<string | null>(null);
  const pendingRecapAfterBustRef = useRef<Flip7LastRoundSummary | null>(null);
  const pendingRecapAfterFlip7Ref = useRef<Flip7LastRoundSummary | null>(null);
  const [drawToast, setDrawToast] = useState<{
    src: string;
    alt: string;
    by: string;
    id: number;
  } | null>(null);
  const [bustModal, setBustModal] = useState<Flip7BustModalState | null>(null);

  const syncPrevBustedFromPlayers = (players: Flip7PublicPlayer[]) => {
    prevBustedRef.current = Object.fromEntries(players.map((p) => [p.id, p.busted]));
  };

  const showBustModal = (payload: {
    playerId: string;
    playerName: string;
    card: Flip7Card | null;
  }) => {
    if (manualDismissedBustIdsRef.current.has(payload.playerId)) return;
    if (openBustModalPlayerIdRef.current === payload.playerId) return;
    if (bustCloseTimerRef.current) {
      clearTimeout(bustCloseTimerRef.current);
      bustCloseTimerRef.current = null;
    }
    const newModalId = Date.now();
    openBustModalPlayerIdRef.current = payload.playerId;
    prevBustedRef.current[payload.playerId] = true;
    setBustModal({
      playerId: payload.playerId,
      playerName: payload.playerName,
      card: payload.card,
      id: newModalId,
    });
    bustCloseTimerRef.current = setTimeout(() => {
      openBustModalPlayerIdRef.current = null;
      setBustModal(null);
      bustCloseTimerRef.current = null;
    }, 2000);
  };
  const [roundRecap, setRoundRecap] = useState<Flip7LastRoundSummary | null>(null);
  const [flip7RoundWinModal, setFlip7RoundWinModal] = useState<Flip7RoundWinModalState | null>(
    null,
  );
  const [specialOverlay, setSpecialOverlay] = useState<Flip7SpecialUi | null>(null);
  const dismissedAutoSpecialIdsRef = useRef<Set<string>>(new Set());
  const [flipScriptCard, setFlipScriptCard] = useState<Flip7FlipCardItem | null>(null);
  const modalScriptTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const modalScriptPlaybackGenRef = useRef(0);
  const scriptBlockingRef = useRef(false);
  /** Same `modalScript.id` is kept on the server until the next Hit/Stay; avoid replaying on every view update. */
  const inProgressOrDoneModalScriptIdRef = useRef<string | null>(null);
  const suppressBustDetectOnceRef = useRef(false);
  /** รอบจบแล้ว `tableLines` ถูกล้างก่อนเล่น preface — ใช้ snapshot นี้จับคู่กับ script */
  const lastNonEmptyTableLinesRef = useRef<Record<string, Flip7Card[]>>({});
  const scriptLineRevealDataRef = useRef<Flip7LineRevealPlan | null>(null);
  const scriptLineRevealCountRef = useRef<Record<string, number>>({});
  const [lineRevealTick, setLineRevealTick] = useState(0);
  /** เมื่อปิด special modal ระหว่างเล่น `modalScript` ให้ไปขั้นถัดไป */
  const specialModalContinueAfterCloseRef = useRef<(() => void) | null>(null);

  const displayLineFor = (pid: string, fullLine: Flip7Card[]): Flip7Card[] => {
    void lineRevealTick;
    const plan = scriptLineRevealDataRef.current;
    if (!plan) return fullLine;
    const tail = plan.tailByPlayer[pid];
    if (!tail?.length) return fullLine;
    const base = plan.baseByPlayer[pid] ?? [];
    const n = scriptLineRevealCountRef.current[pid] ?? 0;
    return [...base, ...tail.slice(0, Math.min(n, tail.length))];
  };

  const openRoundRecapFromState = (lr: Flip7LastRoundSummary) => {
    if (recapCloseTimerRef.current) {
      clearTimeout(recapCloseTimerRef.current);
      recapCloseTimerRef.current = null;
    }
    setRoundRecap(lr);
    recapCloseTimerRef.current = setTimeout(() => {
      setRoundRecap(null);
      recapCloseTimerRef.current = null;
    }, 2000);
  };

  const flushPendingRecapAfterBust = () => {
    const pending = pendingRecapAfterBustRef.current;
    pendingRecapAfterBustRef.current = null;
    openBustModalPlayerIdRef.current = null;
    setBustModal(null);
    if (pending) openRoundRecapFromState(pending);
  };

  const closeBustModal = () => {
    if (bustCloseTimerRef.current) {
      clearTimeout(bustCloseTimerRef.current);
      bustCloseTimerRef.current = null;
    }
    if (bustModal?.playerId) {
      manualDismissedBustIdsRef.current.add(bustModal.playerId);
      prevBustedRef.current[bustModal.playerId] = true;
    }
    for (const p of gameState.players) {
      if (p.busted) prevBustedRef.current[p.id] = true;
    }
    openBustModalPlayerIdRef.current = null;
    if (pendingRecapAfterBustRef.current) {
      flushPendingRecapAfterBust();
      return;
    }
    setBustModal(null);
  };

  const closeRoundRecap = () => {
    if (recapCloseTimerRef.current) {
      clearTimeout(recapCloseTimerRef.current);
      recapCloseTimerRef.current = null;
    }
    setRoundRecap(null);
  };

  const closeFlip7RoundWinModal = () => {
    setFlip7RoundWinModal(null);
    const pending = pendingRecapAfterFlip7Ref.current;
    pendingRecapAfterFlip7Ref.current = null;
    if (pending) openRoundRecapFromState(pending);
  };

  const clearModalScriptTimers = () => {
    for (const t of modalScriptTimersRef.current) clearTimeout(t);
    modalScriptTimersRef.current = [];
  };

  const closeSpecialModal = useCallback(() => {
    const cont = specialModalContinueAfterCloseRef.current;
    if (cont) {
      specialModalContinueAfterCloseRef.current = null;
      cont();
      return;
    }
    setSpecialOverlay((prev) => {
      if (prev && !prev.needsTarget) {
        dismissedAutoSpecialIdsRef.current.add(prev.id);
      }
      return null;
    });
  }, []);

  useEffect(() => {
    if (!specialOverlay || specialOverlay.needsTarget) return;
    const timer = setTimeout(() => {
      closeSpecialModal();
    }, 3000);
    return () => clearTimeout(timer);
  }, [specialOverlay, closeSpecialModal]);

  const startModalScriptPlayback = useCallback(
    (
      script: Flip7ModalScript,
      onDone: () => void,
      tableLinesSnapshot: Record<string, Flip7Card[]>,
    ) => {
      modalScriptPlaybackGenRef.current += 1;
      const myGen = modalScriptPlaybackGenRef.current;
      scriptBlockingRef.current = true;
      clearModalScriptTimers();

      const flipCardsForTarget = script.items.filter(
        (i): i is Flip7FlipCardItem => i.kind === 'flip_card',
      );
      const defaultFlipTarget = flipCardsForTarget[0]?.targetPlayerId ?? null;

      const plan = computeLineRevealFromScript(script, tableLinesSnapshot);
      scriptLineRevealDataRef.current = plan;
      scriptLineRevealCountRef.current = plan?.initialRevealCountByPlayer
        ? { ...plan.initialRevealCountByPlayer }
        : {};
      setLineRevealTick((x) => x + 1);

      const bump = (pid: string | null | undefined) => {
        if (!pid) return;
        if (!scriptLineRevealDataRef.current?.tailByPlayer[pid]) return;
        scriptLineRevealCountRef.current[pid] = (scriptLineRevealCountRef.current[pid] ?? 0) + 1;
        setLineRevealTick((x) => x + 1);
      };

      const bumpForSpecialDraw = (
        item: Extract<Flip7ModalScriptItem, { kind: 'special_draw' }>,
      ) => {
        const c = item.card;
        if (c.kind === 'action_flip_n' || c.kind === 'action_just_one_more')
          bump(defaultFlipTarget);
        else if (isFlip7ModifierStackCard(c) || c.kind === 'second_chance') bump(item.playerId);
      };

      const finishReveal = () => {
        scriptLineRevealDataRef.current = null;
        scriptLineRevealCountRef.current = {};
        setLineRevealTick((x) => x + 1);
      };

      const push = (ms: number, fn: () => void) => {
        modalScriptTimersRef.current.push(setTimeout(fn, ms));
      };
      const alive = () => modalScriptPlaybackGenRef.current === myGen;
      const safe = (fn: () => void) => () => {
        if (!alive()) return;
        fn();
      };

      const advance = (index: number) => {
        if (!alive()) return;
        if (index >= script.items.length) {
          scriptBlockingRef.current = false;
          clearModalScriptTimers();
          finishReveal();
          onDone();
          return;
        }
        const item = script.items[index]!;
        if (item.kind === 'special_draw') {
          if (isFlip7ModifierStackCard(item.card)) {
            push(
              0,
              safe(() => {
                bumpForSpecialDraw(item);
                advance(index + 1);
              }),
            );
            return;
          }
          specialModalContinueAfterCloseRef.current = () => {
            specialModalContinueAfterCloseRef.current = null;
            setSpecialOverlay(null);
            bumpForSpecialDraw(item);
            advance(index + 1);
          };
          setSpecialOverlay({
            id: item.id,
            playerId: item.playerId,
            playerName: item.playerName,
            card: item.card,
            needsTarget: item.needsTarget,
          });
          return;
        }
        if (item.kind === 'flip_card') {
          setFlipScriptCard(item);
          push(
            F7_FORCED_FLIP_INTRO_MS +
              F7_FORCED_FLIP_DURATION_SEC * 1000 +
              F7_FORCED_FLIP_END_DWELL_MS,
            safe(() => {
              setFlipScriptCard(null);
              bump(item.revealedPlayerId);
              advance(index + 1);
            }),
          );
          return;
        }
        if (item.kind === 'second_chance_acquired') {
          specialModalContinueAfterCloseRef.current = () => {
            specialModalContinueAfterCloseRef.current = null;
            setSpecialOverlay(null);
            bump(item.playerId);
            advance(index + 1);
          };
          setSpecialOverlay({
            id: item.id,
            playerId: item.playerId,
            playerName: item.playerName,
            card: { kind: 'second_chance' },
            needsTarget: false,
          });
          return;
        }
        if (item.kind === 'second_chance_consumed') {
          specialModalContinueAfterCloseRef.current = () => {
            specialModalContinueAfterCloseRef.current = null;
            setSpecialOverlay(null);
            advance(index + 1);
          };
          setSpecialOverlay({
            id: item.id,
            playerId: item.playerId,
            playerName: item.playerName,
            card: { kind: 'second_chance' },
            needsTarget: false,
            titleOverride: 'ใช้ Second Chance',
          });
          return;
        }
        if (item.kind === 'bust') {
          suppressBustDetectOnceRef.current = true;
          showBustModal({
            playerId: item.playerId,
            playerName: item.playerName,
            card: item.card,
          });
          push(
            2200,
            safe(() => {
              openBustModalPlayerIdRef.current = null;
              setBustModal(null);
              advance(index + 1);
            }),
          );
          return;
        }
      };

      push(
        0,
        safe(() => advance(0)),
      );

      return () => {
        modalScriptPlaybackGenRef.current += 1;
        scriptBlockingRef.current = false;
        specialModalContinueAfterCloseRef.current = null;
        clearModalScriptTimers();
        setSpecialOverlay(null);
        setFlipScriptCard(null);
        finishReveal();
      };
    },
    [],
  );

  useEffect(() => {
    const sd = gameState.lastSpecialDraw;
    if (scriptBlockingRef.current) {
      return;
    }
    if (sd) {
      if (isFlip7ModifierStackCard(sd.card)) {
        setSpecialOverlay(null);
        return;
      }
      if (!sd.needsTarget && dismissedAutoSpecialIdsRef.current.has(sd.id)) {
        setSpecialOverlay(null);
        return;
      }
      specialModalContinueAfterCloseRef.current = null;
      setSpecialOverlay(sd);
      return;
    }
    if (gameState.pendingAction) {
      const pa = gameState.pendingAction;
      if (pa.mode === 'bust_second_chance') {
        setSpecialOverlay(null);
        return;
      }
      const pn =
        gameState.players.find((p) => p.id === pa.sourcePlayerId)?.name ?? pa.sourcePlayerId;
      specialModalContinueAfterCloseRef.current = null;
      setSpecialOverlay({
        id: `pending-${pa.sourcePlayerId}-${pa.mode}`,
        playerId: pa.sourcePlayerId,
        playerName: pn,
        card: pendingActionToDrawnCard(pa),
        needsTarget: true,
      });
      return;
    }
    setSpecialOverlay(null);
  }, [gameState.lastSpecialDraw, gameState.pendingAction, gameState.players]);

  useEffect(() => {
    const tl = gameState.tableLines;
    if (Object.values(tl).some((l) => l.length > 0)) {
      lastNonEmptyTableLinesRef.current = structuredClone(tl);
    }
  }, [gameState.tableLines]);

  useEffect(() => {
    const ms = gameState.modalScript;
    if (!ms?.items.length) {
      inProgressOrDoneModalScriptIdRef.current = null;
      return undefined;
    }
    if (inProgressOrDoneModalScriptIdRef.current === ms.id) return undefined;
    inProgressOrDoneModalScriptIdRef.current = ms.id;
    return startModalScriptPlayback(ms, () => {}, gameState.tableLines);
  }, [gameState.modalScript, gameState.tableLines, startModalScriptPlayback]);

  useEffect(() => {
    syncPrevBustedFromPlayers(gameState.players);
    manualDismissedBustIdsRef.current.clear();
    openBustModalPlayerIdRef.current = null;
    dismissedAutoSpecialIdsRef.current.clear();
    inProgressOrDoneModalScriptIdRef.current = null;
    pendingRecapAfterFlip7Ref.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only reset bust tracking on new round
  }, [gameState.round]);

  useEffect(() => {
    syncPrevBustedFromPlayers(gameState.players);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seed once per mount (Strict Mode remount included)
  }, []);

  useEffect(() => {
    const lr = gameState.lastRoundSummary;
    if (!lr?.showRecapModal) return;
    const key = `${lr.endedRoundNo}:${lr.rows.map((r) => `${r.id}:${r.roundPoints}`).join('|')}`;
    if (processedRoundRecapKeyRef.current === key) return;

    const runRecapFlow = () => {
      processedRoundRecapKeyRef.current = key;
      const flip7Rows = lr.rows.filter((r) => r.flip7);
      if (flip7Rows.length > 0) {
        pendingRecapAfterFlip7Ref.current = lr;
        setFlip7RoundWinModal({
          id: Date.now(),
          winners: flip7Rows.map((r) => ({ id: r.id, name: r.name, roundPoints: r.roundPoints })),
        });
        fireFlip7BonusConfetti();
        return;
      }
      /** Sole active player busted to end the round — everyone sees BUST then recap (not only the busting player). */
      if (lr.soloEndingBust && !lr.prefaceModalScript?.items?.length) {
        pendingRecapAfterBustRef.current = lr;
        showBustModal({
          playerId: lr.soloEndingBust.playerId,
          playerName: lr.soloEndingBust.playerName,
          card: lr.soloEndingBust.card,
        });
        bustCloseTimerRef.current = setTimeout(() => {
          bustCloseTimerRef.current = null;
          flushPendingRecapAfterBust();
        }, 2000);
        return;
      }
      openRoundRecapFromState(lr);
    };

    const preface = lr.prefaceModalScript;
    if (preface?.items?.length) {
      const allEmpty = Object.values(gameState.tableLines).every((l) => !l.length);
      const snap =
        allEmpty && Object.values(lastNonEmptyTableLinesRef.current).some((l) => l.length > 0)
          ? lastNonEmptyTableLinesRef.current
          : gameState.tableLines;
      return startModalScriptPlayback(preface, runRecapFlow, snap);
    }

    runRecapFlow();
    // flushPendingRecapAfterBust / openRoundRecapFromState are stable helpers (refs + setState)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-run when summary payload changes
  }, [gameState.lastRoundSummary, gameState.tableLines, startModalScriptPlayback]);

  useEffect(() => {
    if (scriptBlockingRef.current) return;
    for (const p of gameState.players) {
      const was = prevBustedRef.current[p.id] ?? false;
      if (!was && p.busted) {
        if (suppressBustDetectOnceRef.current) {
          suppressBustDetectOnceRef.current = false;
          prevBustedRef.current[p.id] = p.busted;
          continue;
        }
        if (manualDismissedBustIdsRef.current.has(p.id)) {
          prevBustedRef.current[p.id] = true;
          continue;
        }
        if (openBustModalPlayerIdRef.current === p.id) {
          prevBustedRef.current[p.id] = true;
          continue;
        }
        const line = gameState.tableLines[p.id] ?? [];
        const last = line[line.length - 1] ?? null;
        showBustModal({ playerId: p.id, playerName: p.name, card: last });
        break;
      }
      prevBustedRef.current[p.id] = p.busted;
    }
  }, [gameState.players, gameState.tableLines]);

  useEffect(
    () => () => {
      if (bustCloseTimerRef.current) clearTimeout(bustCloseTimerRef.current);
      if (recapCloseTimerRef.current) clearTimeout(recapCloseTimerRef.current);
      clearModalScriptTimers();
    },
    [],
  );

  useEffect(() => {
    const next = gameState.tableLines;
    if (!mountedRef.current) {
      prevLinesRef.current = Object.fromEntries(
        Object.entries(next).map(([pid, line]) => [pid, [...line]]),
      );
      mountedRef.current = true;
      return;
    }

    const prev = prevLinesRef.current;
    let detected: { pid: string; card: Flip7Card } | null = null;
    for (const p of gameState.players) {
      const pid = p.id;
      const before = prev[pid] ?? [];
      const after = next[pid] ?? [];
      if (after.length > before.length) {
        detected = { pid, card: after[after.length - 1]! };
        break;
      }
    }

    prevLinesRef.current = Object.fromEntries(
      Object.entries(next).map(([pid, line]) => [pid, [...line]]),
    );
    if (!detected) return;
    if (detected.card.kind !== 'number' && !isFlip7ModifierStackCard(detected.card)) return;

    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setDrawToast({
      src: cardImage(detected.card),
      alt: cardLabel(detected.card),
      by: gameState.players.find((p) => p.id === detected!.pid)?.name ?? detected.pid,
      id: Date.now(),
    });
    toastTimerRef.current = setTimeout(() => setDrawToast(null), 1800);
  }, [gameState.players, gameState.tableLines]);

  useEffect(
    () => () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    },
    [],
  );

  const bustSecondChancePending =
    gameState.pendingAction?.mode === 'bust_second_chance' ? gameState.pendingAction : null;

  const send = sendAction as (action: Flip7Action) => void;

  const targetPending =
    specialOverlay?.needsTarget &&
    gameState.pendingAction &&
    (gameState.pendingAction.mode === 'action_target' ||
      gameState.pendingAction.mode === 'second_chance_gift')
      ? gameState.pendingAction
      : null;

  const nameOf = (id: string) => gameState.players.find((p) => p.id === id)?.name ?? id;
  const playing = gameState.phase === 'playing';
  const needsTarget = Boolean(specialOverlay?.needsTarget);

  /* ── Turn banner ── */
  let tone: TurnBannerTone = 'other';
  let turnText: string;
  if (!playing) {
    tone = 'waiting';
    turnText = 'เกมจบแล้ว';
  } else if (bustSecondChancePending) {
    const mine = bustSecondChancePending.playerId === myId;
    tone = mine ? 'you' : 'other';
    turnText = mine
      ? 'เลขซ้ำ — ใช้ Second Chance'
      : `${nameOf(bustSecondChancePending.playerId)} จั่วเลขซ้ำ`;
  } else if (targetPending) {
    const mine = targetPending.sourcePlayerId === myId;
    tone = mine ? 'you' : 'other';
    turnText = mine ? 'เลือกเป้าหมาย' : `รอ ${nameOf(targetPending.sourcePlayerId)} เลือกเป้าหมาย`;
  } else if (canAct) {
    tone = 'you';
    turnText =
      myForcedDrawRemaining > 0
        ? `ตาของคุณ — ต้อง Hit อีก ${myForcedDrawRemaining} ใบ`
        : 'ตาของคุณ — Hit หรือ Stay';
  } else {
    turnText = `ตาของ ${nameOf(gameState.currentPlayerId)}`;
  }

  /* ── Action bar ── */
  const locked = !canAct || blockHitStayPendingSc || needsTarget;
  let hint: ReactNode;
  if (!playing) hint = null;
  else if (targetPending)
    hint =
      targetPending.sourcePlayerId === myId
        ? 'เลือกผู้เล่นบนโต๊ะเป็นเป้าหมายของการ์ด'
        : 'รอผู้เล่นที่จั่วได้เลือกเป้าหมาย';
  else if (me?.busted) hint = 'คุณ Bust แล้ว — รอรอบใหม่';
  else if (me?.stayed) hint = 'คุณ Stay แล้ว — รอรอบใหม่';
  else if (canAct)
    hint =
      'ถ้าเลขซ้ำจะ Bust (ยกเว้นมี Second Chance) · มีเลขไม่ซ้ำครบ 7 ใบ รับโบนัส +15 และจบรอบทันที';
  else hint = gameState.lastEvent || `รอ ${nameOf(gameState.currentPlayerId)}`;

  return (
    <>
      <GameTable
        className="f7-page"
        topBar={
          <GameTopBar
            title="Flip 7"
            meta={`Target ${gameState.targetScore} · รอบ ${gameState.round} · จั่ว ${gameState.deckRemaining} · ทิ้ง ${gameState.discardCount}`}
            turn={<TurnBanner tone={tone}>{turnText}</TurnBanner>}
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={
          <SeatList
            myId={myId}
            ariaLabel="สถานะผู้เล่น Flip 7"
            seats={gameState.players.map((p) => ({
              id: p.id,
              name: p.name,
              active: playing && p.id === gameState.currentPlayerId && p.active,
              muted: p.busted,
              mutedLabel: p.busted ? 'Bust' : undefined,
              status: p.flip7
                ? 'Flip 7!'
                : p.stayed
                  ? `Stay · รอบนี้ ${p.roundPreviewScore}`
                  : p.active
                    ? `รอบนี้ ${p.roundPreviewScore}`
                    : 'รอรอบใหม่',
              trailing: (
                <span className="f7-score" aria-label={`${p.totalScore} แต้ม`}>
                  {p.totalScore}
                  <small>แต้ม</small>
                </span>
              ),
            }))}
          />
        }
        actions={
          playing ? (
            <ActionBar className="f7-actions" hint={hint} steady>
              <Button
                type="button"
                size="lg"
                variant="secondary"
                onClick={() => send({ type: 'stay' })}
                disabled={locked || !me?.active || myForcedDrawRemaining > 0}
              >
                Stay
              </Button>
              <Button
                type="button"
                size="lg"
                onClick={() => send({ type: 'hit' })}
                disabled={locked}
              >
                {myForcedDrawRemaining > 0 ? `Hit (${myForcedDrawRemaining})` : 'Hit'}
              </Button>
            </ActionBar>
          ) : undefined
        }
      >
        <div className="f7-stage">
          {specialOverlay && targetPending ? (
            <Flip7TargetPrompt
              overlay={specialOverlay}
              pendingAction={targetPending}
              players={gameState.players}
              tableLines={gameState.tableLines}
              myId={myId}
              displayLineFor={displayLineFor}
              sendAction={send}
            />
          ) : null}
          <Flip7PlayerBoard gameState={gameState} myId={myId} displayLineFor={displayLineFor} />
        </div>
      </GameTable>

      {specialOverlay && !specialOverlay.needsTarget ? (
        <Flip7SpecialModal overlay={specialOverlay} onClose={closeSpecialModal} />
      ) : null}

      {flipScriptCard ? <Flip7FlipRevealModal card={flipScriptCard} /> : null}

      {bustSecondChancePending ? (
        <Flip7BustSecondChanceModal
          pending={bustSecondChancePending}
          players={gameState.players}
          myId={myId}
          canAct={gameState.canAct}
          sendAction={send}
        />
      ) : null}

      {bustModal ? (
        <Flip7BustModal bust={bustModal} round={gameState.round} onClose={closeBustModal} />
      ) : null}

      {flip7RoundWinModal ? (
        <Flip7RoundWinModal modal={flip7RoundWinModal} onClose={closeFlip7RoundWinModal} />
      ) : null}

      {gameState.phase === 'game_over' && gameState.gameResult ? (
        <Flip7GameOverModal
          gameState={gameState}
          myId={myId}
          onLeave={onLeave}
          onRestart={onRestart}
        />
      ) : null}

      {roundRecap ? (
        <Flip7RoundRecap
          recap={roundRecap}
          phase={gameState.phase}
          myId={myId}
          onClose={closeRoundRecap}
        />
      ) : null}

      {drawToast ? <Flip7DrawToast toast={drawToast} /> : null}
    </>
  );
}
