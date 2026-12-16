export type LanguageCode = 'en' | 'hi' | 'te' | 'mr';

export type PriceUnit = 'quintal' | 'kg';

export type UserRole = 'farmer' | 'reporter' | 'admin';

export type AlertChannel = 'sms' | 'whatsapp' | 'push';

export type DemandOutlook = 'High Demand' | 'Moderate Demand' | 'Surplus Supply';

export interface AuthUser {
  id: string;
  maskedPhone: string;
  role: UserRole;
  displayName: string;
  homeState: string;
}

export interface CropInfo {
  id: string;
  name: Record<LanguageCode, string>;
  category: 'Grain' | 'Fiber' | 'Vegetable' | 'Oilseed' | 'Spice';
  variety: string;
  mspPerQuintal: number | null;
}

export interface MarketLocation {
  id: string;
  name: string;
  district: string;
  state: string;
  distanceKm: number;
  mandiFeePercent: number;
  transportPerKmPerQuintal: number;
  verifiedBoard: string;
}

export interface MandiPriceListing {
  id: string;
  cropId: string;
  marketId: string;
  marketName: string;
  district: string;
  state: string;
  variety: string;
  minPrice: number; // INR per Quintal (100 kg)
  modalPrice: number; // INR per Quintal (100 kg)
  maxPrice: number; // INR per Quintal (100 kg)
  prevModalPrice: number; // Previous day modal price
  changePercent: number;
  arrivalsTonnes: number;
  sourceName: string;
  verifiedBadge: string;
  updatedAt: string;
  reportedByRole: 'official_feed' | 'reporter' | 'admin';
}

export interface TrendPoint {
  date: string;
  label: string;
  modalPrice: number;
  minPrice: number;
  maxPrice: number;
  isForecast?: boolean;
}

export interface CropTrendResponse {
  cropId: string;
  demandOutlook: DemandOutlook;
  forecastSummary: string;
  sevenDayChangePercent: number;
  thirtyDayChangePercent: number;
  history30d: TrendPoint[];
  forecast7d: TrendPoint[];
}

export interface PriceAlert {
  id: string;
  cropId: string;
  marketId: string;
  marketName: string;
  targetPriceQuintal: number;
  condition: 'above' | 'below';
  channel: AlertChannel;
  active: boolean;
  createdAt: string;
}

export interface IncorrectPriceReport {
  id: string;
  listingId: string;
  cropId: string;
  marketName: string;
  reportedPriceModal: number;
  suggestedPriceModal: number | null;
  reason: 'price_too_high' | 'price_too_low' | 'stale_date' | 'wrong_grade';
  notes: string;
  status: 'pending' | 'verified_updated' | 'dismissed';
  createdAt: string;
}
