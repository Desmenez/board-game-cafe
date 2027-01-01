import type { HuesAndCuesPlayerView } from 'shared';
import { huesAndCuesCellLabel } from 'shared';
import { clue2Placehold } from '../lib/phaseCopy';

/**
 * The round's two clues, and the target colour for whoever may see it:
 * the cue giver while playing, everyone at the reveal.
 */
export function HuesClues({ gs }: { gs: HuesAndCuesPlayerView }) {
  const showTarget = gs.target != null && gs.targetHex != null;
  const code = gs.target ? huesAndCuesCellLabel(gs.target.col, gs.target.row) : '';
  const hidden = gs.subPhase !== 'reveal' && gs.phase === 'playing';

  return (
    <div className="hac-clues" data-target={showTarget}>
      {showTarget ? (
        <div
          className="hac-clue hac-clue--target"
          role="group"
          aria-label={`สีเป้าหมาย ช่อง ${code} ${gs.targetHex}`}
        >
          <span
            className="hac-clue__swatch"
            style={{ backgroundColor: gs.targetHex ?? undefined }}
            aria-hidden
          />
          <span className="hac-clue__body">
            <span className="hac-clue__label">
              {hidden ? 'เป้าหมาย · ซ่อนจากผู้ทาย' : 'สีเป้าหมายของรอบนี้'}
            </span>
            <span className="hac-clue__text" lang="en">
              {code}
            </span>
          </span>
        </div>
      ) : null}
      <div className="hac-clue" data-empty={gs.clue1 == null}>
        <span className="hac-clue__body">
          <span className="hac-clue__label">คำใบ้ที่ 1 · หนึ่งคำ</span>
          <span className="hac-clue__text" lang="th">
            {gs.clue1 ?? '—'}
          </span>
        </span>
      </div>
      <div className="hac-clue" data-empty={!gs.clue2 || gs.clue2 === '-'}>
        <span className="hac-clue__body">
          <span className="hac-clue__label">คำใบ้ที่ 2 · หนึ่ง–สองคำ</span>
          <span className="hac-clue__text" lang="th">
            {gs.clue1 == null ? '—' : clue2Placehold(gs)}
          </span>
        </span>
      </div>
    </div>
  );
}
