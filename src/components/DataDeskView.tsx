import { useCallback, useEffect, useState } from 'react';
import { Check, ClipboardCheck, Lock, PlusCircle, ShieldAlert, XCircle } from 'lucide-react';
import type { AuthUser, CropInfo, IncorrectPriceReport, MarketLocation } from '../shared/types';

interface DataDeskViewProps {
  user: AuthUser | null;
  authToken: string | null;
  crops: CropInfo[];
  markets: MarketLocation[];
  onOpenAuth: () => void;
  onRatesUpdated: () => void;
}

export function DataDeskView({
  user,
  authToken,
  crops,
  markets,
  onOpenAuth,
  onRatesUpdated,
}: DataDeskViewProps) {
  const [cropId, setCropId] = useState(crops[0]?.id || 'wheat');
  const [marketId, setMarketId] = useState(markets[0]?.id || 'lasalgaon-mh');
  const [variety, setVariety] = useState('');
  const [minPrice, setMinPrice] = useState('2400');
  const [modalPrice, setModalPrice] = useState('2650');
  const [maxPrice, setMaxPrice] = useState('2890');
  const [arrivalsTonnes, setArrivalsTonnes] = useState('320');
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [reports, setReports] = useState<IncorrectPriceReport[]>([]);
  const [reportsLoading, setReportsLoading] = useState(false);

  const canPublish = user && (user.role === 'reporter' || user.role === 'admin');
  const isAdmin = user?.role === 'admin';

  const loadReports = useCallback(async () => {
    if (!isAdmin || !authToken) return;
    setReportsLoading(true);
    try {
      const res = await fetch('/api/admin/reports', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { reports: IncorrectPriceReport[] };
        setReports(data.reports);
      }
    } finally {
      setReportsLoading(false);
    }
  }, [isAdmin, authToken]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const handlePublishRate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setSubmitMessage(null);
    setSubmitError(null);
    setIsSaving(true);

    try {
      const res = await fetch('/api/prices', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          cropId,
          marketId,
          variety,
          minPrice: Number(minPrice),
          modalPrice: Number(modalPrice),
          maxPrice: Number(maxPrice),
          arrivalsTonnes: Number(arrivalsTonnes),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || 'Could not publish Mandi rate.');
        return;
      }
      setSubmitMessage(
        `Published verified rate for ${data.listing.marketName}: Modal ₹${data.listing.modalPrice.toLocaleString(
          'en-IN'
        )}/qtl.`
      );
      onRatesUpdated();
    } catch {
      setSubmitError('Network error while publishing price.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleResolveReport = async (
    reportId: string,
    action: 'verify_update' | 'dismiss',
    correctedModalPrice?: number | null
  ) => {
    if (!authToken) return;
    const res = await fetch(`/api/admin/reports/${encodeURIComponent(reportId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ action, correctedModalPrice }),
    });
    if (res.ok) {
      await loadReports();
      onRatesUpdated();
    }
  };

  if (!canPublish) {
    return (
      <section className="rounded-2xl bg-white border border-slate-200 p-8 max-w-2xl">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
            <Lock className="w-6 h-6 text-slate-700" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Verified Mandi Reporter & Admin Desk</h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Daily Mandi price submissions and fraud-report audits are protected by role-based access control.
              Sign in with a <strong>Reporter</strong> or <strong>Admin</strong> role via Phone + OTP to publish verified rates or audit flagged listings.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenAuth}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-900 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors"
              >
                {user ? 'Switch to Reporter / Admin Role' : 'Sign In as Reporter or Admin'}
              </button>
              {user && (
                <span className="text-xs text-slate-500">
                  Currently signed in as Farmer ({user.maskedPhone})
                </span>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Verified Rate Submission Form */}
      <section className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 p-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Publish Verified Mandi Rate</h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Signed in as {user.displayName} · Role: {user.role.toUpperCase()}
            </p>
          </div>
          <ClipboardCheck className="w-5 h-5 text-emerald-800 shrink-0" />
        </div>

        <form onSubmit={handlePublishRate} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="desk-crop" className="block text-sm font-medium text-slate-800 mb-1">
                Crop
              </label>
              <select
                id="desk-crop"
                value={cropId}
                onChange={(e) => setCropId(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white text-slate-900"
              >
                {crops.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name.en}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="desk-market" className="block text-sm font-medium text-slate-800 mb-1">
                Market (APMC / Mandi)
              </label>
              <select
                id="desk-market"
                value={marketId}
                onChange={(e) => setMarketId(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white text-slate-900"
              >
                {markets.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.state})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="desk-variety" className="block text-sm font-medium text-slate-800 mb-1">
                Grade / Variety
              </label>
              <input
                id="desk-variety"
                type="text"
                maxLength={60}
                value={variety}
                onChange={(e) => setVariety(e.target.value)}
                placeholder="e.g., Grade-A FAQ"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="desk-arrivals" className="block text-sm font-medium text-slate-800 mb-1">
                Daily Arrivals (Tonnes)
              </label>
              <input
                id="desk-arrivals"
                type="number"
                required
                min={1}
                max={50000}
                value={arrivalsTonnes}
                onChange={(e) => setArrivalsTonnes(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-mono-num text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="desk-min" className="block text-xs font-medium text-slate-700 mb-1">
                Min (₹/qtl)
              </label>
              <input
                id="desk-min"
                type="number"
                required
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm font-mono-num text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="desk-modal" className="block text-xs font-medium text-slate-700 mb-1">
                Modal (₹/qtl)
              </label>
              <input
                id="desk-modal"
                type="number"
                required
                value={modalPrice}
                onChange={(e) => setModalPrice(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm font-mono-num text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="desk-max" className="block text-xs font-medium text-slate-700 mb-1">
                Max (₹/qtl)
              </label>
              <input
                id="desk-max"
                type="number"
                required
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm font-mono-num text-slate-900"
              />
            </div>
          </div>

          {submitError && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
              {submitError}
            </p>
          )}
          {submitMessage && (
            <p className="text-sm text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5">
              {submitMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={isSaving}
            className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-emerald-900 text-white text-sm font-semibold hover:bg-emerald-800 disabled:opacity-60 flex items-center justify-center gap-2"
          >
            <PlusCircle className="w-4 h-4" />
            {isSaving ? 'Publishing...' : 'Publish Official Rate'}
          </button>
        </form>
      </section>

      {/* Admin Fraud Verification Queue */}
      <section className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 p-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Price Audit & Fraud Queue</h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Citizen-submitted price discrepancy reports
            </p>
          </div>
          <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0" />
        </div>

        {!isAdmin ? (
          <div className="mt-5 text-sm text-slate-600 leading-relaxed">
            Your account has <strong>Verified Reporter</strong> access for rate publishing. Admin sign-in is required to approve or dismiss citizen price flags.
          </div>
        ) : reportsLoading ? (
          <div className="mt-5 text-sm text-slate-500">Loading audit queue...</div>
        ) : reports.length === 0 ? (
          <div className="mt-5 text-sm text-slate-600">No discrepancy reports in queue.</div>
        ) : (
          <div className="mt-4 divide-y divide-slate-200">
            {reports.map((rep) => (
              <div key={rep.id} className="py-4 first:pt-1 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-slate-900">
                    {rep.marketName} · {rep.cropId.toUpperCase()}
                  </span>
                  <span
                    className={`text-xs font-medium ${
                      rep.status === 'pending'
                        ? 'text-amber-700'
                        : rep.status === 'verified_updated'
                        ? 'text-emerald-700'
                        : 'text-slate-500'
                    }`}
                  >
                    {rep.status === 'pending'
                      ? 'Pending Review'
                      : rep.status === 'verified_updated'
                      ? 'Audited & Updated'
                      : 'Dismissed'}
                  </span>
                </div>
                <div className="mt-1 text-xs text-slate-600 font-mono-num">
                  Listed ₹{rep.reportedPriceModal.toLocaleString('en-IN')}/qtl
                  {rep.suggestedPriceModal
                    ? ` → Suggested ₹${rep.suggestedPriceModal.toLocaleString('en-IN')}/qtl`
                    : ''}
                </div>
                {rep.notes && <p className="mt-1.5 text-sm text-slate-700">{rep.notes}</p>}
                {rep.status === 'pending' && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {rep.suggestedPriceModal && (
                      <button
                        type="button"
                        onClick={() =>
                          handleResolveReport(rep.id, 'verify_update', rep.suggestedPriceModal)
                        }
                        className="min-h-[40px] px-3 py-1.5 rounded-lg bg-emerald-900 text-white text-xs font-semibold hover:bg-emerald-800 inline-flex items-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Accept ₹{rep.suggestedPriceModal.toLocaleString('en-IN')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleResolveReport(rep.id, 'dismiss')}
                      className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-xs font-medium hover:bg-slate-50 inline-flex items-center gap-1.5"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Dismiss Flag
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
