import type { CSSProperties, ReactNode } from 'react';
import {
  CANT_STOP_COLOR_HEX,
  CANT_STOP_COLOR_LABEL,
  CANT_STOP_MAX_RUNNERS,
  CANT_STOP_WIN_CLAIMS,
  cantStopFormatMoves,
  cantStopFormatPairSums,
  type CantStopPairingOption,
  type CantStopPlayerView,
} from 'shared';
import { ActionBar } from '../../../components/game-kit';
import { Button } from '../../../components/ui';

type Props = {
  view: CantStopPlayerView;
  isMyTurn: boolean;
  myId: string;
  /** What just happened, or what is expected. One or two lines. */
  hint: ReactNode;
  onRoll: () => void;
  onStop: () => void;
  onChoose: (optionId: string) => void;
  /** Point at / focus a pairing so the board can highlight its columns. */
  onHighlightOption?: (option: CantStopPairingOption | null) => void;
};

const BLANK_DICE = [null, null, null, null] as const;

function formatPairs(option: CantStopPairingOption): string {
  const [a, b] = option.pairs;
  return `(${a[0]}+${a[1]}=${option.sums[0]}) · (${b[0]}+${b[1]}=${option.sums[1]})`;
}

/**
 * The viewer's whole turn in one bar with fixed zones, so nothing moves between phases:
 * the four dice, the pairings of the current roll (everyone sees them; only the player
 * on turn can press), and roll / stop, which never change place.
 */
export function CantStopActions({
  view,
  isMyTurn,
  myId,
  hint,
  onRoll,
  onStop,
  onChoose,
  onHighlightOption,
}: Props) {
  const me = view.players.find((player) => player.id === myId);
  const choosing = view.turnPhase === 'choose' && view.dice != null;
  const dice = view.dice ?? view.lastDice;
  const runnerColumns = Object.keys(view.runners)
    .map(Number)
    .sort((a, b) => a - b);

  return (
    <ActionBar
      className="cs-actions"
      hint={hint}
      ariaLabel="การกระทำในตานี้"
      tray={
        <>
          <div
            className="cs-dice"
            data-spent={!choosing}
            role="img"
            aria-label={dice ? `ลูกเต๋า ${dice.join('-')}` : 'ยังไม่มีการทอย'}
          >
            {(dice ?? BLANK_DICE).map((face, i) => (
              <span key={i} className="cs-die" data-blank={face == null}>
                {face ?? ''}
              </span>
            ))}
          </div>
          <p className="cs-runners">
            ตัววิ่ง{' '}
            <strong>
              {view.runnerCount}/{CANT_STOP_MAX_RUNNERS}
            </strong>
          </p>
        </>
      }
    >
      <div className="cs-choices" data-empty={!choosing}>
        {choosing ? (
          view.pairingOptions.map((option) => (
            <button
              key={option.id}
              type="button"
              className="cs-choice"
              disabled={!isMyTurn}
              aria-label={`${cantStopFormatPairSums(option.sums)} → ${cantStopFormatMoves(option.moves)} ${formatPairs(option)}`}
              title={formatPairs(option)}
              onClick={() => onChoose(option.id)}
              onMouseEnter={() => onHighlightOption?.(option)}
              onMouseLeave={() => onHighlightOption?.(null)}
              onFocus={() => onHighlightOption?.(option)}
              onBlur={() => onHighlightOption?.(null)}
            >
              <span className="cs-choice__sums">{cantStopFormatPairSums(option.sums)}</span>
              <span className="cs-choice__move">{cantStopFormatMoves(option.moves)}</span>
            </button>
          ))
        ) : (
          <p className="cs-note">
            {me ? (
              <span className="cs-note__line">
                <span
                  className="cs-pawn"
                  style={{ '--cs-color': CANT_STOP_COLOR_HEX[me.color] } as CSSProperties}
                  aria-hidden
                />
                สีของคุณ: {CANT_STOP_COLOR_LABEL[me.color]} · เคลม {me.claimCount}/
                {CANT_STOP_WIN_CLAIMS}
              </span>
            ) : null}
            <span className="cs-note__line">
              {runnerColumns.length > 0
                ? `คอลัมน์ตัววิ่ง: ${runnerColumns.join(', ')}`
                : 'ตัววิ่งขาว = ความคืบหน้าเทิร์นนี้'}
            </span>
          </p>
        )}
      </div>
      <div className="cs-commit">
        <Button
          size="lg"
          variant="secondary"
          disabled={!isMyTurn || !view.canStop}
          onClick={onStop}
        >
          หยุด / เซฟ
        </Button>
        <Button size="lg" variant="primary" disabled={!isMyTurn || !view.canRoll} onClick={onRoll}>
          ทอยลูกเต๋า
        </Button>
      </div>
    </ActionBar>
  );
}
