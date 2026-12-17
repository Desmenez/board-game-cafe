import type { LostCitiesRoundScore } from 'shared';
import { Dialog } from '../../../components/ui';
import { Button } from '../../../components/ui';
import { LostCitiesScoreBreakdown } from './LostCitiesScoreBreakdown';

type Props = {
  open: boolean;
  score: LostCitiesRoundScore;
  colours: readonly string[];
  myId: string;
  alreadyAcked: boolean;
  waitingNames: string[];
  onAck: () => void;
};

export function LostCitiesRoundEndModal({
  open,
  score,
  colours,
  myId,
  alreadyAcked,
  waitingNames,
  onAck,
}: Props) {
  return (
    <Dialog
      open={open}
      onOpenChange={() => {}}
      dismissible={false}
      aria-labelledby="lc-round-end-title"
      overlayClassName="room-night-dialog-overlay"
      contentClassName="room-night-dialog max-w-lg rounded-card border border-rule bg-paper-2 p-4 text-ink"
    >
      <h2 id="lc-round-end-title" className="mb-3 text-center text-lg font-semibold">
        จบรอบ {score.roundNumber}
      </h2>
      <LostCitiesScoreBreakdown score={score} myId={myId} colours={colours} />
      <div className="mt-4 flex flex-col items-center gap-2">
        {alreadyAcked ? (
          <p className="m-0 text-sm text-[var(--text-muted)]">
            รอ {waitingNames.length > 0 ? waitingNames.join(', ') : 'คู่แข่ง'}…
          </p>
        ) : (
          <Button type="button" onClick={onAck}>
            รอบถัดไป
          </Button>
        )}
      </div>
    </Dialog>
  );
}
