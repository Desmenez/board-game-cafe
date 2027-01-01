import type { SixNimmtPlayerView } from 'shared';
import { GameDialog, Standings, type StandingsRow } from '../../components/game-kit';
import { GameOverModal } from '../../components/game-shell';
import { Button } from '../../components/ui';
import { SIX_NIMMT_BULLHEAD } from './art';

/** Fewest bullheads first; equal totals share a place. */
function rows(view: SixNimmtPlayerView, myId: string, withRound: boolean): StandingsRow[] {
  const sorted = [...view.players].sort((a, b) => a.totalPenalty - b.totalPenalty);
  return sorted.map((p) => ({
    id: p.id,
    playerId: p.id,
    name: p.name,
    isMe: p.id === myId,
    rank: sorted.findIndex((x) => x.totalPenalty === p.totalPenalty) + 1,
    detail: withRound ? `รอบนี้ +${p.roundPenalty}` : undefined,
    value: (
      <span className="sn-end__value">
        <img src={SIX_NIMMT_BULLHEAD} alt="" aria-hidden />
        {p.totalPenalty}
      </span>
    ),
  }));
}

type RoundProps = {
  view: SixNimmtPlayerView;
  myId: string;
  onAck: () => void;
};

export function SixNimmtRoundSummary({ view, myId, onAck }: RoundProps) {
  const acked = view.roundAcks.includes(myId);
  return (
    <GameDialog
      open
      onClose={() => {}}
      dismissible={false}
      title={`สรุปรอบ ${view.roundNo}`}
      actions={
        <Button type="button" size="lg" disabled={acked} onClick={onAck}>
          {acked ? 'รอผู้เล่นอื่น…' : 'รับทราบ'}
        </Button>
      }
    >
      <Standings ariaLabel={`หัววัวหลังรอบ ${view.roundNo}`} rows={rows(view, myId, true)} />
    </GameDialog>
  );
}

type OverProps = {
  view: SixNimmtPlayerView;
  myId: string;
  onLeave: () => void;
  onRestart?: () => void;
};

export function SixNimmtGameOver({ view, myId, onLeave, onRestart }: OverProps) {
  const winners = view.result?.winners ?? [];
  const iWon = winners.includes(myId);
  const names = view.players.filter((p) => winners.includes(p.id)).map((p) => p.name);

  return (
    <GameOverModal
      titleId="sn-game-over"
      gameId="6-nimmt"
      onLeave={onLeave}
      onRestart={onRestart}
      tone={iWon ? 'win' : 'lose'}
    >
      <div className="sn-over">
        <p className="sn-over__kicker">{iWon ? 'คุณชนะ' : 'เกมจบแล้ว'}</p>
        <h2 id="sn-game-over" className="sn-over__title">
          {names.length > 0 ? `${names.join(' · ')} ชนะ` : 'เกมจบแล้ว'}
        </h2>
        {view.result?.reason ? <p className="sn-over__reason">{view.result.reason}</p> : null}
        <Standings ariaLabel="อันดับสุดท้าย" rows={rows(view, myId, false)} />
      </div>
    </GameOverModal>
  );
}
