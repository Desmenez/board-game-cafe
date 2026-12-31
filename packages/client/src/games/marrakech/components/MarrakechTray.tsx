import type { ReactNode } from 'react';
import type { MarrakechColor, MarrakechPhase } from 'shared';
import { imageMap } from '../../../imageMap';
import { MARRAKECH_COLOR_LABEL } from '../labels';

const TURN_STEPS = [
  { phase: 'choose_direction', label: 'ทิศทาง' },
  { phase: 'roll', label: 'ทอยเต๋า' },
  { phase: 'place_rug', label: 'วางพรม' },
] as const satisfies ReadonlyArray<{ phase: MarrakechPhase; label: string }>;

type Props = {
  phase: MarrakechPhase;
  /** Null until the die has landed. */
  lastRoll: number | null;
  /** Rug the active seat lays next — shown to every player. */
  rugColor: MarrakechColor | null;
  rugsRemaining: number;
  /** Die slot — one instance only, it owns the roll animation. */
  die: ReactNode;
};

/** Beside the board, the same for everyone: the die, where the turn is, the next rug. */
export function MarrakechTray({ phase, lastRoll, rugColor, rugsRemaining, die }: Props) {
  const stepIndex = TURN_STEPS.findIndex((s) => s.phase === phase);

  return (
    <aside className="mk-tray" aria-label="ตานี้">
      <div className="mk-tray__die">
        {die}
        <span className="mk-tray__caption" aria-hidden>
          {lastRoll != null ? `เดิน ${lastRoll} ช่อง` : 'ลูกเต๋า'}
        </span>
      </div>

      <ol className="mk-steps" aria-label="ลำดับเทิร์น">
        {TURN_STEPS.map((step, i) => (
          <li
            key={step.phase}
            className="mk-step"
            aria-current={i === stepIndex ? 'step' : undefined}
            data-done={i < stepIndex}
          >
            <span className="mk-step__n" aria-hidden>
              {i + 1}
            </span>
            {step.label}
          </li>
        ))}
      </ol>

      <div className="mk-tray__rug">
        {rugColor ? (
          <>
            <img
              src={imageMap.marrakech.rugs[rugColor]}
              alt={`พรมผืนถัดไป สี${MARRAKECH_COLOR_LABEL[rugColor]}`}
              className="mk-tray__rug-art"
              draggable={false}
            />
            <span className="mk-tray__caption">เหลือ {rugsRemaining}</span>
          </>
        ) : (
          <span className="mk-tray__caption">พรมหมด</span>
        )}
      </div>
    </aside>
  );
}
