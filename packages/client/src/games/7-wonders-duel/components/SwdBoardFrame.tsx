import type { SwdPlayerView } from 'shared';
import type { SevenWondersDuelBoardLayout } from '../boardLayout';
import { AgeStructureBoard } from './AgeStructureBoard';
import { MilitaryTrack } from './MilitaryTrack';
import { SwdTopBar } from './SwdTopBar';

type Props = {
  view: SwdPlayerView;
  layout?: SevenWondersDuelBoardLayout;
  selectedSlot?: number | null;
  onSelectSlot?: (slotIndex: number) => void;
  showLabels?: boolean;
  /** Lab: outline progress wells on the printed board. */
  showBoardGuides?: boolean;
  /**
   * `play` — slim top bar + pyramid (default for live games).
   * `lab` — printed military board art for overlay calibration.
   */
  mode?: 'play' | 'lab';
};

/**
 * Board chrome: military/progress + age pyramid.
 * Live play uses a compact top bar; the layout lab keeps the printed board strip.
 */
export function SwdBoardFrame({
  view,
  layout,
  selectedSlot,
  onSelectSlot,
  showLabels,
  showBoardGuides,
  mode = 'play',
}: Props) {
  if (mode === 'lab') {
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

  return (
    <div className="flex flex-col gap-2">
      <SwdTopBar view={view} />
      <section className="overflow-visible rounded-xl border border-white/10 bg-[radial-gradient(ellipse_at_center,#1e293b_0%,#0f172a_75%)] px-1.5 py-2 sm:px-2">
        <div className="mb-1.5 flex items-center justify-between gap-2 px-1">
          <p className="text-xs font-medium text-white/80">
            {view.phase === 'wonder_draft' ? 'Wonder draft' : `ยุค ${view.age}`}
          </p>
          {view.lastEvent ? (
            <p className="truncate text-[0.65rem] text-white/50">{view.lastEvent}</p>
          ) : null}
        </div>
        <AgeStructureBoard
          view={view}
          layout={layout}
          selectedSlot={selectedSlot}
          onSelectSlot={onSelectSlot}
          showLabels={showLabels}
          hideAgeLabel
          maxPyramidHeight={360}
        />
      </section>
    </div>
  );
}
