import { useEffect, useState } from 'react';
import {
  BTC_QUESTIONS,
  type BreakTheCodePlayerView,
  type BtcColumn,
  type BtcTileColor,
  type BtcTileValue,
} from 'shared';
import { Button } from '../../../components/ui';
import { cn } from '../../../utils/cn';
import { btcNotepadUrl } from '../art';
import type { BreakTheCodeBoardLayout } from '../boardLayout';

type CellMark = {
  value?: BtcTileValue | null;
  color?: BtcTileColor | null;
  crossed?: boolean;
};

type NotepadState = {
  pool: Record<string, boolean>;
  rows: Record<string, Record<BtcColumn, CellMark>>;
  draft: Array<{ value: BtcTileValue | null; color: BtcTileColor | null }>;
};

function emptyNotepad(view: BreakTheCodePlayerView): NotepadState {
  const pool: Record<string, boolean> = {};
  for (const color of ['black', 'white'] as const) {
    for (const v of [0, 1, 2, 3, 4, 6, 7, 8, 9] as const) {
      pool[`${color}-${v}`] = false;
    }
  }
  pool['green-5-a'] = false;
  pool['green-5-b'] = false;

  const rows: NotepadState['rows'] = {};
  const opponents = view.seats.filter((s) => s.id !== view.myPlayerId);
  const rowKeys =
    view.playerCount === 2
      ? opponents.map((s) => s.id)
      : view.playerCount === 3
        ? ['center', ...opponents.map((s) => s.id)].slice(0, 2)
        : ['center', ...opponents.map((s) => s.id)];

  // Spec notepad lines: 2p bottom only (opponent); 3p top 2; 4p all 3 without e
  const lineKeys =
    view.playerCount === 2
      ? [opponents[0]?.id ?? 'opp']
      : view.playerCount === 3
        ? ['line1', 'line2']
        : ['line1', 'line2', 'line3'];

  for (const key of lineKeys) {
    rows[key] = {} as Record<BtcColumn, CellMark>;
    for (const col of view.columns) {
      rows[key]![col] = {};
    }
  }
  void rowKeys;

  return {
    pool,
    rows,
    draft: Array.from({ length: view.tilesPerPlayer }, () => ({ value: null, color: null })),
  };
}

function storageKey(roomHint: string, playerId: string) {
  return `break-the-code.notepad.${roomHint}.${playerId}`;
}

type Props = {
  view: BreakTheCodePlayerView;
  layout: BreakTheCodeBoardLayout;
  roomHint?: string;
  open: boolean;
  onClose: () => void;
};

