import type {
  CropInfo,
  CropTrendResponse,
  IncorrectPriceReport,
  MandiPriceListing,
  MarketLocation,
  TrendPoint,
} from '../src/shared/types.ts';

export const CROPS: CropInfo[] = [
  {
    id: 'wheat',
    name: { en: 'Wheat', hi: 'गेहूँ', te: 'గోధుమ', mr: 'गहू' },
    category: 'Grain',
    variety: 'Sharbati / Lokwan',
    mspPerQuintal: 2275,
  },
  {
    id: 'rice',
    name: { en: 'Rice (Paddy)', hi: 'धान / चावल', te: 'వరి / బియ్యం', mr: 'भात / तांदूळ' },
    category: 'Grain',
    variety: 'Sona Masoori / Grade-A',
    mspPerQuintal: 2300,
  },
  {
    id: 'cotton',
    name: { en: 'Cotton', hi: 'कपास', te: 'పత్తి', mr: 'कापूस' },
    category: 'Fiber',
    variety: 'Long Staple H-4',
    mspPerQuintal: 7121,
  },
  {
    id: 'tomato',
    name: { en: 'Tomato', hi: 'टमाटर', te: 'టమాటా', mr: 'टोमॅटो' },
    category: 'Vegetable',
    variety: 'Desi Hybrid Red',
    mspPerQuintal: null,
  },
  {
    id: 'onion',
    name: { en: 'Onion', hi: 'प्याज़', te: 'ఉల్లిపాయ', mr: 'कांदा' },
    category: 'Vegetable',
    variety: 'Nasik Red / Garwa',
    mspPerQuintal: null,
  },
  {
    id: 'soybean',
    name: { en: 'Soybean', hi: 'सोयाबीन', te: 'సోయాబీన్', mr: 'सोयाबीन' },
    category: 'Oilseed',
    variety: 'Yellow Bold JS-335',
    mspPerQuintal: 4892,
  },
  {
    id: 'maize',
    name: { en: 'Maize', hi: 'मक्का', te: 'మొక్కజొన్న', mr: 'मका' },
    category: 'Grain',
    variety: 'Yellow Dry Hybrid',
    mspPerQuintal: 2225,
  },
  {
    id: 'turmeric',
    name: { en: 'Turmeric', hi: 'हल्दी', te: 'పసుపు', mr: 'हळद' },
    category: 'Spice',
    variety: 'Salem / Nizamabad Finger',
    mspPerQuintal: null,
  },
];

export const MARKETS: MarketLocation[] = [
  {
    id: 'lasalgaon-mh',
    name: 'Lasalgaon APMC',
    district: 'Nashik',
    state: 'Maharashtra',
    distanceKm: 18,
    mandiFeePercent: 1.0,
    transportPerKmPerQuintal: 4.5,
    verifiedBoard: 'Maharashtra State Agricultural Marketing Board',
  },
  {
    id: 'pune-mh',
    name: 'Pune Gultekdi Market',
    district: 'Pune',
    state: 'Maharashtra',
    distanceKm: 142,
    mandiFeePercent: 1.0,
    transportPerKmPerQuintal: 3.8,
    verifiedBoard: 'e-NAM National Portal · Pune APMC',
  },
  {
    id: 'warangal-ts',
    name: 'Warangal Enumamula Mandi',
    district: 'Warangal',
    state: 'Telangana',
    distanceKm: 24,
    mandiFeePercent: 1.0,
    transportPerKmPerQuintal: 4.2,
    verifiedBoard: 'Telangana Marketing Dept · e-NAM',
  },
  {
    id: 'nizamabad-ts',
    name: 'Nizamabad Agricultural Market',
    district: 'Nizamabad',
    state: 'Telangana',
    distanceKm: 95,
    mandiFeePercent: 1.0,
    transportPerKmPerQuintal: 3.9,
    verifiedBoard: 'Telangana State AgMark Board',
  },
  {
    id: 'indore-mp',
    name: 'Indore Devi Ahilya Mandi',
    district: 'Indore',
    state: 'Madhya Pradesh',
    distanceKm: 32,
    mandiFeePercent: 1.5,
    transportPerKmPerQuintal: 4.0,
    verifiedBoard: 'MP Krishi Upaj Mandi Board',
  },
  {
    id: 'sehore-mp',
    name: 'Sehore Grain Mandi',
    district: 'Sehore',
    state: 'Madhya Pradesh',
    distanceKm: 118,
    mandiFeePercent: 1.5,
    transportPerKmPerQuintal: 3.6,
    verifiedBoard: 'Agmarknet Directorate · GoI',
  },
  {
    id: 'khanna-pb',
    name: 'Khanna Asia Grain Market',
    district: 'Ludhiana',
    state: 'Punjab',
    distanceKm: 28,
    mandiFeePercent: 2.0,
    transportPerKmPerQuintal: 3.5,
    verifiedBoard: 'Punjab Mandi Board · Verified',
  },
  {
    id: 'rajkot-gj',
    name: 'Rajkot Bedi APMC',
    district: 'Rajkot',
    state: 'Gujarat',
    distanceKm: 44,
    mandiFeePercent: 0.8,
    transportPerKmPerQuintal: 4.1,
    verifiedBoard: 'Gujarat APMC e-NAM Feed',
  },
];

