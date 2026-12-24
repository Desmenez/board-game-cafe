import { useState } from 'react';
import type { CarcassonneArtKey, CarcassonneRotation, CarcassonneTileLetter } from 'shared';
import { carcassonneDisplayRotation, getCarcassonneTileArt, getTileDef } from 'shared';
import { carcassonneTileImageUrl } from './tileArtMap';

const FIELD = '#c5d86d';
const CITY = '#c4a574';
const CITY_STROKE = '#8b6914';
const ROAD = '#e8dcc8';
const ROAD_STROKE = '#6b5b4a';
const CLOISTER = '#8b4513';
const PENNANT = '#2b6cb0';

type Props = {
  letter: CarcassonneTileLetter;
  /** Unique face; when omitted, SVG fallback only. */
  artKey?: CarcassonneArtKey | string;
  rotation?: CarcassonneRotation;
  className?: string;
  /** Mark the physical start tile (darker back stripe). */
  isStart?: boolean;
};

/** Draw a city segment covering given unrotated edges (0=N,1=E,2=S,3=W). */
function CityWedge({ edges, pennant }: { edges: number[]; pennant: boolean }) {
  const set = new Set(edges);
  const mid: Record<number, [number, number]> = {
    0: [50, 18],
    1: [82, 50],
    2: [50, 82],
    3: [18, 50],
  };

  if (edges.length === 4) {
    return (
      <g>
        <rect
          x={0}
          y={0}
          width={100}
          height={100}
          fill={CITY}
          stroke={CITY_STROKE}
          strokeWidth={1.5}
        />
        {pennant ? <Pennant cx={50} cy={50} /> : null}
      </g>
    );
  }

  if (edges.length === 1) {
    const e = edges[0]!;
    const shapes: Record<number, string> = {
      0: '0,0 100,0 70,35 30,35',
      1: '100,0 100,100 65,70 65,30',
      2: '0,100 100,100 70,65 30,65',
      3: '0,0 0,100 35,70 35,30',
    };
    return (
      <g>
        <polygon points={shapes[e]} fill={CITY} stroke={CITY_STROKE} strokeWidth={1.2} />
        {pennant ? <Pennant cx={mid[e]![0]} cy={mid[e]![1]} /> : null}
      </g>
    );
  }

  if (edges.length === 2 && Math.abs(edges[0]! - edges[1]!) === 2) {
    const e0 = edges[0]!;
    if (e0 === 0 || e0 === 2) {
      return (
        <g>
          <rect
            x={20}
            y={0}
            width={60}
            height={100}
            fill={CITY}
            stroke={CITY_STROKE}
            strokeWidth={1.2}
          />
          {pennant ? <Pennant cx={50} cy={50} /> : null}
        </g>
      );
    }
    return (
      <g>
        <rect
          x={0}
          y={20}
          width={100}
          height={60}
          fill={CITY}
          stroke={CITY_STROKE}
          strokeWidth={1.2}
        />
        {pennant ? <Pennant cx={50} cy={50} /> : null}
      </g>
    );
  }

  if (edges.length === 2) {
    const key = [...edges].sort().join('');
    const cornerShapes: Record<string, string> = {
      '03': '0,0 100,0 65,30 30,65 0,100',
      '01': '0,0 100,0 100,100 70,65 65,30',
      '12': '100,0 100,100 0,100 30,65 65,30',
      '23': '0,0 0,100 100,100 70,65 35,30',
    };
    const poly = cornerShapes[key] ?? '50,50 0,0 100,0';
    return (
      <g>
        <polygon points={poly} fill={CITY} stroke={CITY_STROKE} strokeWidth={1.2} />
        {pennant ? <Pennant cx={50} cy={50} /> : null}
      </g>
    );
  }

  if (edges.length === 3) {
    const missing = [0, 1, 2, 3].find((e) => !set.has(e)) ?? 2;
    const fieldCut: Record<number, string> = {
      0: '30,0 70,0 62,38 38,38',
      1: '100,30 100,70 62,62 62,38',
      2: '30,100 70,100 62,62 38,62',
      3: '0,30 0,70 38,62 38,38',
    };
    return (
      <g>
        <rect x={0} y={0} width={100} height={100} fill={CITY} />
        <polygon points={fieldCut[missing]} fill={FIELD} />
        <rect
          x={0}
          y={0}
          width={100}
          height={100}
          fill="none"
          stroke={CITY_STROKE}
          strokeWidth={1.2}
        />
        {pennant ? <Pennant cx={50} cy={50} /> : null}
      </g>
    );
  }

  return null;
}

