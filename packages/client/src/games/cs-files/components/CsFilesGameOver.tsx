import { useCallback } from 'react';
import { Skull, Trophy } from 'lucide-react';
import type { CsFilesPlayerView, CsFilesRole } from 'shared';
import { getTeamForCsFilesRole } from 'shared';
import { usePlayerDecoration } from '../../../components/game-kit';
import { GameOverModal } from '../../../components/game-shell';
import {
  PlayerAvatar,
  PlayerAvatarIconBadge,
  PlayerNameplate,
} from '../../../components/player-avatar';
import { csFilesRoleCardUrl } from '../../../imageMap';
import { startWinCelebrationLoop } from '../../../utils/winCelebration';
import { findCsFilesCard } from '../lib/csFilesCards';
import { ROLE_REVEAL_META } from '../lib/roleMeta';
import { CsFilesCardFace } from './CsFilesCard';

type Props = {
  gameState: CsFilesPlayerView;
  myId: string;
  onLeave: () => void;
  onRestart?: () => void;
};

const TITLE_ID = 'cs-files-game-over-title';
const AVATAR = 28;

function RoleRow({ playerId, name, role }: { playerId: string; name: string; role: CsFilesRole }) {
  const meta = ROLE_REVEAL_META[role];
  const deco = usePlayerDecoration(playerId);
  return (
    <li className="csf-end__player" data-team={getTeamForCsFilesRole(role)}>
      <img className="csf-end__role-art" src={csFilesRoleCardUrl(role)} alt="" />
      <span className="csf-end__avatar">
        <PlayerAvatar playerId={playerId} name={name} size={AVATAR} decorative />
        <PlayerAvatarIconBadge iconId={deco.iconId} avatarSize={AVATAR} />
      </span>
      <span className="csf-end__who">
        <PlayerNameplate
          name={name}
          nameplateId={deco.nameplateId}
          titleId={deco.titleId}
          chipId={deco.chipId}
          surface="text"
          className="min-w-0"
        />
        <span className="csf-end__role">{meta.title}</span>
      </span>
    </li>
  );
}

export function CsFilesGameOver({ gameState: gs, myId, onLeave, onRestart }: Props) {
  const reveal = gs.gameOverReveal;
  const result = gs.gameResult;
  const startCelebration = useCallback(() => startWinCelebrationLoop(), []);

  if (!reveal || !result) return null;

  const goodWins = result.winners.some((id) => {
    const role = reveal.roles[id];
    return role != null && getTeamForCsFilesRole(role) === 'good';
  });
  const iWon = result.winners.includes(myId);
  const owner = gs.players.find((player) => player.id === reveal.solution.ownerId);
  const evidence = findCsFilesCard(gs, reveal.solution.evidenceCardId);
  const means = findCsFilesCard(gs, reveal.solution.meansCardId);
  const withRole = gs.players.filter((player) => reveal.roles[player.id] != null);
  const winners = withRole.filter((player) => result.winners.includes(player.id));
  const losers = withRole.filter((player) => !result.winners.includes(player.id));

  return (
    <GameOverModal
      titleId={TITLE_ID}
      gameId="cs-files"
      tone={iWon ? 'win' : 'lose'}
      onLeave={onLeave}
      onRestart={onRestart}
      celebrate={iWon}
      startCelebration={startCelebration}
    >
      <div className="csf-end">
        <header className="csf-end__head" data-good={goodWins}>
          <span className="csf-end__icon">
            {goodWins ? <Trophy size={26} aria-hidden /> : <Skull size={26} aria-hidden />}
          </span>
          <h2 id={TITLE_ID} className="csf-end__title">
            {goodWins ? 'ฝ่ายนักสืบชนะ' : 'ฝ่ายฆาตกรชนะ'}
          </h2>
          <p className="csf-end__reason">{result.reason}</p>
        </header>

        {evidence || means ? (
          <section className="csf-end__answer" aria-label="คำตอบของคดี">
            <h3 className="csf-end__label">คำตอบของคดี · การ์ดของ {owner?.name ?? '—'}</h3>
            <div className="csf-end__cards">
              {evidence ? <CsFilesCardFace card={evidence.card} kind="evidence" caption /> : null}
              {means ? <CsFilesCardFace card={means.card} kind="means" caption /> : null}
            </div>
          </section>
        ) : null}

        <section aria-label="ฝ่ายชนะ">
          <h3 className="csf-end__label" data-tone="win">
            ฝ่ายชนะ
          </h3>
          <ul className="csf-end__players">
            {winners.map((player) => (
              <RoleRow
                key={player.id}
                playerId={player.id}
                name={player.name}
                role={reveal.roles[player.id]!}
              />
            ))}
          </ul>
        </section>

        <section aria-label="ฝ่ายแพ้">
          <h3 className="csf-end__label">ฝ่ายแพ้</h3>
          <ul className="csf-end__players">
            {losers.map((player) => (
              <RoleRow
                key={player.id}
                playerId={player.id}
                name={player.name}
                role={reveal.roles[player.id]!}
              />
            ))}
          </ul>
        </section>
      </div>
    </GameOverModal>
  );
}
