import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ttdHexesForSide, type TtdBoardSide, type TtdHexStatic } from 'shared';
import { Button } from '../components/ui';
import { layoutForBoardSide, type TtdBoardTheme } from '../games/through-the-desert/boardLayout';
import {
  ThroughTheDesertBoard,
  type TtdBoardHex,
} from '../games/through-the-desert/components/ThroughTheDesertBoard';
import '../games/through-the-desert/through-the-desert.css';

const STORAGE_KEY = 'ttd.hex-remove.marks';

type MarkedCoord = { col: number; row: number };

type StoredMarks = Record<TtdBoardSide, MarkedCoord[]>;

function emptyMarks(): StoredMarks {
  return { day: [], night: [] };
}

function coordKey(col: number, row: number): string {
  return `${col},${row}`;
}

function readStoredMarks(): StoredMarks {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyMarks();
    const parsed = JSON.parse(raw) as Partial<StoredMarks>;
    return {
      day: Array.isArray(parsed.day) ? parsed.day : [],
      night: Array.isArray(parsed.night) ? parsed.night : [],
    };
  } catch {
    return emptyMarks();
  }
}

function labHexes(side: TtdBoardSide, showWater: boolean): TtdBoardHex[] {
  return ttdHexesForSide(side).map((meta) => {
    const waterPresent = showWater && meta.terrain === 'water_hole';
    return {
      id: meta.id,
      waterPresent,
      waterToken: waterPresent ? 1 : null,
      hasOasis: showWater && meta.terrain === 'oasis_pool',
      enclosed: false,
      piece: null,
    };
  });
}

function markedHexes(side: TtdBoardSide, marks: readonly MarkedCoord[]): TtdHexStatic[] {
  const keys = new Set(marks.map((m) => coordKey(m.col, m.row)));
  return ttdHexesForSide(side).filter((hex) => keys.has(coordKey(hex.col, hex.row)));
}

export function ThroughTheDesertHexLabPage() {
  const [theme, setTheme] = useState<TtdBoardTheme>('day');
  const [showLabels, setShowLabels] = useState(true);
  const [showWater, setShowWater] = useState(true);
  const [marks, setMarks] = useState<StoredMarks>(emptyMarks);
  const [copied, setCopied] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const boardSide: TtdBoardSide = theme === 'night' ? 'night' : 'day';
  const layout = useMemo(() => layoutForBoardSide(boardSide), [boardSide]);
  const hexes = useMemo(() => labHexes(boardSide, showWater), [boardSide, showWater]);
  const sideMarks = marks[boardSide];
  const selected = useMemo(() => markedHexes(boardSide, sideMarks), [boardSide, sideMarks]);
  const markedIds = useMemo(() => selected.map((hex) => hex.id), [selected]);

  useEffect(() => {
    setMarks(readStoredMarks());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(marks));
  }, [hydrated, marks]);

  const toggleHex = (hexId: number) => {
    const meta = ttdHexesForSide(boardSide).find((hex) => hex.id === hexId);
    if (!meta) return;
    const key = coordKey(meta.col, meta.row);
    setMarks((prev) => {
      const current = prev[boardSide];
      const exists = current.some((m) => coordKey(m.col, m.row) === key);
      const nextSide = exists
        ? current.filter((m) => coordKey(m.col, m.row) !== key)
        : [...current, { col: meta.col, row: meta.row }];
      return { ...prev, [boardSide]: nextSide };
    });
  };

  const copyJson = async () => {
    const payload = {
      side: boardSide,
      remove: selected.map((hex) => ({
        id: hex.id,
        col: hex.col,
        row: hex.row,
        terrain: hex.terrain,
      })),
      coords: selected.map((hex) => [hex.col, hex.row] as [number, number]),
    };
    await navigator.clipboard.writeText(`${JSON.stringify(payload, null, 2)}\n`);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="ttd-layout-demo app-night-page">
      <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="m-0 text-lg font-semibold">Through the Desert · hex remove lab</h1>
          <p className="m-0 text-xs opacity-70">
            · /dev/through-the-desert-hexes · click a hex to mark it for removal · Copy JSON when
            done
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <Link to="/dev/through-the-desert-layout" className="underline opacity-80">
            layout lab
          </Link>
          <Link to="/" className="underline opacity-80">
            กลับโฮม
          </Link>
        </div>
      </header>

      <div className="flex flex-col gap-4 lg:flex-row">
        <div className="min-w-0 flex-1">
          <ThroughTheDesertBoard
            layout={layout}
            boardSide={boardSide}
            hexes={hexes}
            riderByPlayer={{}}
            showLabels={showLabels}
            showHexOutlines
            allowOffPlayClicks
            markedHexIds={markedIds}
            onHexClick={toggleHex}
          />
        </div>

        <aside className="ttd-layout-demo__controls card w-full lg:w-80">
          <p className="m-0 text-sm">
            Click hexes that sit outside the printed map. Marked cells stay red until you unmark
            them. Marks are saved in this browser.
          </p>

          <label className="flex flex-col gap-1 text-sm">
            Board side
            <select
              className="rounded border border-[var(--border)] bg-transparent px-2 py-1"
              value={theme}
              onChange={(e) => setTheme(e.target.value as TtdBoardTheme)}
            >
              <option value="day">day (mountain / printed default)</option>
              <option value="night">night</option>
            </select>
          </label>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showLabels}
              onChange={(e) => setShowLabels(e.target.checked)}
            />
            show col,row labels
          </label>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showWater}
              onChange={(e) => setShowWater(e.target.checked)}
            />
            show water / oasis tokens
          </label>

          <p className="m-0 text-xs opacity-70">
            marked: {selected.length} / {ttdHexesForSide(boardSide).length}
          </p>

          {selected.length > 0 ? (
            <div className="ttd-hex-lab__list">
              {selected.map((hex) => (
                <button
                  key={coordKey(hex.col, hex.row)}
                  type="button"
                  className="ttd-hex-lab__chip"
                  onClick={() => toggleHex(hex.id)}
                >
                  {hex.col},{hex.row} · id {hex.id}
                </button>
              ))}
            </div>
          ) : (
            <p className="m-0 text-xs opacity-70">No hexes marked yet.</p>
          )}

          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => void copyJson()} disabled={selected.length === 0}>
              {copied ? 'คัดลอกแล้ว' : 'Copy JSON'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setMarks((prev) => ({ ...prev, [boardSide]: [] }))}
              disabled={selected.length === 0}
            >
              Clear {boardSide}
            </Button>
          </div>
        </aside>
      </div>
    </div>
  );
}
