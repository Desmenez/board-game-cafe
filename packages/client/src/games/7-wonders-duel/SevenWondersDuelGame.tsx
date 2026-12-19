import { useMemo, useState } from 'react';
import type { SwdAction, SwdPlayerView } from 'shared';
import { GameSoundButton } from '../../components/game-motion/GameSoundButton';
import { GameOverModal, GamePlayHeader, GameShell } from '../../components/game-shell';
import { PlayerStatusRail } from '../../components/player-status';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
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
import { useSwdMotion } from './useSwdMotion';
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
  const motion = useSwdMotion(view);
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
  const selectableWonderIds =
    isMainTurn && selectedSlot != null ? view.myUnbuiltWonders.map((w) => w.id) : [];

  return (
    <GameShell className="swd-page !max-w-[1680px] !gap-1.5 !pb-4 !pt-2 sm:!px-4 md:!gap-2 md:!pt-3 md:!pb-6">
      <GamePlayHeader
        title="7 Wonders Duel"
        subtitle={subtitle}
        onLeave={onLeave}
        onRestart={onRestart}
        leaveLabel={view.phase === 'game_over' ? 'full' : 'short'}
      />

      <PlayerStatusRail
        ref={motion.ref}
        myId={myId}
        ariaLabel="สถานะผู้เล่น 7 Wonders Duel"
        storageKey="7-wonders-duel.rail"
        headerActions={<GameSoundButton sound={motion.sound} mute={motion.mute} />}
        seats={view.players.map((p) => ({
          id: p.id,
          name: p.name,
          active: p.id === view.currentPlayerId && view.phase === 'playing',
          status: `${p.coins} เหรียญ · สร้าง ${p.buildings.length}`,
        }))}
      />

      <div className="mx-auto flex w-full flex-col gap-1.5 px-0.5 sm:gap-2">
        <MilitaryTrack view={view} />

        <div
          className={cn(
            'grid gap-1.5 sm:gap-2',
            'lg:grid-cols-[minmax(14rem,1fr)_minmax(18rem,1.2fr)_minmax(14rem,1fr)]',
            'xl:grid-cols-[minmax(16rem,1fr)_minmax(22rem,1.35fr)_minmax(16rem,1fr)]',
            '2xl:grid-cols-[minmax(17rem,1fr)_minmax(24rem,1.4fr)_minmax(17rem,1fr)]',
          )}
        >
          {opponent ? (
            <PlayerTableau
              player={opponent}
              myId={myId}
              isCurrent={view.currentPlayerId === opponent.id}
            />
          ) : (
            <div />
          )}

          <div className="flex min-w-0 flex-col gap-1.5 sm:gap-2">
            <div
              className={cn(
                'mx-auto w-fit rounded-full border px-3 py-0.5 text-center text-xs font-medium sm:py-1',
                awaitingMe
                  ? 'border-amber-400/50 bg-amber-500/15 text-amber-100'
                  : 'border-white/15 bg-slate-950/70 text-white/75',
              )}
            >
              {view.phase === 'wonder_draft'
                ? 'Wonder draft'
                : view.phase === 'game_over'
                  ? 'เกมจบแล้ว'
                  : `ยุค ${view.age} · ${subtitle}`}
              {view.lastEvent ? (
                <span className="mt-0.5 block max-w-[28rem] truncate text-[0.6rem] font-normal text-white/45">
                  {view.lastEvent}
                </span>
              ) : null}
            </div>

            <section className="overflow-visible rounded-xl border border-white/10 bg-[radial-gradient(ellipse_at_center,#1e293b_0%,#0f172a_75%)] px-1 py-1.5 sm:px-2 sm:py-2">
              <AgeStructureBoard
                view={view}
                selectedSlot={selectedSlot}
                onSelectSlot={(slot) => setSelectedSlot(slot)}
                hideAgeLabel
                maxPyramidHeight={320}
              />
            </section>

            <ActionPanel
              view={view}
              selectedSlot={selectedSlot}
              selectedWonderId={selectedWonderId}
              onSelectWonder={setSelectedWonderId}
              compact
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
          </div>

          {me ? (
            <PlayerTableau
              player={me}
              myId={myId}
              isCurrent={view.currentPlayerId === me.id}
              selectableWonderIds={selectableWonderIds}
              selectedWonderId={selectedWonderId}
              onSelectWonder={setSelectedWonderId}
            />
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
