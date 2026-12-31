import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { WavelengthLeftRight, WavelengthTarget, WavelengthTeam } from 'shared';
import { clampWavelengthPosition, wavelengthNeedleDegrees } from 'shared';
import { flyAnchor } from '../../../components/game-kit';
import { cn } from '../../../utils/cn';
import { DEFAULT_WAVELENGTH_LAYOUT, type WavelengthBoardLayout } from '../boardLayout';
import { WL_NEEDLE_RED, wlAnchor } from '../wavelengthView';
import '../wavelength.css';

export type WavelengthDeviceNeedle = { id: string; position: number; color: string };

type Props = {
  layout?: WavelengthBoardLayout;
  /** Layout lab only: a picture to trace the anchors over. */
  deviceUrl?: string;
  leftLabel?: string | null;
  rightLabel?: string | null;
  dial?: number | null;
  /** Colour of the main needle. */
  dialColor?: string;
  target?: WavelengthTarget | null;
  /** The screen is swung away and the 2 / 3 / 4 wedges show. */
  screenOpen?: boolean;
  scores?: Record<WavelengthTeam, number>;
  /** Hide the orange/purple pegs. Pairs mode scores live on the seats. */
  showTeamScores?: boolean;
  /** Shown in the track's place when there are no team pegs: rounds played so far. */
  rounds?: { current: number; total: number } | null;
  /** Extra needles drawn with the main dial. Used when every guesser reveals. */
  needles?: WavelengthDeviceNeedle[];
  /** Extra needles swing out from the middle when they first appear. */
  needlesEnter?: boolean;
  /** Ring the wedge the main needle stopped in. */
  markHit?: boolean;
  /** The opposing team's call, drawn beside the needle. */
  sideGuess?: {
    side: WavelengthLeftRight;
    team: WavelengthTeam;
    /** Null until the result is on show. */
    correct: boolean | null;
  } | null;
  interactive?: boolean;
  showGuides?: boolean;
  onDialChange?: (position: number) => void;
};

const FACE_R = 41.2;
const WEDGE_R = 40.4;
const LABEL_R = 37.1;
const SCALLOP_R = 45.2;
const SCALLOP_TEETH = 15;
const SCALLOP_DEPTH = 3.8;
const BASE_BOTTOM = 68;
/** The wheel is drawn in a 100-wide box this tall; its hub sits at (50, 50). */
const WHEEL_BOX_H = 70;
const BASE_CORNER = 4;
const GUESS_R = 45.4;
/** How long a needle takes to cross the whole dial. */
const FULL_SWEEP_MS = 2600;
const SEND_EVERY_MS = 50;

const SCREEN_STARS: ReadonlyArray<{ x: number; y: number; r: number }> = [
  { x: 22, y: 41, r: 0.5 },
  { x: 30, y: 27, r: 0.7 },
  { x: 38, y: 38, r: 0.4 },
  { x: 44, y: 18, r: 0.55 },
  { x: 55, y: 30, r: 0.45 },
  { x: 62, y: 16, r: 0.6 },
  { x: 68, y: 38, r: 0.4 },
  { x: 76, y: 28, r: 0.7 },
  { x: 81, y: 43, r: 0.45 },
];

function overlayBox(box: {
  left: number;
  top: number;
  width: number;
  height: number;
}): CSSProperties {
  return {
    left: `${box.left}%`,
    top: `${box.top}%`,
    width: `${box.width}%`,
    height: `${box.height}%`,
  };
}

function polar(pos: number, radius: number): { x: number; y: number } {
  const theta = Math.PI * (1 - pos);
  return { x: 50 + radius * Math.cos(theta), y: 50 - radius * Math.sin(theta) };
}

function pieSlice(from: number, to: number, radius: number): string {
  const start = Math.min(1, Math.max(0, from));
  const end = Math.min(1, Math.max(0, to));
  if (end <= start) return '';
  const a = polar(start, radius);
  const b = polar(end, radius);
  return `M 50 50 L ${a.x.toFixed(2)} ${a.y.toFixed(2)} A ${radius} ${radius} 0 0 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)} Z`;
}