function Pennant({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g transform={`translate(${cx} ${cy})`}>
      <polygon points="0,-7 6,5 -6,5" fill={PENNANT} stroke="#1a365d" strokeWidth={0.6} />
    </g>
  );
}

function RoadPath({ edges }: { edges: number[] }) {
  const mid: Record<number, [number, number]> = {
    0: [50, 0],
    1: [100, 50],
    2: [50, 100],
    3: [0, 50],
  };
  if (edges.length === 1) {
    const [x, y] = mid[edges[0]!]!;
    return (
      <line
        x1={50}
        y1={50}
        x2={x}
        y2={y}
        stroke={ROAD_STROKE}
        strokeWidth={10}
        strokeLinecap="butt"
      />
    );
  }
  if (edges.length === 2) {
    const [a, b] = edges;
    const [x1, y1] = mid[a!]!;
    const [x2, y2] = mid[b!]!;
    const opposite = Math.abs(a! - b!) === 2;
    if (opposite) {
      return (
        <line
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke={ROAD_STROKE}
          strokeWidth={10}
          strokeLinecap="butt"
        />
      );
    }
    return (
      <path
        d={`M ${x1} ${y1} Q 50 50 ${x2} ${y2}`}
        fill="none"
        stroke={ROAD_STROKE}
        strokeWidth={10}
        strokeLinecap="butt"
      />
    );
  }
  return (
    <g>
      {edges.map((e) => {
        const [x, y] = mid[e]!;
        return (
          <line
            key={e}
            x1={50}
            y1={50}
            x2={x}
            y2={y}
            stroke={ROAD_STROKE}
            strokeWidth={10}
            strokeLinecap="butt"
          />
        );
      })}
      <circle cx={50} cy={50} r={9} fill="#a07850" stroke="#5c4030" strokeWidth={1} />
    </g>
  );
}

function CloisterMark() {
  return (
    <g>
      <rect
        x={38}
        y={38}
        width={24}
        height={24}
        rx={2}
        fill={CLOISTER}
        stroke="#3e2723"
        strokeWidth={1}
      />
      <polygon points="36,40 50,28 64,40" fill="#6d4c41" stroke="#3e2723" strokeWidth={1} />
      <rect x={47} y={48} width={6} height={14} fill="#d7ccc8" />
    </g>
  );
}

function SvgTileFace({ letter, isStart }: { letter: CarcassonneTileLetter; isStart?: boolean }) {
  const def = getTileDef(letter);
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden>
      <rect width={100} height={100} fill={FIELD} />
      {def.cities.map((c, i) => (
        <CityWedge key={`c-${i}`} edges={c.edges} pennant={c.pennant} />
      ))}
      {def.roads.map((r, i) => (
        <g key={`r-${i}`}>
          <RoadPath edges={r.edges} />
          {r.edges.length === 2 && Math.abs(r.edges[0]! - r.edges[1]!) === 2 ? (
            <line
              x1={r.edges.includes(0) || r.edges.includes(2) ? 50 : 8}
              y1={r.edges.includes(0) || r.edges.includes(2) ? 8 : 50}
              x2={r.edges.includes(0) || r.edges.includes(2) ? 50 : 92}
              y2={r.edges.includes(0) || r.edges.includes(2) ? 92 : 50}
              stroke={ROAD}
              strokeWidth={3}
              strokeDasharray="4 5"
            />
          ) : null}
        </g>
      ))}
      {def.cloister ? <CloisterMark /> : null}
      <rect
        x={0.5}
        y={0.5}
        width={99}
        height={99}
        fill="none"
        stroke={isStart ? '#3d2914' : '#5a4a32'}
        strokeWidth={isStart ? 3 : 1.5}
      />
      {isStart ? (
        <rect x={2} y={2} width={12} height={12} fill="#3d2914" opacity={0.85} rx={1} />
      ) : null}
      <text
        x={96}
        y={96}
        textAnchor="end"
        fontSize={9}
        fill="#4a5568"
        fontFamily="ui-monospace, monospace"
        opacity={0.7}
      >
        {letter}
      </text>
    </svg>
  );
}

