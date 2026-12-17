import { useState } from 'react';
import type { SwdPlayerView } from 'shared';
import { SWD_BOARD_MAX_WIDTH, swdArtUrl, swdRequestWidth } from '../art';
import {
  DEFAULT_SWD_LAYOUT,
  swdArtLeftForViewer,
  swdConflictLeft,
  swdConflictSlotPos,
  type SevenWondersDuelBoardLayout,
  type SwdLootPos,
} from '../boardLayout';
import { SwdProgressFace } from './SwdProgressFace';
import { SwdProgressTooltip } from './SwdProgressTooltip';

type Props = {
  view: SwdPlayerView;
  layout?: SevenWondersDuelBoardLayout;
  /** Lab: outline wells / slots. */
  showGuides?: boolean;
};

function BoardProgressRow({ view }: { view: SwdPlayerView }) {
  if (view.boardProgress.length === 0) return null;
  return (
    <div className="mt-2 flex flex-wrap justify-center gap-2 px-1">
      {view.boardProgress.map((t) => (
        <div key={t.id} className="flex flex-col items-center gap-0.5">
          <SwdProgressTooltip token={t}>
            <SwdProgressFace token={t} size="md" />
          </SwdProgressTooltip>
          <span className="max-w-[4.5rem] truncate text-center text-[0.55rem] text-white/70">
            {t.name}
          </span>
        </div>
      ))}
    </div>
  );
}

function CssMilitaryTrack({
  view,
  layout,
}: {
  view: SwdPlayerView;
  layout: SevenWondersDuelBoardLayout;
}) {
  const left = swdConflictLeft(layout, view.conflictFromMySide);
  const track = layout.militaryTrack;
  const myIndex = view.players.findIndex((p) => p.id === view.myPlayerId);
  const lootFromMySide = (pos: number) => (myIndex === 0 ? -pos : pos);

  return (
    <div>
      <div className="relative h-10 w-full">
        <div
          className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full bg-gradient-to-r from-sky-700 via-stone-400 to-rose-700"
          style={{
            left: `${track.origin.left - track.length / 2}%`,
            width: `${track.length}%`,
          }}
        />
        {[-6, -3, 0, 3, 6].map((pos) => {
          const markLeft = swdConflictLeft(layout, pos);
          return (
            <div
              key={pos}
              className="absolute top-1/2 h-3 w-0.5 -translate-x-1/2 -translate-y-1/2 bg-white/50"
              style={{ left: `${markLeft}%` }}
            />
          );
        })}
        {view.militaryLoot.map((loot) => (
          <div
            key={`loot-${loot.pos}`}
            className="absolute top-0 flex -translate-x-1/2 flex-col items-center text-[0.6rem] text-amber-200"
            style={{
              left: `${swdConflictLeft(layout, lootFromMySide(loot.pos))}%`,
              width: `${layout.lootTokenSize}%`,
            }}
          >
            <span className="rounded bg-amber-900/80 px-1">−{loot.coins}</span>
          </div>
        ))}
        <div
          className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-rose-600 shadow"
          style={{
            left: `${left}%`,
            width: `${track.tokenSize}%`,
            aspectRatio: '1',
          }}
          title={`Conflict ${view.conflictFromMySide}`}
        />
      </div>
      <BoardProgressRow view={view} />
    </div>
  );
}

/**
 * Printed military + progress strip (Cloudinary a_-90 board), with CSS stub fallback.
 * Board art stays upright (readable VP numbers); only overlays flip for P0 via
 * `swdArtLeftForViewer`.
 */
export function MilitaryTrack({
  view,
  layout = DEFAULT_SWD_LAYOUT,
  showGuides = false,
}: Props) {
  const boardUrl = swdArtUrl('board', {
    width: swdRequestWidth(720, SWD_BOARD_MAX_WIDTH),
  });
  const [artFailed, setArtFailed] = useState(false);
  const useArt = Boolean(boardUrl) && !artFailed;

  const myIndex = view.players.findIndex((p) => p.id === view.myPlayerId);
  const mirror = myIndex === 0;

  if (!useArt) {
    return <CssMilitaryTrack view={view} layout={layout} />;
  }

  const pawn = swdConflictSlotPos(layout, view.conflictPawn);
  const wells = layout.progressWells;

  return (
    <div
      className="relative mx-auto w-full max-w-4xl"
      style={{ aspectRatio: `${layout.boardArtAspect}` }}
    >
      <img
        src={boardUrl}
        alt="7 Wonders Duel military track"
        className="pointer-events-none absolute inset-0 h-full w-full object-contain"
        draggable={false}
        onError={() => setArtFailed(true)}
      />

      {/* Coin loot badges (−2 / −5) for tokens still on the board — not the printed VP. */}
      {view.militaryLoot.map((loot) => {
        const slot = layout.lootSlots[loot.pos as SwdLootPos];
        if (!slot) return null;
        return (
          <div
            key={`loot-${loot.pos}`}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded border border-amber-300/40 bg-amber-950/90 px-0.5 py-px text-center text-[0.55rem] font-semibold leading-none text-amber-100 shadow-sm"
            style={{
              left: `${swdArtLeftForViewer(slot.left, mirror)}%`,
              top: `${slot.top}%`,
              minWidth: `${layout.lootCoverSize}%`,
            }}
            title={`Loot −${loot.coins}`}
          >
            −{loot.coins}
          </div>
        );
      })}

      {/* Conflict pawn */}
      <div
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-rose-600 shadow-md"
        style={{
          left: `${swdArtLeftForViewer(pawn.left, mirror)}%`,
          top: `${pawn.top}%`,
          width: `${layout.conflictTokenSize}%`,
          aspectRatio: '1',
        }}
        title={`Conflict ${view.conflictFromMySide}`}
      />

      {/* Board progress tokens in printed wells */}
      {view.boardProgress.map((token, index) => {
        const well = wells[index];
        if (!well) return null;
        return (
          <div
            key={token.id}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{
              left: `${swdArtLeftForViewer(well.left, mirror)}%`,
              top: `${well.top}%`,
              width: `${layout.progressTokenSize}%`,
              aspectRatio: '1',
            }}
          >
            <SwdProgressTooltip token={token} className="!flex h-full w-full min-h-0 min-w-0">
              <SwdProgressFace
                token={token}
                size="md"
                className="!h-full !w-full !min-h-0 !min-w-0 !max-h-full !max-w-full"
              />
            </SwdProgressTooltip>
          </div>
        );
      })}

      {showGuides
        ? wells.map((well, index) => (
            <div
              key={`guide-well-${index}`}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-300/70"
              style={{
                left: `${swdArtLeftForViewer(well.left, mirror)}%`,
                top: `${well.top}%`,
                width: `${layout.progressTokenSize}%`,
                aspectRatio: '1',
              }}
            />
          ))
        : null}
    </div>
  );
}
