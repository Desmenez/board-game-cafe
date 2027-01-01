import { useEffect, useMemo, useState } from 'react';
import type { DixitCardSetId, DixitLobbyOptions as DixitOptions, DixitMode } from 'shared';
import {
  DIXIT_AVAILABLE_SET_IDS,
  DIXIT_DEFAULT_TARGET_SCORE,
  DIXIT_MODE_RANGES,
  defaultDixitModeForPlayerCount,
  dixitSetLabel,
  isDixitModeValidForCount,
  parseDixitLobbyOptions,
} from 'shared';
import { Checkbox, Select } from '../../ui';
import type { LobbyOptionsProps } from '../types';

function emit(onChange: LobbyOptionsProps['onChange'], next: DixitOptions): void {
  onChange(next);
}

export function DixitLobbyOptions({
  isHost,
  onChange,
  lobbyOptions,
  playerCount = 4,
}: LobbyOptionsProps) {
  const initial = useMemo(
    () => parseDixitLobbyOptions(lobbyOptions, playerCount),
    [lobbyOptions, playerCount],
  );
  const [mode, setMode] = useState<DixitMode>(initial.mode);
  const [cardSets, setCardSets] = useState<DixitCardSetId[]>(initial.cardSets);
  const [targetScore, setTargetScore] = useState(initial.targetScore);

  useEffect(() => {
    if (isHost) return;
    const next = parseDixitLobbyOptions(lobbyOptions, playerCount);
    setMode(next.mode);
    setCardSets(next.cardSets);
    setTargetScore(next.targetScore);
  }, [isHost, lobbyOptions, playerCount]);

  // When the seat count makes the current mode illegal, fall back to the default.
  useEffect(() => {
    if (!isHost) return;
    if (isDixitModeValidForCount(mode, playerCount)) return;
    const nextMode = defaultDixitModeForPlayerCount(playerCount);
    setMode(nextMode);
    emit(onChange, parseDixitLobbyOptions({ mode: nextMode, cardSets, targetScore }, playerCount));
    // Intentionally depend on playerCount / mode only — avoid emit loops.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- host nudge on count change
  }, [playerCount, mode, isHost]);

  const build = (overrides: Partial<DixitOptions> = {}): DixitOptions => ({
    mode: overrides.mode ?? mode,
    cardSets: overrides.cardSets ?? cardSets,
    targetScore: overrides.targetScore ?? targetScore,
  });

  const toggleSet = (setId: DixitCardSetId, checked: boolean): void => {
    const next = checked
      ? [...new Set([...cardSets, setId])]
      : cardSets.filter((id) => id !== setId);
    if (next.length === 0) return;
    setCardSets(next);
    if (isHost) emit(onChange, build({ cardSets: next }));
  };

  const modeHint = (m: DixitMode): string => {
    const range = DIXIT_MODE_RANGES.find((r) => r.mode === m);
    if (!range) return '';
    if (range.allowed) return `${range.allowed.join('/')} คน`;
    return `${range.min}–${range.max} คน`;
  };

  return (
    <div className="dx-lobby-options" style={{ marginBottom: 0 }}>
      <h3 style={{ marginBottom: 8 }}>
        {isHost ? 'ตั้งค่า Dixit' : 'ตั้งค่า Dixit (ตั้งโดยหัวห้อง)'}
      </h3>
      {!isHost && (
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 12 }}>
          เฉพาะหัวห้องเท่านั้นที่เปลี่ยนได้
        </p>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <label>
          <span style={{ display: 'block', marginBottom: 6, fontSize: '0.9rem' }}>โหมด</span>
          <Select
            disabled={!isHost}
            value={mode}
            aria-label="โหมด Dixit"
            onChange={(e) => {
              const v = e.target.value as DixitMode;
              setMode(v);
              if (isHost) emit(onChange, build({ mode: v }));
            }}
          >
            {DIXIT_MODE_RANGES.map((r) => {
              const ok = isDixitModeValidForCount(r.mode, playerCount);
              return (
                <option key={r.mode} value={r.mode} disabled={!ok}>
                  {r.labelTh} ({modeHint(r.mode)}){!ok ? ' — ไม่รองรับจำนวนผู้เล่นตอนนี้' : ''}
                </option>
              );
            })}
          </Select>
          <span
            style={{
              display: 'block',
              marginTop: 6,
              fontSize: '0.8rem',
              color: 'var(--text-secondary)',
            }}
          >
            ค่าเริ่มต้น: 3–8 คนใช้คลาสสิก · 9–12 คนใช้ Odyssey
          </span>
        </label>

        <div>
          <span style={{ display: 'block', marginBottom: 6, fontSize: '0.9rem' }}>ชุดการ์ด</span>
          <div
            className="dx-lobby-sets flex items-center flex-wrap gap-2"
            role="group"
            aria-label="ชุดการ์ด Dixit"
          >
            {DIXIT_AVAILABLE_SET_IDS.map((setId) => (
              <Checkbox
                key={setId}
                disabled={!isHost}
                checked={cardSets.includes(setId)}
                onChange={(e) => toggleSet(setId, e.target.checked)}
                label={dixitSetLabel(setId)}
              />
            ))}
          </div>
          <span
            style={{
              display: 'block',
              marginTop: 6,
              fontSize: '0.8rem',
              color: 'var(--text-secondary)',
            }}
          >
            ค่าเริ่มต้น: เลือกทั้ง 9 ชุด · หลังไพ่ใช้หน้าหลังชุดเดียวทั้งโต๊ะ
          </span>
        </div>

        <label>
          <span style={{ display: 'block', marginBottom: 6, fontSize: '0.9rem' }}>
            เป้าคะแนน (ตัวเลือกของแอป — กฎทางการใช้ {DIXIT_DEFAULT_TARGET_SCORE})
          </span>
          <Select
            disabled={!isHost}
            value={String(targetScore)}
            onChange={(e) => {
              const v = Number(e.target.value);
              setTargetScore(v);
              if (isHost) emit(onChange, build({ targetScore: v }));
            }}
          >
            {[20, 30, 40, 50].map((n) => (
              <option key={n} value={n}>
                {n}
                {n === DIXIT_DEFAULT_TARGET_SCORE ? ' (ทางการ)' : ' (กำหนดเอง)'}
              </option>
            ))}
          </Select>
        </label>
      </div>
    </div>
  );
}
