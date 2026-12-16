export interface CropVisualMeta {
  imagePath: string | null;
  accentBg: string;
  accentText: string;
  symbolColor: string;
}

export const CROP_VISUALS: Record<string, CropVisualMeta> = {
  wheat: {
    imagePath: '/src/assets/images/crop_wheat_1797408086467.jpg',
    accentBg: 'bg-amber-50',
    accentText: 'text-amber-900',
    symbolColor: '#B45309',
  },
  rice: {
    imagePath: '/src/assets/images/crop_rice_1797408086674.jpg',
    accentBg: 'bg-emerald-50',
    accentText: 'text-emerald-900',
    symbolColor: '#15803D',
  },
  cotton: {
    imagePath: '/src/assets/images/crop_cotton_1797408086609.jpg',
    accentBg: 'bg-slate-100',
    accentText: 'text-slate-900',
    symbolColor: '#475569',
  },
  tomato: {
    imagePath: '/src/assets/images/crop_tomato_1797408086954.jpg',
    accentBg: 'bg-rose-50',
    accentText: 'text-rose-900',
    symbolColor: '#BE123C',
  },
  onion: {
    imagePath: '/src/assets/images/crop_onion_1797408086593.jpg',
    accentBg: 'bg-purple-50',
    accentText: 'text-purple-900',
    symbolColor: '#7E22CE',
  },
  soybean: {
    imagePath: null,
    accentBg: 'bg-lime-50',
    accentText: 'text-lime-900',
    symbolColor: '#4D7C0F',
  },
  maize: {
    imagePath: null,
    accentBg: 'bg-yellow-50',
    accentText: 'text-yellow-900',
    symbolColor: '#CA8A04',
  },
  turmeric: {
    imagePath: null,
    accentBg: 'bg-orange-50',
    accentText: 'text-orange-900',
    symbolColor: '#C2410C',
  },
};
