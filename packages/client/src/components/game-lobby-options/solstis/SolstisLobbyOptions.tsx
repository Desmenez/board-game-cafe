import { useEffect, useState } from 'react';
import type { SolstisLobbyOptions as SolstisOpts } from 'shared';
import { defaultSolstisLobbyOptions, parseSolstisLobbyOptions } from 'shared';
import { Checkbox } from '../../ui';
import type { LobbyOptionsProps } from '../types';

export function SolstisLobbyOptions({ isHost, onChange, lobbyOptions }: LobbyOptionsProps) {
  const initial = parseSolstisLobbyOptions(lobbyOptions ?? defaultSolstisLobbyOptions());
  const [includeEvilSpirit, setIncludeEvilSpirit] = useState(initial.includeEvilSpirit);

  useEffect(() => {
    if (isHost) return;
    const next = parseSolstisLobbyOptions(lobbyOptions);
    setIncludeEvilSpirit(next.includeEvilSpirit);
  }, [isHost, lobbyOptions]);

  const emit = (patch: Partial<SolstisOpts>) => {
    const next: SolstisOpts = {
      includeEvilSpirit,
      ...patch,
    };
    onChange(next);
  };

  return (
    <div style={{ marginBottom: 0 }}>
      <h3 style={{ marginBottom: 8 }}>
        {isHost ? 'ตั้งค่า Solstis' : 'ตั้งค่า Solstis (ตั้งโดยหัวห้อง)'}
      </h3>
      {!isHost && (
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 12 }}>
          เฉพาะหัวห้องเท่านั้นที่เปลี่ยนได้
        </p>
      )}
      <Checkbox
        checked={includeEvilSpirit}
        disabled={!isHost}
        onChange={(e) => {
          if (!isHost) return;
          const next = e.target.checked;
          setIncludeEvilSpirit(next);
          emit({ includeEvilSpirit: next });
        }}
        label="รวมวิญญาณชั่วร้าย"
        description="กติกาแนะนำให้เอาออกในเกมแรกๆ — ค่าเริ่มต้นคือไม่รวม"
      />
    </div>
  );
}
