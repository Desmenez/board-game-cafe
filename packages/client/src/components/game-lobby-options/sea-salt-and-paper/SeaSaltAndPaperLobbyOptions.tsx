import { useEffect, useMemo, useState } from 'react';
import {
  SEA_SALT_AND_PAPER_TITLE,
  defaultSeaSaltAndPaperLobbyOptions,
  parseSeaSaltAndPaperLobbyOptions,
  type SeaSaltAndPaperLobbyOptions as SsapOpts,
} from 'shared';
import type { LobbyOptionsProps } from '../types';

export function SeaSaltAndPaperLobbyOptions({
  isHost,
  onChange,
  lobbyOptions,
  playerCount,
}: LobbyOptionsProps) {
  const initial = useMemo(
    () => parseSeaSaltAndPaperLobbyOptions(lobbyOptions ?? defaultSeaSaltAndPaperLobbyOptions()),
    [lobbyOptions],
  );
  const [extraSalt, setExtraSalt] = useState(initial.extraSalt);
  const [extraPepper, setExtraPepper] = useState(initial.extraPepper);

  useEffect(() => {
    if (isHost) return;
    const next = parseSeaSaltAndPaperLobbyOptions(lobbyOptions);
    setExtraSalt(next.extraSalt);
    setExtraPepper(next.extraPepper);
  }, [isHost, lobbyOptions]);

  const emit = (salt: boolean, pepper: boolean) => {
    onChange({
      extraSalt: salt,
      extraPepper: pepper,
      doublePoints: false,
    } satisfies SsapOpts);
  };

  const count = playerCount ?? 0;
  const countOk = count >= 2 && count <= 4;

  return (
    <div style={{ marginBottom: 0 }}>
      <h3 style={{ marginBottom: 8 }}>
        {isHost
          ? `ตั้งค่า ${SEA_SALT_AND_PAPER_TITLE}`
          : `ตั้งค่า ${SEA_SALT_AND_PAPER_TITLE} (ตั้งโดยหัวห้อง)`}
      </h3>
      {!isHost && (
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 12 }}>
          เฉพาะหัวห้องเท่านั้นที่เปลี่ยนได้
        </p>
      )}

      <label
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 8,
          fontSize: '0.9rem',
          marginBottom: 10,
        }}
      >
        <input
          type="checkbox"
          style={{ marginTop: 3 }}
          disabled={!isHost}
          checked={extraSalt}
          onChange={(e) => {
            const next = e.target.checked;
            setExtraSalt(next);
            emit(next, extraPepper);
          }}
        />
        <span>
          <strong>ภาคเสริม Extra Salt</strong>
          <span style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            +8 ใบ: ปลาดาว ม้าน้ำ แมงกะพรุน กุ้งล็อบสเตอร์ ปูตะกร้า
          </span>
        </span>
      </label>

      <label
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 8,
          fontSize: '0.9rem',
        }}
      >
        <input
          type="checkbox"
          style={{ marginTop: 3 }}
          disabled={!isHost}
          checked={extraPepper}
          onChange={(e) => {
            const next = e.target.checked;
            setExtraPepper(next);
            emit(extraSalt, next);
          }}
        />
        <span>
          <strong>ภาคเสริม Extra Pepper</strong>
          <span style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            +12 การ์ดอีเวนต์กฎพิเศษประจำรอบ
          </span>
        </span>
      </label>

      <p
        className="mt-2 text-sm"
        style={{ color: countOk ? 'var(--text-secondary)' : 'var(--text-danger, #c44)' }}
      >
        ผู้เล่นที่รองรับ: 2–4 คน
        {playerCount != null ? ` · ตอนนี้ ${playerCount} คน` : ''}
        {!countOk && playerCount != null ? ' — จำนวนผู้เล่นไม่ตรงโหมด' : ''}
      </p>
    </div>
  );
}