/** The half dial with its scalloped rim, standing on the base that holds the card. */
function bodyPath(): string {
  const parts: string[] = [`M ${(50 - SCALLOP_R).toFixed(2)} 50`];
  for (let i = 0; i < SCALLOP_TEETH; i += 1) {
    const a0 = Math.PI * (1 + i / SCALLOP_TEETH);
    const a1 = Math.PI * (1 + (i + 1) / SCALLOP_TEETH);
    const mid = (a0 + a1) / 2;
    const xm = 50 + (SCALLOP_R + SCALLOP_DEPTH) * Math.cos(mid);
    const ym = 50 + (SCALLOP_R + SCALLOP_DEPTH) * Math.sin(mid);
    const x1 = 50 + SCALLOP_R * Math.cos(a1);
    const y1 = 50 + SCALLOP_R * Math.sin(a1);
    parts.push(`Q ${xm.toFixed(2)} ${ym.toFixed(2)} ${x1.toFixed(2)} ${y1.toFixed(2)}`);
  }
  const right = 50 + SCALLOP_R;
  const left = 50 - SCALLOP_R;
  parts.push(
    `L ${right} ${BASE_BOTTOM - BASE_CORNER}`,
    `Q ${right} ${BASE_BOTTOM} ${right - BASE_CORNER} ${BASE_BOTTOM}`,
    `L ${left + BASE_CORNER} ${BASE_BOTTOM}`,
    `Q ${left} ${BASE_BOTTOM} ${left} ${BASE_BOTTOM - BASE_CORNER}`,
    'Z',
  );
  return parts.join(' ');
}

function arcPath(radius: number): string {
  return `M ${50 - radius} 50 A ${radius} ${radius} 0 0 1 ${50 + radius} 50`;
}

function halfDiscPath(radius: number): string {
  return `${arcPath(radius)} Z`;
}

function pointerToDial(
  clientX: number,
  clientY: number,
  board: HTMLElement,
  layout: WavelengthBoardLayout,
): number {
  const rect = board.getBoundingClientRect();
  const originX = rect.left + (layout.dialOrigin.left / 100) * rect.width;
  const originY = rect.top + (layout.dialOrigin.top / 100) * rect.height;
  const deg = (Math.atan2(clientX - originX, -(clientY - originY)) * 180) / Math.PI;
  const clamped = Math.min(90, Math.max(-90, deg));
  return (clamped + 90) / 180;
}

function WavelengthNeedle({
  dial,
  layout,
  color,
  anchor,
  instant = false,
  enter = false,
}: {
  dial: number;
  layout: WavelengthBoardLayout;
  color: string;
  anchor: string;
  /** Follows the pointer: no easing. */
  instant?: boolean;
  /** Swings out from the middle on its first frame. */
  enter?: boolean;
}) {
  // A far jump (another player's move arriving) turns slowly enough to follow; a
  // stream of small steps keeps up with the hand that is dragging.
  const [shown, setShown] = useState(dial);
  const [turnMs, setTurnMs] = useState(0);
  if (dial !== shown) {
    setShown(dial);
    setTurnMs(instant ? 0 : Math.min(1300, Math.max(140, Math.abs(dial - shown) * FULL_SWEEP_MS)));
  }

  return (
    <div
      className={cn('wl-overlay wl-needle', enter && 'wl-needle--enter')}
      style={
        {
          left: `${layout.dialOrigin.left}%`,
          top: `${layout.dialOrigin.top}%`,
          width: `${layout.needleSize * 0.075}%`,
          height: `${layout.needleSize}%`,
          '--wl-deg': `${wavelengthNeedleDegrees(dial)}deg`,
          '--wl-turn-ms': `${turnMs}ms`,
        } as CSSProperties
      }
    >
      <svg className="wl-needle__shaft" viewBox="0 0 24 104" preserveAspectRatio="none" aria-hidden>
        <polygon className="wl-needle__outline" points="12,3 23,102 1,102" />
        <polygon className="wl-needle__body" fill={color} points="12,3 23,102 1,102" />
      </svg>
      <span className="wl-needle__tip" {...flyAnchor(anchor)} />
    </div>
  );
}

