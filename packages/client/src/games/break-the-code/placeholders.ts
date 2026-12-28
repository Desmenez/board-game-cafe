import type { BtcTileColor } from 'shared';

/** SVG cover used only as onError / catalog fallback. */
export const BTC_COVER_DATA_URL =
  'data:image/svg+xml,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1a2332"/>
      <stop offset="55%" stop-color="#2c3e50"/>
      <stop offset="100%" stop-color="#0f1720"/>
    </linearGradient>
  </defs>
  <rect width="320" height="240" fill="url(#g)"/>
  <circle cx="160" cy="100" r="48" fill="none" stroke="#1C6E30" stroke-width="4"/>
  <text x="160" y="108" text-anchor="middle" font-family="Georgia,serif" font-size="36" font-weight="700" fill="#E7F0D4">?</text>
  <text x="160" y="190" text-anchor="middle" font-family="Georgia,serif" font-size="22" font-weight="700" fill="#f0e6d2">Break the Code</text>
  <text x="160" y="214" text-anchor="middle" font-family="Tahoma,sans-serif" font-size="14" fill="#a8b4c0">ถอดรหัส</text>
</svg>`);

const QUESTION_LINES = Array.from({ length: 10 }, (_, i) => {
  const y = 48 + i * 28;
  return `<line x1="48" y1="${y}" x2="991" y2="${y}" stroke="#c5d6a8" stroke-width="2"/>`;
}).join('');

const GEAR_TEETH = [0, 45, 90, 135, 180, 225, 270, 315]
  .map((deg) => `<rect x="-8" y="-62" width="16" height="24" rx="3" transform="rotate(${deg})"/>`)
  .join('');

/** CSS/SVG fallback for question-card-front (landscape, pale green #E7F0D4). */
export const BTC_QUESTION_BLANK_DATA_URL =
  'data:image/svg+xml,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1039 744">
  <rect width="1039" height="744" rx="36" fill="#E7F0D4" stroke="#7a9a5a" stroke-width="8"/>
  ${QUESTION_LINES}
  <g transform="translate(520 640)" fill="#1C6E30" opacity="0.45">
    <circle r="48" fill="none" stroke="#1C6E30" stroke-width="10"/>
    <circle r="16"/>
    ${GEAR_TEETH}
  </g>
</svg>`);

export const BTC_QUESTION_BACK_DATA_URL =
  'data:image/svg+xml,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1039 744">
  <rect width="1039" height="744" rx="36" fill="#1f2a38" stroke="#1C6E30" stroke-width="8"/>
  <text x="520" y="400" text-anchor="middle" font-family="Georgia,serif" font-size="160" fill="#1C6E30">5</text>
</svg>`);

export const BTC_TILE_BACK_DATA_URL =
  'data:image/svg+xml,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 100">
  <rect width="80" height="100" rx="8" fill="#2a3340" stroke="#8a9aab" stroke-width="2"/>
  <text x="40" y="58" text-anchor="middle" font-family="Georgia,serif" font-size="28" fill="#8a9aab">?</text>
</svg>`);

const TILE_FILL: Record<BtcTileColor, { bg: string; fg: string; stroke: string }> = {
  black: { bg: '#1a1a1a', fg: '#f5f5f5', stroke: '#444' },
  white: { bg: '#f7f7f2', fg: '#1a1a1a', stroke: '#bbb' },
  green: { bg: '#1f6b3a', fg: '#f5fff8', stroke: '#0d3d20' },
};

export function btcTilePlaceholderDataUrl(color: BtcTileColor, value: number): string {
  const c = TILE_FILL[color];
  return (
    'data:image/svg+xml,' +
    encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 100">
  <rect width="80" height="100" rx="8" fill="${c.bg}" stroke="${c.stroke}" stroke-width="3"/>
  <text x="40" y="62" text-anchor="middle" font-family="Georgia,serif" font-size="42" font-weight="700" fill="${c.fg}">${value}</text>
</svg>`)
  );
}
