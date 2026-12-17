import type { SwdPlayerView } from 'shared';

const TITLE_ID = 'swd-game-over-title';

export function SwdGameOverBody({ view }: { view: SwdPlayerView }) {
  const scores = view.result?.scores;
  return (
    <div className="space-y-3 text-center">
      <h2 id={TITLE_ID} className="text-xl font-semibold">
        {view.result?.reason ?? 'เกมจบแล้ว'}
      </h2>
      {scores ? (
        <div className="overflow-x-auto">
          <table className="mx-auto w-full max-w-md text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs text-ink-2">
                <th className="py-1 pr-2">ผู้เล่น</th>
                <th className="px-1">น้ำเงิน</th>
                <th className="px-1">เขียว</th>
                <th className="px-1">เหลือง</th>
                <th className="px-1">ม่วง</th>
                <th className="px-1">Wonder</th>
                <th className="px-1">Progress</th>
                <th className="px-1">ทหาร</th>
                <th className="px-1">เหรียญ</th>
                <th className="px-1 font-semibold">รวม</th>
              </tr>
            </thead>
            <tbody>
              {scores.map((row) => (
                <tr key={row.playerId} className="border-b border-white/5">
                  <td className="py-1 pr-2 font-medium">{row.playerName}</td>
                  <td className="px-1">{row.blue}</td>
                  <td className="px-1">{row.green}</td>
                  <td className="px-1">{row.yellow}</td>
                  <td className="px-1">{row.purple}</td>
                  <td className="px-1">{row.wonders}</td>
                  <td className="px-1">{row.progress}</td>
                  <td className="px-1">{row.military}</td>
                  <td className="px-1">{row.coins}</td>
                  <td className="px-1 font-semibold">{row.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

export const SWD_GAME_OVER_TITLE_ID = TITLE_ID;
