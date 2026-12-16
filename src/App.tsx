import { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Flag,
  LogOut,
  MapPin,
  Mic,
  MicOff,
  RefreshCw,
  Search,
  ShieldCheck,
  TrendingUp,
  UserCircle2,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { CropThumbnail } from './components/CropThumbnail';
import { DataDeskView } from './components/DataDeskView';
import { NearbyMarketsView } from './components/NearbyMarketsView';
import { PWAInstallControl } from './components/PWAInstallControl';
import { ReportPriceModal } from './components/ReportPriceModal';
import { TrendsAndAlertsView } from './components/TrendsAndAlertsView';
import { useOfflineMarketData } from './hooks/useOfflineMarketData';
import { useSpeech } from './hooks/useSpeech';
import { LANGUAGE_LABELS, TRANSLATIONS } from './i18n/translations';
import type { AuthUser, LanguageCode, MandiPriceListing, PriceUnit } from './shared/types';

type ActiveSection = 'prices' | 'trends' | 'markets' | 'desk';

function formatRate(quintalPrice: number, unit: PriceUnit): string {
  if (unit === 'kg') {
    return `₹${(quintalPrice / 100).toFixed(2)}`;
  }
  return `₹${Math.round(quintalPrice).toLocaleString('en-IN')}`;
}

function formatTimeAgo(isoDate: string): string {
  const diffMins = Math.max(1, Math.round((Date.now() - new Date(isoDate).getTime()) / 60000));
  if (diffMins < 60) return `${diffMins}m ago`;
  const hrs = Math.round(diffMins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return new Date(isoDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export default function App() {
  const [activeSection, setActiveSection] = useState<ActiveSection>('prices');
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [unit, setUnit] = useState<PriceUnit>('quintal');

  // Filter states
  const [selectedCropId, setSelectedCropId] = useState<string>('all');
  const [selectedState, setSelectedState] = useState<string>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [selectedMarketId, setSelectedMarketId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Authentication strictly held in React memory (never localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);

  // Fraud reporting modal
  const [reportTarget, setReportTarget] = useState<MandiPriceListing | null>(null);

  const t = TRANSLATIONS[language];
  const {
    crops,
    markets,
    states,
    listings,
    trendsByCrop,
    syncedAt,
    isOnline,
    isUsingCachedData,
    isLoading,
    error,
    refresh,
    fetchTrendForCrop,
  } = useOfflineMarketData();

  const { isListening, speakingId, speechNotice, speak, startVoiceSearch } = useSpeech(language);

  const availableDistricts = useMemo(() => {
    const filtered = selectedState === 'all' ? markets : markets.filter((m) => m.state === selectedState);
    return Array.from(new Set(filtered.map((m) => m.district))).sort();
  }, [markets, selectedState]);

  const availableMarkets = useMemo(() => {
    return markets.filter((m) => {
      if (selectedState !== 'all' && m.state !== selectedState) return false;
      if (selectedDistrict !== 'all' && m.district !== selectedDistrict) return false;
      return true;
    });
  }, [markets, selectedState, selectedDistrict]);

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return listings.filter((item) => {
      if (selectedCropId !== 'all' && item.cropId !== selectedCropId) return false;
      if (selectedState !== 'all' && item.state !== selectedState) return false;
      if (selectedDistrict !== 'all' && item.district !== selectedDistrict) return false;
      if (selectedMarketId !== 'all' && item.marketId !== selectedMarketId) return false;
      if (q) {
        const crop = crops.find((c) => c.id === item.cropId);
        const hay = [
          item.marketName,
          item.district,
          item.state,
          item.variety,
          crop?.name.en || '',
          crop?.name.hi || '',
          crop?.name.te || '',
          crop?.name.mr || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [listings, crops, selectedCropId, selectedState, selectedDistrict, selectedMarketId, searchQuery]);

  const handleResetFilters = () => {
    setSelectedCropId('all');
    setSelectedState('all');
    setSelectedDistrict('all');
    setSelectedMarketId('all');
    setSearchQuery('');
  };

  const handleSignOut = () => {
    setAuthToken(null);
    setAuthUser(null);
  };

  const speakListing = (item: MandiPriceListing) => {
    const crop = crops.find((c) => c.id === item.cropId);
    const cropName = crop ? crop.name[language] || crop.name.en : item.cropId;
    const unitLabel = unit === 'kg' ? 'per kilogram' : 'per quintal';
    const text = `${cropName} at ${item.marketName}, ${item.district}. Modal price is ${formatRate(
      item.modalPrice,
      unit
    )} ${unitLabel}. Minimum ${formatRate(item.minPrice, unit)}, maximum ${formatRate(
      item.maxPrice,
      unit
    )}.`;
    speak(item.id, text);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 lg:pb-12">
      {/* Top Bar Contract: Exactly 3 zones separated by gap-8 */}
      <header className="bg-white border-b border-slate-200 lg:sticky lg:top-0 lg:z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setActiveSection('prices')}
            className="text-xl font-bold tracking-tight text-emerald-950 whitespace-nowrap shrink-0 text-left focus-visible:outline-2 focus-visible:outline-emerald-700 rounded-md"
          >
            MandiPulse
          </button>

          {/* Zone 2: 4 concise single-line text nav links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium">
            {(
              [
                { id: 'prices', label: t.navPrices },
                { id: 'trends', label: t.navTrends },
                { id: 'markets', label: t.navMarkets },
                { id: 'desk', label: t.navDataDesk },
              ] as const
            ).map((navItem) => {
              const active = activeSection === navItem.id;
              return (
                <button
                  key={navItem.id}
                  type="button"
                  onClick={() => setActiveSection(navItem.id)}
                  className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    active
                      ? 'text-emerald-900 border-emerald-900 font-semibold'
                      : 'text-slate-600 border-transparent hover:text-slate-900'
                  }`}
                >
                  {navItem.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-2 shrink-0">
            {authUser ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAuthModal(true)}
                  className="min-h-[40px] px-3.5 py-2 rounded-lg bg-slate-100 text-slate-900 text-xs font-semibold hover:bg-slate-200 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <UserCircle2 className="w-4 h-4 text-emerald-800" />
                  <span>{authUser.maskedPhone}</span>
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-red-700 hover:bg-slate-100 transition-colors"
                  aria-label="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-emerald-900 text-white text-xs font-semibold hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
              >
                {t.signIn}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Offline / Cached Connectivity Banner */}
        {(!isOnline || isUsingCachedData) && (
          <div
            role="status"
            className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm text-amber-950"
          >
            <div className="flex items-center gap-2.5 font-medium">
              <WifiOff className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                {t.offlineBanner}
                {syncedAt ? ` · ${t.lastSynced}: ${formatTimeAgo(syncedAt)}` : ''}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void refresh()}
              className="min-h-[36px] px-3 py-1 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-amber-950 hover:bg-amber-100"
            >
              Retry Sync
            </button>
          </div>
        )}

        {/* Hero & Workspace Controls */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-4 border-b border-slate-200">
          <div className="max-w-2xl">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
              {t.heroTitle}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
              {t.heroSubtitle}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1 text-emerald-800 font-medium">
                <ShieldCheck className="w-3.5 h-3.5" />
                {t.verifiedSource}: e-NAM &amp; State AgMark Boards
              </span>
              {syncedAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">
                    {t.lastSynced} {formatTimeAgo(syncedAt)}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Workspace Toolbar: Language, Units, Sync, PWA Install */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Multilingual Switcher */}
            <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg" role="group" aria-label="Language selector">
              {(['en', 'hi', 'te', 'mr'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLanguage(code)}
                  className={`min-h-[36px] px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    language === code
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  {LANGUAGE_LABELS[code].native}
                </button>
              ))}
            </div>

            {/* Unit Toggle (Quintal / Kg) */}
            <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg" role="group" aria-label="Price unit selector">
              <button
                type="button"
                onClick={() => setUnit('quintal')}
                className={`min-h-[36px] px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  unit === 'quintal' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                ₹ / Quintal
              </button>
              <button
                type="button"
                onClick={() => setUnit('kg')}
                className={`min-h-[36px] px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  unit === 'kg' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                ₹ / kg
              </button>
            </div>

            <button
              type="button"
              onClick={() => void refresh()}
              className="min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              aria-label="Refresh market prices"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sync
            </button>

            <PWAInstallControl label={t.installApp} />
          </div>
        </section>

        {/* One-Tap 3-Action Primary Navigation Strip */}
        <section aria-label="Quick Actions" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => setActiveSection('prices')}
            className={`min-h-[76px] p-4 rounded-2xl border text-left transition-all flex items-center gap-4 ${
              activeSection === 'prices'
                ? 'bg-emerald-900 text-white border-emerald-900 shadow-sm'
                : 'bg-white text-slate-900 border-slate-200 hover:border-slate-300'
            }`}
          >
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                activeSection === 'prices' ? 'bg-emerald-800 text-white' : 'bg-emerald-50 text-emerald-900'
              }`}
            >
              <BarChart3 className="w-6 h-6" />
            </div>
            <div>
              <div className="text-base font-bold leading-snug">{t.actionPricesTitle}</div>
              <div
                className={`text-xs mt-0.5 ${
                  activeSection === 'prices' ? 'text-emerald-100' : 'text-slate-600'
                }`}
              >
                {t.actionPricesDesc}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('trends')}
            className={`min-h-[76px] p-4 rounded-2xl border text-left transition-all flex items-center gap-4 ${
              activeSection === 'trends'
                ? 'bg-emerald-900 text-white border-emerald-900 shadow-sm'
                : 'bg-white text-slate-900 border-slate-200 hover:border-slate-300'
            }`}
          >
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                activeSection === 'trends' ? 'bg-emerald-800 text-white' : 'bg-amber-50 text-amber-800'
              }`}
            >
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <div className="text-base font-bold leading-snug">{t.actionTrendsTitle}</div>
              <div
                className={`text-xs mt-0.5 ${
                  activeSection === 'trends' ? 'text-emerald-100' : 'text-slate-600'
                }`}
              >
                {t.actionTrendsDesc}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('markets')}
            className={`min-h-[76px] p-4 rounded-2xl border text-left transition-all flex items-center gap-4 ${
              activeSection === 'markets'
                ? 'bg-emerald-900 text-white border-emerald-900 shadow-sm'
                : 'bg-white text-slate-900 border-slate-200 hover:border-slate-300'
            }`}
          >
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                activeSection === 'markets' ? 'bg-emerald-800 text-white' : 'bg-sky-50 text-sky-900'
              }`}
            >
              <MapPin className="w-6 h-6" />
            </div>
            <div>
              <div className="text-base font-bold leading-snug">{t.actionMarketsTitle}</div>
              <div
                className={`text-xs mt-0.5 ${
                  activeSection === 'markets' ? 'text-emerald-100' : 'text-slate-600'
                }`}
              >
                {t.actionMarketsDesc}
              </div>
            </div>
          </button>
        </section>

        {/* Active View Content */}
        {activeSection === 'prices' && (
          <div className="space-y-6">
            {/* Search + Voice Search + Cascading Location Filters */}
            <section className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.searchPlaceholder}
                    className="w-full min-h-[48px] pl-11 pr-4 py-2.5 border border-slate-300 rounded-xl text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => startVoiceSearch((transcript) => setSearchQuery(transcript))}
                  className={`min-h-[48px] px-4 py-2.5 rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                    isListening
                      ? 'bg-red-700 text-white'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  {isListening ? t.listening : t.voiceSearch}
                </button>
              </div>

              {speechNotice && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  {speechNotice}
                </p>
              )}

              {/* Visual Crop Selector Strip (Icon-driven for low-literacy accessibility) */}
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedCropId('all')}
                  className={`min-h-[56px] px-4 py-2 rounded-xl border text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    selectedCropId === 'all'
                      ? 'bg-emerald-900 text-white border-emerald-900'
                      : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {t.allCrops}
                </button>

                {crops.map((crop) => {
                  const active = selectedCropId === crop.id;
                  const label = crop.name[language] || crop.name.en;
                  return (
                    <button
                      key={crop.id}
                      type="button"
                      onClick={() => setSelectedCropId(crop.id)}
                      className={`min-h-[56px] pl-2 pr-3.5 py-1.5 rounded-xl border text-left transition-colors flex items-center gap-2.5 shrink-0 ${
                        active
                          ? 'bg-emerald-900 text-white border-emerald-900'
                          : 'bg-white text-slate-900 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <CropThumbnail cropId={crop.id} cropName={label} size="sm" />
                      <span className="text-sm font-semibold whitespace-nowrap">{label}</span>
                    </button>
                  );
                })}
              </div>

              {/* State / District / Mandi Filters */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <select
                  aria-label="Filter by state"
                  value={selectedState}
                  onChange={(e) => {
                    setSelectedState(e.target.value);
                    setSelectedDistrict('all');
                    setSelectedMarketId('all');
                  }}
                  className="min-h-[44px] px-3.5 py-2 border border-slate-300 rounded-xl text-sm bg-white text-slate-900"
                >
                  <option value="all">{t.allStates}</option>
                  {states.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by district"
                  value={selectedDistrict}
                  onChange={(e) => {
                    setSelectedDistrict(e.target.value);
                    setSelectedMarketId('all');
                  }}
                  className="min-h-[44px] px-3.5 py-2 border border-slate-300 rounded-xl text-sm bg-white text-slate-900"
                >
                  <option value="all">{t.allDistricts}</option>
                  {availableDistricts.map((dist) => (
                    <option key={dist} value={dist}>
                      {dist}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by local market"
                  value={selectedMarketId}
                  onChange={(e) => setSelectedMarketId(e.target.value)}
                  className="min-h-[44px] px-3.5 py-2 border border-slate-300 rounded-xl text-sm bg-white text-slate-900"
                >
                  <option value="all">{t.allMandis}</option>
                  {availableMarkets.map((mkt) => (
                    <option key={mkt.id} value={mkt.id}>
                      {mkt.name}
                    </option>
                  ))}
                </select>
              </div>
            </section>

            {/* Market Price Listings */}
            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-44 rounded-2xl bg-white border border-slate-200 p-5 animate-pulse"
                  />
                ))}
              </div>
            ) : error ? (
              <div className="rounded-2xl bg-white border border-red-200 p-8 text-center">
                <p className="text-sm text-red-700 font-medium">{error}</p>
                <button
                  type="button"
                  onClick={() => void refresh()}
                  className="mt-4 min-h-[44px] px-5 py-2 rounded-xl bg-emerald-900 text-white text-sm font-semibold"
                >
                  Retry
                </button>
              </div>
            ) : filteredListings.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center">
                <p className="text-base font-medium text-slate-700">{t.noResults}</p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-4 min-h-[44px] px-5 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
                >
                  {t.resetFilters}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredListings.map((item) => {
                  const crop = crops.find((c) => c.id === item.cropId);
                  const cropName = crop ? crop.name[language] || crop.name.en : item.cropId;
                  const isUp = item.changePercent >= 0;
                  const isSpeakingThis = speakingId === item.id;

                  return (
                    <article
                      key={item.id}
                      className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
                    >
                      {/* Top row: Crop Photo + Title + Directional Change */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3.5 min-w-0">
                          <CropThumbnail cropId={item.cropId} cropName={cropName} size="md" />
                          <div className="min-w-0">
                            <h2 className="text-lg font-bold text-slate-900 truncate">
                              {cropName}
                            </h2>
                            <div className="text-sm font-medium text-slate-800 truncate">
                              {item.marketName}
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5 truncate">
                              {item.district}, {item.state} · {item.variety}
                            </div>
                          </div>
                        </div>

                        <div
                          className={`text-sm font-bold font-mono-num inline-flex items-center gap-0.5 shrink-0 ${
                            isUp ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {isUp ? (
                            <ArrowUpRight className="w-4 h-4" />
                          ) : (
                            <ArrowDownRight className="w-4 h-4" />
                          )}
                          <span>
                            {isUp ? '+' : ''}
                            {item.changePercent}%
                          </span>
                        </div>
                      </div>

                      {/* Price Grid: Min / Modal / Max */}
                      <div className="grid grid-cols-3 gap-3 py-3 border-y border-slate-200">
                        <div>
                          <div className="text-xs text-slate-500">{t.minPrice}</div>
                          <div className="text-base font-semibold font-mono-num text-slate-800 mt-0.5">
                            {formatRate(item.minPrice, unit)}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs font-medium text-emerald-900">{t.modalPrice}</div>
                          <div className="text-xl font-bold font-mono-num text-emerald-900 mt-0.5">
                            {formatRate(item.modalPrice, unit)}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-slate-500">{t.maxPrice}</div>
                          <div className="text-base font-semibold font-mono-num text-slate-800 mt-0.5">
                            {formatRate(item.maxPrice, unit)}
                          </div>
                        </div>
                      </div>

                      {/* Verified Source Metadata + Actions */}
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5 min-w-0">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                          <span className="font-medium text-slate-700 truncate max-w-[200px]">
                            {item.sourceName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">{formatTimeAgo(item.updatedAt)}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">
                            {item.arrivalsTonnes} {t.tonnes}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => speakListing(item)}
                            className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap"
                          >
                            {isSpeakingThis ? (
                              <>
                                <VolumeX className="w-3.5 h-3.5 text-red-700" />
                                {t.stopListening}
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3.5 h-3.5 text-emerald-800" />
                                {t.listenPrice}
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => setReportTarget(item)}
                            className="min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-amber-800 hover:bg-amber-50 inline-flex items-center gap-1 whitespace-nowrap"
                            title={t.reportWrongPrice}
                          >
                            <Flag className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">{t.reportWrongPrice}</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeSection === 'trends' && (
          <TrendsAndAlertsView
            t={t}
            language={language}
            unit={unit}
            crops={crops}
            markets={markets}
            listings={listings}
            selectedCropId={selectedCropId}
            onSelectCrop={setSelectedCropId}
            fetchTrendForCrop={fetchTrendForCrop}
            trendsByCrop={trendsByCrop}
            user={authUser}
            authToken={authToken}
            onOpenAuth={() => setShowAuthModal(true)}
            speakingId={speakingId}
            onSpeak={speak}
          />
        )}

        {activeSection === 'markets' && (
          <NearbyMarketsView
            t={t}
            language={language}
            unit={unit}
            crops={crops}
            markets={markets}
            listings={listings}
            selectedCropId={selectedCropId}
            onSelectCrop={setSelectedCropId}
            speakingId={speakingId}
            onSpeak={speak}
          />
        )}

        {activeSection === 'desk' && (
          <DataDeskView
            user={authUser}
            authToken={authToken}
            crops={crops}
            markets={markets}
            onOpenAuth={() => setShowAuthModal(true)}
            onRatesUpdated={() => void refresh()}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar (56px height, well under 15% mobile sticky cap) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-4"
      >
        {(
          [
            { id: 'prices', label: t.navPrices, icon: BarChart3 },
            { id: 'trends', label: t.navTrends, icon: TrendingUp },
            { id: 'markets', label: t.navMarkets, icon: MapPin },
            { id: 'desk', label: t.navDataDesk, icon: ShieldCheck },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSection(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                active ? 'text-emerald-900 font-semibold' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="truncate max-w-[76px]">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Auth & Fraud Reporting Modals */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onAuthenticated={(token, user) => {
          setAuthToken(token);
          setAuthUser(user);
        }}
      />

      <ReportPriceModal
        listing={reportTarget}
        cropName={
          reportTarget
            ? crops.find((c) => c.id === reportTarget.cropId)?.name[language] || reportTarget.cropId
            : ''
        }
        unit={unit}
        onClose={() => setReportTarget(null)}
      />
    </div>
  );
}
