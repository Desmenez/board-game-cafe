import type { CSSProperties } from 'react';
import { Lock, Search } from 'lucide-react';
import {
  thirteenCluesUnknownClueCount,
  type ThirteenCluesCardDef,
  type ThirteenCluesPlayerView,
  type ThirteenCluesPublicPlayer,
} from 'shared';
import { cn } from '../../../utils/cn';
import { TC_TOKEN_13, TC_TYPE_LABEL, TC_TYPE_ORDER } from '../art';
import type { ThirteenCluesBoardLayout } from '../boardLayout';
import { ThirteenCluesCardFace } from './ThirteenCluesCardFace';
import { ThirteenCluesInformants } from './ThirteenCluesInformants';

type Props = {
  view: ThirteenCluesPlayerView;
  layout: ThirteenCluesBoardLayout;
  onZoom: (card: ThirteenCluesCardDef) => void;
};

function GlassPips({ count, max = 8 }: { count: number; max?: number }) {
  const shown = Math.min(count, max);
  return (
    <span className="tc-pips" aria-label={`แว่นขยาย ${count} อัน`}>
      {Array.from({ length: shown }, (_, i) => (
        <Search key={i} size={13} aria-hidden />
      ))}
      {count === 0 ? <span className="tc-muted text-xs">ไม่มี</span> : null}
    </span>
  );
}

function OpponentSeat({
  player,
  view,
  onZoom,
}: {
  player: ThirteenCluesPublicPlayer;
  view: ThirteenCluesPlayerView;
  onZoom: Props['onZoom'];
}) {
  const turn = view.phase === 'playing' && view.currentPlayerId === player.id;
  const showToken = view.topSecretVariant && view.playerCount >= 3;
  const mystery = player.outwardMystery;

  return (
    <article
      className={cn('tc-seat', turn && 'tc-seat--turn')}
      data-tc-player={player.id}
      aria-label={`พื้นที่ของ ${player.name}`}
    >
      <header className="tc-seat__head">
        <strong className="truncate">{player.name}</strong>
        <span className="tc-seat__meta">
          {view.isTwoPlayer ? null : <GlassPips count={player.magnifyingGlasses} />}
          {showToken && player.topSecretTokens > 0 ? (
            <span className="tc-token" title="ยังมีโทเคน Top Secret">
              <Lock size={12} aria-hidden /> ลับ
            </span>
          ) : null}
        </span>
      </header>
      <div
        className={cn(
          'tc-seat-row',
          !(view.isTwoPlayer && player.hiddenCount === 2) && 'tc-seat-row--mystery-only',
        )}
      >
        <div className="tc-seat-row__group">
          <p className="tc-seat__label">ปริศนาของ {player.name} (เขาไม่เห็น)</p>
          <div className="tc-mystery">
            {mystery
              ? mystery.map((card) => (
                  <ThirteenCluesCardFace
                    key={card.id}
                    card={card}
                    badges
                    onClick={() => onZoom(card)}
                    ariaLabel={`ขยายดู ${TC_TYPE_LABEL[card.type]}`}
                  />
                ))
              : TC_TYPE_ORDER.map((type) => (
                  <ThirteenCluesCardFace key={type} backLabel={TC_TYPE_LABEL[type]} />
                ))}
          </div>
        </div>
        {view.isTwoPlayer && player.hiddenCount === 2 ? (
          <div className="tc-seat-row__group">
            <p className="tc-seat__label">หลังฉากของ {player.name}</p>
            <div className="tc-screen" aria-label={`การ์ดหลังฉากของ ${player.name}`}>
              <ThirteenCluesCardFace backLabel="ซ้าย" tag="ซ้าย" />
              <ThirteenCluesCardFace backLabel="ขวา" tag="ขวา" />
            </div>
          </div>
        ) : (
          <p className="tc-seat__screen tc-muted">
            หลังฉาก {player.hiddenCount} ใบ
            {player.consultedInformantLetters.length > 0
              ? ` · เปิดดูผู้ให้ข้อมูล ${player.consultedInformantLetters.join(', ')}`
              : ''}
          </p>
        )}
      </div>
    </article>
  );
}

