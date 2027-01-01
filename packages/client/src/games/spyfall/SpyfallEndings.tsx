import type { SpyfallPlayerView } from 'shared';
import { GameDialog, Standings } from '../../components/game-kit';
import { GameOverModal } from '../../components/game-shell';
import { Button } from '../../components/ui';

type RoundProps = {
  view: SpyfallPlayerView;
  myId: string;
  onAck: () => void;
};

export function SpyfallRoundSummary({ view, myId, onAck }: RoundProps) {
  const summary = view.lastRoundSummary;
  const reveal = view.roundReveal;
  if (!summary) return null;

  return (
    <GameDialog
      open
      onClose={() => {}}
      dismissible={false}
      className="sf-end"
      title={`สรุปรอบ ${summary.roundNo}`}
      description={
        <>
          {summary.reason}
          <br />
          Spy: <strong>{summary.spyName}</strong> · สถานที่: <strong>{summary.locationName}</strong>{' '}
          · {summary.spyWon ? 'Spy ชนะรอบนี้' : 'ทีมรู้สถานที่ชนะรอบนี้'}
        </>
      }
      actions={
        <Button type="button" size="lg" onClick={onAck}>
          {view.phase === 'game_over' ? 'ดูผลเกม' : 'รอบถัดไป'}
        </Button>
      }
    >
      <Standings
        ariaLabel="คะแนนรอบนี้"
        rows={view.players.map((p, i) => {
          const a = reveal?.assignments[p.id];
          const isSpy = a?.isSpy ?? p.id === summary.spyId;
          return {
            id: p.id,
            playerId: p.id,
            name: p.name,
            isMe: p.id === myId,
            rank: i + 1,
            detail: isSpy
              ? 'Spy'
              : a?.roleName && view.useRoles
                ? `${summary.locationName} · ${a.roleName}`
                : summary.locationName,
            value: `+${summary.roundPoints[p.id] ?? 0}`,
          };
        })}
      />
    </GameDialog>
  );
}

type OverProps = {
  view: SpyfallPlayerView;
  myId: string;
  onLeave: () => void;
  onRestart?: () => void;
};

export function SpyfallGameOver({ view, myId, onLeave, onRestart }: OverProps) {
  const result = view.gameResult!;
  const score = (id: string) => view.scores[id] ?? 0;
  const sorted = [...view.players].sort((a, b) => score(b.id) - score(a.id));
  const winners = sorted.filter((p) => result.winners.includes(p.id));
  const iWon = result.winners.includes(myId);

  return (
    <GameOverModal
      titleId="sf-game-over-title"
      gameId="spyfall"
      onLeave={onLeave}
      onRestart={onRestart}
      tone={iWon ? 'win' : 'lose'}
    >
      <div className="sf-over">
        <p className="sf-over__kicker">{iWon ? 'คุณชนะ' : 'Spyfall — จบเกม'}</p>
        <h2 id="sf-game-over-title" className="sf-over__title">
          {winners.length === 0 ? 'จบเกม' : `${winners.map((w) => w.name).join(' · ')} ชนะ`}
        </h2>
        <p className="sf-over__reason">{result.reason}</p>
        <Standings
          ariaLabel="อันดับสุดท้าย"
          rows={sorted.map((p) => ({
            id: p.id,
            playerId: p.id,
            name: p.name,
            isMe: p.id === myId,
            rank: sorted.findIndex((x) => score(x.id) === score(p.id)) + 1,
            value: `${score(p.id)} คะแนน`,
          }))}
        />
      </div>
    </GameOverModal>
  );
}
