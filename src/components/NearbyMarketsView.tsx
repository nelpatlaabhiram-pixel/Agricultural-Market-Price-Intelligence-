import { useMemo, useState } from 'react';
import { MapPin, Navigation, TrendingUp, Volume2, VolumeX } from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import type {
  CropInfo,
  LanguageCode,
  MandiPriceListing,
  MarketLocation,
  PriceUnit,
} from '../shared/types';

interface NearbyMarketsViewProps {
  t: TranslationDict;
  language: LanguageCode;
  unit: PriceUnit;
  crops: CropInfo[];
  markets: MarketLocation[];
  listings: MandiPriceListing[];
  selectedCropId: string;
  onSelectCrop: (cropId: string) => void;
  speakingId: string | null;
  onSpeak: (id: string, text: string) => void;
}

export function NearbyMarketsView({
  t,
  language,
  unit,
  crops,
  markets,
  listings,
  selectedCropId,
  onSelectCrop,
  speakingId,
  onSpeak,
}: NearbyMarketsViewProps) {
  const [quantityQuintals, setQuantityQuintals] = useState(25);

  const activeCropId = selectedCropId === 'all' ? crops[0]?.id || 'wheat' : selectedCropId;
  const activeCrop = crops.find((c) => c.id === activeCropId) || crops[0];
  const cropName = activeCrop ? activeCrop.name[language] || activeCrop.name.en : activeCropId;

  const comparisons = useMemo(() => {
    const cropListings = listings.filter((l) => l.cropId === activeCropId);
    const rows = cropListings.map((listing) => {
      const mkt = markets.find((m) => m.id === listing.marketId);
      const distanceKm = mkt?.distanceKm ?? 35;
      const transportRate = mkt?.transportPerKmPerQuintal ?? 4.0;
      const mandiFeePct = mkt?.mandiFeePercent ?? 1.0;

      const qty = Math.max(1, quantityQuintals);
      const grossRevenue = listing.modalPrice * qty;
      const transportCost = Math.round(distanceKm * transportRate * qty);
      const mandiFee = Math.round((grossRevenue * mandiFeePct) / 100);
      const netTakeHome = grossRevenue - transportCost - mandiFee;

      return {
        listing,
        distanceKm,
        grossRevenue,
        transportCost,
        mandiFee,
        netTakeHome,
      };
    });

    return rows.sort((a, b) => b.netTakeHome - a.netTakeHome);
  }, [listings, markets, activeCropId, quantityQuintals]);

  const bestMarket = comparisons[0];
  const closestMarket = useMemo(() => {
    if (comparisons.length === 0) return null;
    return comparisons.slice().sort((a, b) => a.distanceKm - b.distanceKm)[0];
  }, [comparisons]);

  const advantageOverClosest =
    bestMarket && closestMarket ? bestMarket.netTakeHome - closestMarket.netTakeHome : 0;

  const speakComparison = () => {
    if (!bestMarket) return;
    const text = `For ${quantityQuintals} quintals of ${cropName}, ${bestMarket.listing.marketName} gives the highest net return of ${bestMarket.netTakeHome} rupees after transport and mandi fees.`;
    onSpeak(`compare-${activeCropId}`, text);
  };

  return (
    <section className="rounded-2xl bg-white border border-slate-200 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{t.compareTitle}</h2>
          <p className="text-sm text-slate-600 mt-1">
            Compare wholesale prices minus estimated truck freight and APMC fees.
          </p>
        </div>

        <button
          type="button"
          onClick={speakComparison}
          className="min-h-[42px] px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          {speakingId === `compare-${activeCropId}` ? (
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

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 py-5 border-b border-slate-200">
        <div>
          <label htmlFor="compare-crop" className="block text-sm font-medium text-slate-800 mb-1.5">
            Select Crop
          </label>
          <select
            id="compare-crop"
            value={activeCropId}
            onChange={(e) => onSelectCrop(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white text-slate-900 font-medium"
          >
            {crops.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name[language] || c.name.en}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="compare-qty" className="block text-sm font-medium text-slate-800 mb-1.5">
            {t.quantityLabel}
          </label>
          <input
            id="compare-qty"
            type="number"
            min={1}
            max={1000}
            value={quantityQuintals}
            onChange={(e) => setQuantityQuintals(Math.max(1, Math.min(1000, Number(e.target.value) || 1)))}
            className="w-full min-h-[44px] px-3.5 py-2.5 border border-slate-300 rounded-xl text-base font-mono-num text-slate-900"
          />
        </div>

        {bestMarket && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-emerald-900">{t.bestReturn}</div>
              <div className="text-sm font-bold text-slate-900 mt-0.5">
                {bestMarket.listing.marketName}
              </div>
              {advantageOverClosest > 0 && closestMarket && (
                <div className="text-xs text-emerald-800 mt-0.5 font-mono-num">
                  +₹{advantageOverClosest.toLocaleString('en-IN')} vs {closestMarket.listing.district}
                </div>
              )}
            </div>
            <TrendingUp className="w-5 h-5 text-emerald-800 shrink-0" />
          </div>
        )}
      </div>

      {/* Comparison Table */}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[680px]">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
              <th className="py-3 pr-4">Mandi Market</th>
              <th className="py-3 px-3 text-right">Distance</th>
              <th className="py-3 px-3 text-right">
                Modal Rate ({unit === 'kg' ? '₹/kg' : '₹/qtl'})
              </th>
              <th className="py-3 px-3 text-right">{t.transportCost}</th>
              <th className="py-3 px-3 text-right">{t.mandiFee}</th>
              <th className="py-3 pl-3 text-right">{t.netTakeHome}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-sm">
            {comparisons.map((row, idx) => {
              const isBest = idx === 0;
              const rateDisplay =
                unit === 'kg'
                  ? `₹${(row.listing.modalPrice / 100).toFixed(2)}`
                  : `₹${row.listing.modalPrice.toLocaleString('en-IN')}`;
              return (
                <tr
                  key={row.listing.id}
                  className={isBest ? 'bg-emerald-50/40' : 'hover:bg-slate-50'}
                >
                  <td className="py-4 pr-4">
                    <div className="font-semibold text-slate-900 flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-slate-500 shrink-0" />
                      <span>{row.listing.marketName}</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 pl-6">
                      {row.listing.district}, {row.listing.state}
                      {isBest ? ' · Best Net Return' : ''}
                    </div>
                  </td>
                  <td className="py-4 px-3 text-right font-mono-num text-slate-700">
                    <span className="inline-flex items-center gap-1 justify-end">
                      <Navigation className="w-3.5 h-3.5 text-slate-400" />
                      {row.distanceKm} km
                    </span>
                  </td>
                  <td className="py-4 px-3 text-right font-mono-num font-semibold text-slate-900">
                    {rateDisplay}
                  </td>
                  <td className="py-4 px-3 text-right font-mono-num text-red-700">
                    -₹{row.transportCost.toLocaleString('en-IN')}
                  </td>
                  <td className="py-4 px-3 text-right font-mono-num text-slate-600">
                    -₹{row.mandiFee.toLocaleString('en-IN')}
                  </td>
                  <td className="py-4 pl-3 text-right font-mono-num font-bold text-emerald-900 text-base">
                    ₹{row.netTakeHome.toLocaleString('en-IN')}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
