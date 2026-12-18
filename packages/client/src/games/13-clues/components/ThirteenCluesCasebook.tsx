import { useEffect, useMemo, useState } from 'react';
import {
  THIRTEEN_CLUES_COLORS,
  THIRTEEN_CLUES_TYPES,
  getThirteenCluesCard,
  type ThirteenCluesColor,
  type ThirteenCluesSubtype,
} from 'shared';
import { cn } from '../../../utils/cn';
import { TC_COLOR_HEX, TC_COLOR_LABEL, TC_DEDUCTION_SHEET, TC_TYPE_LABEL } from '../art';

export type CasebookMark = 'out' | 'maybe' | 'yes';

const MARK_LABEL: Record<CasebookMark | 'none', string> = {
  none: 'ไม่รู้',
  out: 'ตัดออก',
  maybe: 'สงสัย',
  yes: 'ใช่แน่นอน',
};

const SUBTYPE_SHORT: Record<ThirteenCluesSubtype, string> = {
  man: 'ช',
  woman: 'ญ',
  indoor: 'ใน',
  outdoor: 'นอก',
  melee: 'ชิด',
  ranged: 'ไกล',
};

const MARK_GLYPH: Record<CasebookMark, string> = { out: '✕', maybe: '?', yes: '✓' };

const NEXT_MARK: Record<CasebookMark | 'none', CasebookMark | 'none'> = {
  none: 'out',
  out: 'maybe',
  maybe: 'yes',
  yes: 'none',
};

type Marks = Record<string, CasebookMark>;

function loadMarks(key: string): Marks {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Marks = {};
    for (const [id, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (v === 'out' || v === 'maybe' || v === 'yes') out[id] = v;
    }
    return out;
  } catch {
    return {};
  }
}

function saveMarks(key: string, marks: Marks) {
  try {
    if (Object.keys(marks).length === 0) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(marks));
  } catch {
    /* storage unavailable */
  }
}

function defaultOpen() {
  return typeof matchMedia !== 'function' || !matchMedia('(max-width: 640px)').matches;
}

type Props = {
  /** Unique per player + match; marks persist in localStorage under this key. */
  storageKey: string;
  removedSuits: readonly ThirteenCluesColor[];
  activeCardIds: readonly string[];
  /** Cards this player currently sees (own screen, others' mysteries, consulted informants). */
  visibleCardIds: readonly string[];
  /** Game finished: clear the saved sheet so the next match starts fresh. */
  finished?: boolean;
  className?: string;
};

