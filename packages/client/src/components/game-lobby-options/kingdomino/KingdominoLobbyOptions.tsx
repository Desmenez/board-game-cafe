import { useEffect, useMemo, useState } from 'react';
import {
  parseKingdominoLobbyOptions,
  type KingdominoLobbyOptions as LobbyOpts,
  type KingdominoTwoPlayerMode,
} from 'shared';
import { Select } from '../../ui';
import type { LobbyOptionsProps } from '../types';

export function KingdominoLobbyOptions({
  isHost,
  onChange,
  lobbyOptions,
  playerCount,
}: LobbyOptionsProps) {
  const initial = useMemo(() => parseKingdominoLobbyOptions(lobbyOptions), [lobbyOptions]);
  const [twoPlayerMode, setTwoPlayerMode] = useState<KingdominoTwoPlayerMode>(
    initial.twoPlayerMode,
  );
  const [middleKingdom, setMiddleKingdom] = useState(initial.middleKingdom);
  const [harmony, setHarmony] = useState(initial.harmony);
  const showTwoPlayer = (playerCount ?? 2) <= 2;

  useEffect(() => {
    if (isHost) return;
    const parsed = parseKingdominoLobbyOptions(lobbyOptions);
    setTwoPlayerMode(parsed.twoPlayerMode);
    setMiddleKingdom(parsed.middleKingdom);
    setHarmony(parsed.harmony);
  }, [isHost, lobbyOptions]);

  const emit = (next: LobbyOpts) => {
    if (isHost) onChange(next);
  };

  return (
    <div style={{ marginBottom: 0 }}>
      <h3 style={{ marginBottom: 8 }}>
        {isHost ? 'ตั้งค่า Kingdomino' : 'ตั้งค่า Kingdomino (ตั้งโดยหัวห้อง)'}
      </h3>
      {!isHost && (
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 12 }}>
          เฉพาะหัวห้องเท่านั้นที่เปลี่ยนได้
        </p>
      )}

      {showTwoPlayer ? (
        <label style={{ display: 'block', marginBottom: 14 }}>
          <span style={{ display: 'block', marginBottom: 6, fontSize: '0.9rem' }}>
            โหมด 2 ผู้เล่น
          </span>
          <Select
            disabled={!isHost}
            value={twoPlayerMode}
            onChange={(e) => {
              const v: KingdominoTwoPlayerMode =
                e.target.value === 'mighty-duel' ? 'mighty-duel' : 'normal';
              setTwoPlayerMode(v);
              emit({ twoPlayerMode: v, middleKingdom, harmony });
            }}
          >
            <option value="normal">ปกติ — ตัด 24 ใบ · กระดาน 5×5 · 6 รอบ</option>
            <option value="mighty-duel">Mighty Duel — ครบ 48 ใบ · กระดาน 7×7 · 12 รอบ</option>
          </Select>
        </label>
      ) : null}

      <label
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          marginBottom: 10,
          fontSize: '0.9rem',
        }}
      >
        <input
          type="checkbox"
          disabled={!isHost}
          checked={middleKingdom}
          onChange={(e) => {
            const v = e.target.checked;
            setMiddleKingdom(v);
            emit({ twoPlayerMode, middleKingdom: v, harmony });
          }}
        />
        Middle Kingdom (+10 ถ้าปราสาทอยู่กลางอาณาจักร)
      </label>

      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.9rem' }}>
        <input
          type="checkbox"
          disabled={!isHost}
          checked={harmony}
          onChange={(e) => {
            const v = e.target.checked;
            setHarmony(v);
            emit({ twoPlayerMode, middleKingdom, harmony: v });
          }}
        />
        Harmony (+5 ถ้าอาณาจักรเต็มและไม่เคยทิ้งโดมิโน)
      </label>
    </div>
  );
}
