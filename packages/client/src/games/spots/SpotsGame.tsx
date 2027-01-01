import { useState, type ReactNode } from 'react';
import type { SpotsAction, SpotsDieValue, SpotsPlayerView } from 'shared';
import {
  ActionBar,
  GameTable,
  GameTopBar,
  SeatList,
  Standings,
  TurnBanner,
  type TurnBannerTone,
  TurnSteps,
} from '../../components/game-kit';
import { GameOverModal } from '../../components/game-shell';
import { Button, Dice } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { SpotsDogCard } from './components/SpotsDogCard';
import { SpotsTreat } from './components/SpotsTreat';
import { SpotsTrickRow } from './components/SpotsTrickRow';
import { SpotsYard } from './components/SpotsYard';
import './spots.css';

const SPOTS_GAME_OVER_TITLE_ID = 'spots-game-over-title';
const FACES: SpotsDieValue[] = [1, 2, 3, 4, 5, 6];

type Props = {
  gameState: SpotsPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

export function SpotsGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const isGameOver = view.phase === 'game_over';
  const isMyTurn = view.canAct && view.phase === 'playing';
  useYourTurnToast(isMyTurn, !isGameOver);

  const turn = view.turn;
  const send = (action: SpotsAction) => sendAction(action);
  const me = view.players.find((p) => p.id === myId);
  const active = view.players.find((p) => p.id === view.currentPlayerId);
  const iWon = Boolean(view.result?.winners.includes(myId));

  /* A picked die or trick belongs to one step of the turn. */
  const pendingKey = turn.pending.map((d) => `${d.index}:${d.resolved}`).join(',');
  const stepKey = `${turn.mode}|${view.currentPlayerId}|${pendingKey}`;
  const [pickKey, setPickKey] = useState(stepKey);
  const [dieIndex, setDieIndex] = useState<number | null>(null);
  const [trickPick, setTrickPick] = useState<string | null>(null);
  if (pickKey !== stepKey) {
    setPickKey(stepKey);
    setDieIndex(null);
    setTrickPick(null);
  }

  const choosing = isMyTurn && turn.mode === 'choose';
  const placing = isMyTurn && turn.mode === 'placing';
  const unresolved = turn.pending.filter((d) => !d.resolved);
  const pickedDie = placing ? (unresolved.find((d) => d.index === dieIndex) ?? null) : null;
  const pickedTrick =
    choosing && trickPick != null && view.tricks.some((t) => t.trickId === trickPick && t.faceUp)
      ? trickPick
      : null;
  const canReroll = isMyTurn && turn.canReroll && (me?.treats ?? 0) > 0;

  const onSpotClick = (dogInstanceId: string, spotIndex: number) => {
    if (!pickedDie) return;
    send({ type: 'place-die', dieIndex: pickedDie.index, dogInstanceId, spotIndex });
    setDieIndex(null);
  };

  /* ── Turn banner ── */
  let tone: TurnBannerTone = isMyTurn ? 'you' : 'other';
  let turnText: string;
  if (isGameOver) {
    tone = 'waiting';
    turnText = 'เกมจบแล้ว';
  } else if (!isMyTurn) {
    turnText = `ตาของ ${active?.name ?? '…'}`;
  } else if (turn.mode === 'choose') {
    turnText = 'ตาของคุณ — เลือกทริก';
  } else if (turn.mode === 'placing') {
    turnText = 'วางหรือฝังลูกเต๋า';
  } else if (turn.mode === 'fetch-choose') {
    turnText = 'Fetch — เลือกเลขที่จะเก็บ';
  } else {
    turnText = turn.mode === 'may-repeat' ? 'ทอยอีก 1 ลูก?' : 'ทอยเพิ่มไหม?';
  }

  /* ── Action bar ── */
  const rerollButton = canReroll ? (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      onClick={() => send({ type: 'reroll-with-treat' })}
    >
      {turn.mode === 'placing' ? 'รีโรลทั้งชุดด้วยขนม' : 'รีโรลด้วยขนม'} ({me?.treats ?? 0})
    </Button>
  ) : null;

  let hint: ReactNode = view.lastEvent || null;
  let tray: ReactNode = null;
  let buttons: ReactNode = null;

  if (choosing) {
    hint = 'เลือกทริกด้านบน หรือ Score หมาที่ครบช่อง';
    buttons = (
      <>
        <Button
          type="button"
          variant="secondary"
          size="lg"
          disabled={!me?.canSlowScore}
          onClick={() => send({ type: 'slow-score' })}
        >
          Score (Slow)
        </Button>
        <Button
          type="button"
          size="lg"
          disabled={pickedTrick == null}
          onClick={() =>
            pickedTrick != null && send({ type: 'choose-trick', trickId: pickedTrick })
          }
        >
          {pickedTrick != null
            ? `ใช้ ${view.trickDefs[pickedTrick]?.name ?? 'ทริก'}`
            : 'เลือกทริกก่อน'}
        </Button>
      </>
    );
  } else if (isMyTurn && (turn.mode === 'may-roll' || turn.mode === 'may-repeat')) {
    const canRoll = view.diceSupply > 0;
    hint = canRoll ? view.lastEvent || null : 'ลูกเต๋าในกองหมด — ทอยเพิ่มไม่ได้';
    buttons = (
      <>
        <Button
          type="button"
          variant="ghost"
          size="lg"
          onClick={() => send({ type: 'decide-optional', doIt: false })}
        >
          {turn.mode === 'may-repeat' ? 'หยุด' : 'ข้าม'}
        </Button>
        <Button
          type="button"
          size="lg"
          disabled={!canRoll}
          onClick={() => send({ type: 'decide-optional', doIt: true })}
        >
          ทอย {turn.optionalCount}
        </Button>
      </>
    );
  } else if (isMyTurn && turn.mode === 'fetch-choose') {
    const counts = new Map<SpotsDieValue, number>();
    for (const v of turn.fetchRoll) counts.set(v, (counts.get(v) ?? 0) + 1);
    hint = 'เลือกเลขที่จะเก็บทั้งหมด';
    tray = (
      <div className="spots-tray">
        <div className="spots-dice" aria-label="ผลทอย Fetch">
          {turn.fetchRoll.map((v, i) => (
            <Dice key={i} value={v} size="sm" aria-label={`${v}`} />
          ))}
        </div>
        {rerollButton}
      </div>
    );
    buttons = (
      <div className="spots-faces">
        {FACES.map((v) => {
          const n = counts.get(v) ?? 0;
          return (
            <Button
              key={v}
              type="button"
              variant={n > 0 ? 'primary' : 'ghost'}
              disabled={n === 0}
              onClick={() => send({ type: 'choose-fetch-number', value: v })}
            >
              {v} ×{n}
            </Button>
          );
        })}
      </div>
    );
  } else if (placing) {
    hint = pickedDie
      ? `เลือกแล้วแต้ม ${pickedDie.value} — แตะช่องว่างบนหมาที่ตรงกัน`
      : 'แตะลูกเต๋าก่อน แล้วแตะช่องบนหมา';
    tray = (
      <div className="spots-tray">
        <div className="spots-dice" role="group" aria-label="ลูกเต๋าที่ทอยได้">
          {unresolved.map((die) => (
            <button
              key={die.index}
              type="button"
              className="spots-die"
              aria-pressed={pickedDie?.index === die.index}
              aria-label={`ลูกเต๋าแต้ม ${die.value}`}
              onClick={() => setDieIndex(die.index)}
            >
              <Dice value={die.value} size="md" />
            </button>
          ))}
        </div>
        {rerollButton}
      </div>
    );
    buttons = (
      <>
        <Button
          type="button"
          variant="ghost"
          size="lg"
          onClick={() => {
            send({ type: 'bury-remaining' });
            setDieIndex(null);
          }}
        >
          ฝังที่เหลือทั้งหมด
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="lg"
          disabled={pickedDie == null}
          onClick={() => {
            if (!pickedDie) return;
            send({ type: 'bury-die', dieIndex: pickedDie.index });
            setDieIndex(null);
          }}
        >
          ฝังลูกที่เลือก
        </Button>
      </>
    );
  }

  /* My own yard first, then the others in seat order. */
  const tableOrder = [
    ...view.players.filter((p) => p.id === myId),
    ...view.players.filter((p) => p.id !== myId),
  ];
  const sorted = [...view.players].sort((a, b) => b.scoredCount - a.scoredCount);

  return (
    <GameTable
      className="spots-page"
      topBar={
        <GameTopBar
          title="Spots"
          meta={`ลูกเต๋า ${view.diceSupply} · ขนม ${view.treatSupply} · เด็ค ${view.dogDeckCount}`}
          turn={<TurnBanner tone={tone}>{turnText}</TurnBanner>}
          steps={
            <TurnSteps
              current={isGameOver ? null : turn.mode === 'choose' ? 'choose' : 'dice'}
              steps={[
                { id: 'choose', label: 'เลือกทริก' },
                { id: 'dice', label: 'ทอยและวางเต๋า' },
              ]}
            />
          }
          onLeave={onLeave}
          onRestart={onRestart}
        />
      }
      seats={
        <SeatList
          myId={myId}
          ariaLabel="สถานะผู้เล่น Spots"
          seats={view.players.map((p) => ({
            id: p.id,
            name: p.name,
            active: p.id === view.currentPlayerId && !isGameOver,
            status: `สกอร์ ${p.scoredCount}/6 · ลาน ${p.yardTotal}/7`,
            trailing: <SpotsTreat count={p.treats} className="spots-seat" />,
          }))}
        />
      }
      actions={
        <ActionBar className="spots-actions" hint={hint} tray={tray} steady>
          {buttons}
        </ActionBar>
      }
    >
      <div className="spots-stage">
        <SpotsTrickRow
          tiles={view.tricks}
          trickDefs={view.trickDefs}
          canChoose={choosing}
          selectedId={pickedTrick}
          activeId={turn.mode === 'choose' ? null : turn.trickId}
          onChoose={setTrickPick}
        />

        <div className="spots-yards">
          {tableOrder.map((player) => {
            const isMe = player.id === myId;
            const seatIndex = Math.max(0, view.playerOrder.indexOf(player.id));
            return (
              <section
                key={player.id}
                className="spots-board"
                data-me={isMe}
                data-active={player.id === view.currentPlayerId && !isGameOver}
                aria-label={isMe ? 'ลานของคุณ' : `ลานของ ${player.name}`}
              >
                <header className="spots-board__head">
                  <span className="spots-board__name">
                    {player.name}
                    {isMe ? <small>(คุณ)</small> : null}
                  </span>
                  <span className="spots-board__meta">
                    scored {player.scoredCount}/6 · paw {player.pawprintsOnGrey}
                  </span>
                </header>

                <div className="spots-dogs">
                  {player.dogs.map((dog) => {
                    const def = view.dogDefs[dog.dogId];
                    if (!def) return null;
                    return (
                      <SpotsDogCard
                        key={dog.instanceId}
                        dog={dog}
                        def={def}
                        highlightValue={isMe ? (pickedDie?.value ?? null) : null}
                        onSpotClick={
                          isMe && placing
                            ? (spotIndex) => onSpotClick(dog.instanceId, spotIndex)
                            : undefined
                        }
                      />
                    );
                  })}
                </div>

                <SpotsYard
                  yard={player.yard}
                  yardTotal={player.yardTotal}
                  treats={player.treats}
                  seatIndex={seatIndex}
                />
              </section>
            );
          })}
        </div>
      </div>

      {isGameOver ? (
        <GameOverModal
          titleId={SPOTS_GAME_OVER_TITLE_ID}
          onLeave={onLeave}
          onRestart={onRestart}
          tone={iWon ? 'win' : 'lose'}
          gameId="spots"
        >
          <div className="spots-over">
            <h2 id={SPOTS_GAME_OVER_TITLE_ID} className="spots-over__title">
              {iWon ? 'คุณชนะ!' : 'เกมจบแล้ว'}
            </h2>
            {view.result?.reason ? (
              <p className="spots-over__reason">{view.result.reason}</p>
            ) : null}
            <Standings
              ariaLabel="อันดับสุดท้าย"
              rows={sorted.map((p) => ({
                id: p.id,
                playerId: p.id,
                name: p.name,
                isMe: p.id === myId,
                rank: sorted.findIndex((x) => x.scoredCount === p.scoredCount) + 1,
                value: `${p.scoredCount} scored`,
              }))}
            />
          </div>
        </GameOverModal>
      ) : null}
    </GameTable>
  );
}
