import { useEffect, useMemo, useState } from 'react';
import type { UpOrDownGameLength, UpOrDownLobbyOptions as UodOpts } from 'shared';
import { UP_OR_DOWN_TITLE, defaultUpOrDownLobbyOptions, parseUpOrDownLobbyOptions } from 'shared';
import { Select } from '../../ui';
import type { LobbyOptionsProps } from '../types';

export function UpOrDownLobbyOptions({ isHost, onChange, lobbyOptions }: LobbyOptionsProps) {
  const initial = useMemo(
    () => parseUpOrDownLobbyOptions(lobbyOptions ?? defaultUpOrDownLobbyOptions()),
    [lobbyOptions],
  );
  const [gameLength, setGameLength] = useState<UpOrDownGameLength>(initial.gameLength);

  useEffect(() => {
    if (isHost) return;
    setGameLength(parseUpOrDownLobbyOptions(lobbyOptions).gameLength);
  }, [isHost, lobbyOptions]);

  return (
    <div style={{ marginBottom: 0 }}>
      <h3 style={{ marginBottom: 8 }}>
        {isHost ? `ตั้งค่า ${UP_OR_DOWN_TITLE}` : `ตั้งค่า ${UP_OR_DOWN_TITLE} (ตั้งโดยหัวห้อง)`}
      </h3>
      {!isHost && (
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 12 }}>
          เฉพาะหัวห้องเท่านั้นที่เปลี่ยนได้
        </p>
      )}
      {isHost ? (
        <Select
          className="w-full"
          label="ความยาวเกม"
          value={gameLength}
          onChange={(e) => {
            const next = e.target.value as UpOrDownGameLength;
            if (next !== 'full' && next !== 'short') return;
            setGameLength(next);
            onChange({ gameLength: next } satisfies UodOpts);
          }}
        >
          <option value="full">ปกติ (Full Game)</option>
          <option value="short">เกมสั้น (Short Game)</option>
        </Select>
      ) : (
        <div className="ui-field">
          <span className="ui-label">ความยาวเกม</span>
          <span>{gameLength === 'short' ? 'เกมสั้น' : 'ปกติ'}</span>
        </div>
      )}
    </div>
  );
}
