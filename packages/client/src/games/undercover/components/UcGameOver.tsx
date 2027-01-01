import type { UndercoverPlayerView, UndercoverRole } from 'shared';
import { Standings, type StandingsRow } from '../../../components/game-kit';

const ROLE_LABEL: Record<UndercoverRole, string> = {
  civilian: 'Civilian',
  undercover: 'Undercover',
  mr_white: 'Mr. White',
};

const TEAM_LABEL = {
  civilian: 'ทีมคนธรรมดา',
  hidden: 'ทีมบทบาทลับ',
  mr_white: 'Mr. White',
} as const;

type Props = {
  view: UndercoverPlayerView;
  myId: string;
  titleId: string;
};

/** The reveal at the end: who won, every role and word, and how the votes went. */
export function UcGameOver({ view, myId, titleId }: Props) {
  const reveal = view.gameOverReveal;
  if (!reveal) return null;

  const winners = new Set(view.gameResult?.winners ?? []);
  const iWon = winners.has(myId);
  const nameOf = (id: string) => view.players.find((p) => p.id === id)?.name ?? '—';

  const rowsFor = (won: boolean): StandingsRow[] =>
    view.players
      .filter((p) => winners.has(p.id) === won)
      .map((p) => {
        const role = reveal.roles[p.id] ?? 'civilian';
        const word = reveal.words[p.id];
        return {
          id: p.id,
          playerId: p.id,
          name: p.name,
          isMe: p.id === myId,
          rank: won ? 1 : 2,
          value: (
            <span className="uc-role" data-role={role}>
              {ROLE_LABEL[role]}
            </span>
          ),
          detail: word ? `คำ: ${word}` : 'ไม่มีคำ',
        };
      });
  const winnerRows = rowsFor(true);
  /* The server tags a civilian win as the hidden team; the winners' roles are the truth. */
  const winningTeam = [...winners].some((id) => reveal.roles[id] === 'civilian')
    ? 'civilian'
    : reveal.winningTeam;
  const loserRows = rowsFor(false);

  return (
    <div className="uc-end">
      <p className="uc-end__kicker">เกมจบแล้ว</p>
      <h2 id={titleId} className="uc-end__title">
        {iWon ? 'ยินดีด้วย — คุณชนะ!' : 'เสียใจด้วย — คุณแพ้'}
      </h2>
      <p className="uc-end__team" data-team={winningTeam}>
        <span className="uc-end__team-label">ทีมที่ชนะ</span>
        <strong>{TEAM_LABEL[winningTeam]}</strong>
      </p>
      {view.gameResult?.reason ? <p className="uc-end__reason">{view.gameResult.reason}</p> : null}

      <dl className="uc-end__words">
        <div>
          <dt>คำคนธรรมดา</dt>
          <dd>{reveal.civilianWord}</dd>
        </div>
        <div>
          <dt>คำ Undercover</dt>
          <dd>{reveal.undercoverWord}</dd>
        </div>
      </dl>
      <p className="uc-end__meta">
        หมวด {reveal.categoryLabel} · เล่น {reveal.roundsPlayed} รอบ
        {reveal.mostVotedPlayerId ? ` · โหวตมากสุด: ${nameOf(reveal.mostVotedPlayerId)}` : ''}
      </p>

      <section className="uc-end__group" aria-label="ผู้ชนะ">
        <h3 className="uc-end__heading">ผู้ชนะ ({winnerRows.length})</h3>
        {winnerRows.length > 0 ? (
          <Standings ariaLabel="ผู้ชนะ" rows={winnerRows} />
        ) : (
          <p className="uc-end__meta">—</p>
        )}
      </section>
      <section className="uc-end__group" aria-label="ผู้แพ้">
        <h3 className="uc-end__heading">ผู้แพ้ ({loserRows.length})</h3>
        {loserRows.length > 0 ? (
          <Standings ariaLabel="ผู้แพ้" rows={loserRows} />
        ) : (
          <p className="uc-end__meta">—</p>
        )}
      </section>

      {reveal.voteHistory.length > 0 ? (
        <details className="uc-end__votes">
          <summary>ประวัติโหวต ({reveal.voteHistory.length})</summary>
          <ul>
            {reveal.voteHistory.map((record, i) => (
              <li key={i}>
                รอบ {record.roundNo}:{' '}
                {record.eliminatedId
                  ? `คัดออก ${nameOf(record.eliminatedId)}`
                  : record.tie
                    ? 'เสมอ — ไม่คัดออก'
                    : '—'}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
