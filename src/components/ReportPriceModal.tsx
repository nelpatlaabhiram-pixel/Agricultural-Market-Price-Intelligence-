import { useState } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import type { MandiPriceListing, PriceUnit } from '../shared/types';

interface ReportPriceModalProps {
  listing: MandiPriceListing | null;
  cropName: string;
  unit: PriceUnit;
  onClose: () => void;
}

export function ReportPriceModal({ listing, cropName, unit, onClose }: ReportPriceModalProps) {
  const [reason, setReason] = useState<'price_too_high' | 'price_too_low' | 'stale_date' | 'wrong_grade'>(
    'price_too_low'
  );
  const [suggestedPrice, setSuggestedPrice] = useState('');
  const [notes, setNotes] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!listing) return null;

  const displayedModal =
    unit === 'kg' ? `₹${(listing.modalPrice / 100).toFixed(2)}/kg` : `₹${listing.modalPrice.toLocaleString('en-IN')}/qtl`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);

    const parsedSuggested = suggestedPrice.trim()
      ? unit === 'kg'
        ? Math.round(Number(suggestedPrice) * 100)
        : Math.round(Number(suggestedPrice))
      : null;

    try {
      const res = await fetch('/api/reports/incorrect-price', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listingId: listing.id,
          reason,
          suggestedPriceModal: parsedSuggested,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not submit report.');
        return;
      }
      setStatusMsg(data.message || 'Thank you. Flag sent for Mandi Board review.');
    } catch {
      setErrorMsg('Unable to reach server while offline.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-xl p-6">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <h2 id="report-modal-title" className="text-lg font-bold text-slate-900">
                Report Incorrect Price
              </h2>
              <p className="text-xs text-slate-600">
                {cropName} · {listing.marketName} ({displayedModal})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close report dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {statusMsg ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3 text-emerald-950 text-sm">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <span>{statusMsg}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[44px] rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="report-reason" className="block text-sm font-medium text-slate-800 mb-1.5">
                What looks inaccurate?
              </label>
              <select
                id="report-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value as typeof reason)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
              >
                <option value="price_too_low">Actual auction price is higher</option>
                <option value="price_too_high">Listed price is artificially high</option>
                <option value="stale_date">Rate is outdated / from previous week</option>
                <option value="wrong_grade">Crop variety or grade mismatch</option>
              </select>
            </div>

            <div>
              <label htmlFor="report-suggested" className="block text-sm font-medium text-slate-800 mb-1.5">
                Observed Modal Rate ({unit === 'kg' ? '₹ / kg' : '₹ / Quintal'}, Optional)
              </label>
              <input
                id="report-suggested"
                type="number"
                step={unit === 'kg' ? '0.5' : '10'}
                value={suggestedPrice}
                onChange={(e) => setSuggestedPrice(e.target.value)}
                placeholder={unit === 'kg' ? 'e.g., 26.50' : 'e.g., 2650'}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-mono-num text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div>
              <label htmlFor="report-notes" className="block text-sm font-medium text-slate-800 mb-1.5">
                Auction Gate or Receipt Details
              </label>
              <textarea
                id="report-notes"
                rows={3}
                maxLength={280}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Share auction time, lot grade, or mandi gate number..."
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            {errorMsg && (
              <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                {errorMsg}
              </p>
            )}

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-600 text-white text-sm font-semibold hover:bg-amber-700 disabled:opacity-60"
              >
                {isSubmitting ? 'Submitting...' : 'Submit Verification Flag'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
