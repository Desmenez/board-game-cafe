import type { AbracaPlayerView, AbracaRoundSummary } from 'shared';
import { GameDialog, Standings } from '../../components/game-kit';
import { GameOverModal } from '../../components/game-shell';
import { Button } from '../../components/ui';

type SummaryProps = {
  summary: AbracaRoundSummary;
  myId: string;
  isGameOver: boolean;
  onClose: () => void;
};

export function AbracawhatRoundSummary({ summary, myId, isGameOver, onClose }: SummaryProps) {
  return (
    <GameDialog
      open
      onClose={onClose}
      title={`สรุปรอบ ${summary.roundNo}`}
      description={summary.reasonLabel}
      className="aw-summary"
      actions={
        <Button type="button" size="lg" onClick={onClose}>
          {isGameOver ? 'ดูผลเกม' : 'เล่นต่อ'}
        </Button>
      }
    >
      <Standings
        ariaLabel={`ผลรอบ ${summary.roundNo}`}
        rows={summary.players.map((p) => ({
          id: p.id,
          playerId: p.id,
          name: p.name,
          isMe: p.id === myId,
          detail: `ฐาน +${p.baseDelta} · หินลับ +${p.secretDelta} · เลือด ${p.remainingLife}`,
          value: (
            <span className="aw-summary__value">
              <small>+{p.totalDelta}</small> ชั้น {p.newTowerFloor}
            </span>
          ),
        }))}
      />
    </GameDialog>
  );
}

type OverProps = {
  view: AbracaPlayerView;
  myId: string;
  onLeave: () => void;
  onRestart?: () => void;
};

export function AbracawhatGameOver({ view, myId, onLeave, onRestart }: OverProps) {
  const winners = new Set(view.gameResult?.winners ?? []);
  const sorted = [...view.players].sort(
    (a, b) => b.towerFloor - a.towerFloor || a.name.localeCompare(b.name, 'th'),
  );
  const winnerLine =
    sorted
      .filter((p) => winners.has(p.id))
      .map((p) => p.name)
      .join(' · ') || '—';

  return (
    <GameOverModal
      titleId="aw-game-over-title"
      gameId="abracawhat"
      onLeave={onLeave}
      onRestart={onRestart}
      tone={winners.has(myId) ? 'win' : 'default'}
    >
      <div className="aw-over">
        <h2 id="aw-game-over-title" className="aw-over__title">
          Abracada…What? — จบเกม
        </h2>
        <p className="aw-over__winners">
          ผู้ชนะ: <strong>{winnerLine}</strong>
        </p>
        {view.gameResult?.reason ? (
          <p className="aw-over__reason">{view.gameResult.reason}</p>
        ) : null}
        <Standings
          ariaLabel="อันดับสุดท้าย"
          rows={sorted.map((p) => ({
            id: p.id,
            playerId: p.id,
            name: p.name,
            isMe: p.id === myId,
            rank: sorted.findIndex((x) => x.towerFloor === p.towerFloor) + 1,
            detail: winners.has(p.id) ? 'ชนะ' : undefined,
            value: `ชั้น ${p.towerFloor}`,
          }))}
        />
      </div>
    </GameOverModal>
  );
}
