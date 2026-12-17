import { useMemo, useState } from 'react';
import type { SwdPlayerView } from 'shared';
import { cn } from '../../../utils/cn';
import { SWD_BOARD_MAX_WIDTH, swdArtUrl, swdRequestWidth } from '../art';
import {
  DEFAULT_SWD_LAYOUT,
  SWD_LOOT_POSITIONS,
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
  );
}

/**
 * Printed military + progress strip (Cloudinary a_-90 board), with CSS stub fallback.
 * P0 mirrors the art so each seat sees their capital on their side.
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

  const takenLootPositions = useMemo(() => {
    const set = new Set(view.militaryLoot.map((l) => l.pos));
    return SWD_LOOT_POSITIONS.filter((pos) => !set.has(pos));
  }, [view.militaryLoot]);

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
        className={cn(
          'pointer-events-none absolute inset-0 h-full w-full object-contain',
          mirror && 'scale-x-[-1]',
        )}
        draggable={false}
        onError={() => setArtFailed(true)}
      />

      {/* Taken loot: dim the printed coin so the empty slot reads clearly. */}
      {takenLootPositions.map((pos) => {
        const slot = layout.lootSlots[pos as SwdLootPos];
        if (!slot) return null;
        return (
          <div
            key={`loot-taken-${pos}`}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-950/70 ring-1 ring-white/20"
            style={{
              left: `${swdArtLeftForViewer(slot.left, mirror)}%`,
              top: `${slot.top}%`,
              width: `${layout.lootCoverSize}%`,
              aspectRatio: '1',
            }}
            title="Loot taken"
          />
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
