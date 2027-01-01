import { useEffect, useMemo, useState } from 'react';
import {
  defaultCoupLobbyOptions,
  parseCoupLobbyOptions,
  type CoupLobbyOptions as CoupOpts,
} from 'shared';
import type { LobbyOptionsProps } from '../types';

export function CoupLobbyOptions({
  isHost,
  onChange,
  lobbyOptions,
  playerCount = 0,
}: LobbyOptionsProps) {
  const initial = useMemo(
    () => parseCoupLobbyOptions(lobbyOptions ?? defaultCoupLobbyOptions()),
    [lobbyOptions],
  );
  const [inquisitor, setInquisitor] = useState(initial.inquisitor);
  const [twoPlayerVariant, setTwoPlayerVariant] = useState(initial.twoPlayerVariant);

  useEffect(() => {
    if (isHost) return;
    const next = parseCoupLobbyOptions(lobbyOptions);
    setInquisitor(next.inquisitor);
    setTwoPlayerVariant(next.twoPlayerVariant);
  }, [isHost, lobbyOptions]);

  const emit = (next: CoupOpts) => {
    onChange(next);
  };

  const twoSeats = playerCount === 2;

  return (
    <div style={{ marginBottom: 0 }}>
      <h3 style={{ marginBottom: 8 }}>
        {isHost ? 'ตั้งค่า Coup' : 'ตั้งค่า Coup (ตั้งโดยหัวห้อง)'}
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
          checked={inquisitor}
          onChange={(e) => {
            const next = e.target.checked;
            setInquisitor(next);
            emit({ inquisitor: next, twoPlayerVariant });
          }}
        />
        <span>
          <strong>ผู้ไต่สวน (Inquisitor)</strong>
          <span style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            แทนที่ทูต (Ambassador) — แลกเปลี่ยน 1 ใบ และตรวจสอบการ์ดของเป้าหมายได้
          </span>
        </span>
      </label>

      <label
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 8,
          fontSize: '0.9rem',
          marginBottom: 4,
          opacity: twoSeats ? 1 : 0.55,
        }}
      >
        <input
          type="checkbox"
          style={{ marginTop: 3 }}
          disabled={!isHost || !twoSeats}
          checked={twoPlayerVariant && twoSeats}
          onChange={(e) => {
            const next = e.target.checked;
            setTwoPlayerVariant(next);
            emit({ inquisitor, twoPlayerVariant: next });
          }}
        />
        <span>
          <strong>ตัวแปร 2 ผู้เล่น (ทางการ)</strong>
          <span style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            {twoSeats
              ? 'แต่ละคนได้ชุด 5 ตัวละครลับ เลือกเก็บ 1 ใบ พร้อมกัน — อีก 4 ใบออกจากเกม แล้วจั่วจากชุดที่ 3'
              : 'ใช้ได้เมื่อมีผู้เล่น 2 คนในห้อง'}
          </span>
        </span>
      </label>
    </div>
  );
}
