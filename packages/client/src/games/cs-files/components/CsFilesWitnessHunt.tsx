import { Target } from 'lucide-react';
import { CS_FILES_ROLE_LABEL_TH, type CsFilesPlayerView } from 'shared';
import { PlayerChoiceGrid, type PlayerChoice } from '../../../components/player-choice';

type Props = {
  gameState: CsFilesPlayerView;
  myId: string;
  /** The murderer's current choice; everyone watches it move. */
  targetId: string | null;
  onPick: (targetId: string) => void;
};

/** Who the murderer may point at. The forensic scientist and the accomplice cannot be the witness. */
function csFilesWitnessCandidates(gs: CsFilesPlayerView, myId: string): PlayerChoice[] {
  const iAmMurderer = gs.myRole === 'murderer';
  const murdererId = gs.murdererId ?? (iAmMurderer ? myId : null);
  const showAccomplice = iAmMurderer || gs.myRole === 'forensic' || gs.myRole === 'accomplice';

  return gs.players
    .filter((player) => player.id !== murdererId)
    .map((player) => {
      const isForensic = player.id === gs.forensicId;
      const isAccomplice = gs.accompliceId != null && player.id === gs.accompliceId;
      return {
        ...player,
        disabled: iAmMurderer && (isForensic || isAccomplice),
        badge: isForensic ? (
          <span className="csf-tag" data-tone="neutral">
            {CS_FILES_ROLE_LABEL_TH.forensic}
          </span>
        ) : showAccomplice && isAccomplice ? (
          <span className="csf-tag" data-tone="evil">
            {CS_FILES_ROLE_LABEL_TH.accomplice}
          </span>
        ) : null,
      };
    });
}

/** The case is solved; the murderer gets one guess at who the witness is. */
export function CsFilesWitnessHunt({ gameState: gs, myId, targetId, onPick }: Props) {
  const iAmMurderer = gs.myRole === 'murderer';
  const candidates = csFilesWitnessCandidates(gs, myId);

  return (
    <section className="csf-hunt" aria-label="ชี้ตัวพยาน">
      <header className="csf-hunt__head">
        <Target size={22} aria-hidden />
        <div>
          <h2 className="csf-hunt__title">{iAmMurderer ? 'ชี้ตัวพยาน' : 'ฆาตกรกำลังชี้ตัวพยาน'}</h2>
          <p className="csf-hunt__text">
            {iAmMurderer
              ? 'คดีถูกไขแล้ว — ถ้าชี้พยานถูก ฝ่ายร้ายพลิกกลับมาชนะ'
              : 'คดีถูกไขแล้ว — ถ้าฆาตกรชี้พยานถูก ฝ่ายร้ายพลิกกลับมาชนะ'}
          </p>
        </div>
      </header>
      <PlayerChoiceGrid
        ariaLabel={iAmMurderer ? 'เลือกพยาน' : 'เป้าหมายที่ฆาตกรกำลังเลือก'}
        players={candidates}
        selectedIds={targetId ? [targetId] : []}
        onToggle={iAmMurderer ? onPick : () => {}}
        disabled={!iAmMurderer}
      />
    </section>
  );
}
