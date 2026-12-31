import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DndContext, DragOverlay, pointerWithin, type DragEndEvent } from '@dnd-kit/core';
import { Landmark } from 'lucide-react';
import type { TtrAction, TtrClaimOption, TtrPlayerView, TtrTrainColor } from 'shared';
import { TTR_TRAIN_COLORS, getTtrMap, ttrCityName } from 'shared';
import {
  ActionBar,
  GameTable,
  GameTopBar,
  Notice,
  TurnBanner,
  type TurnBannerTone,
} from '../../components/game-kit';
import { GameOverModal } from '../../components/game-shell';
import { usePlayDragSensors } from '../../components/player-hand';
import { Badge, Button } from '../../components/ui';
import { imageMap } from '../../imageMap';
import {
  fireTtrDestinationCompletedConfetti,
  startWinCelebrationLoop,
} from '../../utils/winCelebration';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { TtrBoardStage } from './components/TtrBoardStage';
import { TtrDestinationCard } from './components/TtrDestinationCard';
import { TtrGameOverBody } from './components/TtrGameOverBody';
import { TtrHand, type TtrHandTab } from './components/TtrHand';
import { TtrMarket } from './components/TtrMarket';
import { TtrSeats } from './components/TtrSeats';
import { TtrStationDialog } from './components/TtrStationDialog';
import { TtrTicketChoice } from './components/TtrTicketChoice';
import { TtrTicketHand } from './components/TtrTicketHand';
import { TtrTrainHand } from './components/TtrTrainHand';
import { TtrTunnelModal } from './components/TtrTunnelModal';
import { ttrMapPresentation } from './maps';
import {
  TTR_EMPTY_PAYMENT,
  ttrMatchClaimOption,
  ttrOptionLabel,
  ttrTapPayment,
  type TtrClaimPayment,
} from './ttrClaim';
import {
  TTR_DROP_TRAIN_HAND,
  TTR_TRAIN_HAND_DROP_IDS,
  parseTtrDrawDragId,
  type TtrDrawPick,
} from './ttrDrawDrag';
import { useTtrFlights } from './ttrFlights';
import { TTR_ROUTE_COLOR_LABEL, TTR_TRAIN_COLOR_LABEL } from './ttrLabels';
import './ticket-to-ride.css';

