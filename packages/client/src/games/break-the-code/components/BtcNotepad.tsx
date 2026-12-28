import { useEffect, useRef, useState } from 'react';
import {
  BTC_QUESTIONS,
  btcNotepadAlignRows,
  btcNotepadRowKeys,
  btcNotepadRowLabel,
  btcNotepadStorageKey,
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

const COLOR_CYCLE: Array<BtcTileColor | null> = [null, 'black', 'white', 'green'];

function emptyNotepad(view: BreakTheCodePlayerView): NotepadState {
  const pool: Record<string, boolean> = {};
  for (const color of ['black', 'white'] as const) {
    for (const v of [0, 1, 2, 3, 4, 6, 7, 8, 9] as const) {
      pool[`${color}-${v}`] = false;
    }
  }
  pool['green-5-a'] = false;
  pool['green-5-b'] = false;

  return {
    pool,
    rows: btcNotepadAlignRows(view, undefined, () => ({})),
    draft: Array.from({ length: view.tilesPerPlayer }, () => ({ value: null, color: null })),
  };
}

/** Load saved notepad without remapping a legacy `center` table row onto an opponent. */
function hydrateNotepad(view: BreakTheCodePlayerView, raw: string | null): NotepadState {
  const base = emptyNotepad(view);
  if (!raw) return base;
  try {
    const parsed = JSON.parse(raw) as Partial<NotepadState>;
    if (parsed.pool && typeof parsed.pool === 'object') {
      base.pool = { ...base.pool, ...parsed.pool };
    }
    if (Array.isArray(parsed.draft) && parsed.draft.length === base.draft.length) {
      base.draft = parsed.draft.map((cell) => ({
        value: cell?.value ?? null,
        color: cell?.color ?? null,
      }));
    }
    base.rows = btcNotepadAlignRows(view, parsed.rows, () => ({}));
  } catch {
    /* ignore corrupt storage */
  }
  return base;
}

function nextColor(current: BtcTileColor | null | undefined): BtcTileColor | null {
  const idx = COLOR_CYCLE.indexOf(current ?? null);
  return COLOR_CYCLE[(idx + 1) % COLOR_CYCLE.length]!;
}

function nextValue(current: BtcTileValue | null | undefined): BtcTileValue | null {
  if (current == null) return 0;
  if (current === 9) return null;
  return (current + 1) as BtcTileValue;
}

type Props = {
  view: BreakTheCodePlayerView;
  layout: BreakTheCodeBoardLayout;
  open: boolean;
  onClose: () => void;
};

const COLORS: BtcTileColor[] = ['black', 'white', 'green'];
const VALUES: BtcTileValue[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export function BtcNotepad({ view, layout, open, onClose }: Props) {
  const key = btcNotepadStorageKey(view.dealId, view.myPlayerId);
  const [pad, setPad] = useState<NotepadState>(() => emptyNotepad(view));
  const [refOpen, setRefOpen] = useState(false);
  const skipPersist = useRef(false);

  useEffect(() => {
    skipPersist.current = true;
    try {
      setPad(hydrateNotepad(view, localStorage.getItem(key)));
    } catch {
      setPad(emptyNotepad(view));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload when deal/seat shape changes
  }, [key, view.playerCount, view.tilesPerPlayer, view.myPlayerId]);

  useEffect(() => {
    if (skipPersist.current) {
      skipPersist.current = false;
      return;
    }
    try {
      localStorage.setItem(key, JSON.stringify(pad));
    } catch {
      /* ignore */
    }
  }, [key, pad]);

  if (!open) return null;

  const rowKeys = btcNotepadRowKeys(view);

  const clearPad = () => {
    const next = emptyNotepad(view);
    setPad(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const cycleCellValue = (rowKey: string, col: BtcColumn) => {
    setPad((p) => {
      const rows = { ...p.rows };
      const row = { ...rows[rowKey]! };
      const cur = { ...(row[col] ?? {}) };
      const nextVal = nextValue(cur.value ?? null);
      cur.value = nextVal;
      if (nextVal === 5) cur.color = 'green';
      row[col] = cur;
      rows[rowKey] = row;
      return { ...p, rows };
    });
  };

  const cycleCellColor = (rowKey: string, col: BtcColumn) => {
    setPad((p) => {
      const rows = { ...p.rows };
      const row = { ...rows[rowKey]! };
      const cur = { ...(row[col] ?? {}) };
      cur.color = nextColor(cur.color ?? null);
      row[col] = cur;
      rows[rowKey] = row;
      return { ...p, rows };
    });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/55 p-2 sm:items-center sm:p-3">
      <div className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-[var(--border-1)] bg-[var(--bg-secondary)] shadow-xl">
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-3 py-2">
          <h2 className="font-display text-base font-semibold sm:text-lg">สมุดจดรหัส</h2>
          <div className="flex items-center gap-1.5">
            <Button type="button" size="sm" variant="ghost" onClick={clearPad}>
              ล้าง
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={onClose}>
              ปิด
            </Button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-auto p-3">
          {btcNotepadUrl() ? (
            <details
              className="mb-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)]/40"
              open={refOpen}
              onToggle={(e) => setRefOpen((e.target as HTMLDetailsElement).open)}
            >
              <summary className="cursor-pointer px-2 py-1.5 text-xs text-[var(--text-muted)]">
                รูปสมุดจดอ้างอิง (แตะเพื่อขยาย)
              </summary>
              <img
                src={btcNotepadUrl()}
                alt="สมุดจดอ้างอิง"
                className="w-full border-t border-[var(--border-subtle)] object-contain"
              />
            </details>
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
                      'min-h-9 min-w-9 rounded px-1.5 py-1 text-xs font-semibold tabular-nums',
                      color === 'black' && 'text-white',
                      color === 'white' && 'border border-zinc-300 bg-zinc-100 text-zinc-900',
                      color === 'green' && 'border border-emerald-400 bg-emerald-700 text-white',
                      crossed && 'line-through opacity-40',
                    )}
                    style={
                      color === 'black'
                        ? {
                            backgroundColor: '#52525b',
                            border: '2px solid #e4e4e7',
                            boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.25)',
                          }
                        : undefined
                    }
                    onClick={() =>
                      setPad((p) => ({ ...p, pool: { ...p.pool, [id]: !p.pool[id] } }))
                    }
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
                    <span className="text-[0.65rem] text-[var(--text-muted)]">
                      {view.columns[i]}
                    </span>
                    <select
                      className="min-h-9 rounded border bg-[var(--bg-primary)] px-1 py-1 text-xs"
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
                      className="min-h-9 rounded border bg-[var(--bg-primary)] px-1 py-1 text-xs"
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
                  {rowKeys.map((rowKey) => {
                    const cells = pad.rows[rowKey] ?? {};
                    return (
                      <tr key={rowKey}>
                        <td className="max-w-[5.5rem] truncate p-1 text-[var(--text-muted)]">
                          {btcNotepadRowLabel(rowKey, view.seats)}
                        </td>
                        {view.columns.map((col) => {
                          const cell = cells[col] ?? {};
                          return (
                            <td key={col} className="p-0.5">
                              <div
                                className="flex flex-col items-stretch gap-0.5"
                                style={{ width: layout.notepadCell }}
                              >
                                <button
                                  type="button"
                                  className="flex min-h-10 flex-1 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] tabular-nums"
                                  style={{ height: Math.max(36, layout.notepadCell - 18) }}
                                  aria-label={`แถว ${btcNotepadRowLabel(rowKey, view.seats)} คอลัมน์ ${col} เลข ${cell.value ?? 'ว่าง'}`}
                                  onClick={() => cycleCellValue(rowKey, col)}
                                  onContextMenu={(e) => {
                                    e.preventDefault();
                                    cycleCellColor(rowKey, col);
                                  }}
                                >
                                  {cell.value ?? '·'}
                                </button>
                                <button
                                  type="button"
                                  className={cn(
                                    'min-h-8 rounded border border-[var(--border-subtle)] text-[0.65rem] font-semibold uppercase',
                                    cell.color === 'black' &&
                                      'border border-zinc-300 bg-zinc-700 text-white',
                                    cell.color === 'white' && 'bg-zinc-100 text-zinc-900',
                                    cell.color === 'green' && 'bg-emerald-700 text-white',
                                    !cell.color &&
                                      'bg-[var(--bg-primary)] text-[var(--text-muted)]',
                                  )}
                                  aria-label={`เปลี่ยนสี คอลัมน์ ${col} (ปัจจุบัน ${cell.color ?? 'ไม่มี'})`}
                                  onClick={() => cycleCellColor(rowKey, col)}
                                >
                                  {cell.color?.[0] ?? 'สี'}
                                </button>
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-1 text-[0.65rem] text-[var(--text-muted)]">
              แตะเลขเพื่อเปลี่ยนเลข · แตะปุ่มสี (หรือคลิกขวา) เพื่อเปลี่ยนสี · บันทึกเฉพาะเครื่องคุณ
            </p>
          </section>

          <section>
            <h3 className="mb-1 text-sm font-medium">คำใบ้การ์ดคำถาม</h3>
            <ul className="max-h-24 list-inside list-disc overflow-auto text-[0.7rem] text-[var(--text-muted)] sm:max-h-32">
              {BTC_QUESTIONS.filter((q) => view.playerCount !== 4 || !q.requiresFiveTiles).map(
                (q) => (
                  <li key={q.id} className="whitespace-pre-line">
                    #{q.id} {q.textTh}
                  </li>
                ),
              )}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
