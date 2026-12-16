import { useEffect, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  Lock,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import type {
  AlertChannel,
  AuthUser,
  CropInfo,
  CropTrendResponse,
  LanguageCode,
  MandiPriceListing,
  MarketLocation,
  PriceAlert,
  PriceUnit,
} from '../shared/types';
import { PriceTrendChart } from './PriceTrendChart';

interface TrendsAndAlertsViewProps {
  t: TranslationDict;
  language: LanguageCode;
  unit: PriceUnit;
  crops: CropInfo[];
  markets: MarketLocation[];
  listings: MandiPriceListing[];
  selectedCropId: string;
  onSelectCrop: (cropId: string) => void;
  fetchTrendForCrop: (cropId: string) => Promise<CropTrendResponse | null>;
  trendsByCrop: Record<string, CropTrendResponse>;
  user: AuthUser | null;
  authToken: string | null;
  onOpenAuth: () => void;
  speakingId: string | null;
  onSpeak: (id: string, text: string) => void;
}

function formatPrice(quintalVal: number, unit: PriceUnit): string {
  if (unit === 'kg') {
    return `₹${(quintalVal / 100).toFixed(2)}`;
  }
  return `₹${Math.round(quintalVal).toLocaleString('en-IN')}`;
}

export function TrendsAndAlertsView({
  t,
  language,
  unit,
  crops,
  markets,
  listings,
  selectedCropId,
  onSelectCrop,
  fetchTrendForCrop,
  trendsByCrop,
  user,
  authToken,
  onOpenAuth,
  speakingId,
  onSpeak,
}: TrendsAndAlertsViewProps) {
  const [range, setRange] = useState<'7d' | '30d'>('7d');
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [alertMarketId, setAlertMarketId] = useState(markets[0]?.id || 'lasalgaon-mh');
  const [targetInput, setTargetInput] = useState('2800');
  const [channel, setChannel] = useState<AlertChannel>('whatsapp');
  const [alertFeedback, setAlertFeedback] = useState<string | null>(null);
  const [alertError, setAlertError] = useState<string | null>(null);
  const [isSavingAlert, setIsSavingAlert] = useState(false);

  const activeCropId = selectedCropId === 'all' ? crops[0]?.id || 'wheat' : selectedCropId;
  const activeCrop = crops.find((c) => c.id === activeCropId) || crops[0];
  const trend = trendsByCrop[activeCropId];

  useEffect(() => {
    if (activeCropId) {
      void fetchTrendForCrop(activeCropId);
    }
  }, [activeCropId, fetchTrendForCrop]);

  useEffect(() => {
    const cropListings = listings.filter((l) => l.cropId === activeCropId);
    if (cropListings.length > 0) {
      const first = cropListings[0];
      setAlertMarketId(first.marketId);
      const suggested = Math.round(first.modalPrice * 1.05);
      setTargetInput(unit === 'kg' ? (suggested / 100).toFixed(2) : String(suggested));
    }
  }, [activeCropId, listings, unit]);

  useEffect(() => {
    if (!authToken) {
      setAlerts([]);
      return;
    }
    let cancelled = false;
    fetch('/api/alerts', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : { alerts: [] }))
      .then((data: { alerts: PriceAlert[] }) => {
        if (!cancelled) setAlerts(data.alerts || []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [authToken]);

  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) {
      onOpenAuth();
      return;
    }
    setAlertError(null);
    setAlertFeedback(null);
    setIsSavingAlert(true);

    const rawNum = Number(targetInput);
    const targetQuintal = unit === 'kg' ? Math.round(rawNum * 100) : Math.round(rawNum);

    try {
      const res = await fetch('/api/alerts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          cropId: activeCropId,
          marketId: alertMarketId,
          targetPriceQuintal: targetQuintal,
          condition: 'above',
          channel,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAlertError(data.error || 'Unable to save alert.');
        return;
      }
      setAlerts((prev) => [data.alert as PriceAlert, ...prev]);
      setAlertFeedback(`Alert active via ${channel.toUpperCase()}.`);
    } catch {
      setAlertError('Network error while creating alert.');
    } finally {
      setIsSavingAlert(false);
    }
  };

  const handleDeleteAlert = async (id: string) => {
    if (!authToken) return;
    const res = await fetch(`/api/alerts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      setAlerts((prev) => prev.filter((a) => a.id !== id));
    }
  };

  const cropName = activeCrop ? activeCrop.name[language] || activeCrop.name.en : activeCropId;

  const speakForecast = () => {
    if (!trend) return;
    const msg = `${cropName} market outlook is ${trend.demandOutlook}. 7 day change is ${trend.sevenDayChangePercent} percent. ${trend.forecastSummary}`;
    onSpeak(`trend-${activeCropId}`, msg);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left 8 cols: 7d/30d Trend & Demand Forecast */}
      <section className="lg:col-span-8 rounded-2xl bg-white border border-slate-200 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {cropName} Price Trend &amp; Demand Forecast
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Historical wholesale rates with 7-day demand outlook
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select crop for trend"
              value={activeCropId}
              onChange={(e) => onSelectCrop(e.target.value)}
              className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-900"
            >
              {crops.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name[language] || c.name.en}
                </option>
              ))}
            </select>

            <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setRange('7d')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  range === '7d' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                7 Days
              </button>
              <button
                type="button"
                onClick={() => setRange('30d')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  range === '30d' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                30 Days
              </button>
            </div>
          </div>
        </div>

        {trend ? (
          <>
            {/* Summary Metrics Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-b border-slate-200 mb-5">
              <div>
                <div className="text-xs text-slate-500">7-Day Price Change</div>
                <div
                  className={`mt-1 text-lg font-bold font-mono-num inline-flex items-center gap-1 ${
                    trend.sevenDayChangePercent >= 0 ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {trend.sevenDayChangePercent >= 0 ? (
                    <ArrowUpRight className="w-4 h-4" />
                  ) : (
                    <ArrowDownRight className="w-4 h-4" />
                  )}
                  {trend.sevenDayChangePercent >= 0 ? '+' : ''}
                  {trend.sevenDayChangePercent}%
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-500">30-Day Price Change</div>
                <div
                  className={`mt-1 text-lg font-bold font-mono-num inline-flex items-center gap-1 ${
                    trend.thirtyDayChangePercent >= 0 ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {trend.thirtyDayChangePercent >= 0 ? (
                    <ArrowUpRight className="w-4 h-4" />
                  ) : (
                    <ArrowDownRight className="w-4 h-4" />
                  )}
                  {trend.thirtyDayChangePercent >= 0 ? '+' : ''}
                  {trend.thirtyDayChangePercent}%
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-500">Market Demand Signal</div>
                <div className="mt-1 text-base font-bold text-slate-900">
                  {trend.demandOutlook}
                </div>
              </div>
            </div>

            <PriceTrendChart trend={trend} unit={unit} range={range} />

            <div className="mt-5 pt-4 border-t border-slate-200 flex flex-wrap items-start justify-between gap-4">
              <p className="text-sm text-slate-700 leading-relaxed max-w-2xl">
                <span className="font-semibold text-slate-900">Harvest Guidance: </span>
                {trend.forecastSummary}
              </p>
              <button
                type="button"
                onClick={speakForecast}
                className="min-h-[42px] px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                {speakingId === `trend-${activeCropId}` ? (
                  <>
                    <VolumeX className="w-4 h-4 text-red-700" />
                    {t.stopListening}
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4 text-emerald-800" />
                    {t.listenPrice}
                  </>
                )}
              </button>
            </div>
          </>
        ) : (
          <div className="py-12 text-center text-sm text-slate-500">
            Loading historical trend series...
          </div>
        )}
      </section>

      {/* Right 4 cols: Smart Price Alerts */}
      <section className="lg:col-span-4 rounded-2xl bg-white border border-slate-200 p-6">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t.setAlertTitle}</h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Instant SMS, WhatsApp, or Push notification
            </p>
          </div>
          <Bell className="w-5 h-5 text-emerald-800 shrink-0" />
        </div>

        <form onSubmit={handleCreateAlert} className="mt-4 space-y-4">
          <div>
            <label htmlFor="alert-market" className="block text-sm font-medium text-slate-800 mb-1">
              Mandi Market
            </label>
            <select
              id="alert-market"
              value={alertMarketId}
              onChange={(e) => setAlertMarketId(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white text-slate-900"
            >
              {markets.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.district})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="alert-target" className="block text-sm font-medium text-slate-800 mb-1">
              {t.targetPrice} ({unit === 'kg' ? '₹/kg' : '₹/Quintal'})
            </label>
            <input
              id="alert-target"
              type="number"
              step={unit === 'kg' ? '0.5' : '10'}
              required
              value={targetInput}
              onChange={(e) => setTargetInput(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 border border-slate-300 rounded-xl text-base font-mono-num text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-800 mb-1.5">
              {t.alertChannel}
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'whatsapp', label: 'WhatsApp' },
                  { id: 'sms', label: 'SMS' },
                  { id: 'push', label: 'Push' },
                ] as const
              ).map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setChannel(ch.id)}
                  className={`min-h-[42px] px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                    channel === ch.id
                      ? 'bg-emerald-900 text-white border-emerald-900'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {ch.label}
                </button>
              ))}
            </div>
          </div>

          {alertError && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
              {alertError}
            </p>
          )}
          {alertFeedback && (
            <p className="text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5">
              {alertFeedback}
            </p>
          )}

          <button
            type="submit"
            disabled={isSavingAlert}
            className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-emerald-900 text-white text-sm font-semibold hover:bg-emerald-800 disabled:opacity-60 transition-colors"
          >
            {user ? (isSavingAlert ? 'Saving...' : t.saveAlert) : 'Sign In with Phone to Set Alert'}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-slate-200">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-3">
            <span>Your Active Price Alerts</span>
            {user && <span className="font-mono-num text-slate-500">{user.maskedPhone}</span>}
          </div>

          {!user ? (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-600 flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              <span>
                Your mobile number is encrypted and private. Sign in via OTP to view and manage personal alerts.
              </span>
            </div>
          ) : alerts.length === 0 ? (
            <p className="text-xs text-slate-500">
              No active alerts yet. Set a target rate above to get notified automatically.
            </p>
          ) : (
            <div className="divide-y divide-slate-200">
              {alerts.map((al) => {
                const liveListing = listings.find(
                  (l) => l.cropId === al.cropId && l.marketId === al.marketId
                );
                const hit = liveListing && liveListing.modalPrice >= al.targetPriceQuintal;
                return (
                  <div key={al.id} className="py-3 flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        {crops.find((c) => c.id === al.cropId)?.name[language] || al.cropId} ·{' '}
                        <span className="font-mono-num">{formatPrice(al.targetPriceQuintal, unit)}</span>
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        {al.marketName} · {al.channel.toUpperCase()}
                        {hit && (
                          <span className="text-emerald-700 font-semibold"> · Target Reached</span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteAlert(al.id)}
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50"
                      aria-label="Remove alert"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
