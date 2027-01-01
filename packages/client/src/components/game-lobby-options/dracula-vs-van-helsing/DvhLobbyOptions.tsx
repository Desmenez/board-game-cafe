import { useEffect, useMemo, useState } from 'react';
import type { DvhLobbyOptions } from 'shared';
import { parseDvhLobbyOptions } from 'shared';
import { Select } from '../../ui';
import type { LobbyOptionsProps } from '../types';

function emitOptions(onChange: LobbyOptionsProps['onChange'], next: DvhLobbyOptions): void {
  onChange(next);
}

export function DvhLobbyOptions({
  isHost,
  onChange,
  lobbyOptions,
  players = [],
}: LobbyOptionsProps) {
  const initial = useMemo(() => parseDvhLobbyOptions(lobbyOptions), [lobbyOptions]);
  const [draculaMode, setDraculaMode] = useState<'random' | 'manual'>(initial.draculaMode);
  const [draculaPlayerId, setDraculaPlayerId] = useState(initial.draculaPlayerId ?? '');

  useEffect(() => {
    if (isHost) return;
    const next = parseDvhLobbyOptions(lobbyOptions);
    setDraculaMode(next.draculaMode);
    setDraculaPlayerId(next.draculaPlayerId ?? '');
  }, [isHost, lobbyOptions]);

  const build = (overrides: Partial<DvhLobbyOptions> = {}): DvhLobbyOptions => {
    const mode = overrides.draculaMode ?? draculaMode;
    const playerId =
      overrides.draculaPlayerId !== undefined ? overrides.draculaPlayerId : draculaPlayerId;
    return {
      draculaMode: mode,
      draculaPlayerId: mode === 'manual' ? playerId || undefined : undefined,
    };
  };

  return (
    <div style={{ marginBottom: 0 }}>
      <h3 style={{ marginBottom: 8 }}>
        {isHost ? 'ตั้งค่า Dracula vs Van Helsing' : 'ตั้งค่า (ตั้งโดยหัวห้อง)'}
      </h3>
      {!isHost && (
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 12 }}>
          เฉพาะหัวห้องเท่านั้นที่เปลี่ยนได้
        </p>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <label>
          <span style={{ display: 'block', marginBottom: 6, fontSize: '0.9rem' }}>แดรกคูลา</span>
          <Select
            disabled={!isHost}
            value={draculaMode}
            onChange={(e) => {
              const v = e.target.value === 'manual' ? 'manual' : 'random';
              setDraculaMode(v);
              if (v === 'random') setDraculaPlayerId('');
              if (isHost)
                emitOptions(onChange, build({ draculaMode: v, draculaPlayerId: undefined }));
            }}
          >
            <option value="random">สุ่มเมื่อเริ่มเกม</option>
            <option value="manual">เลือกผู้เล่น (ต้องมี 2 คนในห้อง)</option>
          </Select>
        </label>

        {draculaMode === 'manual' && (
          <label>
            <span style={{ display: 'block', marginBottom: 6, fontSize: '0.9rem' }}>
              ผู้เล่นแดรกคูลา
            </span>
            <Select
              disabled={!isHost || players.length === 0}
              value={draculaPlayerId}
              onChange={(e) => {
                const id = e.target.value;
                setDraculaPlayerId(id);
                if (isHost) {
                  emitOptions(onChange, build({ draculaPlayerId: id || undefined }));
                }
              }}
            >
              <option value="">— เลือกผู้เล่น —</option>
              {players.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </label>
        )}
      </div>
    </div>
  );
}
