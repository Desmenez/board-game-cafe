import type { TtrFinalScoreRow, TtrMapDefinition, TtrStationAssignment } from 'shared';
import { ttrCityName } from 'shared';
import { Standings } from '../../../components/game-kit';

type Props = {
  titleId: string;
  map: TtrMapDefinition;
  iWon: boolean;
  reason: string;
  rows: TtrFinalScoreRow[];
  winners: ReadonlySet<string>;
  myId: string;
};

function assignmentLabel(map: TtrMapDefinition, assignment: TtrStationAssignment): string {
  const city = ttrCityName(map, assignment.cityId);
  if (!assignment.routeId) return `${city} (ไม่ได้ใช้)`;
  const route = map.routes.find((r) => r.id === assignment.routeId);
  if (!route) return `${city} (ยืมเส้นทาง)`;
  return `${city} → ยืม ${ttrCityName(map, route.a)} – ${ttrCityName(map, route.b)}`;
}

const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);

export function TtrGameOverBody({ titleId, map, iWon, reason, rows, winners, myId }: Props) {
  const showStations = rows.some(
    (row) => row.stationBonus > 0 || row.stationsUsed > 0 || row.stationAssignments.length > 0,
  );
  const showMandala = Boolean(map.rules.mandalaBonus);
  const showBulletTrain = (map.rules.bulletTrainMiniatures ?? 0) > 0;
  const longestLabel = map.id === 'india' ? 'Express' : 'Longest';
  const assignmentRows = showStations
    ? rows.filter((row) => row.stationAssignments.length > 0)
    : [];
  const sorted = [...rows].sort(
    (a, b) =>
      Number(winners.has(b.playerId)) - Number(winners.has(a.playerId)) || b.total - a.total,
  );

  return (
    <div className="ttr-end">
      <h2 id={titleId} className="ttr-end__title">
        {iWon ? 'คุณชนะ!' : 'เกมจบ'}
      </h2>
      <p className="ttr-end__reason">{reason}</p>
      {sorted.length > 0 ? (
        <Standings
          ariaLabel="คะแนนสุดท้าย"
          rows={sorted.map((row, i) => ({
            id: row.playerId,
            playerId: row.playerId,
            name: row.playerName,
            rank: winners.has(row.playerId) ? 1 : i + 1,
            isMe: row.playerId === myId,
            value: row.total,
            detail: (
              <span className="ttr-end__detail">
                <span>เส้นทาง {signed(row.routePoints)}</span>
                <span>
                  ตั๋วสำเร็จ {signed(row.completedTicketPoints)} ({row.completedTicketCount} ใบ)
                </span>
                {row.failedTicketPenalty !== 0 ? (
                  <span>ตั๋วไม่สำเร็จ {signed(row.failedTicketPenalty)}</span>
                ) : null}
                {row.longestPathBonus > 0 ? (
                  <span>
                    {longestLabel} {signed(row.longestPathBonus)}
                  </span>
                ) : null}
                {showMandala ? (
                  <span>
                    Mandala {signed(row.mandalaBonus)} ({row.mandalaTicketCount} ใบ)
                  </span>
                ) : null}
                {showBulletTrain ? (
                  <span>
                    Bullet Train {signed(row.bulletTrainBonus)} ({row.bulletTrainProgression})
                  </span>
                ) : null}
                {showStations ? (
                  <span>
                    สถานี {signed(row.stationBonus)} (ใช้ {row.stationsUsed} หลัง)
                  </span>
                ) : null}
              </span>
            ),
          }))}
        />
      ) : null}

      {assignmentRows.length > 0 ? (
        <div className="ttr-end__stations">
          <h3>สถานีที่วางไว้</h3>
          <ul>
            {assignmentRows.map((row) => (
              <li key={`stations-${row.playerId}`}>
                <strong>{row.playerName}</strong>{' '}
                {row.stationAssignments.map((a) => assignmentLabel(map, a)).join(' · ')}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
