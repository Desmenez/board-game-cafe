import { useEffect, useMemo, useRef, type CSSProperties } from 'react';
import type { HuesAndCuesCoord, HuesAndCuesPlayerView } from 'shared';
import {
  HUES_AND_CUES_COLS,
  HUES_AND_CUES_ROWS,
  huesAndCuesCellHex,
  huesAndCuesCellLabel,
  huesAndCuesChebyshevScore,
} from 'shared';
import { PlayerAvatar } from '../../../components/player-avatar';
import { huesScoreFootprintEdgeShadow, type MarkersMap } from '../lib/boardHelpers';

type Props = {
  gs: HuesAndCuesPlayerView;
  myId: string;
  markersAtCell: MarkersMap;
  /** Which marker the viewer is placing now, if any. */
  placing: 1 | 2 | null;
  /** The cue giver's card: only these cells can be picked. */
  candidates: HuesAndCuesCoord[] | null;
  /** The cell lined up for the confirm button. */
  selected: HuesAndCuesCoord | null;
  onSelect: (col: number, row: number) => void;
  /** Points per cell from the target (same rule as the server). */
  showScores: boolean;
  /** Ring on the target at the reveal. */
  showTargetRing: boolean;
  /** Ring on the cue giver's own target while playing. */
  showCueGiverTargetRing: boolean;
  /** Outline around the 5×5 scoring area. */
  showScoreFootprint: boolean;
};

const key = (col: number, row: number) => `${col},${row}`;

export function HuesBoardGrid({
  gs,
  myId,
  markersAtCell,
  placing,
  candidates,
  selected,
  onSelect,
  showScores,
  showTargetRing,
  showCueGiverTargetRing,
  showScoreFootprint,
}: Props) {
  const tc = gs.target?.col;
  const tr = gs.target?.row;

  /**
   * Second marker: never on someone else's marker (either round).
   * Your own first marker's cell is allowed, as in the real game.
   */
  const blockedForGuess2 = useMemo(() => {
    const o = new Set<string>();
    for (const [id, c] of Object.entries(gs.guess1)) {
      if (c && id !== myId) o.add(key(c.col, c.row));
    }
    for (const c of Object.values(gs.guess2)) {
      if (c) o.add(key(c.col, c.row));
    }
    return o;
  }, [gs.guess1, gs.guess2, myId]);

  const candidateKeys = useMemo(
    () => new Set((candidates ?? []).map((c) => key(c.col, c.row))),
    [candidates],
  );
  const selectedKey = selected ? key(selected.col, selected.row) : null;

  /* On a phone the board scrolls sideways: bring a colour picked from the card into view. */
  const boardRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (selectedKey == null) return;
    boardRef.current
      ?.querySelector('.hac-cell__ring--pick')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }, [selectedKey]);
  /* Same for the target when it is revealed. */
  useEffect(() => {
    if (!showTargetRing || tc == null || tr == null) return;
    boardRef.current
      ?.querySelector('.hac-cell__ring--target')
      ?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [showTargetRing, tc, tr]);

  const cell = (col: number, row: number) => {
    const k = key(col, row);
    const label = huesAndCuesCellLabel(col, row);
    const isCandidate = candidateKeys.has(k);
    const clickable =
      candidates != null
        ? isCandidate
        : placing === 1 || (placing === 2 && !blockedForGuess2.has(k));
    const markers = markersAtCell.get(k) ?? [];
    const isTarget = tc === col && tr === row;
    const footprint =
      showScoreFootprint && tc != null && tr != null
        ? huesScoreFootprintEdgeShadow(tc, tr, col, row)
        : undefined;
    const pts =
      showScores && tc != null && tr != null ? huesAndCuesChebyshevScore(tc, tr, col, row) : 0;

    const style: CSSProperties = {
      backgroundColor: huesAndCuesCellHex(col, row),
      ...(footprint ? { boxShadow: footprint } : {}),
    };

    const children = (
      <>
        {pts >= 1 ? (
          <span className="hac-cell__pts" aria-hidden>
            +{pts}
          </span>
        ) : null}
        {isTarget && showTargetRing ? (
          <span className="hac-cell__ring hac-cell__ring--target" aria-hidden />
        ) : null}
        {isTarget && showCueGiverTargetRing ? (
          <span className="hac-cell__ring hac-cell__ring--own" aria-hidden />
        ) : null}
        {isCandidate && selectedKey !== k ? (
          <span className="hac-cell__ring hac-cell__ring--option" aria-hidden />
        ) : null}
        {selectedKey === k ? (
          <span className="hac-cell__ring hac-cell__ring--pick" aria-hidden />
        ) : null}
        {markers.length > 0 ? (
          <span className="hac-cell__markers">
            {markers.map((m) => {
              const name = gs.playerNames[m.id] ?? m.id;
              return (
                <span
                  key={`${m.id}-${m.round}`}
                  className="hac-marker"
                  data-round={m.round}
                  title={`${name} · รอบ ${m.round}`}
                >
                  <PlayerAvatar
                    playerId={m.id}
                    name={name}
                    size={24}
                    decorative
                    className="hac-marker__avatar"
                  />
                </span>
              );
            })}
          </span>
        ) : null}
      </>
    );

    if (clickable) {
      return (
        <button
          key={k}
          type="button"
          className="hac-cell hac-cell--pick"
          style={style}
          aria-label={`ช่อง ${label}`}
          aria-pressed={selectedKey === k}
          title={label}
          onClick={() => onSelect(col, row)}
        >
          {children}
        </button>
      );
    }

    return (
      <div
        key={k}
        className="hac-cell"
        style={style}
        role="img"
        aria-label={`ช่อง ${label}${pts >= 1 ? ` คะแนน +${pts}` : ''}`}
        title={label}
      >
        {children}
      </div>
    );
  };

  return (
    <div className="hac-fit">
      <div
        ref={boardRef}
        className="hac-board"
        role="group"
        aria-label="กระดานสี 30 คูณ 16 แกนแนวตั้ง A ถึง P แกนแนวนอน 1 ถึง 30"
      >
        <div className="hac-axis hac-axis--corner" aria-hidden />
        {Array.from({ length: HUES_AND_CUES_COLS }, (_, col) => (
          <div key={`x-${col}`} className="hac-axis hac-axis--x" aria-hidden>
            {col + 1}
          </div>
        ))}
        {Array.from({ length: HUES_AND_CUES_ROWS }, (_, row) => [
          <div key={`y-${row}`} className="hac-axis hac-axis--y" aria-hidden>
            {String.fromCharCode(65 + row)}
          </div>,
          ...Array.from({ length: HUES_AND_CUES_COLS }, (_, col) => cell(col, row)),
        ]).flat()}
      </div>
    </div>
  );
}
