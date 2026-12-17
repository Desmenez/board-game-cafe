import { useEffect, useMemo, useState } from 'react';
import {
  CANT_STOP_COLOR_HEX,
  type CantStopAction,
  type CantStopColumn,
  type CantStopPairingOption,
  type CantStopPlayerView,
} from 'shared';
import {
  GameHistoryDisclosure,
  GameOverModal,
  GamePlayHeader,
  GameShell,
} from '../../components/game-shell';
import { PlayerIdentity } from '../../components/player-avatar';
import { PlayerRosterStrip } from '../../components/player-roster';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import './cant-stop.css';
import { CantStopActionPanel } from './components/CantStopActionPanel';
import { CantStopActivityPanel } from './components/CantStopActivityPanel';
import { CantStopBoard } from './components/CantStopBoard';
import { CantStopBustOverlay } from './components/CantStopBustOverlay';
import { buildCantStopRosterSeats } from './components/cantStopRosterSeats';

type Props = {
  gameState: CantStopPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

export function CantStopGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const isMyTurn = view.canAct && view.phase === 'playing';
  useYourTurnToast(isMyTurn, view.phase !== 'game_over');

  const [hoverOption, setHoverOption] = useState<CantStopPairingOption | null>(null);

  useEffect(() => {
    if (view.turnPhase !== 'choose') setHoverOption(null);
  }, [view.turnPhase, view.dice, view.pairingOptions]);

  const rosterSeats = useMemo(() => buildCantStopRosterSeats(view), [view]);
  const activePlayer = view.players.find((player) => player.id === view.currentPlayerId);
  const iWon = Boolean(view.result?.winners.includes(myId));

  const highlightColumns = useMemo(() => {
    if (!hoverOption) return [] as CantStopColumn[];
    return [...new Set(hoverOption.moves)];
  }, [hoverOption]);

  const send = (action: CantStopAction) => sendAction(action);

  const actionProps = {
    view,
    isMyTurn,
    myId,
    onRoll: () => send({ type: 'roll' as const }),
    onStop: () => send({ type: 'stop' as const }),
    onChoose: (optionId: string) => send({ type: 'choose-pairing' as const, optionId }),
    onHighlightOption: setHoverOption,
  };

  const subtitle =
    view.phase === 'game_over'
      ? 'เกมจบแล้ว'
      : isMyTurn
        ? view.turnPhase === 'choose'
          ? 'เลือกคู่ลูกเต๋า'
          : view.canStop
            ? 'ทอยต่อ หรือ หยุดเซฟ'
            : 'ทอยลูกเต๋า'
        : `ตาของ ${activePlayer?.name ?? '…'}`;

  return (
    <GameShell className="cant-stop-page">
      <GamePlayHeader
        title="Can't Stop"
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-2">
            {activePlayer && view.phase !== 'game_over' ? (
              <PlayerIdentity
                playerId={activePlayer.id}
                name={activePlayer.name}
                avatarSize={28}
                secondary={isMyTurn ? 'ตาของคุณ' : undefined}
              />
            ) : (
              <span>{subtitle}</span>
            )}
          </span>
        }
        onLeave={onLeave}
        onRestart={onRestart}
        leaveLabel={view.phase === 'game_over' ? 'full' : 'short'}
      />

      <GameHistoryDisclosure
        title={`ผู้เล่น · ${view.players.length} คน`}
        defaultOpen
        className="sticky top-4 z-20"
      >
        <PlayerRosterStrip
          layout="grid"
          myId={myId}
          ariaLabel="สถานะผู้เล่น Can't Stop"
          seats={rosterSeats}
        />
      </GameHistoryDisclosure>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
        <section className="card min-w-0 flex-1 space-y-3 p-3 sm:p-4">
          <p
            className={`text-center text-sm ${view.lastBust ? 'font-semibold text-[var(--color-error)]' : 'text-ink-2'}`}
          >
            {view.lastEvent}
          </p>
          <CantStopBoard
            players={view.players}
            claimedColumns={view.claimedColumns}
            runners={view.runners}
            currentPlayerId={view.currentPlayerId}
            lastBustInfo={view.lastBustInfo}
            highlightColumns={highlightColumns}
            className="mx-auto max-w-xl"
          >
            <CantStopBustOverlay bustInfo={view.lastBustInfo} />
          </CantStopBoard>

          {/* Mobile: actions directly under the board, sticky at viewport bottom. */}
          <div className="cant-stop-action-dock lg:hidden">
            <CantStopActionPanel {...actionProps} variant="dock" />
          </div>
        </section>

        <CantStopActivityPanel
          view={view}
          actions={<CantStopActionPanel {...actionProps} variant="panel" />}
        />
      </div>

      {view.phase === 'game_over' ? (
        <GameOverModal
          titleId="cant-stop-game-over"
          gameId="cant-stop"
          onLeave={onLeave}
          onRestart={onRestart}
          tone={iWon ? 'win' : 'lose'}
        >
          <header className="text-center">
            <p className="mt-2 text-xs tracking-wide text-ink-3 uppercase">เกมจบแล้ว</p>
            <h2 id="cant-stop-game-over" className="font-display text-2xl font-bold text-ink">
              {iWon ? 'ยินดีด้วย — คุณชนะ!' : 'คุณแพ้'}
            </h2>
            {view.result?.reason ? (
              <p className="mt-1 text-sm text-ink-2">{view.result.reason}</p>
            ) : null}
          </header>
          <ol className="mt-4 space-y-2 text-left">
            {[...view.players]
              .sort((a, b) => b.claimCount - a.claimCount)
              .map((player) => {
                const isWinner = view.result?.winners.includes(player.id) ?? false;
                return (
                  <li
                    key={player.id}
                    className="flex flex-wrap items-center gap-3 rounded-lg border border-rule bg-paper-2 px-3 py-2"
                  >
                    <span
                      className="inline-block size-3.5 shrink-0 rounded-full border border-black/30"
                      style={{ background: CANT_STOP_COLOR_HEX[player.color] }}
                      aria-hidden
                    />
                    <PlayerIdentity
                      playerId={player.id}
                      name={player.name}
                      avatarSize={36}
                      secondary={player.id === myId ? 'คุณ' : isWinner ? 'ชนะ' : undefined}
                      className="min-w-0 flex-1"
                      trailing={
                        <span className="ml-2 text-sm font-semibold text-ink-2">
                          เคลม {player.claimCount}
                          {player.claimed.length > 0 ? ` (${player.claimed.join(', ')})` : ''}
                        </span>
                      }
                    />
                  </li>
                );
              })}
          </ol>
        </GameOverModal>
      ) : null}
    </GameShell>
  );
}