const nowIso = () => new Date(Date.now() - 18 * 60 * 1000).toISOString();
const earlierIso = (mins: number) => new Date(Date.now() - mins * 60 * 1000).toISOString();

function makeListing(
  id: string,
  cropId: string,
  marketId: string,
  variety: string,
  minPrice: number,
  modalPrice: number,
  maxPrice: number,
  prevModalPrice: number,
  arrivalsTonnes: number,
  minsAgo: number
): MandiPriceListing {
  const m = MARKETS.find((mk) => mk.id === marketId) || MARKETS[0];
  const changePercent = Number((((modalPrice - prevModalPrice) / prevModalPrice) * 100).toFixed(1));
  return {
    id,
    cropId,
    marketId: m.id,
    marketName: m.name,
    district: m.district,
    state: m.state,
    variety,
    minPrice,
    modalPrice,
    maxPrice,
    prevModalPrice,
    changePercent,
    arrivalsTonnes,
    sourceName: m.verifiedBoard,
    verifiedBadge: 'Official Mandi Feed',
    updatedAt: minsAgo === 0 ? nowIso() : earlierIso(minsAgo),
    reportedByRole: 'official_feed',
  };
}

export const INITIAL_LISTINGS: MandiPriceListing[] = [
  // Wheat
  makeListing('w-indore', 'wheat', 'indore-mp', 'Sharbati Premium', 2580, 2740, 2960, 2650, 412, 12),
  makeListing('w-sehore', 'wheat', 'sehore-mp', 'Lokwan Bold', 2490, 2680, 2850, 2610, 345, 25),
  makeListing('w-khanna', 'wheat', 'khanna-pb', 'PBW-343 FAQ', 2310, 2395, 2460, 2380, 890, 19),
  makeListing('w-pune', 'wheat', 'pune-mh', 'Sihori Gold', 2620, 2810, 3040, 2760, 185, 34),

  // Rice (Paddy)
  makeListing('r-warangal', 'rice', 'warangal-ts', 'Sona Masoori Fine', 2680, 2890, 3120, 2790, 620, 10),
  makeListing('r-nizamabad', 'rice', 'nizamabad-ts', 'RNR-15048 Paddy', 2520, 2740, 2940, 2710, 480, 28),
  makeListing('r-khanna', 'rice', 'khanna-pb', 'Basmati 1121', 3550, 3840, 4120, 3760, 510, 16),
  makeListing('r-pune', 'rice', 'pune-mh', 'Kolam Super', 2840, 3050, 3260, 3090, 210, 42),

  // Cotton
  makeListing('c-warangal', 'cotton', 'warangal-ts', 'Long Staple H-4', 7050, 7420, 7690, 7280, 315, 14),
  makeListing('c-rajkot', 'cotton', 'rajkot-gj', 'Shankar-6', 7210, 7580, 7820, 7440, 490, 21),
  makeListing('c-nizamabad', 'cotton', 'nizamabad-ts', 'MCU-5 Fair', 6940, 7210, 7450, 7250, 195, 37),
  makeListing('c-indore', 'cotton', 'indore-mp', 'DCH-32 Hybrid', 7080, 7360, 7610, 7310, 160, 45),

  // Tomato
  makeListing('t-pune', 'tomato', 'pune-mh', 'Vaishali Red Crate', 1850, 2320, 2680, 2080, 148, 8),
  makeListing('t-lasalgaon', 'tomato', 'lasalgaon-mh', 'Desi Hybrid', 1720, 2140, 2450, 1990, 112, 15),
  makeListing('t-warangal', 'tomato', 'warangal-ts', 'Local Farm Red', 1650, 1980, 2240, 2120, 96, 31),
  makeListing('t-indore', 'tomato', 'indore-mp', 'Hybrid Grade-A', 1780, 2090, 2390, 2040, 130, 29),

  // Onion
  makeListing('o-lasalgaon', 'onion', 'lasalgaon-mh', 'Nasik Red Summer', 2150, 2540, 2860, 2360, 760, 7),
  makeListing('o-pune', 'onion', 'pune-mh', 'Garwa Medium-Big', 2280, 2690, 2980, 2520, 540, 18),
  makeListing('o-indore', 'onion', 'indore-mp', 'Malwa Red', 1940, 2290, 2580, 2340, 420, 22),
  makeListing('o-rajkot', 'onion', 'rajkot-gj', 'Bhavnagar Red', 2020, 2380, 2640, 2310, 310, 40),

  // Soybean
  makeListing('s-indore', 'soybean', 'indore-mp', 'Yellow JS-335', 4520, 4780, 4960, 4720, 530, 14),
  makeListing('s-sehore', 'soybean', 'sehore-mp', 'Yellow Bold', 4460, 4690, 4880, 4650, 380, 27),
  makeListing('s-lasalgaon', 'soybean', 'lasalgaon-mh', 'Clean Dry 10%', 4580, 4840, 5020, 4810, 215, 36),

  // Maize
  makeListing('m-nizamabad', 'maize', 'nizamabad-ts', 'Yellow Dry Feed', 2140, 2290, 2410, 2260, 270, 19),
  makeListing('m-indore', 'maize', 'indore-mp', 'Hybrid Yellow', 2090, 2240, 2380, 2280, 190, 33),
  makeListing('m-pune', 'maize', 'pune-mh', 'Starch Grade', 2210, 2360, 2490, 2310, 145, 48),

  // Turmeric
  makeListing('tu-nizamabad', 'turmeric', 'nizamabad-ts', 'Nizamabad Finger', 13400, 14250, 15100, 13800, 140, 11),
  makeListing('tu-warangal', 'turmeric', 'warangal-ts', 'Bulb & Finger Mix', 12900, 13680, 14450, 13520, 95, 26),
  makeListing('tu-pune', 'turmeric', 'pune-mh', 'Salem Polished', 14100, 14920, 15800, 14650, 62, 39),
];

