import { useDroppable } from '@dnd-kit/core';
import { ArrowRight, ArrowUp, Check, Star, X } from 'lucide-react';
import type { SimiloOrientation, SimiloPlayedClueView, SimiloPlayerView } from 'shared';
import { SIMILO_MAX_ROUNDS } from 'shared';
import { flyAnchor } from '../../../components/game-kit';
import { similoClueAnchor } from '../lib/similoAnchors';
import {
  SIMILO_DROP_DIFFERENT,
  SIMILO_DROP_SIMILAR,
  SIMILO_ORIENTATION_LABEL,
} from '../similoClueDrop';

export function SimiloOrientationIcon({
  orientation,
  size,
}: {
  orientation: SimiloOrientation;
  size: number;
}) {
  return orientation === 'similar' ? (
    <ArrowUp size={size} aria-hidden />
  ) : (
    <ArrowRight size={size} aria-hidden />
  );
}

/** A clue as it lies on the table: upright when similar, on its side when different. */
export function SimiloClueFace({
  clue,
}: {
  clue: Pick<SimiloPlayedClueView, 'imageUrl' | 'orientation'>;
}) {
  return (
    <span className="similo-clue__face" data-orientation={clue.orientation}>
      <img src={clue.imageUrl} alt="" loading="lazy" />
    </span>
  );
}

function ClueSlot({
  round,
  clue,
  current,
  onOpen,
}: {
  round: number;
  clue: SimiloPlayedClueView | undefined;
  current: boolean;
  onOpen: (clue: SimiloPlayedClueView) => void;
}) {
  if (!clue) {
    return (
      <li className="similo-clue" data-empty data-current={current || undefined}>
        <span className="similo-clue__round" aria-label={`รอบ ${round} — ยังไม่มีคำใบ้`}>
          {round}
        </span>
      </li>
    );
  }
  return (
    <li className="similo-clue" data-orientation={clue.orientation}>
      <button
        type="button"
        className="similo-clue__button"
        onClick={() => onOpen(clue)}
        aria-label={`รอบ ${clue.round}: ${clue.label} — ${SIMILO_ORIENTATION_LABEL[clue.orientation]} — ขยายการ์ด`}
      >
        <span className="similo-clue__land" {...flyAnchor(similoClueAnchor(clue.round))}>
          <SimiloClueFace clue={clue} />
        </span>
        <span className="similo-clue__tag" data-orientation={clue.orientation}>
          <SimiloOrientationIcon orientation={clue.orientation} size={12} />
          {SIMILO_ORIENTATION_LABEL[clue.orientation]}
        </span>
      </button>
    </li>
  );
}

function DropZone({
  orientation,
  dropping,
  onChoose,
  secretLabel,
}: {
  orientation: SimiloOrientation;
  secretLabel: string;
  dropping: boolean;
  /** Set while a hand card is selected: the zone is then a button that plays it. */
  onChoose?: (orientation: SimiloOrientation) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: orientation === 'similar' ? SIMILO_DROP_SIMILAR : SIMILO_DROP_DIFFERENT,
    disabled: !dropping,
  });
  return (
    <button
      ref={setNodeRef}
      type="button"
      className="similo-drop__zone"
      data-orientation={orientation}
      data-over={(dropping && isOver) || undefined}
      disabled={!onChoose}
      onClick={() => onChoose?.(orientation)}
    >
      <span className="similo-drop__card" aria-hidden>
        <SimiloOrientationIcon orientation={orientation} size={28} />
      </span>
      <strong>{SIMILO_ORIENTATION_LABEL[orientation]}</strong>
      <span>
        {orientation === 'similar' ? 'เหมือน' : 'ไม่เหมือน'} {secretLabel}
      </span>
    </button>
  );
}

type Props = {
  gs: SimiloPlayerView;
  /** Grid indices shown as taken out (the viewer's own, or the guesser the clue giver looks at). */
  outIndices: ReadonlySet<number>;
  /** Whose marks those are, when it is not the viewer. */
  outOwnerName?: string;
  /** What that guesser is choosing right now (shown to the clue giver). */
  pendingIndices?: ReadonlySet<number>;
  secretCharacterId: string | null;
  canPick: boolean;
  onPick: (gridIndex: number) => void;
  onOpenClue: (clue: SimiloPlayedClueView) => void;
  /** A clue card is being dragged from the hand. */
  dropping: boolean;
  /** A clue card is selected in the hand: choosing a side here plays it. */
  onChoose?: (orientation: SimiloOrientation) => void;
};

