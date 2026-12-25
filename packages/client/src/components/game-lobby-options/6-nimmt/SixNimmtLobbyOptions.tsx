import { useEffect, useMemo, useState } from 'react';
import type {
  SixNimmtDeckMode,
  SixNimmtLobbyOptions as SixOpts,
  SixNimmtTargetScore,
} from 'shared';
import { SIX_NIMMT_TITLE, defaultSixNimmtLobbyOptions, parseSixNimmtLobbyOptions } from 'shared';
import { Select } from '../../ui';
import type { LobbyOptionsProps } from '../types';

function emit(
  onChange: LobbyOptionsProps['onChange'],
  deckMode: SixNimmtDeckMode,
  targetScore: SixNimmtTargetScore,
) {
  onChange({ deckMode, targetScore } satisfies SixOpts);
}

export function SixNimmtLobbyOptions({ isHost, onChange, lobbyOptions }: LobbyOptionsProps) {
  const initial = useMemo(
    () => parseSixNimmtLobbyOptions(lobbyOptions ?? defaultSixNimmtLobbyOptions()),
    [lobbyOptions],
  );
  const [deckMode, setDeckMode] = useState<SixNimmtDeckMode>(initial.deckMode);
  const [targetScore, setTargetScore] = useState<SixNimmtTargetScore>(initial.targetScore);

  useEffect(() => {
    if (isHost) return;
    const next = parseSixNimmtLobbyOptions(lobbyOptions);
    setDeckMode(next.deckMode);
    setTargetScore(next.targetScore);
  }, [isHost, lobbyOptions]);

  const targetLabel =
    targetScore === 'single_round' ? '1 รอบ' : targetScore === 33 ? '33 หัววัว' : '66 หัววัว';

  return (
    <div style={{ marginBottom: 0 }}>
      <h3 style={{ marginBottom: 8 }}>
        {isHost ? `ตั้งค่า ${SIX_NIMMT_TITLE}` : `ตั้งค่า ${SIX_NIMMT_TITLE} (ตั้งโดยหัวห้อง)`}
      </h3>
      {!isHost && (
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 12 }}>
          เฉพาะหัวห้องเท่านั้นที่เปลี่ยนได้
        </p>
      )}
      {isHost ? (
        <div className="flex flex-col gap-3">
          <Select
            className="w-full"
            label="สำรับ"
            value={deckMode}
            onChange={(e) => {
              const next = e.target.value as SixNimmtDeckMode;
              if (next !== 'standard' && next !== 'tactics') return;
              setDeckMode(next);
              emit(onChange, next, targetScore);
            }}
          >
            <option value="standard">Standard (1–104)</option>
            <option value="tactics">Tactics (ทุกใบถูกแจก)</option>
          </Select>
          <Select
            className="w-full"
            label="เป้าหมาย / จบเกม"
            value={String(targetScore)}
            onChange={(e) => {
              const raw = e.target.value;
              const next: SixNimmtTargetScore =
                raw === '33' ? 33 : raw === 'single_round' ? 'single_round' : 66;
              setTargetScore(next);
              emit(onChange, deckMode, next);
            }}
          >
            <option value="66">66 หัววัว (มาตรฐาน)</option>
            <option value="33">33 หัววัว (เร็ว)</option>
            <option value="single_round">1 รอบ</option>
          </Select>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="ui-field">
            <span className="ui-label">สำรับ</span>
            <span>{deckMode === 'tactics' ? 'Tactics' : 'Standard'}</span>
          </div>
          <div className="ui-field">
            <span className="ui-label">เป้าหมาย / จบเกม</span>
            <span>{targetLabel}</span>
          </div>
        </div>
      )}
    </div>
  );
}
