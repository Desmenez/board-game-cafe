import { useEffect, useMemo, useState } from 'react';
import type { CryptCollectorSide, CryptLobbyOptions as CryptOpts, CryptTreasureType } from 'shared';
import {
  CRYPT_TITLE,
  CRYPT_TREASURE_TYPES,
  CRYPT_TYPE_LABEL_TH,
  defaultCryptLobbyOptions,
  parseCryptLobbyOptions,
} from 'shared';
import { Button, Select } from '../../ui';
import type { LobbyOptionsProps } from '../types';

export function CryptLobbyOptions({ isHost, onChange, lobbyOptions }: LobbyOptionsProps) {
  const initial = useMemo(
    () => parseCryptLobbyOptions(lobbyOptions ?? defaultCryptLobbyOptions()),
    [lobbyOptions],
  );
  const [sides, setSides] = useState(initial.collectorSides);

  useEffect(() => {
    if (isHost) return;
    setSides(parseCryptLobbyOptions(lobbyOptions).collectorSides);
  }, [isHost, lobbyOptions]);

  const commit = (next: CryptOpts['collectorSides']) => {
    setSides(next);
    onChange({ collectorSides: next } satisfies CryptOpts);
  };

  const setOne = (type: CryptTreasureType, side: CryptCollectorSide) => {
    commit({ ...sides, [type]: side });
  };

  return (
    <div style={{ marginBottom: 0 }}>
      <h3 style={{ marginBottom: 8 }}>
        {isHost ? `ตั้งค่า ${CRYPT_TITLE}` : `ตั้งค่า ${CRYPT_TITLE} (ตั้งโดยหัวห้อง)`}
      </h3>
      {!isHost && (
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 12 }}>
          เฉพาะหัวห้องเท่านั้นที่เปลี่ยนได้
        </p>
      )}
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 12 }}>
        เลือกด้าน Collector ทีละใบ (เกมแรกแนะนำ A ทั้งหมด)
      </p>
      <div style={{ display: 'grid', gap: 10 }}>
        {CRYPT_TREASURE_TYPES.map((type) =>
          isHost ? (
            <Select
              key={type}
              className="w-full"
              label={CRYPT_TYPE_LABEL_TH[type]}
              value={sides[type]}
              onChange={(e) => setOne(type, e.target.value as CryptCollectorSide)}
            >
              <option value="A">ด้าน A</option>
              <option value="B">ด้าน B</option>
            </Select>
          ) : (
            <div key={type} className="ui-field">
              <span className="ui-label">{CRYPT_TYPE_LABEL_TH[type]}</span>
              <span>ด้าน {sides[type]}</span>
            </div>
          ),
        )}
      </div>
      {isHost ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() =>
              commit({
                idol: 'A',
                jewelry: 'A',
                pottery: 'A',
                manuscript: 'A',
                remains: 'A',
                tapestry: 'A',
              })
            }
          >
            ตั้ง A ทั้งหมด
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => {
              const next = { ...sides };
              for (const type of CRYPT_TREASURE_TYPES) {
                next[type] = Math.random() < 0.5 ? 'A' : 'B';
              }
              commit(next);
            }}
          >
            สุ่มด้าน
          </Button>
        </div>
      ) : null}
    </div>
  );
}
