import { useState } from 'react';
import { KeyRound, Lock, Phone, ShieldCheck, X } from 'lucide-react';
import type { AuthUser, UserRole } from '../shared/types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticated: (token: string, user: AuthUser) => void;
}

export function AuthModal({ isOpen, onClose, onAuthenticated }: AuthModalProps) {
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('9876543210');
  const [role, setRole] = useState<UserRole>('farmer');
  const [displayName, setDisplayName] = useState('');
  const [otp, setOtp] = useState('');
  const [sandboxOtpHint, setSandboxOtpHint] = useState<string | null>(null);
  const [maskedPhone, setMaskedPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, role, displayName }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to send OTP.');
        return;
      }
      setMaskedPhone(data.maskedPhone || '');
      setSandboxOtpHint(data.sandboxPreviewOtp || null);
      if (data.sandboxPreviewOtp) {
        setOtp(data.sandboxPreviewOtp);
      }
      setStep('otp');
    } catch {
      setError('Network error while requesting OTP. Check your connection.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, otp }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'OTP verification failed.');
        return;
      }
      onAuthenticated(data.token, data.user);
      setStep('phone');
      setOtp('');
      setSandboxOtpHint(null);
      onClose();
    } catch {
      setError('Network error while verifying OTP.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-xl p-6">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 id="auth-modal-title" className="text-xl font-bold text-slate-900">
              Passwordless Sign In
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Verify via mobile number and One-Time Password.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            aria-label="Close sign in dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {step === 'phone' ? (
          <form onSubmit={handleRequestOtp} className="mt-5 space-y-4">
            <div>
              <label htmlFor="auth-phone" className="block text-sm font-medium text-slate-800 mb-1.5">
                Mobile Number
              </label>
              <div className="flex items-center border border-slate-300 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-emerald-700 focus-within:border-emerald-700">
                <span className="px-3.5 py-3 bg-slate-50 border-r border-slate-200 text-sm font-mono-num text-slate-700">
                  +91
                </span>
                <input
                  id="auth-phone"
                  type="tel"
                  inputMode="numeric"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full px-3.5 py-3 text-base font-mono-num text-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium text-slate-800 mb-1.5">
                Account Role
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'farmer', label: 'Farmer' },
                    { id: 'reporter', label: 'Reporter' },
                    { id: 'admin', label: 'Admin' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRole(item.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap ${
                      role === item.id
                        ? 'bg-emerald-900 text-white border-emerald-900'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="auth-name" className="block text-sm font-medium text-slate-800 mb-1.5">
                Display Name (Optional)
              </label>
              <input
                id="auth-name"
                type="text"
                maxLength={50}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g., Ramesh Patil"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            {error && (
              <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-emerald-900 text-white font-semibold text-sm hover:bg-emerald-800 disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
            >
              <Phone className="w-4 h-4" />
              {isSubmitting ? 'Sending Code...' : 'Send 6-Digit OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
            <p className="text-sm text-slate-700">
              Enter the 6-digit verification code sent to{' '}
              <span className="font-mono-num font-semibold text-slate-900">{maskedPhone}</span>.
            </p>

            {sandboxOtpHint && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-950">
                <div className="font-semibold">Sandbox SMS Preview</div>
                <div className="mt-0.5">
                  Verification code:{' '}
                  <span className="font-mono-num font-bold tracking-wider">{sandboxOtpHint}</span>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-otp" className="block text-sm font-medium text-slate-800 mb-1.5">
                6-Digit OTP
              </label>
              <input
                id="auth-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                className="w-full px-4 py-3 text-lg tracking-widest font-mono-num border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            {error && (
              <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                {error}
              </p>
            )}

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setStep('phone');
                  setError(null);
                }}
                className="min-h-[48px] px-4 py-3 rounded-xl border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors"
              >
                Change Number
              </button>
              <button
                type="submit"
                disabled={isSubmitting || otp.length !== 6}
                className="flex-1 min-h-[48px] px-4 py-3 rounded-xl bg-emerald-900 text-white font-semibold text-sm hover:bg-emerald-800 disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
              >
                <KeyRound className="w-4 h-4" />
                {isSubmitting ? 'Verifying...' : 'Verify & Sign In'}
              </button>
            </div>
          </form>
        )}

        <div className="mt-5 pt-4 border-t border-slate-200 flex items-start gap-2.5 text-xs text-slate-600">
          <ShieldCheck className="w-4 h-4 text-emerald-800 shrink-0 mt-0.5" />
          <span>
            Rate-limited OTP protection with encrypted session tokens. Your phone number is masked and never displayed publicly.
          </span>
        </div>
        <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>Session credentials remain strictly in active memory.</span>
        </div>
      </div>
    </div>
  );
}
