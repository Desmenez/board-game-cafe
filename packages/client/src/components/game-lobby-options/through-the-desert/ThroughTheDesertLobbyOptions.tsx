import { useEffect, useMemo, useState } from 'react';
import type { TtdBoardSide, TtdLobbyOptions } from 'shared';
import { defaultTtdLobbyOptions, parseTtdLobbyOptions } from 'shared';
import { Select } from '../../ui';
import type { LobbyOptionsProps } from '../types';

export function ThroughTheDesertLobbyOptions({
  isHost,
  onChange,
  lobbyOptions,
}: LobbyOptionsProps) {
  const initial = useMemo(
    () => parseTtdLobbyOptions(lobbyOptions ?? defaultTtdLobbyOptions()),
    [lobbyOptions],
  );
  const [boardSide, setBoardSide] = useState<TtdBoardSide>(initial.boardSide);

  useEffect(() => {
    if (isHost) return;
    setBoardSide(parseTtdLobbyOptions(lobbyOptions).boardSide);
  }, [isHost, lobbyOptions]);

  return (
    <div style={{ marginBottom: 0 }}>
      <h3 style={{ marginBottom: 8 }}>
        {isHost ? 'ตั้งค่า Through the Desert' : 'ตั้งค่า Through the Desert (ตั้งโดยหัวห้อง)'}
      </h3>
      {!isHost && (
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 12 }}>
          เฉพาะหัวห้องเท่านั้นที่เปลี่ยนได้
        </p>
      )}
      {isHost ? (
        <Select
          className="w-full"
          label="ด้านบอร์ด"
          value={boardSide}
          onChange={(e) => {
            const next = e.target.value === 'night' ? 'night' : 'day';
            setBoardSide(next);
            onChange({ boardSide: next } satisfies TtdLobbyOptions);
          }}
        >
          <option value="day">ภูเขา (ด้านหลัก / day)</option>
          <option value="night">กลางคืน (ด้านกลับ / night)</option>
        </Select>
      ) : (
        <div className="ui-field">
          <span className="ui-label">ด้านบอร์ด</span>
          <span>{boardSide === 'night' ? 'กลางคืน (night)' : 'ภูเขา (day)'}</span>
        </div>
      )}
      <p
        style={{
          color: 'var(--text-secondary)',
          fontSize: '0.8rem',
          marginTop: 10,
          marginBottom: 0,
        }}
      >
        แผนที่เล็ก 2–3 คนยังไม่มีในข้อมูลบอร์ดพิมพ์ — ใช้บอร์ดเต็มทุกจำนวนผู้เล่น
      </p>
    </div>
  );
}
