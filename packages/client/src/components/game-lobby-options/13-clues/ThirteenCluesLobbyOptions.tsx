import { useEffect, useMemo, useState } from 'react';
import {
  THIRTEEN_CLUES_TITLE,
  defaultThirteenCluesLobbyOptions,
  parseThirteenCluesLobbyOptions,
  type ThirteenCluesLobbyOptions as ThirteenOpts,
} from 'shared';
import type { LobbyOptionsProps } from '../types';

export function ThirteenCluesLobbyOptions({
  isHost,
  onChange,
  lobbyOptions,
  playerCount,
}: LobbyOptionsProps) {
  const initial = useMemo(
    () => parseThirteenCluesLobbyOptions(lobbyOptions ?? defaultThirteenCluesLobbyOptions()),
    [lobbyOptions],
  );
  const [topSecret, setTopSecret] = useState(initial.topSecretVariant);
  const tooFew = (playerCount ?? 0) < 3;

  useEffect(() => {
    if (isHost) return;
    setTopSecret(parseThirteenCluesLobbyOptions(lobbyOptions).topSecretVariant);
  }, [isHost, lobbyOptions]);

  useEffect(() => {
    if (!isHost || !tooFew || !topSecret) return;
    setTopSecret(false);
    onChange({ topSecretVariant: false } satisfies ThirteenOpts);
  }, [isHost, tooFew, topSecret, onChange]);

  const checked = topSecret && !tooFew;
  const disabled = !isHost || tooFew;

  return (
    <div style={{ marginBottom: 0 }}>
      <h3 style={{ marginBottom: 8 }}>
        {isHost
          ? `ตั้งค่า ${THIRTEEN_CLUES_TITLE}`
          : `ตั้งค่า ${THIRTEEN_CLUES_TITLE} (ตั้งโดยหัวห้อง)`}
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
          opacity: tooFew ? 0.6 : 1,
        }}
      >
        <input
          type="checkbox"
          style={{ marginTop: 3 }}
          disabled={disabled}
          checked={checked}
          onChange={(e) => {
            const next = e.target.checked;
            setTopSecret(next);
            onChange({ topSecretVariant: next } satisfies ThirteenOpts);
          }}
        />
        <span>
          <strong>โหมด Top Secret สำหรับ 3–6 คน</strong>
          <span style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            แจกโทเคนลับคนละ 1 ชิ้น ใช้ถามพยานแบบลับได้ 1 ครั้ง
          </span>
        </span>
      </label>
      {tooFew ? (
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '8px 0 0' }}>
          โหมด Top Secret ใช้ได้เมื่อมีผู้เล่นอย่างน้อย 3 คน (ห้อง 2 คนเล่นกติกาปกติ)
        </p>
      ) : null}
    </div>
  );
}
