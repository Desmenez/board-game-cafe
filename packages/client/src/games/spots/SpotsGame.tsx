import { useEffect, useState } from 'react';
import type { SpotsAction, SpotsDieValue, SpotsPlayerView } from 'shared';
import { GameOverModal, GamePlayHeader, GameShell } from '../../components/game-shell';
import { PlayerStatusRail } from '../../components/player-status';
import { PlayerIdentity } from '../../components/player-avatar';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { SpotsActionPanel } from './components/SpotsActionPanel';
import { SpotsDogCard } from './components/SpotsDogCard';
import { SpotsTrickRow } from './components/SpotsTrickRow';
import { SpotsYard } from './components/SpotsYard';

const SPOTS_GAME_OVER_TITLE_ID = 'spots-game-over-title';

type Props = {
  gameState: SpotsPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

export function SpotsGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const isMyTurn = view.canAct && view.phase === 'playing';
  useYourTurnToast(isMyTurn, view.phase !== 'game_over');

  const [selectedDieIndex, setSelectedDieIndex] = useState<number | null>(null);
  const pendingKey = view.turn.pending.map((d) => `${d.index}:${d.resolved}`).join(',');

  useEffect(() => {
    setSelectedDieIndex(null);
  }, [view.turn.mode, view.currentPlayerId, pendingKey]);

  const send = (action: SpotsAction) => sendAction(action);
  const active = view.players.find((p) => p.id === view.currentPlayerId);
  const iWon = Boolean(view.result?.winners.includes(myId));

  const highlightValue: SpotsDieValue | null =
    view.turn.mode === 'placing' && selectedDieIndex != null
      ? (view.turn.pending.find((d) => d.index === selectedDieIndex && !d.resolved)?.value ?? null)
      : null;

  const onSpotClick = (dogInstanceId: string, spotIndex: number) => {
    if (!isMyTurn || view.turn.mode !== 'placing' || selectedDieIndex == null) return;
    send({
      type: 'place-die',
      dieIndex: selectedDieIndex,
      dogInstanceId,
      spotIndex,
    });
    setSelectedDieIndex(null);
  };

  return (
    <GameShell className="spots-page">
      <GamePlayHeader
        title="Spots"
        subtitle={
          view.phase === 'game_over' ? (
            'เกมจบแล้ว'
          ) : active ? (
            <span className="inline-flex flex-wrap items-center gap-2">
              <PlayerIdentity
                playerId={active.id}
                name={active.name}
                avatarSize={28}
                secondary={isMyTurn ? 'ตาของคุณ' : undefined}
              />
            </span>
          ) : (
            '…'
          )
        }
        onLeave={onLeave}
        onRestart={onRestart}
        leaveLabel={view.phase === 'game_over' ? 'full' : 'short'}
      />

      <PlayerStatusRail
        myId={myId}
        ariaLabel="สถานะผู้เล่น Spots"
        seats={view.players.map((player) => ({
          id: player.id,
          name: player.name,
          active: player.id === view.currentPlayerId && view.phase !== 'game_over',
          status: `สกอร์ ${player.scoredCount}/6 · ขนม ${player.treats}`,
        }))}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-2">
        <span>{view.lastEvent}</span>
        <span className="font-mono">
          ลูกเต๋า {view.diceSupply} · ขนม {view.treatSupply} · เด็ค {view.dogDeckCount}
        </span>
      </div>

      <section className="card space-y-2 p-3">
        <h2 className="text-sm font-semibold text-ink-1">Tricks</h2>
        <SpotsTrickRow
          tiles={view.tricks}
          trickDefs={view.trickDefs}
          canChoose={isMyTurn && view.turn.mode === 'choose'}
          onChoose={(trickId) => send({ type: 'choose-trick', trickId })}
        />
      </section>

      {isMyTurn ? (
        <SpotsActionPanel
          view={view}
          send={send}
          selectedDieIndex={selectedDieIndex}
          onSelectDieIndex={setSelectedDieIndex}
        />
      ) : null}

      <div className="grid gap-3 lg:grid-cols-2">
        {view.players.map((player) => {
          const isMe = player.id === myId;
          const seatIndex = Math.max(0, view.playerOrder.indexOf(player.id));
          return (
            <section
              key={player.id}
              className={`card space-y-3 p-3 ${player.id === view.currentPlayerId ? 'ring-1 ring-[var(--color-pear)]/50' : ''}`}
            >
              <div className="flex items-center justify-between gap-2">
                <PlayerIdentity
                  playerId={player.id}
                  name={player.name}
                  avatarSize={32}
                  secondary={
                    isMe ? `คุณ · scored ${player.scoredCount}/6` : `scored ${player.scoredCount}/6`
                  }
                />
                <span className="text-xs text-ink-3">paw {player.pawprintsOnGrey}</span>
              </div>

              <div className="flex flex-wrap gap-2">
                {player.dogs.map((dog) => {
                  const def = view.dogDefs[dog.dogId];
                  if (!def) return null;
                  return (
                    <SpotsDogCard
                      key={dog.instanceId}
                      dog={dog}
                      def={def}
                      highlightValue={isMe ? highlightValue : null}
                      onSpotClick={
                        isMe && isMyTurn
                          ? (spotIndex) => onSpotClick(dog.instanceId, spotIndex)
                          : undefined
                      }
                      compact={!isMe}
                    />
                  );
                })}
              </div>

              <SpotsYard
                yard={player.yard}
                yardTotal={player.yardTotal}
                treats={player.treats}
                seatIndex={seatIndex}
                compact={!isMe}
              />
            </section>
          );
        })}
      </div>

      {view.phase === 'game_over' ? (
        <GameOverModal
          titleId={SPOTS_GAME_OVER_TITLE_ID}
          onLeave={onLeave}
          onRestart={onRestart}
          tone={iWon ? 'win' : 'lose'}
          gameId="spots"
        >
          <h2 id={SPOTS_GAME_OVER_TITLE_ID} className="text-xl font-semibold">
            {iWon ? 'คุณชนะ!' : 'เกมจบแล้ว'}
          </h2>
          <p className="text-sm text-ink-2">{view.result?.reason}</p>
          <ol className="mt-3 space-y-2 text-sm">
            {[...view.players]
              .sort((a, b) => b.scoredCount - a.scoredCount)
              .map((p, i) => (
                <li key={p.id} className="flex items-center justify-between gap-2">
                  <span>
                    #{i + 1} {p.name}
                    {p.id === myId ? ' (คุณ)' : ''}
                  </span>
                  <span className="font-mono">{p.scoredCount} scored</span>
                </li>
              ))}
          </ol>
        </GameOverModal>
      ) : null}
    </GameShell>
  );
}
