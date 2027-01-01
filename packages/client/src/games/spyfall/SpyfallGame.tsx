import { IdCard } from 'lucide-react';
import { useCallback, useState, type ReactNode } from 'react';
import type { SpyfallAction, SpyfallPlayerView } from 'shared';
import {
  ActionBar,
  GameDialog,
  GameTable,
  GameTopBar,
  SeatList,
  TurnBanner,
  type TurnBannerTone,
} from '../../components/game-kit';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { SpyfallGameOver, SpyfallRoundSummary } from './SpyfallEndings';
import { SpyfallRoleCard } from './SpyfallRoleCard';
import './spyfall.css';

type Props = {
  gameState: SpyfallPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

export function SpyfallGame({ gameState: view, myId, sendAction, onLeave, onRestart }: Props) {
  const send = useCallback((a: SpyfallAction) => sendAction(a), [sendAction]);

  const phase = view.phase;
  const { you } = view;
  const pending = phase === 'accusation_vote' ? (view.pendingAccusation ?? null) : null;
  const myTurnToAsk = phase === 'questioning' && view.currentAskerId === myId;
  useYourTurnToast(myTurnToAsk, phase === 'questioning');

  /* A pick belongs to one step; a new step starts clean. */
  const stepKey = `${view.roundNo}:${phase}:${view.currentAskerId ?? ''}`;
  const [pickKey, setPickKey] = useState(stepKey);
  const [pickId, setPickId] = useState<string | null>(null);
  const [cardOpen, setCardOpen] = useState(false);
  if (pickKey !== stepKey) {
    setPickKey(stepKey);
    setPickId(null);
  }

  const nameOf = (id: string | null) => view.players.find((p) => p.id === id)?.name ?? '—';
  const ackCount = view.players.filter((p) => p.hasAcknowledgedRole).length;
  const hasVoted = pending != null && pending.votes[myId] != null;
  const spyGuessing = phase === 'spy_guess' && you.isSpy && view.locationChoices != null;
  const pickedLocation = spyGuessing
    ? (view.locationChoices!.find((l) => l.id === pickId) ?? null)
    : null;

  const canAskPick = (id: string) => myTurnToAsk && id !== myId && id !== view.lastAskerId;
  const canAccusePick = (id: string) =>
    phase === 'questioning' && !view.accusationUsedByMe && id !== myId;
  const canPickPlayer = (id: string) =>
    phase === 'questioning' ? canAskPick(id) || canAccusePick(id) : pending != null && !hasVoted;
  const picked = pickId != null && !spyGuessing && canPickPlayer(pickId) ? pickId : null;

  /* ── Turn banner ── */
  let tone: TurnBannerTone = 'other';
  let turnText: string;
  let endsAtMs: number | null = null;
  if (phase === 'game_over') {
    tone = 'waiting';
    turnText = 'เกมจบแล้ว';
  } else if (phase === 'round_end') {
    tone = 'waiting';
    turnText = `จบรอบ ${view.roundNo}`;
  } else if (phase === 'role_reveal') {
    tone = you.hasAcknowledgedRole ? 'waiting' : 'you';
    turnText = you.hasAcknowledgedRole ? 'รอผู้เล่นคนอื่นรับทราบ' : 'อ่านการ์ดของคุณ';
  } else if (phase === 'questioning') {
    tone = myTurnToAsk ? 'you' : 'other';
    turnText = myTurnToAsk
      ? 'ตาของคุณ — ถามแล้วส่งเทิร์น'
      : `${nameOf(view.currentAskerId)} กำลังถาม`;
    endsAtMs = view.roundEndsAtMs;
  } else if (phase === 'accusation_vote') {
    tone = hasVoted ? 'waiting' : 'you';
    turnText = hasVoted
      ? 'รอผู้เล่นคนอื่นโหวต'
      : pending?.mode === 'timer_end'
        ? 'หมดเวลา — โหวตจับ Spy'
        : 'โหวตแจ้งสงสัย';
  } else {
    tone = you.isSpy ? 'you' : 'other';
    turnText = you.isSpy ? 'ทายสถานที่' : 'Spy กำลังทายสถานที่';
  }

  /* ── Action bar ── */
  let hint: ReactNode = null;
  let buttons: ReactNode = null;
  let tray: ReactNode = null;
  if (phase === 'role_reveal') {
    hint = `อ่านการ์ดของคุณแล้วกดรับทราบ — พูดถาม-ตอบนอกแอป (honor system) · รับทราบแล้ว ${ackCount}/${view.players.length}`;
    buttons = (
      <Button
        type="button"
        size="lg"
        disabled={you.hasAcknowledgedRole}
        onClick={() => send({ type: 'acknowledge_role' })}
      >
        {you.hasAcknowledgedRole ? 'รับทราบแล้ว' : 'รับทราบ'}
      </Button>
    );
  } else if (phase === 'questioning') {
    hint = myTurnToAsk
      ? 'เลือกผู้เล่นเพื่อส่งเทิร์นถาม — พูดคำถามนอกแอป'
      : view.accusationUsedByMe
        ? `รอ ${nameOf(view.currentAskerId)} ถาม · คุณใช้สิทธิ์แจ้งสงสัยแล้ว`
        : 'เลือกผู้เล่นแล้วกดแจ้งสงสัยได้ 1 ครั้งต่อรอบ';
    if (view.canSpyReveal) {
      tray = (
        <Button
          type="button"
          variant="danger"
          className="sf-spy-reveal"
          onClick={() => send({ type: 'spy_reveal' })}
        >
          เปิดตัว Spy — ทายสถานที่
        </Button>
      );
    }
    buttons = (
      <>
        {!view.accusationUsedByMe ? (
          <Button
            type="button"
            size="lg"
            variant="secondary"
            disabled={picked == null || !canAccusePick(picked)}
            onClick={() => picked && send({ type: 'initiate_accusation', suspectId: picked })}
          >
            แจ้งสงสัย
          </Button>
        ) : null}
        {myTurnToAsk ? (
          <Button
            type="button"
            size="lg"
            disabled={picked == null || !canAskPick(picked)}
            onClick={() => picked && send({ type: 'ask_player', targetId: picked })}
          >
            {picked != null && canAskPick(picked) ? `ส่งเทิร์นให้ ${nameOf(picked)}` : 'ส่งเทิร์น'}
          </Button>
        ) : null}
      </>
    );
  } else if (pending) {
    const progress = `โหวตแล้ว ${pending.voteProgress.done}/${pending.voteProgress.total}`;
    if (hasVoted) {
      hint = `คุณโหวตแล้ว — รอผู้เล่นอื่น · ${progress}`;
    } else {
      hint =
        pending.mode === 'early_accusation' && pending.suspectName
          ? `${pending.initiatorName} แจ้งสงสัย ${pending.suspectName} — ทุกคนต้องโหวตเห็นพ้อง · ${progress}`
          : `เลือกว่าใครคือ Spy · ${progress}`;
      buttons = (
        <Button
          type="button"
          size="lg"
          disabled={picked == null}
          onClick={() => picked && send({ type: 'cast_vote', suspectId: picked })}
        >
          {picked != null ? `โหวต ${nameOf(picked)}` : 'เลือกผู้เล่นก่อน'}
        </Button>
      );
    }
  } else if (phase === 'spy_guess') {
    if (spyGuessing) {
      hint = 'เลือกสถานที่ที่คุณคิดว่าทุกคนอยู่';
      buttons = (
        <Button
          type="button"
          size="lg"
          disabled={!pickedLocation}
          onClick={() =>
            pickedLocation && send({ type: 'spy_guess_location', locationId: pickedLocation.id })
          }
        >
          {pickedLocation ? `ทาย ${pickedLocation.name}` : 'เลือกสถานที่ก่อน'}
        </Button>
      );
    } else {
      hint = 'รอ Spy เลือกสถานที่…';
    }
  }

  /* ── Surface ── */
  let stage: ReactNode;
  if (phase === 'role_reveal') {
    stage = (
      <div className="sf-reveal">
        <p className="sf-label">
          เปิดการ์ดบทบาท — รอบ {view.roundNo}/{view.totalRounds}
        </p>
        <SpyfallRoleCard
          isSpy={you.isSpy}
          locationName={you.locationName}
          roleName={you.roleName}
          useRoles={view.useRoles}
        />
      </div>
    );
  } else if (spyGuessing) {
    stage = (
      <div className="sf-stage">
        <h2 className="sf-heading">ทายสถานที่</h2>
        <div className="sf-locations">
          {view.locationChoices!.map((loc) => (
            <button
              key={loc.id}
              type="button"
              className="sf-pick"
              aria-pressed={pickId === loc.id}
              onClick={() => setPickId(loc.id)}
            >
              {loc.name}
            </button>
          ))}
        </div>
      </div>
    );
  } else {
    const heading =
      phase === 'questioning'
        ? 'ถาม-ตอบ'
        : pending
          ? pending.mode === 'timer_end'
            ? 'หมดเวลา — โหวตจับ Spy'
            : 'โหวตแจ้งสงสัย'
          : phase === 'spy_guess'
            ? 'Spy กำลังทายสถานที่'
            : null;
    stage = (
      <div className="sf-stage">
        {view.lastEvent ? (
          <p className="sf-event" role="status">
            {view.lastEvent}
          </p>
        ) : null}
        {heading ? <h2 className="sf-heading">{heading}</h2> : null}
        <div className="sf-players">
          {view.players.map((p) => {
            const tags: string[] = [];
            if (p.isDealer) tags.push('Dealer');
            if (phase === 'questioning') {
              if (p.id === view.currentAskerId) tags.push('กำลังถาม');
              else if (p.id === view.lastAskerId) tags.push('เพิ่งถาม');
            }
            if (pending) {
              if (pending.mode === 'early_accusation' && p.id === pending.suspectId)
                tags.push('ถูกแจ้งสงสัย');
              tags.push(pending.votes[p.id] != null ? 'โหวตแล้ว' : 'ยังไม่โหวต');
            }
            return (
              <button
                key={p.id}
                type="button"
                className="sf-pick sf-pick--player"
                data-current={phase === 'questioning' && p.id === view.currentAskerId}
                data-suspect={pending?.mode === 'early_accusation' && p.id === pending.suspectId}
                aria-pressed={picked === p.id}
                disabled={!canPickPlayer(p.id)}
                onClick={() => setPickId((prev) => (prev === p.id ? null : p.id))}
              >
                <span className="sf-pick__name">
                  {p.name}
                  {p.id === myId ? <small> (คุณ)</small> : null}
                </span>
                <span className="sf-pick__meta">{tags.join(' · ') || '\u00a0'}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const inRound = phase !== 'game_over' && phase !== 'round_end';

  return (
    <>
      <GameTable
        className="sf-page"
        topBar={
          <GameTopBar
            title="Spyfall"
            meta={`รอบ ${view.roundNo}/${view.totalRounds}`}
            turn={
              <TurnBanner tone={tone} endsAtMs={endsAtMs}>
                {turnText}
              </TurnBanner>
            }
            actions={
              inRound && phase !== 'role_reveal' ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="sf-card-btn"
                  aria-label="ดูการ์ดของคุณ"
                  title="ดูการ์ดของคุณ"
                  onClick={() => setCardOpen(true)}
                >
                  <IdCard size={16} aria-hidden />
                  <span>การ์ด</span>
                </Button>
              ) : undefined
            }
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={
          <SeatList
            myId={myId}
            ariaLabel="สถานะผู้เล่น Spyfall"
            seats={view.players.map((p) => ({
              id: p.id,
              name: p.name,
              active: phase === 'questioning' && p.id === view.currentAskerId,
              status: p.isDealer ? 'ดีลเลอร์' : undefined,
              trailing: (
                <span className="sf-score" aria-label={`${view.scores[p.id] ?? 0} แต้ม`}>
                  {view.scores[p.id] ?? 0}
                  <small>แต้ม</small>
                </span>
              ),
            }))}
          />
        }
        actions={
          <ActionBar className="sf-actions" hint={hint} tray={tray} steady>
            {buttons}
          </ActionBar>
        }
      >
        {stage}
      </GameTable>

      <GameDialog
        open={cardOpen && inRound}
        onClose={() => setCardOpen(false)}
        title="การ์ดของคุณ"
        actions={
          <Button type="button" variant="secondary" onClick={() => setCardOpen(false)}>
            ปิด
          </Button>
        }
      >
        <SpyfallRoleCard
          isSpy={you.isSpy}
          locationName={you.locationName}
          roleName={you.roleName}
          useRoles={view.useRoles}
        />
      </GameDialog>

      {phase === 'round_end' ? (
        <SpyfallRoundSummary
          view={view}
          myId={myId}
          onAck={() => send({ type: 'ack_round_summary' })}
        />
      ) : null}

      {phase === 'game_over' && view.gameResult ? (
        <SpyfallGameOver view={view} myId={myId} onLeave={onLeave} onRestart={onRestart} />
      ) : null}
    </>
  );
}
