import { getThirteenCluesCard, type ThirteenCluesPlayerView } from 'shared';
import { cn } from '../../../utils/cn';
import { thirteenCluesCardNameById } from '../art';
import { ThirteenCluesCardFace } from './ThirteenCluesCardFace';

type Props = {
  view: ThirteenCluesPlayerView;
  myId: string;
};

export function ThirteenCluesGameOverBody({ view, myId }: Props) {
  const reveal = view.reveal;
  const winners = new Set(view.result?.winners ?? []);
  const iWon = winners.has(myId);
  const nameOf = (id: string) => view.players.find((p) => p.id === id)?.name ?? id;

  return (
    <div className="tc-over space-y-4">
      <div className="text-center">
        <h2 id="tc-game-over" className="tc-over__title">
          {iWon ? 'คุณไขคดีสำเร็จ!' : 'คดีจบแล้ว'}
        </h2>
        <p className="tc-muted m-0 text-sm">{view.result?.reason ?? view.lastEvent}</p>
      </div>

      {reveal ? (
        <>
          <ul className="tc-over__seats m-0 list-none space-y-3 p-0">
            {reveal.seats.map((seat) => (
              <li
                key={seat.playerId}
                className={cn('tc-over__seat', seat.isWinner && 'tc-over__seat--winner')}
              >
                <div className="tc-over__seat-head">
                  <strong>
                    {seat.name || nameOf(seat.playerId)}
                    {seat.playerId === myId ? ' (คุณ)' : ''}
                  </strong>
                  {seat.isWinner ? <span className="tc-over__crown">ผู้ชนะ</span> : null}
                </div>
                <div className="tc-over__group">
                  <span className="tc-muted text-xs">ปริศนาของเขา</span>
                  <div className="tc-over__cards">
                    {seat.outwardMystery.map((id) => (
                      <ThirteenCluesCardFace key={id} card={getThirteenCluesCard(id)} badges />
                    ))}
                  </div>
                </div>
                <div className="tc-over__group">
                  <span className="tc-muted text-xs">การ์ดหลังฉาก (ซ้าย · ขวา)</span>
                  <div className="tc-over__cards">
                    {seat.hiddenCards.map((id, i) => (
                      <ThirteenCluesCardFace
                        key={id}
                        card={getThirteenCluesCard(id)}
                        tag={i === 0 ? 'ซ้าย' : 'ขวา'}
                        badges
                      />
                    ))}
                  </div>
                </div>
              </li>
            ))}
          </ul>

          {reveal.informants.length > 0 ? (
            <div>
              <p className="m-0 mb-2 text-sm font-medium">ผู้ให้ข้อมูล</p>
              <div className="tc-over__cards tc-over__cards--wrap">
                {reveal.informants.map((inf) => (
                  <ThirteenCluesCardFace
                    key={inf.letter}
                    card={getThirteenCluesCard(inf.cardId)}
                    tag={inf.letter}
                    ariaLabel={`ผู้ให้ข้อมูล ${inf.letter}: ${thirteenCluesCardNameById(inf.cardId)}`}
                  />
                ))}
              </div>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