export function ThirteenCluesBoard({ view, layout, onZoom }: Props) {
  const me = view.players.find((p) => p.id === view.myId);
  const others = view.playerOrder
    .filter((id) => id !== view.myId)
    .map((id) => view.players.find((p) => p.id === id))
    .filter((p): p is ThirteenCluesPublicPlayer => Boolean(p));
  const myTurn = view.phase === 'playing' && view.currentPlayerId === view.myId;
  const hidden = view.you.hiddenCards;

  const style: CSSProperties = {
    ['--tc-card-w' as string]: `${layout.cardWidthRem}rem`,
    ['--tc-card-gap' as string]: `${layout.cardGapRem}rem`,
    ['--tc-screen-gap' as string]: `${layout.screenGapRem}rem`,
    ['--tc-informant-w' as string]: `${layout.informantWidthRem}rem`,
    ['--tc-seat-min' as string]: `${layout.seatMinWidthRem}rem`,
  };

  return (
    <section className="tc-board tc-panel" style={style} data-tc-board aria-label="โต๊ะสืบสวน">
      <div className="tc-board__strip">
        <span className="tc-board__unknown">
          {TC_TOKEN_13 ? (
            <img
              src={TC_TOKEN_13}
              alt=""
              aria-hidden
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          ) : null}
          เบาะแสที่ยังไม่รู้ {thirteenCluesUnknownClueCount(view.playerCount)} ใบ
        </span>
        {view.isTwoPlayer ? null : (
          <span className="tc-board__supply" data-tc-supply>
            กองกลาง
            <span
              className="tc-pips"
              aria-label={`แว่นขยายในกองกลาง ${view.magnifyingGlassSupply} อัน`}
            >
              {Array.from({ length: view.magnifyingGlassSupply }, (_, i) => (
                <Search key={i} size={14} data-tc-glass aria-hidden />
              ))}
              {view.magnifyingGlassSupply === 0 ? (
                <span className="tc-muted text-xs">หมด</span>
              ) : null}
            </span>
          </span>
        )}
      </div>

      {others.length > 0 ? (
        <div className="tc-others">
          {others.map((p) => (
            <OpponentSeat key={p.id} player={p} view={view} onZoom={onZoom} />
          ))}
        </div>
      ) : null}

      <article
        className={cn('tc-seat tc-seat--me', myTurn && 'tc-seat--turn')}
        data-tc-player={view.myId}
        aria-label="พื้นที่ของคุณ"
      >
        <header className="tc-seat__head">
          <strong>{me?.name ?? 'คุณ'} (คุณ)</strong>
          <span className="tc-seat__meta">
            {view.isTwoPlayer ? null : <GlassPips count={view.you.magnifyingGlasses} />}
            {view.topSecretVariant && !view.isTwoPlayer ? (
              <span className="tc-token" title="โทเคน Top Secret ของคุณ">
                <Lock size={12} aria-hidden />
                {view.you.topSecretTokens > 0 ? ' ลับ ×1' : ' ใช้แล้ว'}
              </span>
            ) : null}
          </span>
        </header>

        <div className="tc-seat-row">
          <div className="tc-seat-row__group">
            <p className="tc-seat__label">ปริศนาของคุณ (คุณไม่เห็น — ต้องสืบหา)</p>
            <div className="tc-mystery">
              {TC_TYPE_ORDER.map((type) => (
                <ThirteenCluesCardFace key={type} backLabel={TC_TYPE_LABEL[type]} />
              ))}
            </div>
          </div>
          <div className="tc-seat-row__group">
            <p className="tc-seat__label">หลังฉากของคุณ (มีแต่คุณที่เห็น)</p>
            <div className="tc-screen">
              {hidden ? (
                <>
                  <ThirteenCluesCardFace
                    card={hidden.left}
                    tag="ซ้าย"
                    badges
                    onClick={() => onZoom(hidden.left)}
                    ariaLabel="ขยายดูการ์ดซ้ายหลังฉาก"
                  />
                  <ThirteenCluesCardFace
                    card={hidden.right}
                    tag="ขวา"
                    badges
                    onClick={() => onZoom(hidden.right)}
                    ariaLabel="ขยายดูการ์ดขวาหลังฉาก"
                  />
                </>
              ) : (
                <>
                  <ThirteenCluesCardFace backLabel="ซ้าย" />
                  <ThirteenCluesCardFace backLabel="ขวา" />
                </>
              )}
            </div>
          </div>
        </div>
      </article>

      {view.informants.length > 0 ? (
        <div className="tc-informants-block">
          <p className="tc-seat__label">ผู้ให้ข้อมูล A–{view.informants.at(-1)?.letter ?? 'H'}</p>
          <ThirteenCluesInformants
            informants={view.informants}
            players={view.players}
            myId={view.myId}
            onZoom={onZoom}
          />
        </div>
      ) : null}
    </section>
  );
}
