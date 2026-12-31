import { ArrowRight } from 'lucide-react';
import type { CsFilesPlayerView, CsFilesSolveAttempt } from 'shared';
import { PlayerAvatar } from '../../../components/player-avatar';
import { findCsFilesCard } from '../lib/csFilesCards';
import { CsFilesCardFace } from './CsFilesCard';

type AttemptProps = {
  gameState: CsFilesPlayerView;
  attempt: CsFilesSolveAttempt;
  /** Bigger faces, for the dialog. */
  large?: boolean;
};

/** Who accused whom, with which pair, and whether it was right. */
export function CsFilesAttempt({ gameState: gs, attempt, large = false }: AttemptProps) {
  const evidence = findCsFilesCard(gs, attempt.evidenceCardId);
  const means = findCsFilesCard(gs, attempt.meansCardId);
  const size = large ? 44 : 24;

  return (
    <div className="csf-attempt" data-correct={attempt.correct} data-large={large || undefined}>
      <p className="csf-attempt__who">
        <span className="csf-attempt__player">
          <PlayerAvatar
            playerId={attempt.playerId}
            name={attempt.playerName}
            size={size}
            decorative
          />
          <span className="csf-attempt__name">{attempt.playerName}</span>
        </span>
        <ArrowRight size={large ? 20 : 14} aria-label="กล่าวหา" />
        <span className="csf-attempt__player">
          <PlayerAvatar
            playerId={attempt.targetPlayerId}
            name={attempt.targetPlayerName}
            size={size}
            decorative
          />
          <span className="csf-attempt__name">{attempt.targetPlayerName}</span>
        </span>
        <span className="csf-attempt__verdict">{attempt.correct ? 'ถูก' : 'ผิด'}</span>
      </p>
      <div className="csf-attempt__cards">
        {evidence ? <CsFilesCardFace card={evidence.card} kind="evidence" caption /> : null}
        {means ? <CsFilesCardFace card={means.card} kind="means" caption /> : null}
      </div>
    </div>
  );
}

/** Every accusation so far, newest first. */
export function CsFilesCaseLog({ gameState: gs }: { gameState: CsFilesPlayerView }) {
  const history = gs.solveHistory ?? [];
  if (history.length === 0) {
    return <p className="csf-log__empty">ยังไม่มีใครไขคดี</p>;
  }
  return (
    <ol className="csf-log__list" reversed>
      {history
        .map((attempt, index) => ({ attempt, index }))
        .reverse()
        .map(({ attempt, index }) => (
          <li key={index}>
            <CsFilesAttempt gameState={gs} attempt={attempt} />
          </li>
        ))}
    </ol>
  );
}
