import type { DvhColor, DvhValue } from 'shared';
import { DVH_COLOR_HEX } from 'shared';

/** SVG cover used only as onError / catalog fallback. */
export const DVH_COVER_DATA_URL =
  'data:image/svg+xml,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1a1218"/>
      <stop offset="55%" stop-color="#3a1f2a"/>
      <stop offset="100%" stop-color="#0f1014"/>
    </linearGradient>
  </defs>
  <rect width="320" height="240" fill="url(#g)"/>
  <text x="160" y="105" text-anchor="middle" font-family="Georgia,serif" font-size="42" fill="#c9a227">✝</text>
  <text x="160" y="155" text-anchor="middle" font-family="Georgia,serif" font-size="20" font-weight="700" fill="#f0e6d2">Dracula vs Van Helsing</text>
  <text x="160" y="180" text-anchor="middle" font-family="Tahoma,sans-serif" font-size="13" fill="#a8b4c0">แดรกคูลา vs แวน เฮลซิง</text>
</svg>`);

export const DVH_CARD_BACK_DATA_URL =
  'data:image/svg+xml,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 112">
  <rect width="80" height="112" rx="8" fill="#1e1520" stroke="#6b3a4a" stroke-width="3"/>
  <text x="40" y="64" text-anchor="middle" font-family="Georgia,serif" font-size="36" fill="#8b4558">✝</text>
</svg>`);

export function dvhCardPlaceholderDataUrl(color: DvhColor, value: DvhValue): string {
  const bg = DVH_COLOR_HEX[color];
  return (
    'data:image/svg+xml,' +
    encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 112">
  <rect width="80" height="112" rx="8" fill="${bg}" stroke="#1a1218" stroke-width="3"/>
  <text x="40" y="68" text-anchor="middle" font-family="Georgia,serif" font-size="44" font-weight="700" fill="#fff">${value}</text>
</svg>`)
  );
}

export function dvhTokenPlaceholderDataUrl(kind: 'human' | 'vampire' | 'hp'): string {
  const fill = kind === 'human' ? '#d8c4a0' : kind === 'vampire' ? '#6b1f2a' : '#c94a4a';
  const label = kind === 'human' ? 'H' : kind === 'vampire' ? 'V' : '♥';
  return (
    'data:image/svg+xml,' +
    encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">
  <circle cx="20" cy="20" r="18" fill="${fill}" stroke="#1a1218" stroke-width="2"/>
  <text x="20" y="26" text-anchor="middle" font-family="Georgia,serif" font-size="16" fill="#fff">${label}</text>
</svg>`)
  );
}
