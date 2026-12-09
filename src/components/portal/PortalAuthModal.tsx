import { useState, type FormEvent } from 'react';
import { Lock, Mail, Phone, User, X, Globe } from 'lucide-react';
import { portalPost, setCustomerToken } from '../../lib/api';
import type { PortalCustomerUser } from '../../types/erp';

interface PortalAuthModalProps {
  initialMode: 'login' | 'register';
  onClose: () => void;
  onSuccess: (user: PortalCustomerUser) => void;
}

export default function PortalAuthModal({
  initialMode,
  onClose,
  onSuccess,
}: PortalAuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+251 ');
  const [nationality, setNationality] = useState('Ethiopia');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await portalPost<{ token: string; user: PortalCustomerUser }>(
          '/api/portal/login',
          { email, password }
        );
        setCustomerToken(res.token);
        onSuccess(res.user);
      } else {
        const res = await portalPost<{ token: string; user: PortalCustomerUser }>(
          '/api/portal/register',
          { fullName, email, phone, nationality, password }
        );
        setCustomerToken(res.token);
        onSuccess(res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'login' ? 'Customer Sign In' : 'Create Traveler Account'}
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-line bg-surface text-ink-2 shadow-2xl shadow-black/60">
        <div className="flex items-center justify-between border-b border-line bg-header px-6 py-5 text-ink">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-warn-text">
              Hibir Travel Account
            </p>
            <h2 className="mt-1 font-display text-xl font-bold text-ink">
              {mode === 'login' ? 'Welcome Back, Traveler' : 'Create Your Account'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-surface-hover hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Switch */}
        <div className="grid grid-cols-2 border-b border-line bg-surface-alt p-1.5">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`rounded-lg py-2 text-sm font-semibold transition-colors ${
              mode === 'login'
                ? 'bg-surface-hover text-ink shadow-sm'
                : 'text-muted hover:text-ink'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`rounded-lg py-2 text-sm font-semibold transition-colors ${
              mode === 'register'
                ? 'bg-surface-hover text-ink shadow-sm'
                : 'text-muted hover:text-ink'
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="rounded-lg border border-bad-border/35 bg-bad-bg/60 px-3.5 py-2.5 text-sm text-bad-text">
              {error}
            </div>
          )}

          {mode === 'register' && (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                  Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Abebe Bikila"
                    className="w-full rounded-lg border border-line-strong bg-surface-alt py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+251 911 234 567"
                      className="w-full rounded-lg border border-line-strong bg-surface-alt py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                    Nationality
                  </label>
                  <div className="relative">
                    <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
                    <input
                      type="text"
                      value={nationality}
                      onChange={(e) => setNationality(e.target.value)}
                      placeholder="Ethiopia"
                      className="w-full rounded-lg border border-line-strong bg-surface-alt py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
              {mode === 'login' ? 'Login or Email Address' : 'Email Address'}
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
              <input
                type={mode === 'login' ? 'text' : 'email'}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={mode === 'login' ? 'admin or traveler@example.com' : 'traveler@example.com'}
                className="w-full rounded-lg border border-line-strong bg-surface-alt py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
              <input
                type="password"
                required
                minLength={4}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="admin (or min 4 characters)"
                className="w-full rounded-lg border border-line-strong bg-surface-alt py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-accent py-3 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover disabled:opacity-60"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In to My Account'
              : 'Create Traveler Account'}
          </button>

          <p className="text-center text-xs text-muted">
            Save bookings, view ETB receipts, and manage trip reservations anytime.
          </p>
        </form>
      </div>
    </div>
  );
}
