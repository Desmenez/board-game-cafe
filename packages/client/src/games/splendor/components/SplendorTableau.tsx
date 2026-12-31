import type { ReactNode } from 'react';
import type { SplendorCardView, SplendorGem, SplendorPlayerRowView } from 'shared';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '../../../components/ui';
import { GEM_SHORT, SPLENDOR_GEMS } from '../splendorUtils';
import { SplendorCardFace } from './SplendorCardFace';

type TokenKind = SplendorGem | 'gold';

type Props = {
  player: SplendorPlayerRowView;
  /** `sm` for seat panels, `lg` for the viewer's dock. */
  size?: 'sm' | 'lg';
  /** Replaces the drawn token of one colour; the dock passes real, draggable chips. */
  renderToken?: (kind: TokenKind, count: number) => ReactNode;
};

function BonusCell({ gem, cards }: { gem: SplendorGem; cards: SplendorCardView[] }) {
  const count = cards.length;
  const label = `โบนัส${GEM_SHORT[gem]} ${count} ใบ`;
  if (count === 0) {
    return <span className="spl-bonus" data-gem={gem} data-empty role="img" aria-label={label} />;
  }
  return (
    <HoverCard>
      <HoverCardTrigger asChild>
        <span className="spl-bonus" data-gem={gem} role="button" aria-label={`${label} — ดูการ์ด`}>
          {count}
        </span>
      </HoverCardTrigger>
      <HoverCardContent side="top" align="center">
        <div className="spl-peek">
          <p className="spl-peek__title">{label}</p>
          <div className="spl-peek__cards">
            {cards.map((card) => (
              <SplendorCardFace key={card.id} card={card} size="mini" />
            ))}
          </div>
        </div>
      </HoverCardContent>
    </HoverCard>
  );
}

function DrawnToken({ kind, count }: { kind: TokenKind; count: number }) {
  const name = kind === 'gold' ? 'ทอง' : GEM_SHORT[kind];
  return (
    <span
      className="spl-token"
      data-gem={kind}
      data-empty={count === 0 || undefined}
      role="img"
      aria-label={`โทเคน${name} ${count} เม็ด`}
    >
      {count > 0 ? count : null}
    </span>
  );
}

/**
 * What a player owns, one column per colour: card bonuses (squares) on top,
 * tokens (discs) below. Gold has tokens only.
 */
export function SplendorTableau({ player, size = 'sm', renderToken }: Props) {
  const token = (kind: TokenKind, count: number) =>
    renderToken ? renderToken(kind, count) : <DrawnToken kind={kind} count={count} />;

  return (
    <div className="spl-tab" data-size={size}>
      <span className="spl-tab__label" aria-hidden>
        การ์ด
      </span>
      {SPLENDOR_GEMS.map((g) => (
        <div key={g} className="spl-tab__cell">
          <BonusCell gem={g} cards={player.purchasedCards.filter((c) => c.bonus === g)} />
        </div>
      ))}
      <span className="spl-tab__cell" aria-hidden />
      <span className="spl-tab__label" aria-hidden>
        โทเคน
      </span>
      {SPLENDOR_GEMS.map((g) => (
        <div key={g} className="spl-tab__cell">
          {token(g, player.gems[g])}
        </div>
      ))}
      <div className="spl-tab__cell">{token('gold', player.gold)}</div>
    </div>
  );
}
