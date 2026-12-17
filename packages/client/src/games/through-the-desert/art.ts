import type { TtdCamelColour, TtdRiderColour } from 'shared';
import { imageMap } from '../../imageMap';

export const TTD_CAMEL_LABEL_TH: Record<TtdCamelColour, string> = {
  yellow: 'เหลือง',
  green: 'เขียว',
  red: 'แดง',
  teal: 'เขียวอมฟ้า',
  purple: 'ม่วง',
};

export const TTD_RIDER_LABEL_TH: Record<TtdRiderColour, string> = {
  blue: 'น้ำเงิน',
  green: 'เขียว',
  pink: 'ชมพู',
  cream: 'ครีม',
  orange: 'ส้ม',
};

/** CSS fallback swatches when Cloudinary art 404s. */
export const TTD_CAMEL_HEX: Record<TtdCamelColour, string> = {
  yellow: '#e6c84a',
  green: '#3f9b5a',
  red: '#c94a3a',
  teal: '#2a9b8f',
  purple: '#7a5cad',
};

export const TTD_RIDER_HEX: Record<TtdRiderColour, string> = {
  blue: '#3a6fd8',
  green: '#2f8f4e',
  pink: '#e07a9a',
  cream: '#f0e2c4',
  orange: '#e0893a',
};

export function ttdCamelSrc(colour: TtdCamelColour): string {
  return imageMap.throughTheDesert.camels[colour];
}

export function ttdLeaderSrc(camel: TtdCamelColour, rider: TtdRiderColour): string {
  return imageMap.throughTheDesert.riders[camel][rider];
}

export function ttdWaterSrc(value: 1 | 2 | 3, theme: 'day' | 'night'): string {
  return imageMap.throughTheDesert.waterholes[theme][value];
}

export function ttdOasisSrc(): string {
  return imageMap.throughTheDesert.oasisPalm;
}

export function ttdMajoritySrc(colour: TtdCamelColour): string {
  return imageMap.throughTheDesert.majority[colour];
}

export function ttdBoardSrc(theme: 'day' | 'night'): string {
  return theme === 'day'
    ? imageMap.throughTheDesert.boardDay
    : imageMap.throughTheDesert.boardNight;
}
