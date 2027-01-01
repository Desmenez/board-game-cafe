import { Trophy, TrendingDown } from 'lucide-react';
import {
  CAMEL_UP_COLORS,
  type CamelUpColor,
  type CamelUpMyOverallBet,
  type CamelUpOverallPlacement,
  type CamelUpPlayerView,
} from 'shared';
import { flyAnchor } from '../../../components/game-kit';
import { PlayerAvatar } from '../../../components/player-avatar';
import { camelUpFaceDownBetUrl } from '../lib/assetMeta';
import { camelOverallAnchor } from '../lib/camelUpAnchors';
import { CAMEL_COLOR_LABEL } from '../lib/camelMeta';
import { Camel } from './CamelToken';

export type OverallKind = 'winner' | 'loser';

const KIND_LABEL: Record<OverallKind, string> = {
  winner: 'ทายอูฐชนะทั้งเกม',
  loser: 'ทายอูฐแพ้ทั้งเกม',
};

type Props = {
  players: CamelUpPlayerView['players'];
  placements: Record<OverallKind, CamelUpOverallPlacement[]>;
  hand: Record<OverallKind, readonly CamelUpColor[]>;
  myBets: readonly CamelUpMyOverallBet[];
  /** Cards the viewer may play right now. */
  open: Record<OverallKind, ReadonlySet<CamelUpColor>>;
  picked: { kind: OverallKind; color: CamelUpColor } | null;
  onPick: (kind: OverallKind, color: CamelUpColor) => void;
};

/** A race card: the viewer's secret guess for one camel. */
export function RaceCard({ color }: { color: CamelUpColor }) {
  return (
    <span className="cu-card" data-color={color}>
      <Camel color={color} decorative />
    </span>
  );
}

function Pile({
  kind,
  players,
  placements,
  hand,
  myBets,
  open,
  picked,
  onPick,
}: Omit<Props, 'placements' | 'hand' | 'open' | 'picked'> & {
  kind: OverallKind;
  placements: CamelUpOverallPlacement[];
  hand: readonly CamelUpColor[];
  open: ReadonlySet<CamelUpColor>;
  picked: CamelUpColor | null;
}) {
  const nameOf = (id: string) => players.find((player) => player.id === id)?.name ?? '';
  return (
    <div className="cu-pile" data-kind={kind}>
      <header className="cu-pile__head">
        {kind === 'winner' ? (
          <Trophy size={16} aria-hidden />
        ) : (
          <TrendingDown size={16} aria-hidden />
        )}
        <h3 className="cu-pile__title">{KIND_LABEL[kind]}</h3>
      </header>
      <div className="cu-pile__body">
        <div className="cu-pile__table">
          <span
            className="cu-pile__deck"
            data-empty={placements.length === 0 || undefined}
            {...flyAnchor(camelOverallAnchor(kind))}
          >
            {placements.length > 0 ? <img src={camelUpFaceDownBetUrl()} alt="" /> : null}
            <span className="cu-pile__count" aria-label={`วางแล้ว ${placements.length} ใบ`}>
              {placements.length}
            </span>
          </span>
          {placements.length === 0 ? (
            <span className="cu-pile__none">ยังไม่มีใครวาง</span>
          ) : (
            <ol className="cu-pile__order" aria-label="ลำดับคนที่วาง">
              {placements.map((placement, index) => (
                <li key={index} title={`${index + 1}. ${nameOf(placement.playerId)}`}>
                  <PlayerAvatar
                    playerId={placement.playerId}
                    name={nameOf(placement.playerId)}
                    size={20}
                  />
                </li>
              ))}
            </ol>
          )}
        </div>
        <ul className="cu-pile__hand" aria-label="การ์ดของคุณ">
          {CAMEL_UP_COLORS.map((color) => {
            const inHand = hand.includes(color);
            const bet = myBets.find((mine) => mine.kind === kind && mine.color === color);
            const label = CAMEL_COLOR_LABEL[color];
            return (
              <li key={color}>
                <button
                  type="button"
                  className="cu-card-button"
                  disabled={!inHand || !open.has(color)}
                  data-used={!inHand || undefined}
                  aria-pressed={picked === color}
                  aria-label={
                    inHand
                      ? `${KIND_LABEL[kind]}: ${label}`
                      : `วาง${label}แล้ว${bet ? ` ลำดับที่ ${bet.orderInPile}` : ''}`
                  }
                  onClick={() => onPick(kind, color)}
                >
                  <RaceCard color={color} />
                  {bet ? (
                    <span className="cu-card-button__order" title="ลำดับในกองสีนี้">
                      #{bet.orderInPile}
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/**
 * Bets on the whole race: face-down piles everyone can count, and the viewer's own
 * cards. Colours stay hidden from the others until the race ends.
 */
export function CamelUpOverall({ placements, hand, open, picked, ...rest }: Props) {
  return (
    <section className="cu-panel cu-overall" aria-label="เดิมพันทั้งเกม">
      <header className="cu-panel__head">
        <h2 className="cu-panel__title">เดิมพันทั้งเกม</h2>
        <span className="cu-panel__note">วางคว่ำ · ถูกได้ 8/5/3/2/1 ตามลำดับ · ผิดเสีย 1</span>
      </header>
      <div className="cu-overall__piles">
        {(['winner', 'loser'] as const).map((kind) => (
          <Pile
            key={kind}
            kind={kind}
            placements={placements[kind]}
            hand={hand[kind]}
            open={open[kind]}
            picked={picked?.kind === kind ? picked.color : null}
            {...rest}
          />
        ))}
      </div>
    </section>
  );
}
