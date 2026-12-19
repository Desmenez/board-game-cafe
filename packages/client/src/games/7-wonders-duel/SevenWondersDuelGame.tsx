import { useMemo, useState } from 'react';
import type { SwdAction, SwdPlayerView } from 'shared';
import { GameOverModal, GamePlayHeader, GameShell } from '../../components/game-shell';
import { PlayerStatusRail } from '../../components/player-status';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { ActionPanel } from './components/ActionPanel';
import { PlayerTableau } from './components/PlayerTableau';
import {
  AgeStarterModal,
  DestroyCardModal,
  DiscardBuildModal,
  ProgressPickModal,
  WonderDraftModal,
} from './components/SwdModals';
import { SWD_GAME_OVER_TITLE_ID, SwdGameOverBody } from './components/SwdGameOverBody';
import { SwdBoardFrame } from './components/SwdBoardFrame';
import './7-wonders-duel.css';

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

  /** Awaiting my input — includes choose_age_starter (weaker military), not only currentPlayer. */
  const awaitingMe = view.canAct && view.phase !== 'game_over';
  useYourTurnToast(awaitingMe, view.phase !== 'game_over');

  const send = (action: SwdAction) => sendAction(action);

  const me = useMemo(() => view.players.find((p) => p.id === myId), [view.players, myId]);
  const opponent = useMemo(() => view.players.find((p) => p.id !== myId), [view.players, myId]);

  const isMainTurn = view.canAct && view.phase === 'playing';
  const subtitle =
    view.phase === 'game_over'
      ? 'เกมจบแล้ว'
      : view.phase === 'wonder_draft'
        ? 'เลือก Wonder'
        : view.phase === 'choose_age_starter'
          ? awaitingMe
            ? 'เลือกผู้เริ่มยุคถัดไป'
            : 'รอคู่แข่งเลือกผู้เริ่มยุค'
          : isMainTurn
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

      <PlayerStatusRail
        myId={myId}
        ariaLabel="สถานะผู้เล่น 7 Wonders Duel"
        seats={view.players.map((p) => ({
          id: p.id,
          name: p.name,
          active: p.id === view.currentPlayerId && view.phase === 'playing',
          status: `${p.coins} เหรียญ · สร้าง ${p.buildings.length}`,
        }))}
      />

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-2 pb-4">
        <SwdBoardFrame
          view={view}
          selectedSlot={selectedSlot}
          onSelectSlot={(slot) => setSelectedSlot(slot)}
        />

        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(16rem,22rem)_minmax(0,1fr)]">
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