function generateHistorySeries(baseModal: number, volatility: number, slope: number): {
  history30d: TrendPoint[];
  forecast7d: TrendPoint[];
} {
  const history30d: TrendPoint[] = [];
  const today = new Date();
  let current = baseModal - slope * 18;

  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const wave = Math.sin(i * 0.45) * volatility + Math.cos(i * 0.22) * (volatility * 0.5);
    const modal = Math.round(current + wave + (29 - i) * (slope * 0.65));
    const spread = Math.round(modal * 0.08);
    history30d.push({
      date: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      modalPrice: modal,
      minPrice: modal - spread,
      maxPrice: modal + spread,
    });
  }

  // Align last historical point smoothly with baseModal
  const lastHist = history30d[history30d.length - 1];
  const offset = baseModal - lastHist.modalPrice;
  for (const pt of history30d) {
    pt.modalPrice += offset;
    pt.minPrice += offset;
    pt.maxPrice += offset;
  }

  const forecast7d: TrendPoint[] = [];
  for (let f = 1; f <= 7; f++) {
    const d = new Date(today);
    d.setDate(today.getDate() + f);
    const projected = Math.round(baseModal + f * slope * 0.85 + Math.sin(f * 0.6) * (volatility * 0.35));
    const spread = Math.round(projected * 0.06);
    forecast7d.push({
      date: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      modalPrice: projected,
      minPrice: projected - spread,
      maxPrice: projected + spread,
      isForecast: true,
    });
  }

  return { history30d, forecast7d };
}

