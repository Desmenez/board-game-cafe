import { stiArt, stiCreatureSrc, stiPhaseMeta } from '../art';
import { creatureDieMoveKind, type StiView } from '../stiBoard';

function Pips({ filled, total }: { filled: number; total: number }) {
  return (
    <span className="sti-pips" aria-hidden>
      {Array.from({ length: total }, (_, index) => (
        <span key={index} data-on={index < filled || undefined} />
      ))}
    </span>
  );
}

/** The three parts of a turn, with the one being played lit up. */
export function StiTrack({ view }: { view: StiView }) {
  if (view.phase === 'setup_adventurers' || view.phase === 'setup_rafts') {
    const meta = stiPhaseMeta(view.phase);
    return (
      <ol className="sti-track" aria-label="ช่วงของเกม">
        <li data-on aria-current="step">
          <img src={meta.src} alt="" draggable={false} />
          เตรียมเกม — {meta.label}
        </li>
      </ol>
    );
  }
  const step = view.phase === 'action' ? 0 : view.phase === 'rising_waters' ? 1 : 2;
  const live = view.phase !== 'game_over';
  const dieKind = creatureDieMoveKind(view);
  const mustSink = view.adventurers.some(
    (item) => item.playerId === view.activePlayerId && !item.eliminated && !item.rescued,
  )
    ? 1
    : 2;
  const sinkTotal = view.phase === 'rising_waters' ? view.risingWatersTilesToSink : mustSink;
  const sinkDone =
    view.phase === 'rising_waters' ? view.risingWatersSunk : step > 1 ? sinkTotal : 0;
  const on = (index: number) => (live && step === index) || undefined;
  return (
    <ol className="sti-track" aria-label="ลำดับในหนึ่งตา">
      <li data-on={on(0)} aria-current={on(0) ? 'step' : undefined}>
        <span className="sti-track__n">1</span>
        เดิน
        <Pips filled={view.phase === 'action' ? view.movesRemaining : 0} total={3} />
        <span className="sr-only">
          เหลือ {view.phase === 'action' ? view.movesRemaining : 0} ครั้ง
        </span>
      </li>
      <li data-on={on(1)} aria-current={on(1) ? 'step' : undefined}>
        <span className="sti-track__n">2</span>
        จมเกาะ
        <Pips filled={sinkDone} total={sinkTotal} />
        <span className="sr-only">
          {sinkDone}/{sinkTotal} แผ่น
        </span>
      </li>
      <li data-on={on(2)} aria-current={on(2) ? 'step' : undefined}>
        <span className="sti-track__n">3</span>
        สัตว์ทะเล
        <img
          src={dieKind ? stiCreatureSrc(dieKind) : stiArt.abilities.creatureDie}
          alt=""
          draggable={false}
        />
      </li>
    </ol>
  );
}