const COLORS: BtcTileColor[] = ['black', 'white', 'green'];
const VALUES: BtcTileValue[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export function BtcNotepad({ view, layout, roomHint = 'local', open, onClose }: Props) {
  const key = storageKey(roomHint, view.myPlayerId);
  const [pad, setPad] = useState<NotepadState>(() => emptyNotepad(view));

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        setPad(JSON.parse(raw) as NotepadState);
        return;
      }
    } catch {
      /* ignore */
    }
    setPad(emptyNotepad(view));
    // Reset pad when seat / player-count shape changes; ignore ephemeral view churn.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional shape keys only
  }, [key, view.playerCount, view.tilesPerPlayer, view.myPlayerId]);

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(pad));
    } catch {
      /* ignore */
    }
  }, [key, pad]);

  if (!open) return null;

  const lineEntries = Object.entries(pad.rows);

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/50 p-3 sm:items-center">
      <div className="max-h-[90dvh] w-full max-w-lg overflow-auto rounded-xl border border-[var(--border-1)] bg-[var(--bg-elevated)] p-3 shadow-xl">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold">สมุดจดรหัส</h2>
          <Button type="button" size="sm" variant="ghost" onClick={onClose}>
            ปิด
          </Button>
        </div>
        {btcNotepadUrl() ? (
          <img
            src={btcNotepadUrl()}
            alt="สมุดจดอ้างอิง"
            className="mb-3 w-full rounded-md border border-[var(--border-subtle)] object-contain"
          />
        ) : null}

        <section className="mb-3">
          <h3 className="mb-1 text-sm font-medium">กระเบื้องทั้งหมด (ขีดฆ่าได้)</h3>
          <div className="flex flex-wrap gap-1">
            {Object.keys(pad.pool).map((id) => {
              const [color, value] = id.split('-') as [BtcTileColor, string];
              const crossed = pad.pool[id];
              return (
                <button
                  key={id}
                  type="button"
                  className={cn(
                    'rounded border px-1.5 py-0.5 text-xs tabular-nums',
                    color === 'black' && 'bg-zinc-900 text-zinc-100',
                    color === 'white' && 'bg-zinc-100 text-zinc-900',
                    color === 'green' && 'bg-emerald-700 text-white',
                    crossed && 'line-through opacity-40',
                  )}
                  onClick={() => setPad((p) => ({ ...p, pool: { ...p.pool, [id]: !p.pool[id] } }))}
                >
                  {value}
                </button>
              );
            })}
          </div>
        </section>

        {view.playerCount >= 3 ? (
          <section className="mb-3">
            <h3 className="mb-1 text-sm font-medium">ร่างคำตอบศูนย์กลาง</h3>
            <div className="flex flex-wrap gap-2">
              {pad.draft.map((cell, i) => (
                <div key={i} className="flex flex-col gap-1">
                  <span className="text-[0.65rem] text-[var(--text-muted)]">{view.columns[i]}</span>
                  <select
                    className="rounded border bg-[var(--bg-page)] px-1 py-0.5 text-xs"
                    value={cell.value ?? ''}
                    onChange={(e) => {
                      const v =
                        e.target.value === '' ? null : (Number(e.target.value) as BtcTileValue);
                      setPad((p) => {
                        const draft = [...p.draft];
                        draft[i] = {
                          ...draft[i]!,
                          value: v,
                          color: v === 5 ? 'green' : draft[i]!.color,
                        };
                        return { ...p, draft };
                      });
                    }}
                  >
                    <option value="">–</option>
                    {VALUES.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                  <select
                    className="rounded border bg-[var(--bg-page)] px-1 py-0.5 text-xs"
                    value={cell.color ?? ''}
                    onChange={(e) => {
                      const c = (e.target.value || null) as BtcTileColor | null;
                      setPad((p) => {
                        const draft = [...p.draft];
                        draft[i] = { ...draft[i]!, color: c };
                        return { ...p, draft };
                      });
                    }}
                  >
                    <option value="">–</option>
                    {COLORS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <section className="mb-3">
          <h3 className="mb-1 text-sm font-medium">ตารางจด (คอลัมน์ a–{view.columns.at(-1)})</h3>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr>
                  <th className="p-1 text-left">แถว</th>
                  {view.columns.map((col) => (
                    <th key={col} className="p-1">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lineEntries.map(([rowKey, cells]) => (
                  <tr key={rowKey}>
                    <td className="p-1 text-[var(--text-muted)]">{rowKey}</td>
                    {view.columns.map((col) => {
                      const cell = cells[col] ?? {};
                      return (
                        <td key={col} className="p-0.5">
                          <button
                            type="button"
                            className="flex h-9 w-9 flex-col items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-page)]"
                            style={{ width: layout.notepadCell, height: layout.notepadCell }}
                            onClick={() => {
                              setPad((p) => {
                                const rows = { ...p.rows };
                                const row = { ...rows[rowKey]! };
                                const cur = { ...(row[col] ?? {}) };
                                const nextVal =
                                  cur.value == null
                                    ? 0
                                    : cur.value === 9
                                      ? null
                                      : ((cur.value + 1) as BtcTileValue);
                                cur.value = nextVal;
                                if (nextVal === 5) cur.color = 'green';
                                row[col] = cur;
                                rows[rowKey] = row;
                                return { ...p, rows };
                              });
                            }}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              setPad((p) => {
                                const rows = { ...p.rows };
                                const row = { ...rows[rowKey]! };
                                const cur = { ...(row[col] ?? {}) };
                                const order: Array<BtcTileColor | null> = [
                                  null,
                                  'black',
                                  'white',
                                  'green',
                                ];
                                const idx = order.indexOf(cur.color ?? null);
                                cur.color = order[(idx + 1) % order.length]!;
                                row[col] = cur;
                                rows[rowKey] = row;
                                return { ...p, rows };
                              });
                            }}
                          >
                            <span className="tabular-nums">{cell.value ?? '·'}</span>
                            <span className="text-[0.55rem] opacity-70">
                              {cell.color?.[0] ?? ''}
                            </span>
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-1 text-[0.65rem] text-[var(--text-muted)]">
            คลิกเปลี่ยนเลข · คลิกขวาเปลี่ยนสี · ส่วนตัวเฉพาะคุณ (ไม่ส่งเซิร์ฟเวอร์)
          </p>
        </section>

        <section>
          <h3 className="mb-1 text-sm font-medium">คำใบ้การ์ดคำถาม</h3>
          <ul className="max-h-28 list-inside list-disc overflow-auto text-[0.7rem] text-[var(--text-muted)]">
            {BTC_QUESTIONS.filter((q) => view.playerCount !== 4 || !q.requiresFiveTiles).map(
              (q) => (
                <li key={q.id}>
                  #{q.id} {q.textTh.split('\n')[0]}
                </li>
              ),
            )}
          </ul>
        </section>
      </div>
    </div>
  );
}
