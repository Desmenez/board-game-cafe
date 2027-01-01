import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import {
  CANT_STOP_COLOR_HEX,
  CANT_STOP_COLOR_LABEL,
  CANT_STOP_MAX_RUNNERS,
  type CantStopAction,
  type CantStopColumn,
  type CantStopPairingOption,
  type CantStopPlayerView,
} from 'shared';
import {
  GameTable,
  GameTopBar,
  Standings,
  TurnBanner,
  type TurnBannerTone,
  TurnSteps,
} from '../../components/game-kit';
import { GameOverModal } from '../../components/game-shell';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import './cant-stop.css';
import { CantStopActions } from './components/CantStopActions';
import { CantStopBoard } from './components/CantStopBoard';
import { CantStopBustOverlay } from './components/CantStopBustOverlay';
import { CantStopSeats } from './components/CantStopSeats';

const GAME_OVER_TITLE_ID = 'cant-stop-game-over';

type Props = {
  gameState: CantStopPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

export function CantStopGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const gameOver = view.phase === 'game_over';
  const isMyTurn = view.canAct && view.phase === 'playing';
  useYourTurnToast(isMyTurn, !gameOver);

  const [hoverOption, setHoverOption] = useState<CantStopPairingOption | null>(null);

  useEffect(() => {
    if (view.turnPhase !== 'choose') setHoverOption(null);
  }, [view.turnPhase, view.dice, view.pairingOptions]);

  const activePlayer = view.players.find((player) => player.id === view.currentPlayerId);
  const winners = view.result?.winners ?? [];
  const iWon = winners.includes(myId);

  const highlightColumns = useMemo(() => {
    if (!hoverOption) return [] as CantStopColumn[];
    return [...new Set(hoverOption.moves)];
  }, [hoverOption]);

  const send = (action: CantStopAction) => sendAction(action);

  let tone: TurnBannerTone = 'other';
  let turnText: string;
  if (gameOver) {
    tone = 'waiting';
    turnText = 'เกมจบแล้ว';
  } else if (isMyTurn) {
    tone = 'you';
    turnText = `ตาของคุณ — ${
      view.turnPhase === 'choose'
        ? 'เลือกคู่ลูกเต๋า'
        : view.canStop
          ? 'ทอยต่อ หรือ หยุดเซฟ'
          : 'ทอยลูกเต๋า'
    }`;
  } else {
    turnText = `ตาของ ${activePlayer?.name ?? '…'}`;
  }

  const ranked = [...view.players].sort(
    (a, b) =>
      Number(winners.includes(b.id)) - Number(winners.includes(a.id)) ||
      b.claimCount - a.claimCount,
  );

  return (
    <>
      <GameTable
        className="cs-page"
        topBar={
          <GameTopBar
            title="Can't Stop"
            meta={gameOver ? 'เกมจบแล้ว' : `ตัววิ่ง ${view.runnerCount}/${CANT_STOP_MAX_RUNNERS}`}
            turn={<TurnBanner tone={tone}>{turnText}</TurnBanner>}
            steps={
              <TurnSteps
                current={gameOver ? null : view.turnPhase}
                steps={[
                  { id: 'roll', label: 'ทอยเต๋า' },
                  { id: 'choose', label: 'เลือกคู่' },
                  { id: 'decide', label: 'ทอยต่อหรือหยุด' },
                ]}
              />
            }
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={
          <CantStopSeats
            players={view.players}
            myId={myId}
            activePlayerId={gameOver ? null : view.currentPlayerId}
            winners={winners}
          />
        }
        actions={
          <CantStopActions
            view={view}
            isMyTurn={isMyTurn}
            myId={myId}
            hint={
              <span className="cs-event" data-bust={view.lastBust}>
                {view.lastEvent}
              </span>
            }
            onRoll={() => send({ type: 'roll' })}
            onStop={() => send({ type: 'stop' })}
            onChoose={(optionId) => send({ type: 'choose-pairing', optionId })}
            onHighlightOption={setHoverOption}
          />
        }
      >
        <div className="cs-fit">
          <CantStopBoard
            players={view.players}
            claimedColumns={view.claimedColumns}
            runners={view.runners}
            currentPlayerId={view.currentPlayerId}
            lastBustInfo={view.lastBustInfo}
            highlightColumns={highlightColumns}
            className="cs-board"
          >
            <CantStopBustOverlay bustInfo={view.lastBustInfo} />
          </CantStopBoard>
        </div>
      </GameTable>

      {gameOver ? (
        <GameOverModal
          titleId={GAME_OVER_TITLE_ID}
          gameId="cant-stop"
          onLeave={onLeave}
          onRestart={onRestart}
          tone={iWon ? 'win' : 'lose'}
        >
          <div className="cs-end">
            <h2 id={GAME_OVER_TITLE_ID} className="cs-end__title">
              {iWon ? 'ยินดีด้วย — คุณชนะ!' : 'คุณแพ้'}
            </h2>
            {view.result?.reason ? <p className="cs-end__reason">{view.result.reason}</p> : null}
            <Standings
              ariaLabel="ผลการแข่งขัน"
              rows={ranked.map((player) => ({
                id: player.id,
                playerId: player.id,
                name: player.name,
                rank: winners.includes(player.id)
                  ? 1
                  : 1 + ranked.filter((other) => other.claimCount > player.claimCount).length,
                isMe: player.id === myId,
                value: `เคลม ${player.claimCount}`,
                detail: (
                  <span className="cs-end__detail">
                    <span
                      className="cs-pawn"
                      style={{ '--cs-color': CANT_STOP_COLOR_HEX[player.color] } as CSSProperties}
                      aria-hidden
                    />
                    สี{CANT_STOP_COLOR_LABEL[player.color]}
                    {player.claimed.length > 0 ? ` (${player.claimed.join(', ')})` : ''}
                  </span>
                ),
              }))}
            />
          </div>
        </GameOverModal>
      ) : null}
    </>
  );
}
