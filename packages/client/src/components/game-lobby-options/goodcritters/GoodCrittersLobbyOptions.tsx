import { useEffect, useState } from 'react';
import type { GoodCrittersLobbyOptions as GcOpts } from 'shared';
import { defaultGoodCrittersLobbyOptions, parseGoodCrittersLobbyOptions } from 'shared';
import { Checkbox } from '../../ui';
import type { LobbyOptionsProps } from '../types';

export function GoodCrittersLobbyOptions({ isHost, onChange, lobbyOptions }: LobbyOptionsProps) {
  const initial = parseGoodCrittersLobbyOptions(lobbyOptions ?? defaultGoodCrittersLobbyOptions());
  const [limitedBossTerms, setLimitedBossTerms] = useState(initial.limitedBossTerms);
  const [payoffs, setPayoffs] = useState(initial.payoffs);

  useEffect(() => {
    if (isHost) return;
    const next = parseGoodCrittersLobbyOptions(lobbyOptions);
    setLimitedBossTerms(next.limitedBossTerms);
    setPayoffs(next.payoffs);
  }, [isHost, lobbyOptions]);

  const emit = (patch: Partial<GcOpts>) => {
    const next: GcOpts = {
      limitedBossTerms,
      payoffs,
      ...patch,
    };
    onChange(next);
  };

  return (
    <div style={{ marginBottom: 0 }}>
      <h3 style={{ marginBottom: 8 }}>
        {isHost ? 'ตั้งค่า GoodCritters' : 'ตั้งค่า GoodCritters (ตั้งโดยหัวห้อง)'}
      </h3>
      {!isHost && (
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 12 }}>
          เฉพาะหัวห้องเท่านั้นที่เปลี่ยนได้
        </p>
      )}
      <Checkbox
        checked={limitedBossTerms}
        disabled={!isHost}
        onChange={(e) => {
          if (!isHost) return;
          const next = e.target.checked;
          setLimitedBossTerms(next);
          emit({ limitedBossTerms: next });
        }}
        label="Limited Boss Terms"
        description="บอสทำครบ 3 รอบติดแล้วโหวตผ่าน ต้องส่งต่อตำแหน่ง + ได้โบนัส Loot 1 ใบ"
      />
      <Checkbox
        checked={payoffs}
        disabled={!isHost}
        onChange={(e) => {
          if (!isHost) return;
          const next = e.target.checked;
          setPayoffs(next);
          emit({ payoffs: next });
        }}
        label="Payoffs"
        description="มี Payoff $1,000 × 5 ใบ + token YES/NO สำหรับติดสินบนตอนเลือกแอ็กชัน"
      />
    </div>
  );
}
