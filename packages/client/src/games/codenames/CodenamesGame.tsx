import { useMemo, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Minus, Plus } from 'lucide-react';
import type { CodenamesAction, CodenamesPlayerView } from 'shared';
import {
  ActionBar,
  GameTable,
  GameTopBar,
  SeatList,
  TurnBanner,
  type TurnBannerTone,
  TurnSteps,
} from '../../components/game-kit';
import { Button, Input } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
import { CN_ROLE_LABEL, CN_ROLE_TITLE, CN_TEAM_LABEL, cnTeamName, cnTeamRoleCardSrc } from './art';
import './codenames.css';
import { CodenamesBoard } from './components/CodenamesBoard';
import { CodenamesClue } from './components/CodenamesClue';
import { CodenamesGameOverModal } from './components/CodenamesGameOverModal';

type Props = {
  gameState: CodenamesPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

const MAX_CLUE_COUNT = 9;

export function CodenamesGame({ gameState: view, myId, sendAction, onLeave, onRestart }: Props) {
  const [clueWord, setClueWord] = useState('');
  const [clueCount, setClueCount] = useState(2);
  const send = (action: CodenamesAction) => sendAction(action);

  const pictures = view.boardVariant === 'pictures';
  const noun = pictures ? 'รูป' : 'คำ';
  const phase = view.phase;
  const playing = phase === 'playing';
  const canGiveClue = playing && view.canAct && view.turnStage === 'clue';
  const canGuess = playing && view.canAct && view.turnStage === 'guess';
  const myPick = view.pendingGuessByPlayer[myId];
  const consensus = view.consensusGuessCardIndex;
  const turnTeamName = cnTeamName(view.turnTeam);

  useYourTurnToast(view.canAct, playing);

  const votesByCard = useMemo(() => {
    const map = new Map<number, Array<{ id: string; name: string }>>();
    for (const [pid, cardIndex] of Object.entries(view.pendingGuessByPlayer)) {
      if (cardIndex === undefined) continue;
      const name = view.players.find((player) => player.id === pid)?.name ?? 'ผู้เล่น';
      map.set(cardIndex, [...(map.get(cardIndex) ?? []), { id: pid, name }]);
    }
    return map;
  }, [view.pendingGuessByPlayer, view.players]);

  const cardName = (index: number) => {
    const card = view.cards[index];
    return card?.word || `รูปที่ ${index + 1}`;
  };

  const submitClue = () => {
    if (!clueWord.trim()) return;
    send({ type: 'give_clue', clueWord, clueCount });
    setClueWord('');
  };

  /* ── Turn banner ── */
  let tone: TurnBannerTone = 'other';
  let turnText: string;
  if (phase === 'role_reveal') {
    tone = view.hasAcknowledgedRole ? 'waiting' : 'you';
    turnText = view.hasAcknowledgedRole ? 'รอผู้เล่นคนอื่นยืนยันบทบาท' : 'ดูบทบาทของคุณ';
  } else if (phase === 'game_over') {
    tone = 'waiting';
    turnText = 'เกมจบแล้ว';
  } else if (canGiveClue) {
    tone = 'you';
    turnText = 'ตาของคุณ — ให้คำใบ้';
  } else if (canGuess) {
    tone = 'you';
    turnText = `ตาของคุณ — เดา${noun}บนกระดาน`;
  } else if (view.turnStage === 'clue') {
    turnText = `รอหัวหน้า${turnTeamName}ให้คำใบ้`;
  } else {
    turnText = `${turnTeamName}กำลังเดา`;
  }

  /* ── Action bar ── */
  let hint: ReactNode = null;
  let tray: ReactNode = null;
  let buttons: ReactNode = null;

  if (phase === 'role_reveal') {
    const progress = view.roleAcknowledgeProgress;
    hint = `ผู้เล่นยืนยันบทบาทแล้ว ${progress?.current ?? 0}/${progress?.total ?? view.players.length}`;
    buttons = view.hasAcknowledgedRole ? (
      <Button type="button" size="lg" disabled>
        คุณยืนยันแล้ว — รอผู้เล่นคนอื่น
      </Button>
    ) : (
      <Button type="button" size="lg" onClick={() => send({ type: 'acknowledge_role' })}>
        รับทราบ พร้อมเริ่มเกม
      </Button>
    );
  } else if (canGiveClue) {
    hint = `คำใบ้ 1 คำ + จำนวน${noun}ที่เกี่ยวข้อง`;
    tray = (
      <>
        <Input
          className="cn-clue-input"
          value={clueWord}
          onChange={(event) => setClueWord(event.target.value)}
          placeholder={pictures ? 'สิ่งที่เห็นในรูป' : 'คำใบ้ 1 คำ'}
          aria-label="คำใบ้"
          onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
            if (event.key === 'Enter') submitClue();
          }}
        />
        <div
          className="cn-stepper"
          role="group"
          aria-label={pictures ? 'จำนวนรูปที่เกี่ยวข้อง' : 'จำนวนคำที่เกี่ยวข้อง'}
        >
          <button
            type="button"
            className="cn-stepper__btn"
            aria-label="ลดจำนวน"
            disabled={clueCount <= 1}
            onClick={() => setClueCount((n) => Math.max(1, n - 1))}
          >
            <Minus size={16} aria-hidden />
          </button>
          <span className="cn-stepper__value" aria-live="polite">
            {clueCount}
          </span>
          <button
            type="button"
            className="cn-stepper__btn"
            aria-label="เพิ่มจำนวน"
            disabled={clueCount >= MAX_CLUE_COUNT}
            onClick={() => setClueCount((n) => Math.min(MAX_CLUE_COUNT, n + 1))}
          >
            <Plus size={16} aria-hidden />
          </button>
        </div>
      </>
    );
    buttons = (
      <Button type="button" size="lg" disabled={!clueWord.trim()} onClick={submitClue}>
        ส่งคำใบ้
      </Button>
    );
  } else if (canGuess) {
    hint =
      consensus !== undefined
        ? 'พร้อมยืนยัน: ทุกคนเลือกตรงกันแล้ว'
        : `แตะ${noun}เพื่อโหวต — ลูกทีมทุกคนต้องเลือก${pictures ? 'ใบ' : 'คำ'}เดียวกันก่อนเปิด`;
    buttons = (
      <>
        <Button
          type="button"
          size="lg"
          variant="secondary"
          onClick={() => send({ type: 'end_guesses' })}
        >
          จบการเดา
        </Button>
        <Button
          type="button"
          size="lg"
          disabled={consensus === undefined || myPick === undefined}
          onClick={() => send({ type: 'confirm_guess' })}
        >
          {myPick === undefined
            ? `เลือก${noun}ก่อน`
            : consensus === undefined
              ? 'ทีมยังเลือกไม่ตรงกัน'
              : `เปิด ${cardName(consensus)}`}
        </Button>
      </>
    );
  } else if (playing) {
    const mine = view.turnTeam === view.myTeam;
    hint =
      view.turnStage === 'clue'
        ? mine
          ? 'รอหัวหน้าทีมของคุณให้คำใบ้'
          : `รอ${turnTeamName}ให้คำใบ้`
        : mine
          ? 'ลูกทีมของคุณกำลังเดา — หัวหน้าทีมห้ามบอกใบ้เพิ่ม'
          : `รอ${turnTeamName}เดา`;
  }

  return (
    <>
      <GameTable
        className="cn-page"
        topBar={
          <GameTopBar
            title={pictures ? 'Codenames Pictures' : 'Codenames'}
            meta={
              <span className="cn-remaining" aria-label="การ์ดที่เหลือของแต่ละทีม">
                <span className="cn-remaining__team" data-team="red">
                  {CN_TEAM_LABEL.red} {view.redRemaining}
                </span>
                <span className="cn-remaining__team" data-team="blue">
                  {CN_TEAM_LABEL.blue} {view.blueRemaining}
                </span>
              </span>
            }
            turn={<TurnBanner tone={tone}>{turnText}</TurnBanner>}
            steps={
              <TurnSteps
                current={playing ? view.turnStage : null}
                steps={[
                  { id: 'clue', label: 'ให้คำใบ้' },
                  { id: 'guess', label: 'เดา' },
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
            ariaLabel="สถานะผู้เล่น Codenames"
            seats={view.players.map((player) => {
              const onTurn = playing && player.team === view.turnTeam;
              const acting =
                onTurn && player.role === (view.turnStage === 'clue' ? 'spymaster' : 'operative');
              const picked =
                playing &&
                view.turnStage === 'guess' &&
                view.pendingGuessByPlayer[player.id] !== undefined;
              return {
                id: player.id,
                name: player.name,
                active: acting,
                status: picked
                  ? `${CN_ROLE_LABEL[player.role]} · เลือกแล้ว`
                  : CN_ROLE_LABEL[player.role],
                trailing: (
                  <span
                    className={cn('cn-team', player.role === 'spymaster' && 'cn-team--lead')}
                    data-team={player.team}
                    title={`${cnTeamName(player.team)} · ${CN_ROLE_LABEL[player.role]}`}
                  >
                    {CN_TEAM_LABEL[player.team]}
                    {player.role === 'spymaster' ? <span aria-hidden> ★</span> : null}
                  </span>
                ),
              };
            })}
          />
        }
        actions={
          <ActionBar className="cn-actions" hint={hint} tray={tray} steady>
            {buttons}
          </ActionBar>
        }
      >
        {phase === 'role_reveal' ? (
          <div className="cn-role" data-team={view.myTeam}>
            <img
              className="cn-role__card"
              src={cnTeamRoleCardSrc(view.myTeam)}
              alt={cnTeamName(view.myTeam)}
              draggable={false}
            />
            <p className="cn-role__label">บทบาทของคุณ</p>
            <h2 className="cn-role__title">
              {cnTeamName(view.myTeam)} · {CN_ROLE_TITLE[view.myRole]}
            </h2>
            <p className="cn-role__text">
              {view.myRole === 'spymaster'
                ? 'คุณเป็นหัวหน้าทีม: ให้คำใบ้ 1 คำ + จำนวน'
                : pictures
                  ? 'คุณเป็นลูกทีม: ฟังคำใบ้แล้วเลือกรูปบนกระดาน'
                  : 'คุณเป็นลูกทีม: ฟังคำใบ้แล้วเลือกคำบนกระดาน'}
            </p>
          </div>
        ) : (
          <div className="cn-stage">
            <CodenamesClue view={view} />
            <CodenamesBoard
              view={view}
              canGuess={canGuess}
              myPick={myPick}
              votesByCard={votesByCard}
              send={send}
            />
          </div>
        )}
      </GameTable>

      {phase === 'game_over' ? (
        <CodenamesGameOverModal view={view} myId={myId} onLeave={onLeave} onRestart={onRestart} />
      ) : null}
    </>
  );
}