export function ThirteenCluesCasebook({
  storageKey,
  removedSuits,
  activeCardIds,
  visibleCardIds,
  finished = false,
  className,
}: Props) {
  const [store, setStore] = useState(() => ({ key: storageKey, marks: loadMarks(storageKey) }));
  const [open, setOpen] = useState(defaultOpen);
  const [showSheet, setShowSheet] = useState(false);
  const [sheetFailed, setSheetFailed] = useState(false);

  let current = store;
  if (store.key !== storageKey) {
    current = { key: storageKey, marks: loadMarks(storageKey) };
    setStore(current);
  }
  const marks = current.marks;

  useEffect(() => {
    if (!finished) return;
    try {
      localStorage.removeItem(storageKey);
    } catch {
      /* storage unavailable */
    }
  }, [finished, storageKey]);

  const removed = useMemo(() => new Set<string>(removedSuits), [removedSuits]);
  const active = useMemo(() => new Set(activeCardIds), [activeCardIds]);
  const visible = useMemo(() => new Set(visibleCardIds), [visibleCardIds]);

  const update = (cardId: string) => {
    const nextMark = NEXT_MARK[marks[cardId] ?? 'none'];
    const next = { ...marks };
    if (nextMark === 'none') delete next[cardId];
    else next[cardId] = nextMark;
    setStore({ key: storageKey, marks: next });
    if (!finished) saveMarks(storageKey, next);
  };

  const reset = () => {
    setStore({ key: storageKey, marks: {} });
    saveMarks(storageKey, {});
  };

  const candidates = (type: (typeof THIRTEEN_CLUES_TYPES)[number]) =>
    THIRTEEN_CLUES_COLORS.filter((color) => {
      const id = `${type}-${color}`;
      return active.has(id) && !visible.has(id) && marks[id] !== 'out';
    }).length;

  return (
    <section className={cn('tc-panel tc-casebook', className)} aria-label="สมุดจดสืบสวน">
      <header className="tc-panel__head">
        <div className="min-w-0">
          <h2 className="tc-panel__title">สมุดจดสืบสวน</h2>
          <p className="tc-muted m-0 text-xs">
            แตะช่องเพื่อสลับ: ไม่รู้ → ✕ ตัดออก → ? สงสัย → ✓ ใช่แน่นอน
          </p>
        </div>
        <button
          type="button"
          className="tc-link-btn tc-casebook__toggle"
          aria-expanded={open}
          aria-controls="tc-casebook-body"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? 'ซ่อน' : 'แสดง'}
        </button>
      </header>

      {open ? (
        <div id="tc-casebook-body" className="tc-casebook__body">
          <div className="tc-casebook__scroll">
            <table className="tc-casebook__table">
              <thead>
                <tr>
                  <th scope="col" className="tc-casebook__corner">
                    <span className="sr-only">ประเภท</span>
                  </th>
                  {THIRTEEN_CLUES_COLORS.map((color) => (
                    <th
                      key={color}
                      scope="col"
                      className={cn(
                        'tc-casebook__col',
                        removed.has(color) && 'tc-casebook__col--removed',
                      )}
                      title={
                        removed.has(color)
                          ? `${TC_COLOR_LABEL[color]} (ไม่ได้ใช้ในเกมนี้)`
                          : TC_COLOR_LABEL[color]
                      }
                    >
                      <i
                        className="tc-swatch tc-swatch--lg"
                        style={{ background: TC_COLOR_HEX[color] }}
                        aria-hidden
                      />
                      <span>{TC_COLOR_LABEL[color]}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {THIRTEEN_CLUES_TYPES.map((type) => (
                  <tr key={type}>
                    <th scope="row" className="tc-casebook__row">
                      <span>{TC_TYPE_LABEL[type]}</span>
                      <small>เหลือ {candidates(type)}</small>
                    </th>
                    {THIRTEEN_CLUES_COLORS.map((color) => {
                      const id = `${type}-${color}`;
                      const isRemoved = removed.has(color) || !active.has(id);
                      const mark = isRemoved ? undefined : marks[id];
                      const seen = !isRemoved && visible.has(id);
                      const sub = getThirteenCluesCard(id);
                      const label = `${TC_TYPE_LABEL[type]} ${TC_COLOR_LABEL[color]}: ${
                        isRemoved ? 'ไม่ได้ใช้ในเกมนี้' : MARK_LABEL[mark ?? 'none']
                      }${seen ? ' (เห็นการ์ดใบนี้แล้ว)' : ''}`;
                      return (
                        <td key={id} className={cn(isRemoved && 'tc-casebook__cell--removed')}>
                          <button
                            type="button"
                            className={cn(
                              'tc-cell',
                              mark && `tc-cell--${mark}`,
                              seen && 'tc-cell--seen',
                            )}
                            style={{ ['--tc-color' as string]: TC_COLOR_HEX[color] }}
                            disabled={isRemoved}
                            aria-label={label}
                            title={label}
                            onClick={() => update(id)}
                          >
                            {isRemoved ? (
                              <span className="tc-cell__glyph" aria-hidden>
                                –
                              </span>
                            ) : (
                              <span className="tc-cell__glyph" aria-hidden>
                                {mark ? MARK_GLYPH[mark] : ''}
                              </span>
                            )}
                            {seen ? <span className="tc-cell__seen" aria-hidden /> : null}
                            <span className="tc-cell__sub" aria-hidden>
                              {SUBTYPE_SHORT[sub.subtype]}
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

          <div className="tc-casebook__foot">
            <span className="tc-casebook__legend">
              <i className="tc-cell__seen tc-cell__seen--legend" aria-hidden /> จุดทอง =
              การ์ดที่คุณเห็นอยู่ (ไม่ใช่เฉลยของคุณ)
            </span>
            <span className="flex items-center gap-3">
              {TC_DEDUCTION_SHEET && !sheetFailed ? (
                <button
                  type="button"
                  className="tc-link-btn"
                  aria-expanded={showSheet}
                  onClick={() => setShowSheet((v) => !v)}
                >
                  {showSheet ? 'ซ่อนแผ่นอ้างอิง' : 'ดูแผ่นอ้างอิง'}
                </button>
              ) : null}
              <button type="button" className="tc-link-btn" onClick={reset}>
                ล้างสมุด
              </button>
            </span>
          </div>
          {showSheet && !sheetFailed ? (
            <img
              className="tc-casebook__sheet"
              src={TC_DEDUCTION_SHEET}
              alt="แผ่นอ้างอิงตารางการ์ด 13 Clues"
              loading="lazy"
              onError={() => setSheetFailed(true)}
            />
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
