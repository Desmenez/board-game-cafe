import { useEffect, useMemo, useState } from 'react';
import { parseNmbr9LobbyOptions, type Nmbr9LobbyOptions as LobbyOpts } from 'shared';
import type { LobbyOptionsProps } from '../types';

export function Nmbr9LobbyOptions({ isHost, onChange, lobbyOptions }: LobbyOptionsProps) {
  const initial = useMemo(() => parseNmbr9LobbyOptions(lobbyOptions), [lobbyOptions]);
  const [timerEnabled, setTimerEnabled] = useState(initial.timerEnabled);

  useEffect(() => {
    if (isHost) return;
    setTimerEnabled(parseNmbr9LobbyOptions(lobbyOptions).timerEnabled);
  }, [isHost, lobbyOptions]);

  const emit = (next: LobbyOpts) => {
    if (isHost) onChange(next);
  };

  return (
    <div style={{ marginBottom: 0 }}>
      <h3 style={{ marginBottom: 8 }}>
        {isHost ? 'ตั้งค่า NMBR 9' : 'ตั้งค่า NMBR 9 (ตั้งโดยหัวห้อง)'}
      </h3>
      {!isHost ? (
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 12 }}>
          เฉพาะหัวห้องเท่านั้นที่เปลี่ยนได้
        </p>
      ) : null}

      <label
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 8,
          fontSize: '0.9rem',
          lineHeight: 1.35,
        }}
      >
        <input
          type="checkbox"
          disabled={!isHost}
          checked={timerEnabled}
          onChange={(e) => {
            const v = e.target.checked;
            setTimerEnabled(v);
            emit({ timerEnabled: v });
          }}
          style={{ marginTop: 3 }}
        />
        <span>
          จับเวลา 60 วินาทีเมื่อเหลือผู้เล่นคนสุดท้ายที่ยังไม่วาง
          <span style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
            หมดเวลาแล้วระบบวางชั้น 0 ให้อัตโนมัติในตำแหน่งที่ถูกกติกา
          </span>
        </span>
      </label>
    </div>
  );
}
