import { useMemo, useState } from 'react';
import {
  THIRTEEN_CLUES_COLORS,
  THIRTEEN_CLUES_TYPES,
  getThirteenCluesCard,
  type ThirteenCluesColor,
  type ThirteenCluesSubtype,
} from 'shared';
import { cn } from '../../../utils/cn';
import {
  TC_COLOR_HEX,
  TC_COLOR_LABEL,
  TC_DEDUCTION_SHEET,
  TC_TYPE_LABEL,
  thirteenCluesCardImage,
} from '../art';
import { useThirteenCluesCasebookMarks, type CasebookMark } from '../casebookMarks';

export type { CasebookMark };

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

function CasebookCardArt({ cardId, subtype }: { cardId: string; subtype: ThirteenCluesSubtype }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span className="tc-cell__sub" aria-hidden>
        {SUBTYPE_SHORT[subtype]}
      </span>
    );
  }
  return (
    <img
      className="tc-cell__art"
      src={thirteenCluesCardImage(cardId)}
      alt=""
      draggable={false}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

const NEXT_MARK: Record<CasebookMark | 'none', CasebookMark | 'none'> = {
  none: 'out',
  out: 'maybe',
  maybe: 'yes',
  yes: 'none',
};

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
  /** Render the sheet only — parent owns the sticky panel chrome. */
  embedded?: boolean;
  className?: string;
};

export function ThirteenCluesCasebook({
  storageKey,
  removedSuits,
  activeCardIds,
  visibleCardIds,
  finished = false,
  embedded = false,
  className,
}: Props) {
  const { marks, write } = useThirteenCluesCasebookMarks(storageKey, finished);
  const [open, setOpen] = useState(defaultOpen);
  const [showSheet, setShowSheet] = useState(false);
  const bodyOpen = embedded || open;
  const [sheetFailed, setSheetFailed] = useState(false);

  const removed = useMemo(() => new Set<string>(removedSuits), [removedSuits]);
  const active = useMemo(() => new Set(activeCardIds), [activeCardIds]);
  const visible = useMemo(() => new Set(visibleCardIds), [visibleCardIds]);

  const update = (cardId: string) => {
    const nextMark = NEXT_MARK[marks[cardId] ?? 'none'];
    const next = { ...marks };
    if (nextMark === 'none') delete next[cardId];
    else next[cardId] = nextMark;
    write(next);
  };

  const reset = () => {
    write({});
  };

  const candidates = (type: (typeof THIRTEEN_CLUES_TYPES)[number]) =>
    THIRTEEN_CLUES_COLORS.filter((color) => {
      const id = `${type}-${color}`;
      return active.has(id) && !visible.has(id) && marks[id] !== 'out';
    }).length;

  const body = bodyOpen ? (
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
                          <>
                            <CasebookCardArt cardId={id} subtype={sub.subtype} />
                            {mark ? (
                              <span className="tc-cell__glyph" aria-hidden>
                                {MARK_GLYPH[mark]}
                              </span>
                            ) : null}
                          </>
                        )}
                        {seen ? <span className="tc-cell__seen" aria-hidden /> : null}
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
  ) : null;

  if (embedded) {
    return (
      <div className={cn('tc-casebook tc-casebook--embedded', className)}>
        <p className="tc-muted m-0 mb-2 text-xs">
          แตะช่องเพื่อสลับ: ไม่รู้ → ✕ ตัดออก → ? สงสัย → ✓ ใช่แน่นอน · ทำ ✓ ให้ครบอย่างละ 1
          ใบเพื่อกล่าวหา
        </p>
        {body}
      </div>
    );
  }

  return (
    <section className={cn('tc-panel tc-casebook', className)} aria-label="สมุดจดสืบสวน">
      <header className="tc-panel__head">
        <div className="min-w-0">
          <h2 className="tc-panel__title">สมุดจดสืบสวน</h2>
          <p className="tc-muted m-0 text-xs">
            แตะช่องเพื่อสลับ: ไม่รู้ → ✕ ตัดออก → ? สงสัย → ✓ ใช่แน่นอน · ทำ ✓ ให้ครบอย่างละ 1
            ใบเพื่อกล่าวหา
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
      {body}
    </section>
  );
}
