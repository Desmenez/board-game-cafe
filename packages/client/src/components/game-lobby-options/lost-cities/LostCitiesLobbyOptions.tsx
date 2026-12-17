import { useEffect, useMemo, useState } from 'react';
import type { LostCitiesLobbyOptions as LcOpts, LostCitiesRoundOption } from 'shared';
import {
  LOST_CITIES_ROUND_OPTIONS,
  LOST_CITIES_THAI_TITLE,
  defaultLostCitiesLobbyOptions,
  parseLostCitiesLobbyOptions,
} from 'shared';
import { Select } from '../../ui';
import type { LobbyOptionsProps } from '../types';

export function LostCitiesLobbyOptions({ isHost, onChange, lobbyOptions }: LobbyOptionsProps) {
  const initial = useMemo(
    () => parseLostCitiesLobbyOptions(lobbyOptions ?? defaultLostCitiesLobbyOptions()),
    [lobbyOptions],
  );
  const [totalRounds, setTotalRounds] = useState<LostCitiesRoundOption>(initial.totalRounds);

  useEffect(() => {
    if (isHost) return;
    setTotalRounds(parseLostCitiesLobbyOptions(lobbyOptions).totalRounds);
  }, [isHost, lobbyOptions]);

  return (
    <div style={{ marginBottom: 0 }}>
      <h3 style={{ marginBottom: 8 }}>
        {isHost
          ? `ตั้งค่า ${LOST_CITIES_THAI_TITLE}`
          : `ตั้งค่า ${LOST_CITIES_THAI_TITLE} (ตั้งโดยหัวห้อง)`}
      </h3>
      {!isHost && (
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 12 }}>
          เฉพาะหัวห้องเท่านั้นที่เปลี่ยนได้
        </p>
      )}
      {isHost ? (
        <Select
          className="w-full"
          label="จำนวนรอบ"
          value={String(totalRounds)}
          onChange={(e) => {
            const next = Number(e.target.value) as LostCitiesRoundOption;
            if (!(LOST_CITIES_ROUND_OPTIONS as readonly number[]).includes(next)) return;
            setTotalRounds(next);
            onChange({ totalRounds: next } satisfies LcOpts);
          }}
        >
          {LOST_CITIES_ROUND_OPTIONS.map((n) => (
            <option key={n} value={String(n)}>
              {n} รอบ
            </option>
          ))}
        </Select>
      ) : (
        <div className="ui-field">
          <span className="ui-label">จำนวนรอบ</span>
          <span>{totalRounds} รอบ</span>
        </div>
      )}
    </div>
  );
}
