import type { Flip7Card, Flip7PlayerView } from 'shared';
import { GameCardImage } from '../../../components/ui';
import { cardImage, cardLabel } from '../lib/flip7Ui';

type Props = {
  gameState: Flip7PlayerView;
  myId: string;
  displayLineFor: (pid: string, fullLine: Flip7Card[]) => Flip7Card[];
};

/** Every player's face-up line for this round, newest card first. */
export function Flip7PlayerBoard({ gameState, myId, displayLineFor }: Props) {
  const playing = gameState.phase === 'playing';
  return (
    <div className="f7-board" data-many={gameState.players.length > 2}>
      {gameState.players.map((p) => {
        const line = displayLineFor(p.id, gameState.tableLines[p.id] ?? []);
        const current = playing && p.id === gameState.currentPlayerId;
        const done = p.busted || p.stayed || !p.active;
        return (
          <section
            key={p.id}
            className="f7-lane"
            data-current={current}
            data-done={done}
            aria-label={`แถวของ ${p.name}`}
          >
            <div className="f7-lane__head">
              <h3 className="f7-lane__name">
                {p.name}
                {p.id === myId ? <small> (คุณ)</small> : null}
              </h3>
              <span className="f7-lane__round" title="แต้มรอบนี้">
                {p.roundPreviewScore}
                <small>รอบนี้</small>
              </span>
            </div>
            <div className="f7-lane__tags">
              {current ? (
                <span className="f7-tag" data-tone="turn">
                  ถึงตา
                </span>
              ) : null}
              {p.busted ? (
                <span className="f7-tag" data-tone="bust">
                  BUST
                </span>
              ) : p.flip7 ? (
                <span className="f7-tag" data-tone="flip7">
                  Flip 7! +15
                </span>
              ) : p.stayed ? (
                <span className="f7-tag">Stay</span>
              ) : p.active ? (
                <span className="f7-tag">กำลังเล่น</span>
              ) : (
                <span className="f7-tag">รอรอบใหม่</span>
              )}
              {p.id === gameState.dealerId ? <span className="f7-tag">Dealer</span> : null}
              {p.forcedDrawRemaining > 0 ? (
                <span
                  className="f7-tag"
                  data-tone="forced"
                  title="บังคับจั่วจาก Flip / Just One More"
                >
                  จั่วค้าง ×{p.forcedDrawRemaining}
                </span>
              ) : null}
            </div>
            <div className="f7-lane__cards">
              {line.length === 0 ? (
                <span className="f7-lane__empty">ยังไม่มีการ์ด</span>
              ) : (
                [...line]
                  .reverse()
                  .map((c, revIdx) => (
                    <GameCardImage
                      key={`${c.kind}-${line.length - 1 - revIdx}`}
                      className="f7-line-card"
                      src={cardImage(c)}
                      alt={cardLabel(c)}
                      aspectRatio={469 / 768}
                    />
                  ))
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
