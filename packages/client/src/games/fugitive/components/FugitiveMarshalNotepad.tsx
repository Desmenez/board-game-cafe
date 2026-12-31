import { Check, Hand, Pencil } from 'lucide-react';

const NUMBERS = Array.from({ length: 42 }, (_, index) => index + 1);

type Props = {
  title: string;
  noted: ReadonlySet<number>;
  revealed: ReadonlySet<number>;
  /** Cards the Marshal holds: those numbers cannot be hideouts. */
  inHand: ReadonlySet<number>;
  picks: readonly number[];
  /** The highest number that can still be a hidden hideout. */
  guessableMax?: number;
  onSelect: (n: number) => void;
};

function cellState(n: number, props: Props) {
  if (props.revealed.has(n)) return 'found';
  if (n > (props.guessableMax ?? 41)) return 'off';
  if (props.picks.includes(n)) return 'picked';
  if (props.inHand.has(n)) return 'hand';
  if (props.noted.has(n)) return 'noted';
  return 'plain';
}

const STATE_LABEL: Record<string, string> = {
  found: 'เจอแล้ว',
  off: 'ทายไม่ได้',
  picked: 'เลือกอยู่',
  hand: 'อยู่ในมือคุณ',
  noted: 'จดไว้',
  plain: '',
};

/** The Marshal's notes: every number from 1 to 42, to mark, pick and guess. */
export function FugitiveMarshalNotepad(props: Props) {
  const { title, noted, onSelect } = props;

  return (
    <section className="fug-panel fug-pad" aria-label={title}>
      <header className="fug-panel__head">
        <h2 className="fug-panel__title">{title}</h2>
        <ul className="fug-pad__legend" aria-hidden>
          <li data-state="noted">
            <Pencil size={11} />
            จดไว้
          </li>
          <li data-state="hand">
            <Hand size={11} />
            ในมือ
          </li>
          <li data-state="found">
            <Check size={11} strokeWidth={3} />
            เจอแล้ว
          </li>
        </ul>
      </header>
      <div className="fug-pad__grid" role="group" aria-label="เลข Hideout">
        {NUMBERS.map((n) => {
          const state = cellState(n, props);
          const disabled = state === 'found' || state === 'off';
          return (
            <button
              key={n}
              type="button"
              className="fug-pad__cell"
              data-state={state}
              data-noted={(noted.has(n) && state === 'picked') || undefined}
              disabled={disabled}
              aria-pressed={disabled ? undefined : state === 'picked'}
              aria-label={`เลข ${n}${STATE_LABEL[state] ? ` ${STATE_LABEL[state]}` : ''}`}
              title={STATE_LABEL[state] || undefined}
              onClick={() => onSelect(n)}
            >
              {n}
              {state === 'found' ? (
                <Check className="fug-pad__mark" size={10} strokeWidth={3} aria-hidden />
              ) : state === 'hand' ? (
                <Hand className="fug-pad__mark" size={10} aria-hidden />
              ) : noted.has(n) ? (
                <Pencil className="fug-pad__mark" size={10} aria-hidden />
              ) : null}
            </button>
          );
        })}
      </div>
    </section>
  );
}
