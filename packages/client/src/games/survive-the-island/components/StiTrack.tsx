import { TurnSteps } from '../../../components/game-kit';
import { stiArt, stiCreatureSrc, stiPhaseMeta } from '../art';
import { creatureDieMoveKind, type StiView } from '../stiBoard';

/** The three parts of a turn, with the one being played lit up. Lives in the top bar. */
export function StiTrack({ view }: { view: StiView }) {
  if (view.phase === 'setup_adventurers' || view.phase === 'setup_rafts') {
    const meta = stiPhaseMeta(view.phase);
    return (
      <TurnSteps
        label="ช่วงของเกม"
        numbered={false}
        current="setup"
        steps={[
          {
            id: 'setup',
            label: `เตรียมเกม — ${meta.label}`,
            icon: <img src={meta.src} alt="" draggable={false} />,
          },
        ]}
      />
    );
  }
  const dieKind = creatureDieMoveKind(view);
  const movesLeft = view.phase === 'action' ? view.movesRemaining : 0;
  const mustSink = view.adventurers.some(
    (item) => item.playerId === view.activePlayerId && !item.eliminated && !item.rescued,
  )
    ? 1
    : 2;
  const sinkTotal = view.phase === 'rising_waters' ? view.risingWatersTilesToSink : mustSink;
  const sinkDone =
    view.phase === 'rising_waters'
      ? view.risingWatersSunk
      : view.phase === 'action'
        ? 0
        : sinkTotal;
  return (
    <TurnSteps
      current={view.phase === 'game_over' ? null : view.phase}
      steps={[
        {
          id: 'action',
          label: 'เดิน',
          pips: { filled: movesLeft, total: 3 },
          pipsLabel: `เหลือ ${movesLeft} ครั้ง`,
        },
        {
          id: 'rising_waters',
          label: 'จมเกาะ',
          pips: { filled: sinkDone, total: sinkTotal },
          pipsLabel: `${sinkDone}/${sinkTotal} แผ่น`,
        },
        {
          id: 'creatures',
          label: 'สัตว์ทะเล',
          icon: (
            <img
              src={dieKind ? stiCreatureSrc(dieKind) : stiArt.abilities.creatureDie}
              alt=""
              draggable={false}
            />
          ),
        },
      ]}
    />
  );
}