export function WavelengthDevice({
  layout = DEFAULT_WAVELENGTH_LAYOUT,
  deviceUrl = '',
  leftLabel,
  rightLabel,
  dial,
  dialColor = WL_NEEDLE_RED,
  target,
  screenOpen = false,
  scores = { orange: 0, purple: 1 },
  showTeamScores = true,
  rounds = null,
  needles = [],
  needlesEnter = false,
  markHit = false,
  sideGuess = null,
  interactive = false,
  showGuides = false,
  onDialChange,
}: Props) {
  const fieldRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const lastSent = useRef(0);
  const releaseTimer = useRef<number | null>(null);
  const uid = useId().replace(/:/g, '');
  const clipId = `wl-face-${uid}`;

  // My own drag is drawn at once; the server's echo would lag a frame or two behind.
  const [held, setHeld] = useState<number | null>(null);
  const [grabbing, setGrabbing] = useState(false);
  const canTurn = interactive && onDialChange != null;
  const shownDial = canTurn && held != null ? held : dial;

  // The wedges stay under the screen while it closes on the round just played.
  const [lastTarget, setLastTarget] = useState<WavelengthTarget | null>(target ?? null);
  if (target != null && target !== lastTarget) setLastTarget(target);
  const drawnTarget = target ?? lastTarget;

  useEffect(
    () => () => {
      if (releaseTimer.current != null) window.clearTimeout(releaseTimer.current);
    },
    [],
  );

  const turnTo = useCallback(
    (position: number, force: boolean) => {
      if (!onDialChange) return;
      const next = clampWavelengthPosition(position);
      setHeld(next);
      const now = performance.now();
      if (!force && now - lastSent.current < SEND_EVERY_MS) return;
      lastSent.current = now;
      onDialChange(next);
    },
    [onDialChange],
  );

  const turnToPointer = (event: ReactPointerEvent<HTMLDivElement>, force: boolean) => {
    if (!fieldRef.current) return;
    turnTo(pointerToDial(event.clientX, event.clientY, fieldRef.current, layout), force);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!canTurn) return;
    if (releaseTimer.current != null) window.clearTimeout(releaseTimer.current);
    dragging.current = true;
    setGrabbing(true);
    event.currentTarget.setPointerCapture(event.pointerId);
    turnToPointer(event, true);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    turnToPointer(event, false);
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    dragging.current = false;
    setGrabbing(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    turnToPointer(event, true);
    // Hand back to the server's value once its echo of the last position is in.
    releaseTimer.current = window.setTimeout(() => setHeld(null), 600);
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!canTurn) return;
    const step = event.shiftKey ? 0.05 : 0.01;
    const from = shownDial ?? 0.5;
    let next: number | null = null;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next = from - step;
    else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next = from + step;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = 1;
    if (next == null) return;
    event.preventDefault();
    if (releaseTimer.current != null) window.clearTimeout(releaseTimer.current);
    turnTo(next, true);
    releaseTimer.current = window.setTimeout(() => setHeld(null), 600);
  };

  const frame = useMemo(() => ({ body: bodyPath(), face: halfDiscPath(FACE_R) }), []);

  const wedges = useMemo(() => {
    if (!drawnTarget) return null;
    const { center, halfWidth2, halfWidth3, halfWidth4 } = drawnTarget;
    const slices = [
      { id: '2', half: halfWidth2, fill: 'var(--wl-band-2)' },
      { id: '3', half: halfWidth3, fill: 'var(--wl-band-3)' },
      { id: '4', half: halfWidth4, fill: 'var(--wl-band-4)' },
    ]
      .map((band) => ({
        id: band.id,
        fill: band.fill,
        d: pieSlice(center - band.half, center + band.half, WEDGE_R),
      }))
      .filter((slice) => slice.d);
    const labels = [
      { id: '2l', score: 2, from: center - halfWidth2, to: center - halfWidth3 },
      { id: '3l', score: 3, from: center - halfWidth3, to: center - halfWidth4 },
      { id: '4', score: 4, from: center - halfWidth4, to: center + halfWidth4 },
      { id: '3r', score: 3, from: center + halfWidth4, to: center + halfWidth3 },
      { id: '2r', score: 2, from: center + halfWidth3, to: center + halfWidth2 },
    ].flatMap((band) => {
      const from = Math.min(1, Math.max(0, band.from));
      const to = Math.min(1, Math.max(0, band.to));
      if (to - from < 0.012) return [];
      return [{ id: band.id, score: band.score, from, to, ...polar((from + to) / 2, LABEL_R) }];
    });
    return { slices, labels };
  }, [drawnTarget]);

  const needleVisible = shownDial != null;
  const wheelSize = layout.dialRadius * 2;
  const orangeSlot = Math.min(10, scores.orange);
  const purpleSlot = Math.min(10, scores.purple);
  const tiedOnTrack = orangeSlot === purpleSlot;
  const hitDial = markHit && shownDial != null ? shownDial : null;
  const guessAt =
    sideGuess && shownDial != null
      ? polar(
          Math.min(
            0.985,
            Math.max(0.015, shownDial + (sideGuess.side === 'left' ? -0.075 : 0.075)),
          ),
          GUESS_R,
        )
      : null;

  return (
    <div
      className="wl-device wl-art"
      data-screen={screenOpen ? 'open' : 'closed'}
      style={deviceUrl.trim() ? { backgroundImage: `url("${deviceUrl.trim()}")` } : undefined}
    >
      <div
        ref={fieldRef}
        className={cn('wl-device__field', canTurn && 'wl-device__field--turn')}
        data-grabbing={grabbing || undefined}
        role={canTurn ? 'slider' : undefined}
        tabIndex={canTurn ? 0 : undefined}
        aria-label={canTurn ? 'ตำแหน่งเข็มบนสเปกตรัม' : undefined}
        aria-valuemin={canTurn ? 0 : undefined}
        aria-valuemax={canTurn ? 100 : undefined}
        aria-valuenow={canTurn ? Math.round((shownDial ?? 0.5) * 100) : undefined}
        aria-valuetext={
          canTurn
            ? `${Math.round((shownDial ?? 0.5) * 100)}% จาก ${leftLabel ?? 'ซ้าย'} ไป ${rightLabel ?? 'ขวา'}`
            : undefined
        }
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
      >
        <div
          className="wl-overlay wl-wheel"
          style={{
            left: `${layout.dialOrigin.left}%`,
            top: `${layout.dialOrigin.top}%`,
            width: `${wheelSize}%`,
          }}
        >
          <svg viewBox={`0 0 100 ${WHEEL_BOX_H}`} aria-hidden>
            <defs>
              <clipPath id={clipId}>
                <path d={frame.face} />
              </clipPath>
            </defs>
            <path className="wl-wheel__body" d={frame.body} />
            <path className="wl-wheel__face" d={frame.face} />
            <g clipPath={`url(#${clipId})`}>
              {wedges?.slices.map((slice) => (
                <path key={slice.id} d={slice.d} fill={slice.fill} />
              ))}
              {wedges?.labels.map((label) => (
                <text
                  key={label.id}
                  className="wl-wedge-label"
                  data-hit={
                    hitDial != null && hitDial >= label.from && hitDial <= label.to
                      ? 'true'
                      : undefined
                  }
                  x={label.x}
                  y={label.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize="5.6"
                >
                  {label.score}
                </text>
              ))}
              {/* The screen: a half disc that turns about the hub, down into the base. */}
              <g className="wl-screen">
                <path className="wl-screen__panel" d={frame.face} />
                <path className="wl-screen__arc" d={arcPath(30)} />
                <path className="wl-screen__arc" d={arcPath(19)} />
                {SCREEN_STARS.map((star) => (
                  <circle
                    key={`${star.x}-${star.y}`}
                    className="wl-screen__star"
                    cx={star.x}
                    cy={star.y}
                    r={star.r}
                  />
                ))}
              </g>
            </g>
            <path className="wl-wheel__rim" d={arcPath(FACE_R)} />
            {guessAt && sideGuess ? (
              <g
                className="wl-guess"
                data-team={sideGuess.team}
                data-correct={sideGuess.correct ?? undefined}
                transform={`translate(${guessAt.x.toFixed(2)} ${guessAt.y.toFixed(2)})`}
                {...flyAnchor(wlAnchor.guess)}
              >
                <circle className="wl-guess__disc" r="3.5" />
                <path
                  className="wl-guess__arrow"
                  d={
                    sideGuess.side === 'left'
                      ? 'M 1 -1.7 L -1.1 0 L 1 1.7'
                      : 'M -1 -1.7 L 1.1 0 L -1 1.7'
                  }
                />
              </g>
            ) : null}
          </svg>
        </div>

        {needleVisible ? (
          <WavelengthNeedle
            dial={shownDial ?? 0.5}
            layout={layout}
            color={dialColor}
            anchor={wlAnchor.tip('main')}
            instant={held != null}
          />
        ) : null}
        {needles.map((needle) => (
          <WavelengthNeedle
            key={needle.id}
            dial={needle.position}
            layout={layout}
            color={needle.color}
            anchor={wlAnchor.tip(needle.id)}
            enter={needlesEnter}
          />
        ))}

        <div
          className="wl-overlay wl-hub"
          style={{
            left: `${layout.dialOrigin.left}%`,
            top: `${layout.dialOrigin.top}%`,
          }}
          aria-hidden
          {...flyAnchor(wlAnchor.hub)}
        />

        <div className="wl-overlay wl-card" style={overlayBox(layout.cardSlot)}>
          <span className="wl-card__end wl-card__end--left">
            <span className="wl-card__arrow" aria-hidden>
              ◀
            </span>
            <span className="wl-card__text">{leftLabel ?? '—'}</span>
          </span>
          <span className="wl-card__end wl-card__end--right">
            <span className="wl-card__text">{rightLabel ?? '—'}</span>
            <span className="wl-card__arrow" aria-hidden>
              ▶
            </span>
          </span>
        </div>

        {showTeamScores ? (
          <div
            className="wl-overlay wl-score"
            style={overlayBox(layout.scoreTrack)}
            role="img"
            aria-label={`ทีมส้ม ${scores.orange} แต้ม ทีมม่วง ${scores.purple} แต้ม`}
          >
            <div className="wl-score__plate" />
            <div className="wl-score__rail" />
            <div className="wl-score__marks">
              {Array.from({ length: 11 }, (_, point) => (
                <span
                  key={point}
                  className="wl-score__tick"
                  style={{ left: `${(point / 10) * 100}%` }}
                >
                  {point}
                </span>
              ))}
              <span
                className={cn(
                  'wl-score__pawn',
                  'wl-score__pawn--orange',
                  tiedOnTrack && 'wl-score__pawn--shift-left',
                )}
                style={{ left: `${(orangeSlot / 10) * 100}%` }}
                {...flyAnchor(wlAnchor.pawn('orange'))}
              />
              <span
                className={cn(
                  'wl-score__pawn',
                  'wl-score__pawn--purple',
                  tiedOnTrack && 'wl-score__pawn--shift-right',
                )}
                style={{ left: `${(purpleSlot / 10) * 100}%` }}
                {...flyAnchor(wlAnchor.pawn('purple'))}
              />
            </div>
          </div>
        ) : rounds ? (
          <div
            className="wl-overlay wl-rounds"
            style={overlayBox(layout.scoreTrack)}
            role="img"
            aria-label={`รอบ ${rounds.current} จาก ${rounds.total}`}
          >
            <span className="wl-rounds__label">รอบ</span>
            <span className="wl-rounds__pips">
              {Array.from({ length: rounds.total }, (_, index) => (
                <span
                  key={index}
                  className="wl-rounds__pip"
                  data-state={
                    index + 1 < rounds.current
                      ? 'done'
                      : index + 1 === rounds.current
                        ? 'now'
                        : 'next'
                  }
                />
              ))}
            </span>
            <span className="wl-rounds__count">
              {rounds.current}/{rounds.total}
            </span>
          </div>
        ) : null}

        {showGuides ? (
          <>
            <div
              className="wl-overlay wl-guide wl-guide--circle"
              style={{
                left: `${layout.dialOrigin.left}%`,
                top: `${layout.dialOrigin.top}%`,
                width: `${wheelSize}%`,
              }}
            />
            <div
              className="wl-overlay wl-guide--origin"
              style={{
                left: `${layout.dialOrigin.left}%`,
                top: `${layout.dialOrigin.top}%`,
              }}
            />
            <div className="wl-overlay wl-guide" style={overlayBox(layout.cardSlot)} />
            <div className="wl-overlay wl-guide" style={overlayBox(layout.scoreTrack)} />
          </>
        ) : null}
      </div>
    </div>
  );
}