type Props = {
  gameState: TtrPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

const GAME_OVER_TITLE_ID = 'ttr-game-over-title';

export function TicketToRideGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [stationMode, setStationMode] = useState(false);
  const [stationCityId, setStationCityId] = useState<string | null>(null);
  const [keepTicketIds, setKeepTicketIds] = useState<string[]>([]);
  const [hoverTicketId, setHoverTicketId] = useState<string | null>(null);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [showFaceUpResetNotice, setShowFaceUpResetNotice] = useState(false);
  const [showDestinationCompletedNotice, setShowDestinationCompletedNotice] = useState(false);
  const [showMandalaNotice, setShowMandalaNotice] = useState(false);
  const [showTunnelReveal, setShowTunnelReveal] = useState(false);
  const [handTab, setHandTab] = useState<TtrHandTab>('trains');
  const [payment, setPayment] = useState<TtrClaimPayment>(TTR_EMPTY_PAYMENT);
  const dragSensors = usePlayDragSensors();
  useTtrFlights(gameState);
  const prevTunnelRevealNoticeSeq = useRef(gameState.tunnelRevealNoticeSeq);
  const prevFaceUpResetSeq = useRef(gameState.faceUpResetNoticeSeq);
  const prevDestinationCompleteSeq = useRef(gameState.destinationCompleteNoticeSeq);
  const prevMandalaNoticeSeq = useRef(gameState.mandalaNoticeSeq);

  const map = useMemo(() => getTtrMap(gameState.mapId), [gameState.mapId]);
  const presentation = useMemo(() => ttrMapPresentation(gameState.mapId), [gameState.mapId]);

  const canAct = gameState.phase === 'playing' && gameState.canAct && gameState.myId === myId;
  useYourTurnToast(canAct, gameState.phase === 'playing');
  /** Actor must finish their tunnel response before any other action. */
  const canPlayAction =
    canAct && (gameState.pendingTunnel == null || gameState.pendingTunnel.playerId !== myId);

  const mustDrawSecondTrainCard = gameState.mustDrawSecondTrainCard;
  const pendingChoice = gameState.pendingTicketChoice;
  const pendingChoiceSig = pendingChoice?.map((t) => t.id).join('|') ?? '';
  const isInitialChoice = gameState.phase === 'initial_tickets' && pendingChoice != null;
  const mandatoryTicketIds = gameState.mandatoryTicketIds;
  const mandatoryIdSet = useMemo(() => new Set(mandatoryTicketIds), [mandatoryTicketIds]);
  const mandatorySig = mandatoryTicketIds.join('|');
  const minKeep = isInitialChoice ? map.setup.minInitialKeep : map.setup.minTicketKeep;
  const keepCount = keepTicketIds.length;
  const keptAllMandatory = mandatoryTicketIds.every((id) => keepTicketIds.includes(id));
  const canConfirmKeep = keepCount >= minKeep && keptAllMandatory;
  const pendingTunnel = gameState.pendingTunnel;

  const myTrainCardTotal = useMemo(
    () => TTR_TRAIN_COLORS.reduce((sum, c) => sum + gameState.myHand[c], 0),
    [gameState.myHand],
  );
  const me = gameState.players.find((p) => p.id === myId);
  const myStationsLeft = me?.stationsLeft ?? 0;
  const stationsSupported = map.stationsPerPlayer > 0;

  const seatByPlayerId = useMemo(
    () => Object.fromEntries(gameState.players.map((p, i) => [p.id, i])) as Record<string, number>,
    [gameState.players],
  );
  const playerNameById = useMemo(
    () =>
      Object.fromEntries(gameState.players.map((p) => [p.id, p.name])) as Record<string, string>,
    [gameState.players],
  );
  const claimableRouteIds = useMemo(
    () => new Set(Object.keys(gameState.claimOptions)),
    [gameState.claimOptions],
  );
  const completedTicketIdSet = useMemo(
    () => new Set(gameState.myCompletedTicketIds),
    [gameState.myCompletedTicketIds],
  );
  const stationEligibleCityIds = useMemo(
    () => new Set(Object.keys(gameState.stationOptions)),
    [gameState.stationOptions],
  );
  const highlightedCityIds = useMemo(() => {
    const source = hoverTicketId
      ? (pendingChoice?.find((t) => t.id === hoverTicketId) ??
        gameState.myTickets.find((t) => t.id === hoverTicketId))
      : gameState.myTickets.find((t) => t.id === selectedTicketId);
    return source ? new Set([source.a, source.b]) : new Set<string>();
  }, [gameState.myTickets, hoverTicketId, pendingChoice, selectedTicketId]);

  const selectedRoute = selectedRouteId
    ? (gameState.routes.find((r) => r.id === selectedRouteId) ?? null)
    : null;

  useEffect(() => {
    setKeepTicketIds(mandatorySig.length > 0 ? mandatorySig.split('|') : []);
    setHoverTicketId(null);
  }, [pendingChoiceSig, mandatorySig]);

  useEffect(() => {
    if (gameState.tunnelRevealNoticeSeq === prevTunnelRevealNoticeSeq.current) return;
    prevTunnelRevealNoticeSeq.current = gameState.tunnelRevealNoticeSeq;
    if (!gameState.tunnelRevealNotice) return;
    setShowTunnelReveal(true);
    const timer = setTimeout(() => setShowTunnelReveal(false), 3600);
    return () => clearTimeout(timer);
    // The notice object is new on every state push; only a new seq is a new reveal.
  }, [gameState.tunnelRevealNoticeSeq]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (gameState.faceUpResetNoticeSeq === prevFaceUpResetSeq.current) return;
    prevFaceUpResetSeq.current = gameState.faceUpResetNoticeSeq;
    setShowFaceUpResetNotice(true);
    const timer = setTimeout(() => setShowFaceUpResetNotice(false), 2600);
    return () => clearTimeout(timer);
  }, [gameState.faceUpResetNoticeSeq]);

  useEffect(() => {
    if (gameState.destinationCompleteNoticeSeq === prevDestinationCompleteSeq.current) return;
    prevDestinationCompleteSeq.current = gameState.destinationCompleteNoticeSeq;
    if (!gameState.destinationCompleteNotice) return;
    setShowDestinationCompletedNotice(true);
    fireTtrDestinationCompletedConfetti();
    const timer = setTimeout(() => setShowDestinationCompletedNotice(false), 3200);
    return () => clearTimeout(timer);
  }, [gameState.destinationCompleteNoticeSeq]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (gameState.mandalaNoticeSeq === prevMandalaNoticeSeq.current) return;
    prevMandalaNoticeSeq.current = gameState.mandalaNoticeSeq;
    if (!gameState.mandalaNotice) return;
    setShowMandalaNotice(true);
    fireTtrDestinationCompletedConfetti();
    const timer = setTimeout(() => setShowMandalaNotice(false), 3600);
    return () => clearTimeout(timer);
  }, [gameState.mandalaNoticeSeq]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (gameState.phase !== 'game_over') return;
    return startWinCelebrationLoop();
  }, [gameState.phase]);

  useEffect(() => {
    if (selectedTicketId && completedTicketIdSet.has(selectedTicketId)) setSelectedTicketId(null);
  }, [completedTicketIdSet, selectedTicketId]);

  const canBuildStation =
    stationsSupported &&
    canPlayAction &&
    !mustDrawSecondTrainCard &&
    pendingChoice == null &&
    myStationsLeft > 0 &&
    stationEligibleCityIds.size > 0;

  useEffect(() => {
    if (canBuildStation) return;
    setStationMode(false);
    setStationCityId(null);
  }, [canBuildStation]);

  useEffect(() => {
    if (!stationCityId) return;
    if (!stationEligibleCityIds.has(stationCityId)) setStationCityId(null);
  }, [stationCityId, stationEligibleCityIds]);

  const draw = useCallback(
    (pick: TtrDrawPick) => {
      if (!canPlayAction) return;
      sendAction({ type: 'draw_train_cards', first: pick } satisfies TtrAction);
    },
    [canPlayAction, sendAction],
  );

  const onDragEnd = (event: DragEndEvent) => {
    setActiveDragId(null);
    if (!event.over || !TTR_TRAIN_HAND_DROP_IDS.has(String(event.over.id))) return;
    const pick = parseTtrDrawDragId(String(event.active.id));
    if (pick) draw(pick);
  };

  const claimRoute = (option: TtrClaimOption) => {
    if (!canPlayAction || !selectedRouteId) return;
    sendAction({
      type: 'claim_route',
      routeId: selectedRouteId,
      color: option.color,
      locomotivesUsed: option.locomotives,
    } satisfies TtrAction);
    setSelectedRouteId(null);
  };

  const buildStation = (option: TtrClaimOption) => {
    if (!canPlayAction || !stationCityId) return;
    sendAction({
      type: 'build_station',
      cityId: stationCityId,
      color: option.color,
      locomotivesUsed: option.locomotives,
    } satisfies TtrAction);
    setStationCityId(null);
    setStationMode(false);
  };

  const resolveTunnel = (option: TtrClaimOption | null) => {
    if (!canAct || !pendingTunnel) return;
    const action: TtrAction = option
      ? {
          type: 'resolve_tunnel_claim',
          accept: true,
          color: option.color,
          locomotivesUsed: option.locomotives,
        }
      : { type: 'resolve_tunnel_claim', accept: true };
    sendAction(action);
  };

  const refuseTunnel = () => {
    if (!canAct || !pendingTunnel) return;
    sendAction({ type: 'resolve_tunnel_claim', accept: false } satisfies TtrAction);
  };

  const submitKeepTickets = () => {
    if (!pendingChoice || !canConfirmKeep) return;
    sendAction({
      type: isInitialChoice ? 'keep_initial_tickets' : 'keep_drawn_tickets',
      keepIds: keepTicketIds,
    } satisfies TtrAction);
  };

  // ── Paying for the selected route with cards from the hand ──
  const claimOptions = useMemo(
    () => (selectedRouteId ? (gameState.claimOptions[selectedRouteId] ?? []) : []),
    [gameState.claimOptions, selectedRouteId],
  );
  const claimMode = selectedRoute != null && pendingChoice == null;
  useEffect(() => {
    setPayment(TTR_EMPTY_PAYMENT);
    if (selectedRouteId) setHandTab('trains');
  }, [selectedRouteId]);
  const matchedOption = claimMode ? ttrMatchClaimOption(payment, claimOptions) : null;
  const playableColors = useMemo(() => {
    if (!claimMode || claimOptions.length === 0) return undefined;
    const colors = new Set<TtrTrainColor>();
    for (const option of claimOptions) {
      if (option.colorCards > 0) colors.add(option.color);
      if (option.locomotives > 0) colors.add('locomotive');
    }
    return colors;
  }, [claimMode, claimOptions]);
  const selectedCounts = useMemo(() => {
    const counts: Partial<Record<TtrTrainColor, number>> = {};
    if (payment.color && payment.colorCards > 0) counts[payment.color] = payment.colorCards;
    if (payment.locomotives > 0) counts.locomotive = payment.locomotives;
    return counts;
  }, [payment]);
  const canClaim = canPlayAction && !mustDrawSecondTrainCard && !stationMode;

  const iWon = gameState.gameResult?.winners.includes(myId) ?? false;
  const gameOver = gameState.phase === 'game_over';
  const current = gameState.players.find((p) => p.id === gameState.currentPlayerId);
  const currentName = current?.name ?? '…';
  const isFinalRound = gameState.phase === 'playing' && gameState.finalTurnsRemaining === 1;
  const tunnelMine = pendingTunnel != null && pendingTunnel.playerId === myId;

  // ── Who acts, and what is expected ──
  let tone: TurnBannerTone = 'other';
  let turnText: string;
  if (gameOver) {
    tone = 'waiting';
    turnText = 'เกมจบแล้ว';
  } else if (gameState.phase === 'initial_tickets') {
    if (pendingChoice) {
      tone = 'you';
      turnText = `เลือกตั๋วเริ่มต้น — เก็บอย่างน้อย ${minKeep} ใบ`;
    } else {
      tone = 'waiting';
      turnText = `รอผู้เล่นเลือกตั๋ว ${gameState.initialTicketConfirmProgress.done}/${gameState.initialTicketConfirmProgress.total}`;
    }
  } else if (pendingTunnel) {
    tone = tunnelMine ? 'you' : 'other';
    turnText = tunnelMine
      ? 'อุโมงค์ — จ่ายเพิ่มหรือยกเลิก'
      : `${playerNameById[pendingTunnel.playerId] ?? 'ผู้เล่น'} กำลังลงอุโมงค์`;
  } else if (canAct) {
    tone = 'you';
    turnText = pendingChoice
      ? `เลือกตั๋วที่จะเก็บ — อย่างน้อย ${minKeep} ใบ`
      : mustDrawSecondTrainCard
        ? 'จั่วการ์ดรถไฟใบที่ 2'
        : stationMode
          ? 'เลือกเมืองสำหรับสถานี'
          : claimMode
            ? 'เลือกการ์ดจ่ายค่าเส้นทาง'
            : 'ตาของคุณ — จั่วการ์ด ลงเส้นทาง หรือจั่วตั๋ว';
  } else {
    turnText = `ตาของ ${currentName}`;
  }

  // ── Action bar: one job at a time ──
  let hint: ReactNode;
  let tray: ReactNode;
  let buttons: ReactNode;
  if (pendingChoice) {
    hint = isInitialChoice
      ? map.setup.longTicketsMandatory
        ? 'แตะตั๋วเพื่อเลือกเก็บ · ตั๋ว Long บังคับเก็บ'
        : 'แตะตั๋วเพื่อเลือกเก็บ · ชี้ที่ตั๋วเพื่อดูเมืองบนแผนที่'
      : 'แตะตั๋วที่จั่วมาเพื่อเลือกเก็บ';
    tray = (
      <span className="ttr-count" data-ok={canConfirmKeep}>
        เก็บ {keepCount} ใบ <span>· ขั้นต่ำ {minKeep}</span>
      </span>
    );
    buttons = (
      <Button type="button" disabled={!canConfirmKeep} onClick={submitKeepTickets}>
        ยืนยัน
      </Button>
    );
  } else if (claimMode && selectedRoute) {
    const { def } = selectedRoute;
    const owned = selectedRoute.ownerId != null;
    hint = (
      <span className="ttr-route-hint">
        <strong>
          {ttrCityName(map, def.a)} – {ttrCityName(map, def.b)}
        </strong>
        {def.tunnel ? (
          <Badge size="sm" variant="warning">
            อุโมงค์
          </Badge>
        ) : null}
        {def.ferryLocomotives ? (
          <Badge size="sm" variant="info">
            เรือ ×{def.ferryLocomotives}
          </Badge>
        ) : null}
        <span>
          {def.length} คัน · {TTR_ROUTE_COLOR_LABEL[def.color]} · {map.routePoints[def.length] ?? 0}{' '}
          แต้ม
        </span>
      </span>
    );
    tray = (
      <span className="ttr-count" data-ok={matchedOption != null}>
        {owned
          ? `ยึดแล้วโดย ${playerNameById[selectedRoute.ownerId!] ?? 'ผู้เล่นอื่น'}`
          : !canClaim
            ? 'ยังไม่ถึงตาคุณ'
            : claimOptions.length === 0
              ? 'การ์ดบนมือไม่พอ'
              : matchedOption
                ? `จ่าย ${ttrOptionLabel(matchedOption)}`
                : payment.colorCards + payment.locomotives > 0
                  ? 'ยังไม่ตรงกับวิธีจ่าย'
                  : 'แตะการ์ดบนมือเพื่อจ่าย'}
      </span>
    );
    buttons = (
      <>
        <Button type="button" variant="ghost" onClick={() => setSelectedRouteId(null)}>
          ยกเลิก
        </Button>
        <Button
          type="button"
          disabled={!canClaim || matchedOption == null}
          onClick={() => {
            if (matchedOption) claimRoute(matchedOption);
          }}
        >
          ลงเส้นทาง
        </Button>
      </>
    );
  } else if (stationMode) {
    hint = 'แตะเมืองที่เรืองแสงบนแผนที่เพื่อสร้างสถานี';
    tray = (
      <span className="ttr-count">
        สถานี {myStationsLeft}/{map.stationsPerPlayer}
      </span>
    );
    buttons = (
      <Button
        type="button"
        variant="ghost"
        onClick={() => {
          setStationMode(false);
          setStationCityId(null);
        }}
      >
        ยกเลิก
      </Button>
    );
  } else {
    hint = gameOver
      ? (gameState.gameResult?.reason ?? 'เกมจบแล้ว')
      : gameState.phase === 'initial_tickets'
        ? 'เมื่อทุกคนยืนยันตั๋วแล้ว เกมจะเริ่มทันที'
        : canPlayAction
          ? mustDrawSecondTrainCard
            ? 'หยิบอีก 1 ใบ — ใบที่สองห้ามเป็นหัวรถจักรที่หงายอยู่'
            : 'แตะการ์ดในกองเพื่อจั่ว · แตะเส้นทางบนแผนที่เพื่อลงรถไฟ'
          : `รอ ${currentName} เล่น · แตะเส้นทางเพื่อดูรายละเอียดได้`;
    buttons = stationsSupported ? (
      <Button
        type="button"
        variant="secondary"
        disabled={!canBuildStation}
        onClick={() => {
          setStationMode(true);
          setStationCityId(null);
          setSelectedRouteId(null);
        }}
      >
        <Landmark size={16} aria-hidden />
        สถานี {myStationsLeft}
      </Button>
    ) : undefined;
  }

  // ── One notice at a time, most urgent first ──
  const tunnelReveal = showTunnelReveal ? gameState.tunnelRevealNotice : null;
  const mandala = showMandalaNotice ? gameState.mandalaNotice : null;
  const destinationDone = showDestinationCompletedNotice
    ? gameState.destinationCompleteNotice
    : null;
  let notice: ReactNode;
  if (tunnelReveal) {
    notice = (
      <Notice onDismiss={() => setShowTunnelReveal(false)}>
        <span className="ttr-notice">
          <span className="ttr-notice__cards" aria-hidden>
            {tunnelReveal.revealed.map((color, i) => (
              <img key={`${color}-${i}`} src={imageMap.ticketToRide.trainCards[color]} alt="" />
            ))}
          </span>
          <span>
            <strong>{tunnelReveal.playerName}</strong> ผ่านอุโมงค์{' '}
            {ttrCityName(map, tunnelReveal.a)} – {ttrCityName(map, tunnelReveal.b)} · เปิด{' '}
            {tunnelReveal.revealed.map((c) => TTR_TRAIN_COLOR_LABEL[c]).join(', ')} ไม่ตรงสี
          </span>
        </span>
      </Notice>
    );
  } else if (mandala) {
    notice = (
      <Notice tone="success" onDismiss={() => setShowMandalaNotice(false)}>
        <span className="ttr-notice">
          <span className="ttr-notice__ticket" aria-hidden>
            <TtrDestinationCard map={map} a={mandala.a} b={mandala.b} points={mandala.points} />
          </span>
          <span>
            <strong>Mandala!</strong> {mandala.playerName} เชื่อม {ttrCityName(map, mandala.a)} –{' '}
            {ttrCityName(map, mandala.b)} ได้สองทาง · {mandala.qualifyingTicketCount} ใบ · โบนัสสะสม
            +{mandala.mandalaBonus}
          </span>
        </span>
      </Notice>
    );
  } else if (destinationDone) {
    notice = (
      <Notice tone="success" onDismiss={() => setShowDestinationCompletedNotice(false)}>
        <span className="ttr-notice">
          <span className="ttr-notice__ticket" aria-hidden>
            <TtrDestinationCard
              map={map}
              a={destinationDone.a}
              b={destinationDone.b}
              points={destinationDone.points}
            />
          </span>
          <span>
            <strong>{destinationDone.playerName}</strong> เชื่อมตั๋ว{' '}
            {ttrCityName(map, destinationDone.a)} – {ttrCityName(map, destinationDone.b)} สำเร็จ ·{' '}
            {destinationDone.points} แต้ม
          </span>
        </span>
      </Notice>
    );
  } else if (showFaceUpResetNotice) {
    notice = (
      <Notice onDismiss={() => setShowFaceUpResetNotice(false)}>
        การ์ดหงายมีหัวรถจักร {map.rules.faceUpLocomotiveReset} ใบ — ทิ้งทั้งแถวแล้วเปิดใหม่
      </Notice>
    );
  }

  const dragCard =
    activeDragId === 'draw:deck'
      ? imageMap.ticketToRide.trainCardBack
      : activeDragId?.startsWith('draw:faceup:')
        ? imageMap.ticketToRide.trainCards[
            gameState.faceUpTrainCards[Number(activeDragId.replace('draw:faceup:', ''))] ??
              'locomotive'
          ]
        : null;

  return (
    <DndContext
      sensors={dragSensors}
      collisionDetection={pointerWithin}
      onDragStart={(e) => setActiveDragId(String(e.active.id))}
      onDragCancel={() => setActiveDragId(null)}
      onDragEnd={onDragEnd}
    >
      <GameTable
        className="ttr-page"
        topBar={
          <GameTopBar
            title="Ticket to Ride"
            meta={
              <span className="ttr-meta">
                {isFinalRound ? (
                  <Badge size="sm" variant="danger">
                    ตาสุดท้าย
                  </Badge>
                ) : null}
                {gameState.bulletTrainSupply != null ? (
                  <Badge size="sm" variant="info">
                    Bullet Train {gameState.bulletTrainSupply}
                  </Badge>
                ) : null}
                <span className="ttr-meta__text">
                  {map.name}
                  {gameState.lastEvent ? ` · ${gameState.lastEvent}` : ''}
                </span>
              </span>
            }
            turn={<TurnBanner tone={tone}>{turnText}</TurnBanner>}
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={
          <TtrSeats
            players={gameState.players}
            myId={myId}
            activePlayerId={gameState.phase === 'playing' ? gameState.currentPlayerId : null}
            showStations={stationsSupported}
            showBulletTrain={gameState.bulletTrainSupply != null}
          />
        }
        notice={notice}
        actions={
          <ActionBar
            className="ttr-actions"
            hint={hint}
            tray={tray}
            steady
            ariaLabel="การกระทำในตานี้"
          >
            {buttons}
          </ActionBar>
        }
        dock={
          pendingChoice ? (
            <TtrHand
              tab={handTab}
              onTab={setHandTab}
              trainCount={myTrainCardTotal}
              ticketCount={gameState.myTickets.length}
              choiceTitle={isInitialChoice ? 'ตั๋วเริ่มต้นของคุณ' : 'ตั๋วที่จั่วมา'}
            >
              <TtrTicketChoice
                map={map}
                tickets={pendingChoice}
                keepIds={keepTicketIds}
                lockedIds={mandatoryTicketIds}
                onToggleKeep={(id) => {
                  if (mandatoryIdSet.has(id)) return;
                  setKeepTicketIds((prev) =>
                    prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
                  );
                }}
                onHoverTicket={setHoverTicketId}
              />
            </TtrHand>
          ) : (
            <TtrHand
              tab={handTab}
              onTab={setHandTab}
              trainCount={myTrainCardTotal}
              ticketCount={gameState.myTickets.length}
              ticketsDisabled={claimMode}
            >
              {handTab === 'trains' ? (
                <TtrTrainHand
                  dropId={TTR_DROP_TRAIN_HAND}
                  hand={gameState.myHand}
                  canDrop={canPlayAction}
                  visibleColors={playableColors}
                  selectedCounts={claimMode ? selectedCounts : undefined}
                  onCardTap={
                    claimMode && claimOptions.length > 0
                      ? (color) =>
                          setPayment((prev) => ttrTapPayment(prev, color, gameState.myHand))
                      : undefined
                  }
                />
              ) : (
                <TtrTicketHand
                  map={map}
                  tickets={gameState.myTickets}
                  completedIds={completedTicketIdSet}
                  selectedTicketId={selectedTicketId}
                  onSelect={(id) => setSelectedTicketId((prev) => (prev === id ? null : id))}
                />
              )}
            </TtrHand>
          )
        }
      >
        <div className="ttr-fit">
          <div
            className="ttr-stage"
            style={{ ['--ttr-ar' as string]: String(presentation.layout.aspectRatio) }}
          >
            <TtrMarket
              faceUpTrainCards={gameState.faceUpTrainCards}
              deckTrainRemaining={gameState.deckTrainRemaining}
              ticketsRemaining={gameState.deckRegularTicketsRemaining}
              canDraw={canPlayAction && !stationMode && pendingChoice == null}
              secondDraw={mustDrawSecondTrainCard}
              canDrawTickets={
                canPlayAction && !stationMode && !mustDrawSecondTrainCard && pendingChoice == null
              }
              onDraw={draw}
              onDrawTickets={() => {
                if (!canPlayAction || stationMode || mustDrawSecondTrainCard) return;
                sendAction({ type: 'draw_destination_tickets' } satisfies TtrAction);
              }}
            />
            <TtrBoardStage
              map={map}
              image={presentation.image}
              layout={presentation.layout}
              routes={gameState.routes}
              seatByPlayerId={seatByPlayerId}
              playerNameById={playerNameById}
              claimableRouteIds={claimableRouteIds}
              selectedRouteId={selectedRouteId}
              onRouteSelect={(routeId) =>
                setSelectedRouteId((prev) => (prev === routeId ? null : routeId))
              }
              highlightedCityIds={highlightedCityIds}
              stationsByCity={gameState.stationsByCity}
              stationEligibleCityIds={stationEligibleCityIds}
              stationMode={stationMode}
              selectedStationCityId={stationCityId}
              onStationCitySelect={(cityId) =>
                setStationCityId((prev) => (prev === cityId ? null : cityId))
              }
            />
          </div>
        </div>
      </GameTable>

      <DragOverlay>
        {dragCard ? <img className="ttr-drag-card" src={dragCard} alt="" /> : null}
      </DragOverlay>

      {stationMode && stationCityId ? (
        <TtrStationDialog
          map={map}
          cityId={stationCityId}
          options={gameState.stationOptions[stationCityId] ?? []}
          stationsLeft={myStationsLeft}
          canAct={canBuildStation}
          onBuild={buildStation}
          onClose={() => setStationCityId(null)}
        />
      ) : null}

      {pendingTunnel ? (
        <TtrTunnelModal
          map={map}
          tunnel={pendingTunnel}
          myId={myId}
          playerNameById={playerNameById}
          onAccept={resolveTunnel}
          onRefuse={refuseTunnel}
        />
      ) : null}

      {gameOver && gameState.gameResult ? (
        <GameOverModal
          titleId={GAME_OVER_TITLE_ID}
          onLeave={onLeave}
          onRestart={onRestart}
          tone={iWon ? 'win' : 'default'}
          panelClassName="ttr-game-over-modal"
        >
          <TtrGameOverBody
            titleId={GAME_OVER_TITLE_ID}
            map={map}
            iWon={iWon}
            reason={gameState.gameResult.reason}
            rows={gameState.finalScoreSummary ?? []}
            winners={new Set(gameState.gameResult.winners)}
            myId={myId}
          />
        </GameOverModal>
      ) : null}
    </DndContext>
  );
}
