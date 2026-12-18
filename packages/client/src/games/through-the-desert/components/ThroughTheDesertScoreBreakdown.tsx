import type { TtdRiderColour, TtdScoreBreakdown } from 'shared';
import { TTD_CAMEL_COLOURS } from 'shared';
import { TTD_CAMEL_HEX, TTD_CAMEL_LABEL_TH, TTD_RIDER_HEX } from '../art';
import { cn } from '../../../utils/cn';

type Props = {
  rows: readonly TtdScoreBreakdown[];
  myId: string;
  riderByPlayer: Record<string, TtdRiderColour>;
};

export function ThroughTheDesertScoreBreakdown({ rows, myId, riderByPlayer }: Props) {
  return (
    <div className="ttd-score-wrap">
      <p className="ttd-score-caption">
        คาราวานใหญ่ = โบนัสต่อสี (ใหญ่สุด 10 / เสมอ 5) — รวมอยู่ในคอลัมน์ «รวม»
      </p>
      <div className="ttd-score-scroll">
        <table className="ttd-score-table">
          <thead>
            <tr>
              <th className="ttd-score-table__player">ผู้เล่น</th>
              <th>น้ำ</th>
              <th>โอเอซิส</th>
              <th>พื้นที่</th>
              {TTD_CAMEL_COLOURS.map((c) => (
                <th
                  key={c}
                  className="ttd-score-table__colour"
                  title={`คาราวานใหญ่ · ${TTD_CAMEL_LABEL_TH[c]}`}
                >
                  <span
                    className="ttd-roster-dot inline-block"
                    style={{ background: TTD_CAMEL_HEX[c] }}
                    aria-hidden
                  />
                  <span className="sr-only">คาราวานใหญ่ {TTD_CAMEL_LABEL_TH[c]}</span>
                </th>
              ))}
              <th>รวม</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const rider = riderByPlayer[row.playerId];
              return (
                <tr
                  key={row.playerId}
                  className={row.playerId === myId ? 'font-semibold' : undefined}
                >
                  <td className="ttd-score-table__player">
                    <span className="ttd-score-table__name">
                      {rider ? (
                        <span
                          className="ttd-roster-dot"
                          style={{ background: TTD_RIDER_HEX[rider] }}
                          aria-hidden
                        />
                      ) : null}
                      <span className="whitespace-nowrap">{row.name}</span>
                    </span>
                  </td>
                  <td>{row.water}</td>
                  <td>{row.oasis}</td>
                  <td>{row.area}</td>
                  {TTD_CAMEL_COLOURS.map((c) => (
                    <td
                      key={c}
                      className={cn(row.caravanBonuses[c] > 0 && 'text-[var(--text-primary)]')}
                      title={`${TTD_CAMEL_LABEL_TH[c]}: ขนาด ${row.caravanSizes[c]} · โบนัส ${row.caravanBonuses[c]}`}
                    >
                      {row.caravanBonuses[c] || '—'}
                    </td>
                  ))}
                  <td>{row.total}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
