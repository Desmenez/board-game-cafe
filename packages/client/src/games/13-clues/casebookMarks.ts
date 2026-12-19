import { useEffect, useState } from 'react';

export type CasebookMark = 'out' | 'maybe' | 'yes';
export type CasebookMarks = Record<string, CasebookMark>;

const listeners = new Map<string, Set<() => void>>();

export function loadCasebookMarks(key: string): CasebookMarks {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const out: CasebookMarks = {};
    for (const [id, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (v === 'out' || v === 'maybe' || v === 'yes') out[id] = v;
    }
    return out;
  } catch {
    return {};
  }
}

export function saveCasebookMarks(key: string, marks: CasebookMarks) {
  try {
    if (Object.keys(marks).length === 0) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(marks));
  } catch {
    /* storage unavailable */
  }
  listeners.get(key)?.forEach((fn) => fn());
}

export function useThirteenCluesCasebookMarks(storageKey: string, finished = false) {
  const [marks, setMarks] = useState(() => loadCasebookMarks(storageKey));

  useEffect(() => {
    const sync = () => setMarks(loadCasebookMarks(storageKey));
    sync();
    let set = listeners.get(storageKey);
    if (!set) {
      set = new Set();
      listeners.set(storageKey, set);
    }
    set.add(sync);
    return () => {
      set.delete(sync);
    };
  }, [storageKey]);

  useEffect(() => {
    if (!finished) return;
    try {
      localStorage.removeItem(storageKey);
    } catch {
      /* storage unavailable */
    }
  }, [finished, storageKey]);

  const write = (next: CasebookMarks) => {
    setMarks(next);
    if (!finished) saveCasebookMarks(storageKey, next);
  };

  return { marks, write };
}
