import { useCallback, useMemo } from 'react';
import type { CodenamesPlayerView, CodenamesTeam } from 'shared';
import { Standings } from '../../../components/game-kit';
import { GameOverModal } from '../../../components/game-shell';
import { startCodenamesWinCelebrationLoop } from '../../../utils/winCelebration';
import { CN_ROLE_LABEL, cnTeamName, cnTeamRoleCardSrc } from '../art';

type Props = {
  view: CodenamesPlayerView;
  myId: string;
  onLeave: () => void;
  onRestart?: () => void;
};

function TeamBlock({
  team,
  view,
  myId,
  winner,
}: {
  team: CodenamesTeam;
  view: CodenamesPlayerView;
  myId: string;
  winner: boolean;
}) {
  const remaining = team === 'red' ? view.redRemaining : view.blueRemaining;
  const rows = view.players
    .filter((player) => player.team === team)
    .map((player) => ({
      id: player.id,
      playerId: player.id,
      name: player.name,
      isMe: player.id === myId,
      rank: winner ? 1 : 2,
      value: (
        <span className="cn-end__role" data-lead={player.role === 'spymaster'}>
          {CN_ROLE_LABEL[player.role]}
        </span>
      ),
    }));

  return (
    <section className="cn-end__team" data-team={team} data-winner={winner}>
      <header className="cn-end__team-head">
        <img src={cnTeamRoleCardSrc(team)} alt="" draggable={false} />
        <h3>{cnTeamName(team)}</h3>
        <span>{winner ? 'ชนะ' : `เหลือ ${remaining}`}</span>
      </header>
      <Standings ariaLabel={cnTeamName(team)} rows={rows} />
    </section>
  );
}

export function CodenamesGameOverModal({ view, myId, onLeave, onRestart }: Props) {
  const result = view.gameResult;
  const winnerTeam = useMemo((): CodenamesTeam | null => {
    if (!result?.winners.length) return null;
    const pid = result.winners[0];
    return view.players.find((player) => player.id === pid)?.team ?? null;
  }, [result, view.players]);

  const iWon = Boolean(result?.winners.includes(myId));
  const startCelebration = useCallback(() => {
    if (!winnerTeam) return () => undefined;
    return startCodenamesWinCelebrationLoop(winnerTeam);
  }, [winnerTeam]);

  const teams: CodenamesTeam[] = winnerTeam === 'blue' ? ['blue', 'red'] : ['red', 'blue'];

  return (
    <GameOverModal
      titleId="cn-game-over-title"
      gameId="codenames"
      onLeave={onLeave}
      onRestart={onRestart}
      tone={iWon ? 'win' : 'default'}
      startCelebration={winnerTeam ? startCelebration : undefined}
    >
      <div className="cn-end">
        <p className="cn-end__kicker">{winnerTeam ? 'ผู้ชนะ' : 'เกมจบแล้ว'}</p>
        <h2 id="cn-game-over-title" className="cn-end__title">
          {winnerTeam
            ? iWon
              ? `ยินดีด้วย — ${cnTeamName(winnerTeam)} ชนะ!`
              : `${cnTeamName(winnerTeam)} ชนะ`
            : 'จบเกม'}
        </h2>
        {result?.reason ? <p className="cn-end__reason">{result.reason}</p> : null}
        {teams.map((team) => (
          <TeamBlock key={team} team={team} view={view} myId={myId} winner={winnerTeam === team} />
        ))}
      </div>
    </GameOverModal>
  );
}
