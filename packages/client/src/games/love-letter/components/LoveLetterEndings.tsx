import { Heart } from 'lucide-react';
import type { LoveLetterPlayerView, LoveLetterRoundSummary as Summary } from 'shared';
import { GameDialog, Standings } from '../../../components/game-kit';
import { GameOverModal } from '../../../components/game-shell';
import { Button } from '../../../components/ui';
import { cn } from '../../../utils/cn';
import { roleLabel } from '../lib/cardMeta';
import { LoveLetterCardFace } from './LoveLetterCardFace';

function Tokens({ count, total }: { count: number; total: number }) {
  return (
    <span className="ll-tokens" aria-label={`โทเคน ${count} จาก ${total}`}>
      <Heart size={12} strokeWidth={2.25} className={cn(count > 0 && 'fill-current')} aria-hidden />
      {count}/{total}
    </span>
  );
}

function reasonTitle(reason: Summary['reason']): string {
  switch (reason) {
    case 'last_standing':
      return 'เหลือผู้เล่นคนสุดท้าย';
    case 'deck_empty':
      return 'กองจั่วหมด — เปรียบเลขในมือ';
    default:
      return 'เปรียบเลขในมือ';
  }
}

type RoundProps = {
  summary: Summary;
  players: LoveLetterPlayerView['players'];
  tokensToWin: number;
  myId: string;
  onContinue: () => void;
};

export function LoveLetterRoundSummary({
  summary,
  players,
  tokensToWin,
  myId,
  onContinue,
}: RoundProps) {
  const winners = new Set(summary.winnerIds);
  const tie = summary.winnerIds.length > 1;

  const rows = summary.revealedHands
    .map((row) => {
      const seat = players.find((p) => p.id === row.playerId);
      const isWinner = winners.has(row.playerId);
      const out = seat ? !seat.inRound : row.card == null;
      const lastDiscard =
        !row.card && seat && seat.discardPile.length > 0
          ? seat.discardPile[seat.discardPile.length - 1]!
          : null;
      return { ...row, isWinner, out, tokens: seat?.affectionTokens ?? 0, lastDiscard };
    })
    .sort((a, b) => {
      if (a.isWinner !== b.isWinner) return a.isWinner ? -1 : 1;
      if (a.out !== b.out) return a.out ? 1 : -1;
      return (b.card?.rank ?? 0) - (a.card?.rank ?? 0);
    });

  const winnerLine = tie
    ? `${summary.winnerNames.join(' · ')} เสมอ`
    : `${summary.winnerNames[0] ?? '—'} ชนะรอบนี้`;

  return (
    <GameDialog
      open
      onClose={() => {}}
      dismissible={false}
      className="ll-end"
      title={winnerLine}
      description={`สรุปรอบ ${summary.roundNo} · ${reasonTitle(summary.reason)}`}
      actions={
        <Button type="button" size="lg" onClick={onContinue}>
          เริ่มรอบถัดไป
        </Button>
      }
    >
      <Standings
        ariaLabel="ผลรอบนี้"
        rows={rows.map((row) => {
          const shown = row.card ?? row.lastDiscard;
          const status = row.isWinner
            ? tie
              ? 'ได้โทเคน'
              : 'ชนะรอบ'
            : row.out
              ? 'ออกจากรอบ'
              : 'เหลือในรอบ';
          const note = row.card ? 'ในมือ' : row.lastDiscard ? 'ทิ้งสุดท้าย' : null;
          return {
            id: row.playerId,
            playerId: row.playerId,
            name: row.playerName,
            isMe: row.playerId === myId,
            rank: row.isWinner ? 1 : 2,
            detail: shown ? `${status} · ${roleLabel(shown.role)} ${note}` : status,
            value: (
              <span className="ll-end__value">
                {shown ? <LoveLetterCardFace card={shown} size="tiny" /> : null}
                <Tokens count={row.tokens} total={tokensToWin} />
              </span>
            ),
          };
        })}
      />
    </GameDialog>
  );
}

type OverProps = {
  view: LoveLetterPlayerView;
  myId: string;
  onLeave: () => void;
  onRestart?: () => void;
};

export function LoveLetterGameOver({ view, myId, onLeave, onRestart }: OverProps) {
  const result = view.gameResult!;
  const winners = view.players.filter((p) => result.winners.includes(p.id));
  const tie = winners.length > 1;
  const iWon = result.winners.includes(myId);
  const sorted = [...view.players].sort((a, b) => b.affectionTokens - a.affectionTokens);

  return (
    <GameOverModal
      titleId="ll-game-over-title"
      gameId="love-letter"
      onLeave={onLeave}
      onRestart={onRestart}
      tone={iWon ? 'win' : 'lose'}
    >
      <div className="ll-over">
        <p className="ll-over__kicker">{iWon ? 'คุณชนะ' : 'จบเกม'}</p>
        <h2 id="ll-game-over-title" className="ll-over__title">
          {tie
            ? `${winners.map((w) => w.name).join(' · ')} เสมอ`
            : `${winners[0]?.name ?? '—'} ชนะเกม`}
        </h2>
        <p className="ll-over__reason">{result.reason}</p>
        <Standings
          ariaLabel="อันดับสุดท้าย"
          rows={sorted.map((p, i) => ({
            id: p.id,
            playerId: p.id,
            name: p.name,
            isMe: p.id === myId,
            rank: sorted.findIndex((x) => x.affectionTokens === p.affectionTokens) + 1 || i + 1,
            value: <Tokens count={p.affectionTokens} total={view.tokensToWin} />,
          }))}
        />
      </div>
    </GameOverModal>
  );
}
