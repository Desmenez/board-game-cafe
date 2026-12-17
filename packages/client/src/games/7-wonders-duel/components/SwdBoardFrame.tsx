import type { SwdPlayerView } from 'shared';
import type { SevenWondersDuelBoardLayout } from '../boardLayout';
import { AgeStructureBoard } from './AgeStructureBoard';
import { MilitaryTrack } from './MilitaryTrack';

type Props = {
  view: SwdPlayerView;
  layout?: SevenWondersDuelBoardLayout;
  selectedSlot?: number | null;
  onSelectSlot?: (slotIndex: number) => void;
  showLabels?: boolean;
  /** Lab: outline progress wells on the printed board. */
  showBoardGuides?: boolean;
};

/**
 * Single desktop-viewport board chrome: military/progress strip + pyramid,
 * with tight vertical padding so cards stay large.
 */
export function SwdBoardFrame({
  view,
  layout,
  selectedSlot,
  onSelectSlot,
  showLabels,
  showBoardGuides,
}: Props) {
  return (
    <section className="overflow-hidden rounded-xl border border-white/10 bg-[radial-gradient(ellipse_at_center,#1e293b_0%,#0f172a_75%)] px-2 pb-2 pt-3 sm:px-3">
      <div className="mb-2 flex items-center justify-between gap-2 px-1">
        <p className="text-xs font-medium text-white/80">
          {view.phase === 'wonder_draft' ? 'Wonder draft' : `ยุค ${view.age}`}
        </p>
        {view.lastEvent ? (
          <p className="truncate text-[0.65rem] text-white/50">{view.lastEvent}</p>
        ) : null}
      </div>

      <div className="mb-2 px-1">
        <MilitaryTrack view={view} layout={layout} showGuides={showBoardGuides} />
      </div>

      <AgeStructureBoard
        view={view}
        layout={layout}
        selectedSlot={selectedSlot}
        onSelectSlot={onSelectSlot}
        showLabels={showLabels}
        hideAgeLabel
        maxPyramidHeight={480}
      />
    </section>
  );
}
