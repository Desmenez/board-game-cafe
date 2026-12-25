/** Inline SVG cover — onError fallback when the Cloudinary catalog cover fails. */
export const GOODCRITTERS_COVER_DATA_URL =
  'data:image/svg+xml,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1a3a4a"/>
      <stop offset="55%" stop-color="#2d5a3d"/>
      <stop offset="100%" stop-color="#1e2f24"/>
    </linearGradient>
    <linearGradient id="neon" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f0c14b"/>
      <stop offset="100%" stop-color="#e85d4c"/>
    </linearGradient>
  </defs>
  <rect width="320" height="240" fill="url(#sky)"/>
  <circle cx="260" cy="48" r="28" fill="#f4e4a6" opacity="0.35"/>
  <rect x="24" y="150" width="272" height="58" rx="8" fill="#0f1c16" opacity="0.55"/>
  <g transform="translate(40 70)">
    <ellipse cx="36" cy="78" rx="28" ry="12" fill="#0a1210" opacity="0.45"/>
    <circle cx="36" cy="48" r="30" fill="#c45c4a"/>
    <circle cx="26" cy="42" r="4" fill="#1a1a1a"/>
    <circle cx="46" cy="42" r="4" fill="#1a1a1a"/>
    <path d="M24 58 Q36 68 48 58" stroke="#1a1a1a" stroke-width="3" fill="none"/>
  </g>
  <g transform="translate(120 55)">
    <ellipse cx="40" cy="90" rx="30" ry="12" fill="#0a1210" opacity="0.45"/>
    <circle cx="40" cy="52" r="34" fill="#4a7eb5"/>
    <circle cx="28" cy="46" r="4" fill="#1a1a1a"/>
    <circle cx="52" cy="46" r="4" fill="#1a1a1a"/>
    <rect x="22" y="62" width="36" height="8" rx="2" fill="#f0c14b"/>
  </g>
  <g transform="translate(210 75)">
    <ellipse cx="34" cy="72" rx="26" ry="11" fill="#0a1210" opacity="0.45"/>
    <circle cx="34" cy="44" r="28" fill="#6a9e5a"/>
    <circle cx="24" cy="38" r="3.5" fill="#1a1a1a"/>
    <circle cx="44" cy="38" r="3.5" fill="#1a1a1a"/>
    <path d="M22 54 Q34 62 46 54" stroke="#1a1a1a" stroke-width="2.5" fill="none"/>
  </g>
  <text x="160" y="210" text-anchor="middle" font-family="Georgia,serif" font-size="26" font-weight="700" fill="url(#neon)">GoodCritters</text>
</svg>`);
