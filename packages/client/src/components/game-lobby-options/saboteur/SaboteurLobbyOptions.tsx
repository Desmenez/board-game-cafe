import { useEffect, useMemo, useState } from 'react';
import type { SaboteurEdition, SaboteurLobbyOptions as SabOpts } from 'shared';
import {
  SABOTEUR_TITLE,
  defaultSaboteurLobbyOptions,
  parseSaboteurLobbyOptions,
  saboteurPlayerRange,
} from 'shared';
import { Select } from '../../ui';
import type { LobbyOptionsProps } from '../types';

export function SaboteurLobbyOptions({
  isHost,
  onChange,
  lobbyOptions,
  playerCount,
}: LobbyOptionsProps) {
  const initial = useMemo(
    () => parseSaboteurLobbyOptions(lobbyOptions ?? defaultSaboteurLobbyOptions()),
    [lobbyOptions],
  );
  const [edition, setEdition] = useState<SaboteurEdition>(initial.edition);

  useEffect(() => {
    if (isHost) return;
    setEdition(parseSaboteurLobbyOptions(lobbyOptions).edition);
  }, [isHost, lobbyOptions]);

  const range = saboteurPlayerRange(edition);
  const countOk = playerCount == null || (playerCount >= range.min && playerCount <= range.max);

  return (
    <div style={{ marginBottom: 0 }}>
      <h3 style={{ marginBottom: 8 }}>
        {isHost ? `ตั้งค่า ${SABOTEUR_TITLE}` : `ตั้งค่า ${SABOTEUR_TITLE} (ตั้งโดยหัวห้อง)`}
      </h3>
      {!isHost && (
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 12 }}>
          เฉพาะหัวห้องเท่านั้นที่เปลี่ยนได้
        </p>
      )}
      {isHost ? (
        <Select
          className="w-full"
          label="โหมดเกม"
          value={edition}
          onChange={(e) => {
            const next = e.target.value as SaboteurEdition;
            if (next !== 'base' && next !== 'saboteur2') return;
            setEdition(next);
            onChange({ edition: next } satisfies SabOpts);
          }}
        >
          <option value="base">ภาคหลัก (3–10 คน)</option>
          <option value="saboteur2">ภาคหลัก + Saboteur 2 (2–12 คน)</option>
        </Select>
      ) : (
        <div className="ui-field">
          <span className="ui-label">โหมดเกม</span>
          <span>{edition === 'saboteur2' ? 'ภาคหลัก + Saboteur 2' : 'ภาคหลัก'}</span>
        </div>
      )}
      <p
        className="mt-2 text-sm"
        style={{ color: countOk ? 'var(--text-secondary)' : 'var(--text-danger, #c44)' }}
      >
        ผู้เล่นที่รองรับ: {range.min}–{range.max} คน
        {playerCount != null ? ` · ตอนนี้ ${playerCount} คน` : ''}
        {!countOk ? ' — จำนวนผู้เล่นไม่ตรงโหมด' : ''}
      </p>
    </div>
  );
}
