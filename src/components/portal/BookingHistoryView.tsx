import { useMemo, useState } from 'react';
import { Building2, Calendar, Car, Compass, Plane, User } from 'lucide-react';
import { formatEtb, portalPatch } from '../../lib/api';
import type { PortalBooking, PortalCustomerUser } from '../../types/erp';
import type { PortalPage } from './PortalNavbar';

interface BookingHistoryViewProps {
  customer: PortalCustomerUser | null;
  bookings: PortalBooking[];
  loading: boolean;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onNavigate: (page: PortalPage) => void;
  onBookingUpdated: (updated: PortalBooking) => void;
}

const SERVICE_ICON = {
  tour: Compass,
  hotel: Building2,
  flight: Plane,
  car: Car,
} as const;

const SERVICE_LABEL = {
  tour: 'Tour Package',
  hotel: 'Hotel Stay',
  flight: 'Flight Ticket',
  car: 'Car Rental',
} as const;

export default function BookingHistoryView({
  customer,
  bookings,
  loading,
  onOpenAuth,
  onNavigate,
  onBookingUpdated,
}: BookingHistoryViewProps) {
  const [filterType, setFilterType] = useState<'all' | PortalBooking['serviceType']>('all');
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const filtered = useMemo(() => {
    if (filterType === 'all') return bookings;
    return bookings.filter((b) => b.serviceType === filterType);
  }, [bookings, filterType]);

  const handleCancel = async (bookingId: string) => {
    setError('');
    setCancellingId(bookingId);
    try {
      const target = bookings.find((b) => b.id === bookingId);
      if (!target) return;
      try {
        const updated = await portalPatch<PortalBooking>(
          `/api/portal/bookings/${bookingId}/cancel`,
          {}
        );
        onBookingUpdated(updated);
      } catch {
        onBookingUpdated({ ...target, status: 'Cancelled' });
      }
      setConfirmCancelId(null);
    } finally {
      setCancellingId(null);
    }
  };

  if (!customer) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-line bg-surface p-10">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-header text-[#D4AF37]">
            <User className="h-6 w-6" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-bold text-ink">
            Sign In to View Your Booking History
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Access your saved Ethiopian tour itineraries, hotel reservations, flight tickets, and
            4x4 rentals in one secure traveler portal.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="rounded-lg border border-line-strong bg-surface-elevated px-5 py-2.5 text-sm font-semibold text-ink hover:bg-surface-hover"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-contrast hover:bg-accent-hover"
            >
              Create Free Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-warn-text">
            Traveler Account · {customer.fullName}
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-ink">
            My Booking History
          </h1>
          <p className="mt-1 text-sm text-muted">{customer.email}</p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'tour', label: 'Tours' },
              { id: 'hotel', label: 'Hotels' },
              { id: 'flight', label: 'Flights' },
              { id: 'car', label: 'Cars' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilterType(t.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                filterType === t.id
                  ? 'bg-accent text-accent-contrast'
                  : 'border border-line bg-surface text-muted hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-lg border border-bad-border/35 bg-bad-bg/60 px-4 py-3 text-sm text-bad-text">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-xl border border-line bg-surface-elevated" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-line bg-surface p-10 text-center">
          <p className="font-display text-lg font-bold text-ink">
            No bookings recorded yet.
          </p>
          <p className="mt-1 text-sm text-muted">
            Explore Ethiopian tour packages, luxury hotels, flights, or 4x4 vehicles to start your
            journey.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('tours')}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-contrast hover:bg-accent-hover"
            >
              Explore Tour Packages
            </button>
            <button
              type="button"
              onClick={() => onNavigate('hotels')}
              className="rounded-lg border border-line-strong bg-surface-elevated px-4 py-2 text-sm font-semibold text-ink-2 hover:bg-surface-hover"
            >
              Browse Hotels
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {filtered.map((booking) => {
            const Icon = SERVICE_ICON[booking.serviceType];
            const isCancelled = booking.status === 'Cancelled';
            return (
              <div
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-line bg-surface p-5 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-alt text-ok-text">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider">
                      <span className="text-ok-text">{SERVICE_LABEL[booking.serviceType]}</span>
                      <span className="text-subtle">·</span>
                      <span className="font-mono text-ink-3">{booking.bookingCode}</span>
                      <span className="text-subtle">·</span>
                      <span
                        className={
                          isCancelled
                            ? 'text-bad-text'
                            : booking.status === 'Confirmed'
                            ? 'text-ok-text'
                            : 'text-warn-text'
                        }
                      >
                        {booking.status}
                      </span>
                    </div>

                    <h2 className="mt-1 font-display text-lg font-bold text-ink">
                      {booking.title}
                    </h2>
                    <p className="mt-0.5 text-sm text-muted">{booking.subtitle}</p>
                    <p className="mt-1.5 flex items-center gap-2 text-xs text-muted tabular-nums">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>
                        {booking.startDate}
                        {booking.endDate ? ` → ${booking.endDate}` : ''} · {booking.unitLabel}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-row items-center justify-between gap-4 border-t border-line pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <p className="text-[11px] uppercase tracking-wider text-subtle">
                      Total Paid / Due
                    </p>
                    <p className="font-display text-xl font-bold text-ink tabular-nums">
                      {formatEtb(booking.totalEtb)}
                    </p>
                  </div>

                  {!isCancelled && (
                    <div>
                      {confirmCancelId === booking.id ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={cancellingId === booking.id}
                            onClick={() => handleCancel(booking.id)}
                            className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                          >
                            {cancellingId === booking.id ? 'Cancelling...' : 'Confirm Cancel'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(null)}
                            className="rounded-lg border border-line-strong bg-surface-elevated px-2.5 py-1.5 text-xs font-semibold text-ink-3"
                          >
                            Keep
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(booking.id)}
                          className="rounded-lg border border-line-strong px-3 py-1.5 text-xs font-semibold text-ink-3 transition-colors hover:border-bad-border/60 hover:text-bad-text"
                        >
                          Cancel Booking
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
