import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  ttdHexesForSide,
  ttdIsInPlay,
  type TtdBoardSide,
  type TtdCamelColour,
  type TtdRiderColour,
  type TtdWaterValue,
} from 'shared';
import { cn } from '../../../utils/cn';
import {
  TTD_CAMEL_HEX,
  TTD_RIDER_HEX,
  ttdBoardSrc,
  ttdCamelSrc,
  ttdLeaderSrc,
  ttdOasisSrc,
  ttdWaterSrc,
} from '../art';
import {
  DEFAULT_THROUGH_THE_DESERT_LAYOUT,
  layoutForBoardSide,
  ttdHexCenter,
  ttdHexHeightPct,
  ttdHexWidthPct,
  type ThroughTheDesertBoardLayout,
} from '../boardLayout';
import '../through-the-desert.css';

export type TtdBoardHex = {
  id: number;
  waterPresent: boolean;
  waterToken: TtdWaterValue | null;
  hasOasis: boolean;
  enclosed: boolean;
  piece: {
    playerId: string;
    colour: TtdCamelColour;
    isLeader: boolean;
  } | null;
};

type Props = {
  layout?: ThroughTheDesertBoardLayout;
  boardSide?: TtdBoardSide;
  /** When true, dim `smallMapExcluded` cells (2–3p zone once Assets ships ids). */
  smallMap?: boolean;
  hexes: readonly TtdBoardHex[];
  /** playerId → rider colour for leaders */
  riderByPlayer: Record<string, TtdRiderColour>;
  /** Local seat — glow only this player's leaders. */
  myId?: string;
  /** Leader hex currently chosen for camel placement. */
  selectedLeaderHexId?: number | null;
  /** Claimed regions — painted in the owner's rider colour. */
  enclosures?: readonly { ownerId: string; hexIds: readonly number[] }[];
  legalHexIds?: readonly number[];
  selectedHexId?: number | null;
  /** Hex ids painted as marked-for-removal in the hex lab. */
  markedHexIds?: readonly number[];
  showWaterValues?: boolean;
  showLabels?: boolean;
  /** Draw hex outlines on printed board art (layout / hex labs). */
  showHexOutlines?: boolean;
  /** Allow clicks on mountains and small-map cells. */
  allowOffPlayClicks?: boolean;
  onHexClick?: (hexId: number) => void;
};

function hexPolygonPoints(): string {
  // Flat-top hex filling the viewBox so the overlay matches the printed cell frame.
  // Point-to-point width and flat-to-flat height are the box edges.
  return '100,50 75,100 25,100 0,50 25,0 75,0';
}

function ImgOrFallback({
  src,
  className,
  style,
  fallback,
  animate,
}: {
  src: string;
  className?: string;
  style?: CSSProperties;
  fallback: ReactNode;
  animate?: boolean;
}) {
  const [failed, setFailed] = useState(!src);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
  }, []);

  if (failed) {
    return (
      <span
        className={cn(
          'ttd-token-slot',
          animate && mounted.current && 'ttd-token--enter',
          className,
        )}
        style={style}
      >
        {fallback}
      </span>
    );
  }
  return (
    <img
      className={cn('ttd-token-img', className, animate && mounted.current && 'ttd-token--enter')}
      style={style}
      src={src}
      alt=""
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
}

function CamelStub({
  colour,
  rider,
  isLeader,
}: {
  colour: TtdCamelColour;
  rider?: TtdRiderColour;
  isLeader: boolean;
}) {
  const fill = TTD_CAMEL_HEX[colour];
  const owner = rider ? TTD_RIDER_HEX[rider] : '#f5f0e6';
  return (
    <svg className="ttd-camel-stub" viewBox="0 0 48 44" aria-hidden>
      <ellipse cx="24" cy="26" rx="16" ry="11" fill={fill} stroke="#1a1208" strokeWidth="2.5" />
      <ellipse cx="34" cy="18" rx="8" ry="6.5" fill={fill} stroke="#1a1208" strokeWidth="2.2" />
      <circle cx="37" cy="16" r="1.4" fill="#1a1208" />
      <path
        d="M14 34 L12 40 M20 35 L19 41 M28 35 L29 41 M34 34 L36 40"
        stroke="#1a1208"
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />
      {isLeader ? (
        <path
          d="M34 8 L36.2 12.8 L41.5 13.2 L37.4 16.6 L38.6 21.8 L34 19.2 L29.4 21.8 L30.6 16.6 L26.5 13.2 L31.8 12.8 Z"
          fill="#f6e27a"
          stroke="#1a1208"
          strokeWidth="1.2"
        />
      ) : null}
      <circle cx="10" cy="12" r="6" fill={owner} stroke="#fff" strokeWidth="2" />
      <circle cx="10" cy="12" r="6" fill="none" stroke="#1a1208" strokeWidth="1" />
    </svg>
  );
}

