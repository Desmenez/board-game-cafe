import { useMemo, useState } from 'react';
import type { SwdAction, SwdPlayerView } from 'shared';
import { GameOverModal, GamePlayHeader, GameShell } from '../../components/game-shell';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { ActionPanel } from './components/ActionPanel';
import { AgeStructureBoard } from './components/AgeStructureBoard';
import { MilitaryTrack } from './components/MilitaryTrack';
import { PlayerTableau } from './components/PlayerTableau';
import {
  AgeStarterModal,
  DestroyCardModal,
  DiscardBuildModal,
  ProgressPickModal,
  WonderDraftModal,
} from './components/SwdModals';
import { SWD_GAME_OVER_TITLE_ID, SwdGameOverBody } from './components/SwdGameOverBody';
import { swdProgressStubStyle } from './art';

type Props = {
  gameState: SwdPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

export function SevenWondersDuelGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [selectedWonderId, setSelectedWonderId] = useState<string | null>(null);

  const isMyTurn = view.canAct && view.phase === 'playing';
  useYourTurnToast(isMyTurn, view.phase !== 'game_over');

  const send = (action: SwdAction) => sendAction(action);

  const me = useMemo(() => view.players.find((p) => p.id === myId), [view.players, myId]);
  const opponent = useMemo(() => view.players.find((p) => p.id !== myId), [view.players, myId]);

  const subtitle =
    view.phase === 'game_over'
      ? 'เกมจบแล้ว'
      : view.phase === 'wonder_draft'
        ? 'เลือก Wonder'
        : isMyTurn
          ? 'ตาของคุณ'
          : `ตาของ ${view.players.find((p) => p.id === view.currentPlayerId)?.name ?? '…'}`;

  const iWon = Boolean(view.result?.winners.includes(myId));

  return (
    <GameShell>
      <GamePlayHeader
        title="7 Wonders Duel"
        subtitle={subtitle}
        onLeave={onLeave}
        onRestart={onRestart}
        leaveLabel={view.phase === 'game_over' ? 'full' : 'short'}
      />

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-2 pb-4">
        <MilitaryTrack view={view} />

        <div className="flex flex-wrap justify-center gap-2">
          {view.boardProgress.map((t) => {
            const stub = swdProgressStubStyle(t.id);
            return (
              <span
                key={t.id}
                className="rounded-full px-2 py-1 text-[0.65rem] text-white"
                style={{ background: stub.background }}
              >
                {t.name}
              </span>
            );
          })}
        </div>

        <AgeStructureBoard
          view={view}
          selectedSlot={selectedSlot}
          onSelectSlot={(slot) => setSelectedSlot(slot)}
        />

        <div className="grid gap-3 md:grid-cols-[1fr_minmax(16rem,22rem)_1fr]">
          {opponent ? (
            <PlayerTableau
              player={opponent}
              myId={myId}
              isCurrent={view.currentPlayerId === opponent.id}
            />
          ) : (
            <div />
          )}
          <ActionPanel
            view={view}
            selectedSlot={selectedSlot}
            selectedWonderId={selectedWonderId}
            onSelectWonder={setSelectedWonderId}
            onBuild={() => {
              if (selectedSlot == null) return;
              send({ type: 'play_card', slotIndex: selectedSlot, disposition: 'build' });
              setSelectedSlot(null);
            }}
            onDiscard={() => {
              if (selectedSlot == null) return;
              send({ type: 'play_card', slotIndex: selectedSlot, disposition: 'discard' });
              setSelectedSlot(null);
            }}
            onWonder={() => {
              if (selectedSlot == null || !selectedWonderId) return;
              send({
                type: 'play_card',
                slotIndex: selectedSlot,
                disposition: 'wonder',
                wonderId: selectedWonderId,
              });
              setSelectedSlot(null);
              setSelectedWonderId(null);
            }}
          />
          {me ? (
            <PlayerTableau player={me} myId={myId} isCurrent={view.currentPlayerId === me.id} />
          ) : (
            <div />
          )}
        </div>
      </div>

      <WonderDraftModal
        view={view}
        onPick={(wonderId) => send({ type: 'draft_wonder', wonderId })}
      />
      <ProgressPickModal
        view={view}
        onPick={(tokenId) => send({ type: 'choose_progress', tokenId })}
      />
      <DiscardBuildModal
        view={view}
        onPick={(cardId) => send({ type: 'choose_discard_build', cardId })}
      />
      <DestroyCardModal
        view={view}
        onPick={(cardId) => send({ type: 'destroy_opponent_card', cardId })}
      />
      <AgeStarterModal
        view={view}
        onPick={(starterId) => send({ type: 'choose_age_starter', starterId })}
      />

      {view.phase === 'game_over' ? (
        <GameOverModal
          titleId={SWD_GAME_OVER_TITLE_ID}
          onLeave={onLeave}
          onRestart={onRestart}
          tone={iWon ? 'win' : view.result?.kind === 'shared' ? 'default' : 'lose'}
          gameId="7-wonders-duel"
        >
          <SwdGameOverBody view={view} />
        </GameOverModal>
      ) : null}
    </GameShell>
  );
}
