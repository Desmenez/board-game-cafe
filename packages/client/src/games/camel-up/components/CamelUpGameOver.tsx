import { useCallback, useMemo } from 'react';
import { Trophy } from 'lucide-react';
import { CAMEL_UP_COLORS, type CamelUpColor, type CamelUpPlayerView } from 'shared';
import { GameOverModal } from '../../../components/game-shell';
import { startWinCelebrationLoop } from '../../../utils/winCelebration';
import { CAMEL_COLOR_LABEL } from '../lib/camelMeta';
import { Camel } from './CamelToken';
import { CamelUpPlayerTag } from './CamelUpPlayerTag';

type Props = {
  gameState: CamelUpPlayerView;
  myId: string;
  onLeave: () => void;
  onRestart?: () => void;
};

const TITLE_ID = 'camel-up-game-over-title';

function signed(value: number) {
  return value > 0 ? `+${value}` : `${value}`.replace('-', '−');
}

function CamelName({ color }: { color: CamelUpColor }) {
  return (
    <span className="cu-leader">
      <span className="cu-leader__camel">
        <Camel color={color} decorative />
      </span>
      {CAMEL_COLOR_LABEL[color]}
    </span>
  );
}

/** Every race card now face up: who guessed which camel, in the order they were played. */
function RevealedPiles({
  title,
  piles,
  correct,
  nameOf,
}: {
  title: string;
  piles: CamelUpPlayerView['overallWinnerPiles'];
  correct: CamelUpColor | undefined;
  nameOf: (id: string) => string;
}) {
  const used = CAMEL_UP_COLORS.map((color) => piles.find((pile) => pile.color === color)).filter(
    (pile) => pile && pile.bets.length > 0,
  );
  if (used.length === 0) return null;
  return (
    <section className="cu-reveal">
      <h3 className="cu-end__label">{title}</h3>
      <ul className="cu-reveal__piles">
        {used.map((pile) => (
          <li key={pile!.color} className="cu-reveal__pile" data-correct={pile!.color === correct}>
            <span className="cu-reveal__camel">
              <Camel color={pile!.color} />
            </span>
            <span className="cu-reveal__names">
              {pile!.bets.map((bet) => nameOf(bet.playerId)).join(' → ')}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function CamelUpGameOver({ gameState: gs, myId, onLeave, onRestart }: Props) {
  const startCelebration = useCallback(() => startWinCelebrationLoop(), []);
  const winners = useMemo(() => gs.result?.winners ?? [], [gs.result]);
  const iWon = winners.includes(myId);
  const nameOf = useCallback(
    (id: string) => gs.players.find((player) => player.id === id)?.name ?? '',
    [gs.players],
  );

  const rows = useMemo(() => {
    const byId = new Map((gs.scoringBreakdown ?? []).map((score) => [score.playerId, score]));
    return gs.players
      .map((player) => ({
        player,
        score: byId.get(player.id),
        total: byId.get(player.id)?.totalEp ?? player.ep,
      }))
      .sort((a, b) => b.total - a.total);
  }, [gs.players, gs.scoringBreakdown]);

  return (
    <GameOverModal
      titleId={TITLE_ID}
      gameId="camel-up"
      tone={iWon ? 'win' : 'lose'}
      onLeave={onLeave}
      onRestart={onRestart}
      celebrate={iWon}
      startCelebration={startCelebration}
    >
      <div className="cu-end">
        <header className="cu-end__head">
          <span className="cu-end__icon">
            <Trophy size={26} aria-hidden />
          </span>
          <h2 id={TITLE_ID} className="cu-end__title">
            {iWon ? 'คุณชนะ' : `${winners.map(nameOf).join(' · ')} ชนะ`}
          </h2>
          <p className="cu-end__race">
            {gs.raceWinnerColor ? (
              <span>
                เข้าเส้นชัย <CamelName color={gs.raceWinnerColor} />
              </span>
            ) : null}
            {gs.raceLoserColor ? (
              <span>
                รั้งท้าย <CamelName color={gs.raceLoserColor} />
              </span>
            ) : null}
          </p>
        </header>

        <ol className="cu-rows">
          {rows.map(({ player, score, total }, index) => (
            <li key={player.id} className="cu-row" data-won={winners.includes(player.id)}>
              <span className="cu-row__rank">{index + 1}</span>
              <CamelUpPlayerTag
                playerId={player.id}
                name={player.name}
                isMe={player.id === myId}
                note={
                  score ? (
                    <span className="cu-row__parts">
                      <span>เริ่ม {score.startingEp}</span>
                      {(
                        [
                          ['Leg', score.legEp],
                          ['Pyramid', score.pyramidEp],
                          ['Desert', score.desertEp],
                          ['ทายชนะ', score.overallWinnerPayout],
                          ['ทายแพ้', score.overallLoserPayout],
                        ] as const
                      )
                        .filter(([, value]) => value !== 0)
                        .map(([label, value]) => (
                          <span key={label}>
                            {label} {signed(value)}
                          </span>
                        ))}
                    </span>
                  ) : null
                }
              />
              <span className="cu-row__total" aria-label={`รวม ${total} EP`}>
                {total} EP
              </span>
            </li>
          ))}
        </ol>

        <RevealedPiles
          title="ทายอูฐชนะ — ตามลำดับที่วาง"
          piles={gs.overallWinnerPiles}
          correct={gs.raceWinnerColor}
          nameOf={nameOf}
        />
        <RevealedPiles
          title="ทายอูฐแพ้ — ตามลำดับที่วาง"
          piles={gs.overallLoserPiles}
          correct={gs.raceLoserColor}
          nameOf={nameOf}
        />
      </div>
    </GameOverModal>
  );
}
