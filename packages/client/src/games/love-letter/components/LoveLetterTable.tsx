import { forwardRef } from 'react';
import type { LoveLetterCard, LoveLetterPlayerView } from 'shared';
import { DeckStack } from '../../../components/deck-stack';
import { CARD_BACK_URL, ROLE_EFFECT_HINT, roleLabel } from '../lib/cardMeta';
import { LoveLetterCardFace } from './LoveLetterCardFace';
import { LoveLetterPlayDropzone } from './LoveLetterPlayDropzone';

type Props = {
  view: LoveLetterPlayerView;
  myId: string;
  playActive: boolean;
  isDragging: boolean;
  /** A prompt has taken the middle of the table; keep only the discards. */
  hidePiles: boolean;
  /** The card picked on the hand, waiting for the play button. */
  heldCard: LoveLetterCard | null;
};

/** Draw pile, play zone, the 2-player reference cards, and everyone's discards. */
export const LoveLetterTable = forwardRef<HTMLDivElement, Props>(function LoveLetterTable(
  { view, myId, playActive, isDragging, hidePiles, heldCard },
  ref,
) {
  return (
    <>
      <section className="ll-piles" aria-label="กลางโต๊ะ" hidden={hidePiles}>
        <div className="ll-pile">
          <h3 className="ll-pile__title">กองจั่ว</h3>
          <DeckStack
            ref={ref}
            backSrc={CARD_BACK_URL}
            className="ll-deck-stack"
            shuffleTick={view.roundNo - 1}
          />
          <span className="ll-pile__count" aria-label={`เหลือ ${view.drawPileCount} ใบ`}>
            {view.drawPileCount}
          </span>
        </div>

        <LoveLetterPlayDropzone disabled={!playActive} active={playActive} className="ll-pile">
          <h3 className="ll-pile__title">{playActive ? 'โซนเล่น' : 'ทิ้งการ์ด'}</h3>
          {heldCard ? (
            <div className="ll-play-zone__slot ll-play-zone__slot--held">
              <strong>{roleLabel(heldCard.role)}</strong>
              <span>{ROLE_EFFECT_HINT[heldCard.role]}</span>
            </div>
          ) : (
            <div className="ll-play-zone__slot" aria-hidden>
              {playActive ? (isDragging ? 'วางที่นี่' : 'ลากการ์ดจากมือมาวาง') : 'รอตาเล่น'}
            </div>
          )}
        </LoveLetterPlayDropzone>

        {view.setAsideCards.length > 0 ? (
          <div className="ll-pile">
            <h3 className="ll-pile__title">การ์ดอ้างอิง</h3>
            <div className="ll-aside" role="list">
              {view.setAsideCards.map((card) => (
                <div key={card.id} role="listitem" title={roleLabel(card.role)}>
                  <LoveLetterCardFace card={card} size="ref" />
                </div>
              ))}
            </div>
            <span className="ll-pile__note">2 คน</span>
          </div>
        ) : null}
      </section>

      <section className="ll-discards" aria-label="การ์ดที่ทิ้ง">
        <h3 className="ll-heading">การ์ดที่ทิ้ง</h3>
        <ul className="ll-discards__list">
          {view.players.map((p) => (
            <li key={p.id} className="ll-discards__row" data-out={!p.inRound}>
              <span className="ll-discards__name">
                {p.name}
                {p.id === myId ? <small> (คุณ)</small> : null}
              </span>
              {p.discardPile.length > 0 ? (
                <span className="ll-discards__cards" role="list">
                  {p.discardPile.map((card, idx) => (
                    <span key={`${card.id}-${idx}`} role="listitem" title={roleLabel(card.role)}>
                      <LoveLetterCardFace card={card} size="tiny" />
                    </span>
                  ))}
                </span>
              ) : (
                <span className="ll-discards__none">ยังไม่ทิ้งการ์ด</span>
              )}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
});
