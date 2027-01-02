import { useEffect, useMemo, useState } from 'react';
import { parseSecretHitlerLobbyOptions, type SecretHitlerLobbyOptions as ShOptions } from 'shared';
import { Checkbox } from '../../ui';
import type { LobbyOptionsProps } from '../types';

function emit(onChange: LobbyOptionsProps['onChange'], next: ShOptions): void {
  onChange(next);
}

export function SecretHitlerLobbyOptions({ isHost, onChange, lobbyOptions }: LobbyOptionsProps) {
  const initial = useMemo(() => parseSecretHitlerLobbyOptions(lobbyOptions), [lobbyOptions]);
  const [rebalance, setRebalance] = useState(initial.rebalance === true);

  useEffect(() => {
    if (isHost) return;
    setRebalance(parseSecretHitlerLobbyOptions(lobbyOptions).rebalance === true);
  }, [isHost, lobbyOptions]);

  return (
    <div className="sh-lobby-options" style={{ marginBottom: 0 }}>
      <h3 style={{ marginBottom: 8 }}>
        {isHost ? 'ตั้งค่า Secret Hitler' : 'ตั้งค่า Secret Hitler (ตั้งโดยหัวห้อง)'}
      </h3>
      {!isHost ? (
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 12 }}>
          เฉพาะหัวห้องเท่านั้นที่เปลี่ยนได้
        </p>
      ) : null}

      <Checkbox
        checked={rebalance}
        disabled={!isHost}
        onChange={(e) => {
          const next = e.target.checked;
          setRebalance(next);
          if (isHost) emit(onChange, { rebalance: next });
        }}
        label="โหมดปรับสมดุล"
        description="ไม่ใช่กติกาทางการ (secrethitler.io): 6 คนเริ่มด้วยนโยบายฟาสซิสต์ 1 ใบบนแทร็ก · 7 คนใช้ฟาสซิสต์ในกอง 10 ใบ · 9 คนใช้ 9 ใบ"
      />

      <p
        style={{
          fontSize: '0.78rem',
          lineHeight: 1.45,
          color: 'var(--text-secondary)',
          marginTop: 14,
          marginBottom: 0,
        }}
      >
        Secret Hitler โดย Mike Boxleiter, Tommy Maranges, Max Temkin, Mac Schubert ·{' '}
        <a href="https://www.secrethitler.com" target="_blank" rel="noreferrer">
          secrethitler.com
        </a>{' '}
        · สัญญาอนุญาต CC BY-NC-SA 4.0 (ใช้เพื่อการค้าไม่ได้โดยไม่ได้รับอนุญาต)
      </p>
      <p
        style={{
          fontSize: '0.78rem',
          lineHeight: 1.45,
          color: 'var(--text-secondary)',
          marginTop: 8,
        }}
      >
        ต้องการผู้เล่น 5–10 คน · คุยกันด้วยเสียงนอกแอปหรือสติกเกอร์ในห้อง
      </p>
    </div>
  );
}