/**
 * The table: the clues played so far and the twelve characters. Guessers take
 * characters out here; the clue giver sees the secret one marked.
 */
export function SimiloBoard({
  gs,
  outIndices,
  outOwnerName,
  pendingIndices,
  secretCharacterId,
  canPick,
  onPick,
  onOpenClue,
  dropping,
  onChoose,
}: Props) {
  const discuss = gs.phase === 'discuss';
  const secretLabel = gs.secretCharacter?.label ?? 'ตัวละครลับ';
  const myPicks = new Set(discuss ? (gs.myDiscussPicks ?? []) : []);

  const teamCounts = new Map<number, number>();
  if (gs.gameMode === 'team' && discuss) {
    for (const guesser of gs.discussGuessers ?? []) {
      for (const index of guesser.picks) {
        teamCounts.set(index, (teamCounts.get(index) ?? 0) + 1);
      }
    }
  }

  return (
    <div className="similo-stage">
      <div className="similo-board" data-picking={canPick || undefined}>
        <ol className="similo-clues" aria-label="คำใบ้ที่เล่นแล้ว">
          {Array.from({ length: SIMILO_MAX_ROUNDS }, (_, index) => {
            const round = index + 1;
            return (
              <ClueSlot
                key={round}
                round={round}
                clue={gs.playedClues.find((clue) => clue.round === round)}
                current={gs.phase === 'play_clue' && gs.round === round}
                onOpen={onOpenClue}
              />
            );
          })}
        </ol>

        <ul className="similo-grid" aria-label="ตัวละครบนกระดาน">
          {gs.grid.map((cell) => {
            const picked = myPicks.has(cell.index);
            const out = outIndices.has(cell.index) && !picked;
            const secret = secretCharacterId != null && cell.characterId === secretCharacterId;
            const pickable = canPick && !out;
            const votes = teamCounts.get(cell.index) ?? 0;
            const pending = pendingIndices?.has(cell.index) ?? false;

            let label = cell.label;
            if (secret) label += ' — ตัวละครลับ';
            else if (pickable && picked) label += ' — เลือกแล้ว แตะเพื่อยกเลิก';
            else if (pickable) label += ' — แตะเพื่อเลือกเอาออก';
            else if (out) label += outOwnerName ? ` — ${outOwnerName} เอาออกแล้ว` : ' — เอาออกแล้ว';
            if (votes > 0) label += ` — ${votes} คนเลือก`;
            if (pending) label += ` — ${outOwnerName ?? 'คนทาย'} กำลังเลือก`;

            return (
              <li key={cell.index}>
                <button
                  type="button"
                  className="similo-card"
                  data-out={out || undefined}
                  data-picked={picked || undefined}
                  data-voted={((votes > 0 || pending) && !picked) || undefined}
                  data-secret={secret || undefined}
                  disabled={!pickable}
                  onClick={() => onPick(cell.index)}
                  aria-pressed={pickable ? picked : undefined}
                  aria-label={label}
                >
                  <img src={cell.imageUrl} alt="" loading="lazy" />
                  <span className="similo-card__label">{cell.label}</span>
                  {secret ? (
                    <span className="similo-card__badge" data-tone="secret" aria-hidden>
                      <Star size={12} />
                      ลับ
                    </span>
                  ) : null}
                  {picked ? (
                    <span className="similo-card__badge" data-tone="picked" aria-hidden>
                      <Check size={12} />
                      เอาออก
                    </span>
                  ) : null}
                  {pending ? (
                    <span className="similo-card__badge" data-tone="pending" aria-hidden>
                      กำลังเลือก
                    </span>
                  ) : null}
                  {votes > 0 ? (
                    <span className="similo-card__votes" aria-hidden>
                      {votes}
                    </span>
                  ) : null}
                  {out ? (
                    <span className="similo-card__cross" aria-hidden>
                      <X />
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div
        className="similo-drop"
        data-active={dropping || Boolean(onChoose) || undefined}
        data-choosing={Boolean(onChoose) || undefined}
        aria-hidden={!dropping && !onChoose}
      >
        <DropZone
          orientation="similar"
          dropping={dropping}
          onChoose={onChoose}
          secretLabel={secretLabel}
        />
        <DropZone
          orientation="different"
          dropping={dropping}
          onChoose={onChoose}
          secretLabel={secretLabel}
        />
      </div>
    </div>
  );
}
