/** Cloudinary delivery for Coup — each public_id has its own version. */

export const COUP_COVER_URL =
  'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798019/coup-cover.webp';

export const COUP_CARD_BACK_COLOR_URL =
  'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798018/coup-back-card-color.webp';

export const COUP_CARD_BACK_URL =
  'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798018/coup-back-card.webp';

/** role → artVariant (1–5) → full Cloudinary URL */
export const COUP_ROLE_ART_URLS = {
  duke: {
    1: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798010/coup-duke-1.webp',
    2: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798010/coup-duke-2.webp',
    3: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798011/coup-duke-3.webp',
    4: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798013/coup-duke-4.webp',
    5: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798013/coup-duke-5.webp',
  },
  assassin: {
    1: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798014/coup-assassin-1.webp',
    2: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798015/coup-assassin-2.webp',
    3: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798015/coup-assassin-3.webp',
    4: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798015/coup-assassin-4.webp',
    5: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798018/coup-assassin-5.webp',
  },
  captain: {
    1: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798013/coup-captain-1.webp',
    2: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798015/coup-captain-2.webp',
    3: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798015/coup-captain-3.webp',
    4: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798015/coup-captain-4.webp',
    5: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798015/coup-captain-5.webp',
  },
  ambassador: {
    1: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798017/coup-ambassador-1.webp',
    2: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798017/coup-ambassador-2.webp',
    3: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798017/coup-ambassador-3.webp',
    4: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798017/coup-ambassador-4.webp',
    5: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798017/coup-ambassador-5.webp',
  },
  contessa: {
    1: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798012/coup-contessa-1.webp',
    2: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798013/coup-contessa-2.webp',
    3: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798012/coup-contessa-3.webp',
    4: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798013/coup-contessa-4.webp',
    5: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798013/coup-contessa-5.webp',
  },
  inquisitor: {
    1: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798010/coup-inquisitor-1.webp',
    2: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798010/coup-inquisitor-2.webp',
    3: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798010/coup-inquisitor-3.webp',
    4: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798010/coup-inquisitor-4.webp',
    5: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798010/coup-inquisitor-5.webp',
  },
} as const;

export const COUP_ACHIEVEMENT_ASSETS = {
  icon: 'v1798798020/coup-icon.png',
  plate1: 'v1798798020/coup-plate-1.webp',
  chip: 'v1798798020/coup-chip.webp',
  plate2: 'v1798798021/coup-plate-2.mp4',
} as const;
