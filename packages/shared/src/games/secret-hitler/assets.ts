/** Cloudinary public ids + versions for Secret Hitler (from asset-map.json). */

export const SECRET_HITLER_COVER = {
  publicId: 'secret-hitler-cover',
  version: 1798800962,
} as const;

export const SECRET_HITLER_ROLE_BACK = {
  publicId: 'secret-hitler-role-back',
  version: 1798800969,
} as const;

export const SECRET_HITLER_PARTY_BACK = {
  publicId: 'secret-hitler-party-back',
  version: 1798800964,
} as const;

export const SECRET_HITLER_BALLOT_BACK = {
  publicId: 'secret-hitler-ballot-back',
  version: 1798800962,
} as const;

export const SECRET_HITLER_POLICY_BACK = {
  publicId: 'secret-hitler-policy-back',
  version: 1798800967,
} as const;

export const SECRET_HITLER_ROLE_ART = {
  hitler: { publicId: 'secret-hitler-role-hitler', version: 1798800969 },
  fascist: [
    { publicId: 'secret-hitler-role-fascist-1', version: 1798800969 },
    { publicId: 'secret-hitler-role-fascist-2', version: 1798800969 },
    { publicId: 'secret-hitler-role-fascist-3', version: 1798800969 },
  ],
  liberal: [
    { publicId: 'secret-hitler-role-liberal-1', version: 1798800970 },
    { publicId: 'secret-hitler-role-liberal-2', version: 1798800971 },
    { publicId: 'secret-hitler-role-liberal-3', version: 1798800971 },
    { publicId: 'secret-hitler-role-liberal-4', version: 1798800971 },
    { publicId: 'secret-hitler-role-liberal-5', version: 1798800971 },
    { publicId: 'secret-hitler-role-liberal-6', version: 1798800971 },
  ],
} as const;

export const SECRET_HITLER_PARTY_ART = {
  liberal: { publicId: 'secret-hitler-party-liberal', version: 1798800964 },
  fascist: { publicId: 'secret-hitler-party-fascist', version: 1798800964 },
} as const;

export const SECRET_HITLER_BALLOT_ART = {
  ja: { publicId: 'secret-hitler-ballot-ja', version: 1798800962 },
  nein: { publicId: 'secret-hitler-ballot-nein', version: 1798800962 },
} as const;

export const SECRET_HITLER_POLICY_ART = {
  liberal: { publicId: 'secret-hitler-policy-liberal', version: 1798800968 },
  fascist: { publicId: 'secret-hitler-policy-fascist', version: 1798800967 },
} as const;

export const SECRET_HITLER_PLACARD_ART = {
  president: { publicId: 'secret-hitler-placard-president', version: 1798800967 },
  chancellor: { publicId: 'secret-hitler-placard-chancellor', version: 1798800967 },
  previouslyElectedPresident: {
    publicId: 'secret-hitler-placard-previously-elected-president',
    version: 1798800967,
  },
  previouslyElectedChancellor: {
    publicId: 'secret-hitler-placard-previously-elected-chancellor',
    version: 1798800966,
  },
} as const;

export const SECRET_HITLER_BOARD_ART = {
  liberal: { publicId: 'secret-hitler-board-liberal', version: 1798800962 },
  fascist5to6: { publicId: 'secret-hitler-board-fascist-5-6', version: 1798800962 },
  fascist7to8: { publicId: 'secret-hitler-board-fascist-7-8', version: 1798800962 },
  electionMarker: { publicId: 'secret-hitler-election-marker', version: 1798800964 },
  drawPile: { publicId: 'secret-hitler-pile-draw', version: 1798800965 },
  discardPile: { publicId: 'secret-hitler-pile-discard', version: 1798800965 },
  logo: { publicId: 'secret-hitler-logo', version: 1798800964 },
} as const;

/** Slot % layouts from asset notes (centers used for overlays). */
export const SECRET_HITLER_BOARD_SLOTS = {
  liberal: {
    policySlots: [
      { slot: 1, cx: 20.59, cy: 49.61 },
      { slot: 2, cx: 35.61, cy: 49.61 },
      { slot: 3, cx: 50.04, cy: 49.61 },
      { slot: 4, cx: 64.56, cy: 49.61 },
      { slot: 5, cx: 79.58, cy: 49.61 },
    ],
    electionTracker: [
      { space: 1, cx: 34.58, cy: 89.22 },
      { space: 2, cx: 44.51, cy: 89.22 },
      { space: 3, cx: 54.33, cy: 89.22 },
      { space: 4, cx: 64.25, cy: 89.22 },
    ],
  },
  fascist5to6: {
    policySlots: [
      { slot: 1, cx: 12.94, cy: 50.4, power: null },
      { slot: 2, cx: 27.68, cy: 50.4, power: null },
      { slot: 3, cx: 42.42, cy: 50.4, power: 'policy-peek' },
      { slot: 4, cx: 57.16, cy: 50.4, power: 'execution' },
      { slot: 5, cx: 71.89, cy: 50.4, power: 'execution+veto' },
      { slot: 6, cx: 86.63, cy: 50.4, power: 'fascist-win' },
    ],
  },
  fascist7to8: {
    policySlots: [
      { slot: 1, cx: 13.41, cy: 50.39, power: null },
      { slot: 2, cx: 27.92, cy: 50.39, power: 'investigate' },
      { slot: 3, cx: 42.39, cy: 50.39, power: 'special-election' },
      { slot: 4, cx: 56.94, cy: 50.39, power: 'execution' },
      { slot: 5, cx: 71.49, cy: 50.39, power: 'execution+veto' },
      { slot: 6, cx: 86.04, cy: 50.39, power: 'fascist-win' },
    ],
  },
} as const;

export const SECRET_HITLER_ACHIEVEMENT_ART = {
  icon: { publicId: 'secret-hitler-icon', version: 1798800964, ext: 'png' },
  plate1: { publicId: 'secret-hitler-plate-1', version: 1798800967, ext: 'webp' },
  chip: { publicId: 'secret-hitler-chip', version: 1798800962, ext: 'webp' },
  plate2: { publicId: 'secret-hitler-plate-2', version: 1798800969, ext: 'mp4' },
} as const;
