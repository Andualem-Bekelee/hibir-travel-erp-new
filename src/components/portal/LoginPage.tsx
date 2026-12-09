import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  LayoutDashboard,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import { PORTAL_IMAGES } from '../../data/portalCatalog';
import {
  getRememberedCustomerEmail,
  persistCustomerSession,
  portalPost,
} from '../../lib/api';
import { ThemeSelector } from '../ui/ThemeSelector';
import type { PortalCustomerUser } from '../../types/erp';

interface LoginPageProps {
  initialMode?: 'login' | 'register';
  onSuccess: (user: PortalCustomerUser) => void;
  onBackHome?: () => void;
  onOpenErp: () => void;
  onOpenForeignBranch?: () => void;
}

type AuthViewMode = 'login' | 'register' | 'forgot';

interface FieldErrors {
  fullName?: string;
  phone?: string;
  email?: string;
  password?: string;
}

export default function LoginPage({
  initialMode = 'login',
  onSuccess,
  onBackHome,
  onOpenErp,
  onOpenForeignBranch,
}: LoginPageProps) {
  const [mode, setMode] = useState<AuthViewMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(() => getRememberedCustomerEmail());
  const [phone, setPhone] = useState('+251 ');
  const [nationality, setNationality] = useState('Ethiopia');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => Boolean(getRememberedCustomerEmail()));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const redirectTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setMode(initialMode);
    setError('');
    setSuccessMessage('');
    setFieldErrors({});
  }, [initialMode]);

  const switchMode = (nextMode: AuthViewMode) => {
    if (redirectTimerRef.current !== null) {
      window.clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = null;
    }
    setMode(nextMode);
    setError('');
    setSuccessMessage('');
    setFieldErrors({});
    setShowPassword(false);
  };

  const validateForm = (): boolean => {
    const errors: FieldErrors = {};
    const trimmedEmail = email.trim();
    const isDemoAdminLogin = mode === 'login' && trimmedEmail.toLowerCase() === 'admin';

    if (mode === 'login') {
      if (!trimmedEmail || (!isDemoAdminLogin && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail))) {
        errors.email = 'Please enter "admin" or a valid email address.';
      }
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (mode === 'login' || mode === 'register') {
      if (password.length < 4) {
        errors.password = 'Password must be at least 4 characters long.';
      }
    }

    if (mode === 'register') {
      if (fullName.trim().length < 2) {
        errors.fullName = 'Please enter your full name.';
      }
      const digits = phone.replace(/\D/g, '');
      if (digits.length < 7) {
        errors.phone = 'Please enter a valid phone number.';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (!validateForm()) {
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await portalPost<{ token: string; user: PortalCustomerUser }>(
          '/api/portal/login',
          { email: email.trim(), password, rememberMe }
        );
        persistCustomerSession(res.token, rememberMe, email);
        setSuccessMessage(`Welcome back, ${res.user.fullName}! Opening your travel bookings...`);
        redirectTimerRef.current = window.setTimeout(() => {
          onSuccess(res.user);
        }, 550);
      } else if (mode === 'register') {
        const res = await portalPost<{ token: string; user: PortalCustomerUser }>(
          '/api/portal/register',
          {
            fullName: fullName.trim(),
            email: email.trim(),
            phone: phone.trim(),
            nationality: nationality.trim() || 'Ethiopia',
            password,
          }
        );
        persistCustomerSession(res.token, rememberMe, email);
        setSuccessMessage('Your traveler account is ready! Redirecting to your portal...');
        redirectTimerRef.current = window.setTimeout(() => {
          onSuccess(res.user);
        }, 550);
      } else {
        const supportRes = await portalPost<{ ok: boolean; ticketCode: string }>(
          '/api/portal/support',
          {
            name: fullName.trim() || 'Traveler Account Recovery',
            email: email.trim(),
            topic: 'Booking Support',
            message: `Password reset assistance requested for traveler account ${email.trim()}.`,
          }
        );
        setSuccessMessage(
          `Recovery request ${supportRes.ticketCode} submitted. Our Addis Ababa support team will follow up at ${email.trim()}.`
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to complete your request. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={onBackHome ? 'bg-canvas' : 'flex min-h-screen flex-col justify-center bg-canvas'}>
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          {onBackHome ? (
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition-colors hover:text-ink"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Hibir Ethiopia Tours</span>
            </button>
          ) : (
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#D4AF37]/45 bg-surface-elevated p-1">
                <img
                  src="/assets/aistudio/hibir-logo_ea574db4.png"
                  alt="Hibir Ethiopia Tours"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain"
                />
              </span>
              <span className="font-display text-sm font-bold text-ink">
                Hibir Ethiopia Tours · Traveler Portal
              </span>
            </div>
          )}
          <div className="flex items-center gap-3">
            <span className="hidden text-xs font-medium text-muted sm:inline">
              Addis Ababa Concierge · +251 11 557 4200
            </span>
            <ThemeSelector />
          </div>
        </div>

        <div className="grid min-h-[660px] grid-cols-1 overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl shadow-black/40 lg:grid-cols-12">
          {/* LEFT SIDE: Ethiopian Destination Photography & Brand Story */}
          <div className="group relative min-h-[320px] overflow-hidden bg-black lg:col-span-6 lg:min-h-[660px]">
            <img
              src={PORTAL_IMAGES.lalibela}
              alt="Monolithic rock-hewn Church of Saint George in Lalibela, Ethiopia"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/60 to-black/45" />

            <div className="relative z-10 flex h-full flex-col justify-between p-7 text-white sm:p-10 lg:p-12">
              {/* Brand Header */}
              <div className="flex items-center gap-3.5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#D4AF37]/50 bg-white p-1.5 shadow-sm">
                  <img
                    src="/assets/aistudio/hibir-logo_ea574db4.png"
                    alt="Hibir Ethiopia Tours logo"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain"
                  />
                </span>
                <div>
                  <p className="font-display text-lg font-bold tracking-tight text-white">
                    Hibir Ethiopia Tours
                  </p>
                  <p className="text-xs font-medium text-[#D4AF37]">
                    ሂብር ኢትዮጵያ ጉዞዎች
                  </p>
                </div>
              </div>

              {/* Destination Headline & Description */}
              <div className="mt-10 lg:mt-0">
                <div className="mb-4 h-0.5 w-12 bg-[#D4AF37]" aria-hidden="true" />
                <h1 className="max-w-lg text-balance font-display text-3xl font-bold leading-tight text-white sm:text-4xl">
                  Discover Ethiopia, Your Journey Starts Here.
                </h1>
                <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-200 sm:text-base">
                  From the sacred monolithic churches of Lalibela and golden trails of the Simien
                  Mountains to Lake Tana island monasteries, manage every tour, stay, and flight
                  with trusted local hospitality.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/15 pt-5 text-xs text-slate-200">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#D4AF37]" />
                    Lalibela, Ethiopia
                  </span>
                  <span aria-hidden="true" className="text-white/35">·</span>
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#00A86B]" />
                    Verified ETB Bookings
                  </span>
                  <span aria-hidden="true" className="text-white/35">·</span>
                  <span>24/7 Local Concierge</span>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT SIDE: Authentication Form */}
          <div className="flex flex-col justify-between bg-surface p-6 sm:p-10 lg:col-span-6 lg:p-12">
            <div className="mx-auto w-full max-w-md">
              {/* Heading */}
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                  {mode === 'login'
                    ? 'Welcome Back'
                    : mode === 'register'
                      ? 'Create Account'
                      : 'Forgot Password'}
                </h2>
                <p className="mt-1.5 text-sm text-muted">
                  {mode === 'login'
                    ? 'Sign in to continue your journey.'
                    : mode === 'register'
                      ? 'Join Hibir Ethiopia Tours to manage bookings and trips.'
                      : 'Submit your account email and our Addis Ababa desk will assist you.'}
                </p>
              </div>

              {/* Mode Tabs for Sign In / Create Account */}
              {mode !== 'forgot' && (
                <div className="mt-6 grid grid-cols-2 rounded-xl border border-line bg-surface-alt p-1">
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className={`rounded-lg py-2 text-sm font-semibold transition-all ${
                      mode === 'login'
                        ? 'bg-surface-hover text-ink shadow-sm'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className={`rounded-lg py-2 text-sm font-semibold transition-all ${
                      mode === 'register'
                        ? 'bg-surface-hover text-ink shadow-sm'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    Create Account
                  </button>
                </div>
              )}

              {mode === 'login' && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D4AF37]/40 bg-surface-alt px-3.5 py-2.5 text-xs">
                  <div className="text-ink-2">
                    <span className="font-semibold text-ink">Demo Access:</span>{' '}
                    Login <code className="rounded bg-surface px-1.5 py-0.5 font-mono font-semibold text-ink">admin</code>{' '}
                    · Password <code className="rounded bg-surface px-1.5 py-0.5 font-mono font-semibold text-ink">admin</code>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail('admin');
                      setPassword('admin');
                      setFieldErrors({});
                      setError('');
                    }}
                    className="rounded-lg bg-accent/15 px-2.5 py-1 text-xs font-semibold text-accent transition-colors hover:bg-accent/25"
                  >
                    Fill Demo
                  </button>
                </div>
              )}

              {/* Feedback Alerts */}
              {error && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-2.5 rounded-xl border border-bad-border/35 bg-bad-bg/60 px-4 py-3 text-sm text-bad-text"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-bad-text" />
                  <span>{error}</span>
                </div>
              )}

              {successMessage && (
                <div
                  role="status"
                  className="mt-5 flex items-start gap-2.5 rounded-xl border border-ok-border/35 bg-ok-bg/60 px-4 py-3 text-sm font-medium text-ok-text"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-ok-text" />
                  <span>{successMessage}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
                {mode === 'register' && (
                  <>
                    <div>
                      <label
                        htmlFor="login-fullname"
                        className="mb-1.5 block text-xs font-semibold text-ink-2"
                      >
                        Full Name
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
                        <input
                          id="login-fullname"
                          type="text"
                          autoComplete="name"
                          value={fullName}
                          onChange={(e) => {
                            setFullName(e.target.value);
                            if (fieldErrors.fullName) {
                              setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
                            }
                          }}
                          placeholder="Abebe Bikila"
                          className={`w-full rounded-xl border bg-surface-alt py-3 pl-10 pr-3.5 text-sm text-ink transition-colors placeholder:text-subtle focus:outline-none focus:ring-2 ${
                            fieldErrors.fullName
                              ? 'border-bad-border focus:border-bad-border focus:ring-bad-border/20'
                              : 'border-line-strong focus:border-accent focus:ring-accent/20'
                          }`}
                        />
                      </div>
                      {fieldErrors.fullName && (
                        <p className="mt-1 text-xs text-bad-text">{fieldErrors.fullName}</p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="login-phone"
                          className="mb-1.5 block text-xs font-semibold text-ink-2"
                        >
                          Phone Number
                        </label>
                        <div className="relative">
                          <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
                          <input
                            id="login-phone"
                            type="tel"
                            autoComplete="tel"
                            value={phone}
                            onChange={(e) => {
                              setPhone(e.target.value);
                              if (fieldErrors.phone) {
                                setFieldErrors((prev) => ({ ...prev, phone: undefined }));
                              }
                            }}
                            placeholder="+251 911 234 567"
                            className={`w-full rounded-xl border bg-surface-alt py-3 pl-10 pr-3.5 text-sm text-ink transition-colors placeholder:text-subtle focus:outline-none focus:ring-2 ${
                              fieldErrors.phone
                                ? 'border-bad-border focus:border-bad-border focus:ring-bad-border/20'
                                : 'border-line-strong focus:border-accent focus:ring-accent/20'
                            }`}
                          />
                        </div>
                        {fieldErrors.phone && (
                          <p className="mt-1 text-xs text-bad-text">{fieldErrors.phone}</p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="login-nationality"
                          className="mb-1.5 block text-xs font-semibold text-ink-2"
                        >
                          Nationality
                        </label>
                        <div className="relative">
                          <Globe className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
                          <input
                            id="login-nationality"
                            type="text"
                            autoComplete="country-name"
                            value={nationality}
                            onChange={(e) => setNationality(e.target.value)}
                            placeholder="Ethiopia"
                            className="w-full rounded-xl border border-line-strong bg-surface-alt py-3 pl-10 pr-3.5 text-sm text-ink transition-colors placeholder:text-subtle focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                          />
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {/* Login / Email Address Input */}
                <div>
                  <label
                    htmlFor="login-email"
                    className="mb-1.5 block text-xs font-semibold text-ink-2"
                  >
                    {mode === 'login' ? 'Login or Email Address' : 'Email Address'}
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
                    <input
                      id="login-email"
                      type={mode === 'login' ? 'text' : 'email'}
                      autoComplete={mode === 'login' ? 'username' : 'email'}
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (fieldErrors.email) {
                          setFieldErrors((prev) => ({ ...prev, email: undefined }));
                        }
                      }}
                      placeholder={mode === 'login' ? 'admin or you@example.com' : 'you@example.com'}
                      className={`w-full rounded-xl border bg-surface-alt py-3 pl-10 pr-3.5 text-sm text-ink transition-colors placeholder:text-subtle focus:outline-none focus:ring-2 ${
                        fieldErrors.email
                          ? 'border-bad-border focus:border-bad-border focus:ring-bad-border/20'
                          : 'border-line-strong focus:border-accent focus:ring-accent/20'
                      }`}
                    />
                  </div>
                  {fieldErrors.email && (
                    <p className="mt-1 text-xs text-bad-text">{fieldErrors.email}</p>
                  )}
                </div>

                {/* Password Input with Show / Hide Toggle */}
                {mode !== 'forgot' && (
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label
                        htmlFor="login-password"
                        className="block text-xs font-semibold text-ink-2"
                      >
                        Password
                      </label>
                      {mode === 'register' && (
                        <span className="text-[11px] text-muted">Minimum 4 characters (demo: admin)</span>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (fieldErrors.password) {
                            setFieldErrors((prev) => ({ ...prev, password: undefined }));
                          }
                        }}
                        placeholder={mode === 'login' ? 'admin (or your password)' : 'Create a password (min 4 chars)'}
                        className={`w-full rounded-xl border bg-surface-alt py-3 pl-10 pr-11 text-sm text-ink transition-colors placeholder:text-subtle focus:outline-none focus:ring-2 ${
                          fieldErrors.password
                            ? 'border-bad-border focus:border-bad-border focus:ring-bad-border/20'
                            : 'border-line-strong focus:border-accent focus:ring-accent/20'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-hover hover:text-ink"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    {fieldErrors.password && (
                      <p className="mt-1 text-xs text-bad-text">{fieldErrors.password}</p>
                    )}
                  </div>
                )}

                {/* Remember Me & Forgot Password Row */}
                {mode === 'login' && (
                  <div className="flex items-center justify-between pt-0.5 text-sm">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink-3 select-none">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="h-4 w-4 rounded border-line-strong bg-surface-elevated text-accent accent-accent focus:ring-accent"
                      />
                      <span>Remember Me</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-xs font-semibold text-ink-2 underline-offset-4 transition-colors hover:text-accent hover:underline"
                    >
                      Forgot Password?
                    </button>
                  </div>
                )}

                {/* Primary CTA Button */}
                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3.5 text-sm font-semibold text-accent-contrast shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-accent-hover hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-65"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>
                        {mode === 'login'
                          ? 'Signing In...'
                          : mode === 'register'
                            ? 'Creating Account...'
                            : 'Sending Request...'}
                      </span>
                    </>
                  ) : (
                    <>
                      <span>
                        {mode === 'login'
                          ? 'Sign In'
                          : mode === 'register'
                            ? 'Create Account'
                            : 'Request Password Assistance'}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Secondary Account Navigation Prompt */}
              <div className="mt-6 text-center text-sm text-muted">
                {mode === 'login' ? (
                  <p>
                    Don&apos;t have an account?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('register')}
                      className="font-semibold text-accent underline-offset-4 transition-colors hover:text-accent-hover hover:underline"
                    >
                      Create Account
                    </button>
                  </p>
                ) : mode === 'register' ? (
                  <p>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="font-semibold text-accent underline-offset-4 transition-colors hover:text-accent-hover hover:underline"
                    >
                      Sign In
                    </button>
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="inline-flex items-center gap-1.5 font-semibold text-ink-2 underline-offset-4 transition-colors hover:text-accent hover:underline"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back to Sign In</span>
                  </button>
                )}
              </div>
            </div>

            {/* Agency Staff & Foreign Branch Portal Links */}
            <div className="mt-8 flex flex-col items-start justify-between gap-3 border-t border-line pt-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-semibold text-ink">
                  Hibir Ethiopia Tours Staff or Foreign Branch?
                </p>
                <p className="text-xs text-muted">
                  Open the Foreign Branch desk or internal Staff ERP workspace.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {onOpenForeignBranch && (
                  <button
                    type="button"
                    onClick={onOpenForeignBranch}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-surface-elevated px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-[#D4AF37] hover:bg-surface-hover"
                  >
                    <Globe className="h-3.5 w-3.5 text-accent" />
                    <span>Foreign Branch</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenErp}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line-strong bg-surface-elevated px-3.5 py-2 text-xs font-semibold text-ink-2 transition-colors hover:border-accent hover:text-accent"
                >
                  <LayoutDashboard className="h-3.5 w-3.5 text-accent" />
                  <span>Open Staff ERP</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

