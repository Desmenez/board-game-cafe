import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { TTD_HEXES, type TtdCamelColour, type TtdRiderColour, type TtdWaterValue } from 'shared';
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
  ttdHexCenter,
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
  hexes: readonly TtdBoardHex[];
  /** playerId → rider colour for ownership rings / leaders */
  riderByPlayer: Record<string, TtdRiderColour>;
  smallMap?: boolean;
  legalHexIds?: readonly number[];
  selectedHexId?: number | null;
  showWaterValues?: boolean;
  showLabels?: boolean;
  onHexClick?: (hexId: number) => void;
};

function hexPolygonPoints(orientation: 'pointy' | 'flat'): string {
  // Unit hex centered at 50,50 in a 100×100 viewBox
  const pts: string[] = [];
  for (let i = 0; i < 6; i += 1) {
    const angle = ((orientation === 'pointy' ? 30 : 0) + i * 60) * (Math.PI / 180);
    const x = 50 + 48 * Math.cos(angle);
    const y = 50 + 48 * Math.sin(angle);
    pts.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }
  return pts.join(' ');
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
      <span className={cn(animate && mounted.current && 'ttd-token--enter')} style={style}>
        {fallback}
      </span>
    );
  }
  return (
    <img
      className={cn(className, animate && mounted.current && 'ttd-token--enter')}
      style={style}
      src={src}
      alt=""
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
}

export function ThroughTheDesertBoard({
  layout = DEFAULT_THROUGH_THE_DESERT_LAYOUT,
  hexes,
  riderByPlayer,
  smallMap = false,
  legalHexIds = [],
  selectedHexId = null,
  showWaterValues = false,
  showLabels = false,
  onHexClick,
}: Props) {
  const legal = new Set(legalHexIds);
  const byId = new Map(hexes.map((h) => [h.id, h]));
  const poly = hexPolygonPoints(layout.orientation);
  const showArt =
    layout.showBoardImage &&
    layout.boardTheme !== 'none' &&
    Boolean(ttdBoardSrc(layout.boardTheme));

  const boardStyle: CSSProperties | undefined = showArt
    ? { backgroundImage: `url("${ttdBoardSrc(layout.boardTheme as 'day' | 'night')}")` }
    : undefined;

  const hexPct = layout.hexSize * 2; // diameter ≈ 2 * radius

  return (
    <div className={cn('ttd-board', showArt && 'ttd-board--has-art')} style={boardStyle}>
      <div className="ttd-board__field">
        {TTD_HEXES.map((meta) => {
          const state = byId.get(meta.id);
          const outOfPlay = smallMap && !meta.inSmallMap && meta.terrain !== 'mountain';
          const point = ttdHexCenter(layout, meta.q, meta.r);
          const isLegal = legal.has(meta.id);
          const selected = selectedHexId === meta.id;
          const terrain = meta.terrain;
          const clickable = Boolean(onHexClick) && !outOfPlay && terrain !== 'mountain';

          return (
            <button
              key={meta.id}
              type="button"
              className={cn(
                'ttd-hex',
                `ttd-hex--${terrain}`,
                outOfPlay && 'ttd-hex--out',
                state?.enclosed && 'ttd-hex--enclosed',
                isLegal && 'ttd-hex--legal',
                selected && 'ttd-hex--selected',
                clickable && 'ttd-hex--clickable',
              )}
              style={{
                left: `${point.left}%`,
                top: `${point.top}%`,
                width: `${hexPct}%`,
                aspectRatio: '1',
              }}
              disabled={!clickable}
              onClick={() => onHexClick?.(meta.id)}
              aria-label={`hex ${meta.id}`}
            >
              <svg className="ttd-hex__shape" viewBox="0 0 100 100" aria-hidden>
                <polygon points={poly} />
              </svg>
              {showLabels ? (
                <span className="absolute inset-0 grid place-items-center text-[0.45rem] opacity-60">
                  {meta.id}
                </span>
              ) : null}
            </button>
          );
        })}

        {hexes.map((hex) => {
          const meta = TTD_HEXES[hex.id];
          if (!meta) return null;
          if (smallMap && !meta.inSmallMap && meta.terrain !== 'mountain') return null;
          const point = ttdHexCenter(layout, meta.q, meta.r);

          return (
            <span key={`tok-${hex.id}`}>
              {hex.hasOasis ? (
                <ImgOrFallback
                  src={ttdOasisSrc()}
                  className="ttd-token"
                  style={{
                    left: `${point.left}%`,
                    top: `${point.top}%`,
                    width: `${layout.hexSize * 2 * (layout.oasisSize / 100)}%`,
                  }}
                  fallback={
                    <span
                      className="ttd-oasis-fallback"
                      style={{ left: `${point.left}%`, top: `${point.top}%` }}
                      aria-hidden
                    >
                      <svg viewBox="0 0 24 24" width="100%" height="100%">
                        <circle cx="12" cy="8" r="5" fill="#2f7d4a" />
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
                      ? ttdWaterSrc(hex.waterToken, layout.boardTheme === 'night' ? 'night' : 'day')
                      : ''
                  }
                  className="ttd-token"
                  style={{
                    left: `${point.left}%`,
                    top: `${point.top}%`,
                    width: `${layout.hexSize * 2 * (layout.waterSize / 100)}%`,
                  }}
                  fallback={
                    <span
                      className={cn(
                        'ttd-water-fallback',
                        !showWaterValues && 'ttd-water-fallback--hidden',
                      )}
                      style={{
                        left: `${point.left}%`,
                        top: `${point.top}%`,
                        width: `${layout.hexSize * 1.1}%`,
                        height: `${layout.hexSize * 1.1}%`,
                      }}
                    >
                      {showWaterValues && hex.waterToken ? hex.waterToken : '•'}
                    </span>
                  }
                />
              ) : null}

              {hex.piece ? (
                <CamelToken
                  colour={hex.piece.colour}
                  rider={riderByPlayer[hex.piece.playerId]}
                  isLeader={hex.piece.isLeader}
                  left={point.left}
                  top={point.top}
                  sizePct={layout.hexSize * 2 * (layout.camelSize / 100)}
                />
              ) : null}
            </span>
          );
        })}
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
  const ring = rider ? TTD_RIDER_HEX[rider] : '#fff';

  return (
    <ImgOrFallback
      src={src}
      className="ttd-token ttd-token--camel"
      animate
      style={{ left: `${left}%`, top: `${top}%`, width: `${sizePct}%` }}
      fallback={
        <span
          className={cn('ttd-camel-fallback', isLeader && 'ttd-camel-fallback--leader')}
          style={{
            left: `${left}%`,
            top: `${top}%`,
            width: `${sizePct}%`,
            height: `${sizePct * 0.85}%`,
            background: TTD_CAMEL_HEX[colour],
            color: ring,
          }}
        >
          <span className="ttd-camel-fallback__ring" style={{ borderColor: ring }} />
          {isLeader ? '★' : ''}
        </span>
      }
    />
  );
}
