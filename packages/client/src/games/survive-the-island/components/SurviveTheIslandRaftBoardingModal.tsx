import { useState } from 'react';
import type { SurviveTheIslandPendingRaftBoarding } from 'shared';
import { GameDialog } from '../../../components/game-kit';
import { PlayerIdentity } from '../../../components/player-avatar';
import { Button } from '../../../components/ui';
import { stiAdventurerSrc } from '../art';
import type { StiView } from '../stiBoard';

type Props = {
  view: StiView;
  myId: string;
  onConfirm: (adventurerIds: string[]) => void;
};

/** More swimmers than seats on a raft: the active player picks who climbs aboard. */
export function SurviveTheIslandRaftBoardingModal({ view, myId, onConfirm }: Props) {
  const pending = view.pendingRaftBoarding;
  if (!pending) return null;
  return (
    <BoardingDialog
      key={`${pending.raftId}:${pending.seats}:${pending.candidateAdventurerIds.join(',')}`}
      view={view}
      myId={myId}
      pending={pending}
      onConfirm={onConfirm}
    />
  );
}

function BoardingDialog({
  view,
  myId,
  pending,
  onConfirm,
}: Props & { pending: SurviveTheIslandPendingRaftBoarding }) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const canDecide = pending.decidingPlayerId === myId;
  const decidingName =
    view.players.find((player) => player.id === pending.decidingPlayerId)?.name ??
    pending.decidingPlayerId;

  const toggle = (adventurerId: string) => {
    setSelectedIds((current) => {
      if (current.includes(adventurerId)) return current.filter((id) => id !== adventurerId);
      if (current.length >= pending.seats) return current;
      return [...current, adventurerId];
    });
  };

  return (
    <GameDialog
      open
      onClose={() => {}}
      dismissible={false}
      title="เลือกผู้โดยสารขึ้นแพ"
      description={`แพมีที่นั่งว่าง ${pending.seats} ที่ แต่มีคนว่ายน้ำมากกว่า — คนที่ไม่ได้ขึ้นจะว่ายน้ำอยู่ในช่องเดิม`}
      actions={
        canDecide ? (
          <Button
            disabled={selectedIds.length !== pending.seats}
            onClick={() => onConfirm(selectedIds)}
          >
            ขึ้นแพ {selectedIds.length}/{pending.seats}
          </Button>
        ) : (
          <p className="sti-boarding__wait">รอ {decidingName} เลือกผู้โดยสาร</p>
        )
      }
    >
      <ul className="sti-boarding">
        {pending.candidateAdventurerIds.map((adventurerId) => {
          const adventurer = view.adventurers.find((item) => item.id === adventurerId);
          const owner = view.players.find((player) => player.id === adventurer?.playerId);
          const selected = selectedIds.includes(adventurerId);
          const treasure = view.myAdventurerTreasures[adventurerId];
          return (
            <li key={adventurerId}>
              <button
                type="button"
                className="sti-boarding__pick"
                disabled={!canDecide}
                aria-pressed={selected}
                onClick={() => toggle(adventurerId)}
              >
                <span className="sti-hand__token">
                  <img src={stiAdventurerSrc(adventurer?.color ?? 'blue')} alt="" />
                  {treasure != null ? (
                    <span className="sti-token__treasure">{treasure}</span>
                  ) : null}
                </span>
                <PlayerIdentity
                  playerId={adventurer?.playerId ?? adventurerId}
                  name={owner?.name ?? adventurerId}
                  avatarSize={32}
                  secondary={selected ? 'ขึ้นแพ' : 'ว่ายน้ำ'}
                />
              </button>
            </li>
          );
        })}
      </ul>
    </GameDialog>
  );
}
