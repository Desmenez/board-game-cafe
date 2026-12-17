import type { SwdPlayerView } from 'shared';
import {
  DEFAULT_SWD_LAYOUT,
  swdConflictLeft,
  type SevenWondersDuelBoardLayout,
} from '../boardLayout';

type Props = {
  view: SwdPlayerView;
  layout?: SevenWondersDuelBoardLayout;
};

export function MilitaryTrack({ view, layout = DEFAULT_SWD_LAYOUT }: Props) {
  const left = swdConflictLeft(layout, view.conflictFromMySide);
  const track = layout.militaryTrack;
  const myIndex = view.players.findIndex((p) => p.id === view.myPlayerId);
  // Same polarity flip as conflictFromMySide (P0 sees the board mirrored).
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
