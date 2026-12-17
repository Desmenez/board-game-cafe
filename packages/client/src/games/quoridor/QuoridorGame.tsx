import { useEffect, useMemo, useState } from 'react';
import type { QuoridorAction, QuoridorPlayerView, QuoridorWallOrientation } from 'shared';
import {
  GameHistoryDisclosure,
  GameOverModal,
  GamePlayHeader,
  GameShell,
} from '../../components/game-shell';
import { PlayerIdentity } from '../../components/player-avatar';
import { PlayerRosterStrip } from '../../components/player-roster';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { QUORIDOR_COLOR_HEX, QUORIDOR_COLOR_LABEL } from './art';
import { QuoridorActionPanel } from './components/QuoridorActionPanel';
import { QuoridorBoard } from './components/QuoridorBoard';
import { buildQuoridorRosterSeats } from './components/quoridorRosterSeats';

type Props = {
  gameState: QuoridorPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

export function QuoridorGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const isMyTurn = view.canAct && view.phase === 'playing';
  useYourTurnToast(isMyTurn, view.phase !== 'game_over');

  const [mode, setMode] = useState<'move' | 'wall'>('move');
  const [wallOrientation, setWallOrientation] = useState<QuoridorWallOrientation>('H');

  useEffect(() => {
    if (view.wallsLeft <= 0 && mode === 'wall') setMode('move');
  }, [view.wallsLeft, mode]);

  useEffect(() => {
    if (!isMyTurn) setMode('move');
  }, [isMyTurn]);

  useEffect(() => {
    if (!isMyTurn || mode !== 'wall') return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'r' || event.key === 'R') {
        event.preventDefault();
        setWallOrientation((o) => (o === 'H' ? 'V' : 'H'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isMyTurn, mode]);

  const toggleWallOrientation = () => setWallOrientation((o) => (o === 'H' ? 'V' : 'H'));

  const rosterSeats = useMemo(() => buildQuoridorRosterSeats(view), [view]);
  const activePlayer = view.players.find((player) => player.id === view.currentPlayerId);
  const iWon = Boolean(view.result?.winners.includes(myId));

  const send = (action: QuoridorAction) => sendAction(action);

  return (
    <GameShell className="quoridor-page">
      <GamePlayHeader
        title="ทางตันแล้วจ้า!"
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
              <span>{view.phase === 'game_over' ? 'เกมจบแล้ว' : '…'}</span>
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
          ariaLabel="สถานะผู้เล่นควอริดอร์"
          seats={rosterSeats}
        />
      </GameHistoryDisclosure>

      <section
        className="card space-y-3 p-3 sm:p-4"
        onContextMenu={(event) => {
          if (!isMyTurn || mode !== 'wall') return;
          event.preventDefault();
          toggleWallOrientation();
        }}
      >
        <QuoridorBoard
          players={view.players}
          walls={view.walls}
          mySeat={view.mySeat}
          currentPlayerId={view.currentPlayerId}
          legalMoves={view.legalMoves}
          lastMove={view.lastMove}
          canAct={isMyTurn}
          mode={mode}
          wallOrientation={wallOrientation}
          onMove={(to) => send({ type: 'move', to })}
          onPlaceWall={(wall) => {
            send({ type: 'place-wall', wall });
            setMode('move');
          }}
        />
        {view.phase === 'playing' ? (
          <QuoridorActionPanel
            isMyTurn={isMyTurn}
            mode={mode}
            wallOrientation={wallOrientation}
            wallsLeft={view.wallsLeft}
            onModeChange={setMode}
            onToggleOrientation={toggleWallOrientation}
          />
        ) : null}
      </section>

      {view.phase === 'game_over' ? (
        <GameOverModal
          titleId="quoridor-game-over"
          gameId="quoridor"
          onLeave={onLeave}
          onRestart={onRestart}
          tone={iWon ? 'win' : 'lose'}
        >
          <header className="text-center">
            <p className="mt-2 text-xs tracking-wide text-ink-3 uppercase">เกมจบแล้ว</p>
            <h2 id="quoridor-game-over" className="font-display text-2xl font-bold text-ink">
              {iWon ? 'ยินดีด้วย — คุณชนะ!' : 'คุณแพ้'}
            </h2>
            {view.result?.reason ? (
              <p className="mt-1 text-sm text-ink-2">{view.result.reason}</p>
            ) : null}
          </header>
          <ol className="mt-4 space-y-2 text-left">
            {view.players.map((player) => {
              const isWinner = view.result?.winners.includes(player.id) ?? false;
              return (
                <li
                  key={player.id}
                  className="flex flex-wrap items-center gap-3 rounded-lg border border-rule bg-paper-2 px-3 py-2"
                >
                  <span
                    className="inline-block size-3.5 shrink-0 rounded-full border border-black/30"
                    style={{ background: QUORIDOR_COLOR_HEX[player.color] }}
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
                        {QUORIDOR_COLOR_LABEL[player.color]} · กำแพง {player.wallsLeft}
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