export function ThroughTheDesertBoard({
  layout: layoutProp,
  boardSide = 'day',
  smallMap = false,
  hexes,
  riderByPlayer,
  myId,
  selectedLeaderHexId = null,
  enclosures = [],
  legalHexIds = [],
  selectedHexId = null,
  markedHexIds = [],
  showWaterValues = false,
  showLabels = false,
  showHexOutlines = false,
  allowOffPlayClicks = false,
  onHexClick,
}: Props) {
  const layout = layoutProp ?? layoutForBoardSide(boardSide) ?? DEFAULT_THROUGH_THE_DESERT_LAYOUT;
  const side: TtdBoardSide = layout.boardTheme === 'night' ? 'night' : boardSide;
  const staticHexes = ttdHexesForSide(side);
  const legal = new Set(legalHexIds);
  const marked = new Set(markedHexIds);
  const byId = new Map(hexes.map((h) => [h.id, h]));
  const ownerColourByHex = useMemo(() => {
    const map = new Map<number, string>();
    for (const enclosure of enclosures) {
      const rider = riderByPlayer[enclosure.ownerId];
      if (!rider) continue;
      const colour = TTD_RIDER_HEX[rider];
      for (const hexId of enclosure.hexIds) map.set(hexId, colour);
    }
    return map;
  }, [enclosures, riderByPlayer]);
  const poly = hexPolygonPoints();
  const showArt = layout.showBoardImage && Boolean(ttdBoardSrc(layout.boardTheme));
  const hexW = ttdHexWidthPct(layout);
  const hexH = ttdHexHeightPct(layout);
  const inPlayOpts = { smallMap, side } as const;

  const boardStyle: CSSProperties = {
    aspectRatio: `${layout.imageWidth} / ${layout.imageHeight}`,
    ...(showArt ? { backgroundImage: `url("${ttdBoardSrc(layout.boardTheme)}")` } : undefined),
  };

  return (
    <div
      className={cn('ttd-board', showArt && 'ttd-board--has-art', !showArt && 'ttd-board--plain')}
      style={boardStyle}
    >
      <div className="ttd-board__field">
        {staticHexes.map((meta) => {
          const state = byId.get(meta.id);
          const point = ttdHexCenter(layout, meta.col, meta.row);
          const isLegal = legal.has(meta.id);
          const selected = selectedHexId === meta.id;
          const terrain = meta.terrain;
          const inPlay = ttdIsInPlay(meta, inPlayOpts);
          const clickable = Boolean(onHexClick) && (inPlay || allowOffPlayClicks);
          const isMarked = marked.has(meta.id);
          const ownerColour = ownerColourByHex.get(meta.id);

          return (
            <button
              key={meta.id}
              type="button"
              className={cn(
                'ttd-hex',
                `ttd-hex--${terrain}`,
                showArt && 'ttd-hex--overlay',
                showHexOutlines && 'ttd-hex--outline',
                !inPlay && 'ttd-hex--out',
                state?.enclosed && !ownerColour && 'ttd-hex--enclosed',
                ownerColour && 'ttd-hex--owned',
                isLegal && 'ttd-hex--legal',
                selected && 'ttd-hex--selected',
                isMarked && 'ttd-hex--marked',
                clickable && 'ttd-hex--clickable',
              )}
              style={{
                left: `${point.left}%`,
                top: `${point.top}%`,
                width: `${hexW}%`,
                height: `${hexH}%`,
                ...(ownerColour ? { ['--ttd-owner' as string]: ownerColour } : {}),
              }}
              disabled={!clickable}
              onClick={() => onHexClick?.(meta.id)}
              aria-label={`hex ${meta.id}`}
            >
              <svg
                className="ttd-hex__shape"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden
              >
                <polygon points={poly} />
              </svg>
              {showLabels ? (
                <span className="ttd-hex__label absolute inset-0 grid place-items-center text-[0.45rem] opacity-80">
                  {meta.col},{meta.row}
                </span>
              ) : null}
            </button>
          );
        })}

        <div className="ttd-board__tokens">
          {hexes.map((hex) => {
            const meta = staticHexes[hex.id];
            if (!meta) return null;
            if (!ttdIsInPlay(meta, inPlayOpts)) return null;
            const point = ttdHexCenter(layout, meta.col, meta.row);
            const tokenW = hexW;
            const tokenH = hexH;
            const leaderRider =
              hex.piece?.isLeader && hex.piece.playerId === myId
                ? riderByPlayer[hex.piece.playerId]
                : undefined;

            return (
              <span key={`tok-${hex.id}`}>
                {hex.hasOasis ? (
                  <ImgOrFallback
                    src={ttdOasisSrc()}
                    className="ttd-token"
                    style={{
                      left: `${point.left}%`,
                      top: `${point.top}%`,
                      width: `${tokenW * (layout.oasisSize / 100)}%`,
                    }}
                    fallback={
                      <span className="ttd-oasis-fallback" aria-hidden>
                        <svg viewBox="0 0 24 24" width="100%" height="100%">
                          <circle
                            cx="12"
                            cy="8"
                            r="5"
                            fill="#2f7d4a"
                            stroke="#1a1208"
                            strokeWidth="1"
                          />
                          <rect x="11" y="10" width="2" height="10" rx="1" fill="#5a3d22" />
                        </svg>
                      </span>
                    }
                  />
                ) : null}

                {hex.waterPresent && !hex.piece ? (
                  <ImgOrFallback
                    src={
                      hex.waterToken
                        ? ttdWaterSrc(
                            hex.waterToken,
                            layout.boardTheme === 'night' ? 'night' : 'day',
                          )
                        : ''
                    }
                    className="ttd-token ttd-token--water"
                    style={{
                      left: `${point.left}%`,
                      top: `${point.top}%`,
                      width: `${tokenW * (layout.waterSize / 100)}%`,
                      height: `${tokenH * (layout.waterSize / 100)}%`,
                    }}
                    fallback={
                      <span
                        className={cn(
                          'ttd-water-fallback',
                          !showWaterValues && 'ttd-water-fallback--hidden',
                        )}
                      >
                        {showWaterValues && hex.waterToken ? hex.waterToken : '•'}
                      </span>
                    }
                  />
                ) : null}

                {hex.piece?.isLeader && leaderRider ? (
                  <span
                    className={cn(
                      'ttd-leader-owner',
                      selectedLeaderHexId === hex.id && 'ttd-leader-owner--selected',
                    )}
                    style={{
                      left: `${point.left}%`,
                      top: `${point.top}%`,
                      width: `${tokenW * (layout.camelSize / 100) * 1.35}%`,
                      ['--ttd-owner' as string]: TTD_RIDER_HEX[leaderRider],
                    }}
                    aria-hidden
                  />
                ) : null}

                {hex.piece ? (
                  <CamelToken
                    colour={hex.piece.colour}
                    rider={riderByPlayer[hex.piece.playerId]}
                    isLeader={hex.piece.isLeader}
                    left={point.left}
                    top={point.top}
                    sizePct={tokenW * (layout.camelSize / 100)}
                  />
                ) : null}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function CamelToken({
  colour,
  rider,
  isLeader,
  left,
  top,
  sizePct,
}: {
  colour: TtdCamelColour;
  rider?: TtdRiderColour;
  isLeader: boolean;
  left: number;
  top: number;
  sizePct: number;
}) {
  const src = isLeader && rider ? ttdLeaderSrc(colour, rider) : ttdCamelSrc(colour);
  const stub = <CamelStub colour={colour} rider={rider} isLeader={isLeader} />;

  return (
    <ImgOrFallback
      src={src}
      className="ttd-token ttd-token--camel"
      animate
      style={{ left: `${left}%`, top: `${top}%`, width: `${sizePct}%` }}
      fallback={stub}
    />
  );
}
