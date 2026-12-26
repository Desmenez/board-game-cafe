import type { SixNimmtResolutionStep } from 'shared';
import { PlayerAvatar } from '../../components/player-avatar';
import { SIX_NIMMT_BULLHEAD } from './art';
import { SixNimmtCard } from './SixNimmtCard';

type Props = {
  step: SixNimmtResolutionStep;
  playerName: string;
};

export function SixNimmtTakeNotice({ step, playerName }: Props) {
  return (
    <div className="sn-take-notice" role="alertdialog" aria-live="assertive" aria-modal="true">
      <div className="sn-take-notice__panel">
        <p className="sn-take-notice__bang">6!</p>
        <PlayerAvatar playerId={step.playerId} name={playerName} size={64} decorative />
        <p className="sn-take-notice__who">{playerName} ได้ 6!</p>
        <p className="sn-take-notice__detail">
          เก็บแถว {step.targetRow + 1} · {step.takenCards.length} ใบ
        </p>
        <div className="sn-take-notice__meta">
          <SixNimmtCard value={step.card} compact />
          <span className="sn-take-notice__bulls">
            <img src={SIX_NIMMT_BULLHEAD} alt="" aria-hidden />
            +{step.bullheadsGained}
          </span>
        </div>
      </div>
    </div>
  );
}
