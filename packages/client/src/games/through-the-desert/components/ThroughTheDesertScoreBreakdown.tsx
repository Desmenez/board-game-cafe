import type { TtdScoreBreakdown } from 'shared';
import { TTD_CAMEL_COLOURS } from 'shared';
import { TTD_CAMEL_HEX, TTD_CAMEL_LABEL_TH } from '../art';
import { cn } from '../../../utils/cn';

type Props = {
  rows: readonly TtdScoreBreakdown[];
  myId: string;
};

export function ThroughTheDesertScoreBreakdown({ rows, myId }: Props) {
  return (
    <div className="overflow-x-auto">
      <table className="ttd-score-table">
        <thead>
          <tr>
            <th>ผู้เล่น</th>
            <th>น้ำ</th>
            <th>โอเอซิส</th>
            <th>พื้นที่</th>
            <th>คาราวานใหญ่</th>
            {TTD_CAMEL_COLOURS.map((c) => (
              <th key={c} title={TTD_CAMEL_LABEL_TH[c]}>
                <span
                  className="ttd-roster-dot inline-block"
                  style={{ background: TTD_CAMEL_HEX[c] }}
                  aria-hidden
                />
              </th>
            ))}
            <th>รวม</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.playerId} className={row.playerId === myId ? 'font-semibold' : undefined}>
              <td>{row.name}</td>
              <td>{row.water}</td>
              <td>{row.oasis}</td>
              <td>{row.area}</td>
              <td>{row.largestCaravan}</td>
              {TTD_CAMEL_COLOURS.map((c) => (
                <td
                  key={c}
                  className={cn(row.caravanBonuses[c] > 0 && 'text-[var(--text-primary)]')}
                  title={`ขนาด ${row.caravanSizes[c]} · โบนัส ${row.caravanBonuses[c]}`}
                >
                  {row.caravanBonuses[c] || '—'}
                </td>
              ))}
              <td>{row.total}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