export function buildCropTrend(cropId: string, listings: MandiPriceListing[]): CropTrendResponse {
  const cropListings = listings.filter((l) => l.cropId === cropId);
  const avgModal =
    cropListings.length > 0
      ? Math.round(cropListings.reduce((acc, l) => acc + l.modalPrice, 0) / cropListings.length)
      : 2500;

  const configs: Record<
    string,
    { volatility: number; slope: number; outlook: CropTrendResponse['demandOutlook']; summary: string }
  > = {
    wheat: {
      volatility: 45,
      slope: 12,
      outlook: 'High Demand',
      summary: 'Millers are actively procuring Sharbati & Lokwan grades; steady upward trend expected over the next 7 days.',
    },
    rice: {
      volatility: 65,
      slope: 16,
      outlook: 'High Demand',
      summary: 'Strong export and regional mill demand keeps fine paddy prices firm above MSP across Telangana and Punjab.',
    },
    cotton: {
      volatility: 140,
      slope: 28,
      outlook: 'High Demand',
      summary: 'Textile ginning demand is rising with lower moisture arrivals; holding clean dry lots may yield ₹150–₹250 extra.',
    },
    tomato: {
      volatility: 210,
      slope: 35,
      outlook: 'High Demand',
      summary: 'Lighter arrivals in Pune & Nashik belts are pushing crate prices upward; sell ripe lots promptly within 48 hours.',
    },
    onion: {
      volatility: 165,
      slope: 24,
      outlook: 'High Demand',
      summary: 'Wholesale buyer inquiries from metro markets are strong; cured Nasik Red lots command a ₹250–₹350/qtl premium.',
    },
    soybean: {
      volatility: 85,
      slope: 8,
      outlook: 'Moderate Demand',
      summary: 'Crushing plants are buying steadily near MSP levels; dry lots under 10% moisture avoid quality deductions.',
    },
    maize: {
      volatility: 40,
      slope: -5,
      outlook: 'Surplus Supply',
      summary: 'Fresh seasonal arrivals have softened poultry-feed demand slightly; compare nearby districts before transport.',
    },
    turmeric: {
      volatility: 260,
      slope: 55,
      outlook: 'High Demand',
      summary: 'Spice traders and export houses are bidding aggressively on Nizamabad & Salem finger lots with low arrivals.',
    },
  };

  const cfg = configs[cropId] || {
    volatility: 60,
    slope: 10,
    outlook: 'Moderate Demand' as const,
    summary: 'Market arrivals and buyer demand remain balanced across regional agricultural boards.',
  };

  const { history30d, forecast7d } = generateHistorySeries(avgModal, cfg.volatility, cfg.slope);
  const p7 = history30d[history30d.length - 8]?.modalPrice || avgModal;
  const p30 = history30d[0]?.modalPrice || avgModal;
  const pNow = history30d[history30d.length - 1]?.modalPrice || avgModal;

  return {
    cropId,
    demandOutlook: cfg.outlook,
    forecastSummary: cfg.summary,
    sevenDayChangePercent: Number((((pNow - p7) / p7) * 100).toFixed(1)),
    thirtyDayChangePercent: Number((((pNow - p30) / p30) * 100).toFixed(1)),
    history30d,
    forecast7d,
  };
}

export const INITIAL_FRAUD_REPORTS: IncorrectPriceReport[] = [
  {
    id: 'rep-101',
    listingId: 'o-indore',
    cropId: 'onion',
    marketName: 'Indore Devi Ahilya Mandi',
    reportedPriceModal: 2290,
    suggestedPriceModal: 2480,
    reason: 'price_too_low',
    notes: 'Morning auction for Grade-A red onion closed around ₹2,480/quintal at Gate 2.',
    status: 'pending',
    createdAt: earlierIso(95),
  },
];