export function CarcassonneTileFace({ letter, artKey, rotation = 0, className, isStart }: Props) {
  const [imgFailed, setImgFailed] = useState(false);
  const imageUrl = artKey && !imgFailed ? carcassonneTileImageUrl(artKey) : null;
  const artBase = artKey
    ? (() => {
        try {
          return getCarcassonneTileArt(artKey).artBaseRotation;
        } catch {
          return 0 as CarcassonneRotation;
        }
      })()
    : (0 as CarcassonneRotation);
  const displayRot = imageUrl ? carcassonneDisplayRotation(rotation, artBase) : rotation;
  const rotDeg = displayRot * 90;

  return (
    <div
      className={className}
      style={{
        transform: rotDeg ? `rotate(${rotDeg}deg)` : undefined,
        transformOrigin: 'center',
      }}
      data-cc-tile={letter}
      data-cc-art={artKey ?? ''}
      data-cc-rot={rotation}
      data-cc-display-rot={displayRot}
    >
      {imageUrl ? (
        <img
          src={imageUrl}
          alt=""
          draggable={false}
          className="h-full w-full object-cover"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <SvgTileFace letter={letter} isStart={isStart} />
      )}
    </div>
  );
}

/** Catalog / lobby SVG cover (no Cloudinary). Prefer `CARCASSONNE_COVER_DATA_URL` for <img>. */
export function CarcassonneCoverSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 240" className={className} role="img" aria-label="Carcassonne">
      <defs>
        <linearGradient id="cc-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7eb6d9" />
          <stop offset="100%" stopColor="#c5d86d" />
        </linearGradient>
      </defs>
      <rect width={320} height={240} fill="url(#cc-sky)" />
      <g transform="translate(36 44)">
        <rect width={88} height={88} fill={FIELD} stroke="#3d2914" strokeWidth={3} />
        <polygon points="0,0 88,0 62,30 26,30" fill={CITY} stroke={CITY_STROKE} />
        <line x1={0} y1={44} x2={88} y2={44} stroke={ROAD_STROKE} strokeWidth={10} />
        <rect x={2} y={2} width={12} height={12} fill="#3d2914" />
      </g>
      <g transform="translate(140 52)">
        <rect width={80} height={80} fill={FIELD} stroke="#5a4a32" strokeWidth={2} />
        <path d="M80 40 Q40 40 40 80" fill="none" stroke={ROAD_STROKE} strokeWidth={10} />
      </g>
      <g transform="translate(230 60)">
        <rect width={70} height={70} fill={FIELD} stroke="#5a4a32" strokeWidth={2} />
        <rect x={23} y={23} width={24} height={24} fill={CLOISTER} />
        <polygon points="20,25 35,12 50,25" fill="#6d4c41" />
      </g>
      <text
        x={160}
        y={210}
        textAnchor="middle"
        fontFamily="Georgia, serif"
        fontSize={28}
        fontWeight={700}
        fill="#2c1810"
      >
        Carcassonne
      </text>
    </svg>
  );
}
