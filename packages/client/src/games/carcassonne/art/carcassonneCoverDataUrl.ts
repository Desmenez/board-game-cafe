/** Inline SVG cover — onError fallback when the Cloudinary catalog cover fails. */
export const CARCASSONNE_COVER_DATA_URL =
  'data:image/svg+xml,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#7eb6d9"/>
      <stop offset="100%" stop-color="#c5d86d"/>
    </linearGradient>
  </defs>
  <rect width="320" height="240" fill="url(#g)"/>
  <g transform="translate(36 44)">
    <rect width="88" height="88" fill="#c5d86d" stroke="#3d2914" stroke-width="3"/>
    <polygon points="0,0 88,0 62,30 26,30" fill="#c4a574" stroke="#8b6914"/>
    <line x1="0" y1="44" x2="88" y2="44" stroke="#6b5b4a" stroke-width="10"/>
    <rect x="2" y="2" width="12" height="12" fill="#3d2914"/>
  </g>
  <g transform="translate(140 52)">
    <rect width="80" height="80" fill="#c5d86d" stroke="#5a4a32" stroke-width="2"/>
    <path d="M80 40 Q40 40 40 80" fill="none" stroke="#6b5b4a" stroke-width="10"/>
  </g>
  <g transform="translate(230 60)">
    <rect width="70" height="70" fill="#c5d86d" stroke="#5a4a32" stroke-width="2"/>
    <rect x="23" y="23" width="24" height="24" fill="#8b4513"/>
    <polygon points="20,25 35,12 50,25" fill="#6d4c41"/>
  </g>
  <text x="160" y="210" text-anchor="middle" font-family="Georgia,serif" font-size="28" font-weight="700" fill="#2c1810">Carcassonne</text>
</svg>`);
