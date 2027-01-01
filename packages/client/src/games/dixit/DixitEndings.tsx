import type { DixitPlayerView, DixitScoreGain } from 'shared';
import { GameDialog, Standings } from '../../components/game-kit';
import { GameOverModal } from '../../components/game-shell';
import { Button } from '../../components/ui';
import { DixitCardFace } from './DixitCardFace';

type ScoreProps = {
  view: DixitPlayerView;
  myId: string;
  onAck: () => void;
  onZoom: (cardId: string) => void;
};

function gainLines(
  gains: DixitScoreGain[],
  view: DixitPlayerView,
): { name: string; text: string }[] {
  const byKey = new Map<string, number>();
  const detailByKey = new Map<string, string[]>();
  for (const g of gains) {
    const key = g.teamId ?? g.playerId;
    byKey.set(key, (byKey.get(key) ?? 0) + g.points);
    const list = detailByKey.get(key) ?? [];
    if (g.detail) list.push(`${g.detail} (+${g.points})`);
    detailByKey.set(key, list);
  }
  const rows: { name: string; text: string }[] = [];
  if (view.teams) {
    for (const team of view.teams) {
      const pts = byKey.get(team.id) ?? 0;
      rows.push({
        name: team.name,
        text: `+${pts} · รวม ${team.score}`,
      });
    }
  } else {
    for (const p of view.players) {
      const pts = byKey.get(p.id) ?? 0;
      rows.push({
        name: p.name,
        text: `+${pts} · รวม ${p.score}`,
      });
    }
  }
  return rows;
}

export function DixitScoreDialog({ view, myId, onAck, onZoom }: ScoreProps) {
  const acked = view.players.find((p) => p.id === myId)?.scoreAcked ?? false;
  const waiting = view.players.filter((p) => !p.scoreAcked).map((p) => p.name);
  const lines = gainLines(view.scoreGains, view);
  const stCard = view.tableCards?.find((c) => c.isStorytellerCard);

  return (
    <GameDialog
      open
      onClose={() => {}}
      dismissible={false}
      title={`คะแนนรอบ ${view.turnNo}`}
      description={view.clue ? `คำใบ้: «${view.clue}»` : undefined}
      size="lg"
      className="dx-dialog"
      actions={
        <Button type="button" size="lg" disabled={acked} onClick={onAck}>
          {acked ? `รอ ${waiting.length > 0 ? waiting.join(', ') : 'ผู้เล่นอื่น'}…` : 'รอบถัดไป'}
        </Button>
      }
    >
      <div className="dx-score">
        {view.tableCards && view.tableCards.length > 0 ? (
          <div className="dx-score__table" aria-label="ไพ่ที่เปิดแล้ว">
            {view.tableCards.map((c) => (
              <DixitCardFace
                key={c.slotId}
                cardId={c.artKey}
                cardSets={view.cardSets}
                slotNumber={c.slotNumber}
                size="sm"
                badge={
                  c.isStorytellerCard
                    ? 'ผู้เล่า'
                    : c.isTrapped
                      ? 'กับดัก'
                      : c.voteCount != null
                        ? `${c.voteCount} โหวต`
                        : undefined
                }
                onZoom={c.artKey ? () => onZoom(c.artKey!) : undefined}
              />
            ))}
          </div>
        ) : null}
        {stCard?.ownerName ? (
          <p className="dx-score__st">
            ไพ่ผู้เล่า: ช่อง {stCard.slotNumber} ({stCard.ownerName})
          </p>
        ) : null}
        <ul className="dx-score__gains">
          {lines.map((row) => (
            <li key={row.name}>
              <strong>{row.name}</strong> — {row.text}
            </li>
          ))}
        </ul>
      </div>
    </GameDialog>
  );
}

type OverProps = {
  view: DixitPlayerView;
  myId: string;
  onLeave: () => void;
  onRestart?: () => void;
};

export function DixitGameOver({ view, myId, onLeave, onRestart }: OverProps) {
  const winners = new Set(view.result?.winners ?? []);
  const iWin = winners.has(myId);

  if (view.teams) {
    const sorted = [...view.teams].sort((a, b) => b.score - a.score);
    return (
      <GameOverModal
        titleId="dx-game-over"
        gameId="dixit"
        onLeave={onLeave}
        onRestart={onRestart}
        tone={iWin ? 'win' : 'lose'}
      >
        <div className="dx-over">
          <h2 id="dx-game-over" className="dx-over__title">
            {winners.size > 2 ? 'เสมอ' : iWin ? 'ทีมคุณชนะ!' : 'เกมจบแล้ว'}
          </h2>
          {view.result?.reason ? <p className="dx-over__reason">{view.result.reason}</p> : null}
          <Standings
            ariaLabel="อันดับทีม"
            rows={sorted.map((t) => ({
              id: t.id,
              name: t.name,
              isMe: t.memberIds.includes(myId),
              rank: sorted.findIndex((x) => x.score === t.score) + 1,
              detail: t.memberIds
                .map((id) => view.players.find((p) => p.id === id)?.name ?? id)
                .join(' · '),
              value: `${t.score} แต้ม`,
            }))}
          />
        </div>
      </GameOverModal>
    );
  }

  const sorted = [...view.players].sort((a, b) => b.score - a.score);
  return (
    <GameOverModal
      titleId="dx-game-over"
      gameId="dixit"
      onLeave={onLeave}
      onRestart={onRestart}
      tone={iWin ? 'win' : 'lose'}
    >
      <div className="dx-over">
        <h2 id="dx-game-over" className="dx-over__title">
          {winners.size > 1 ? 'เสมอ' : iWin ? 'คุณชนะ!' : 'เกมจบแล้ว'}
        </h2>
        {view.result?.reason ? <p className="dx-over__reason">{view.result.reason}</p> : null}
        <Standings
          ariaLabel="อันดับคะแนน"
          rows={sorted.map((p) => ({
            id: p.id,
            playerId: p.id,
            name: p.name,
            isMe: p.id === myId,
            rank: sorted.findIndex((x) => x.score === p.score) + 1,
            detail: winners.has(p.id) ? (winners.size > 1 ? 'เสมอ' : 'ชนะ') : undefined,
            value: `${p.score} แต้ม`,
          }))}
        />
      </div>
    </GameOverModal>
  );
}
