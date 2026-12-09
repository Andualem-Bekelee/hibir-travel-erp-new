import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Users,
  Utensils,
} from 'lucide-react';
import { getPackageImage } from '../../data/portalCatalog';
import { formatEtb, portalPost } from '../../lib/api';
import type { PortalBooking, PortalCustomerUser, PortalTourPackage } from '../../types/erp';
import EthiopiaExplorerMap, { type MapLocationPreset } from './EthiopiaExplorerMap';

interface TourDetailViewProps {
  pkg: PortalTourPackage;
  customer: PortalCustomerUser | null;
  initialDate?: string;
  initialTravelers?: number;
  onBack: () => void;
  onBookingCreated: (booking: PortalBooking) => void;
  onViewBookings: () => void;
}

export default function TourDetailView({
  pkg,
  customer,
  initialDate = '2026-12-18',
  initialTravelers = 2,
  onBack,
  onBookingCreated,
  onViewBookings,
}: TourDetailViewProps) {
  const [preferredDate, setPreferredDate] = useState(initialDate);
  const [travelers, setTravelers] = useState(Math.max(1, initialTravelers));
  const [customerName, setCustomerName] = useState(customer?.fullName ?? '');
  const [customerEmail, setCustomerEmail] = useState(customer?.email ?? '');
  const [customerPhone, setCustomerPhone] = useState(customer?.phone ?? '+251 ');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<PortalBooking | null>(null);

  const hasGroupDiscount = travelers >= 4;
  const totalEtb = Math.round(
    pkg.priceEtb * travelers * (hasGroupDiscount ? 1 - pkg.groupDiscountPct / 100 : 1)
  );

  const routePresets = useMemo<MapLocationPreset[]>(
    () =>
      pkg.destinations.map((dest, idx) => ({
        id: `${pkg.id}-stop-${idx}`,
        label: dest,
        subtitle: `Stop ${idx + 1} · ${pkg.durationDays}-Day Circuit`,
        searchQuery: `${dest}, Ethiopia`,
      })),
    [pkg.destinations, pkg.durationDays, pkg.id]
  );

  const handleBook = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const created = await portalPost<PortalBooking>('/api/portal/bookings', {
        serviceType: 'tour',
        itemId: pkg.id,
        customerName: customerName || customer?.fullName,
        customerEmail: customerEmail || customer?.email,
        customerPhone: customerPhone || customer?.phone,
        startDate: preferredDate,
        quantity: travelers,
        notes,
      });
      setConfirmed(created);
      onBookingCreated(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit booking request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to all tours</span>
      </button>

      {/* Top Overview Hero */}
      <div className="mt-5 overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="relative h-72 w-full bg-black sm:h-96">
          <img
            src={getPackageImage(pkg)}
            alt={pkg.name}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-transparent" />
          <div className="absolute bottom-6 left-6 right-6 text-white">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
              {pkg.code} · {pkg.category} · {pkg.tourType} Tour
            </p>
            <h1 className="mt-1.5 max-w-4xl font-display text-2xl font-bold sm:text-4xl">
              {pkg.name}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-5 text-xs font-medium text-zinc-200 sm:text-sm">
              <span className="flex items-center gap-1.5 tabular-nums">
                <Calendar className="h-4 w-4 text-emerald-400" />
                {pkg.durationDays} Days
              </span>
              <span className="flex items-center gap-1.5 tabular-nums">
                <Users className="h-4 w-4 text-emerald-400" />
                Max {pkg.maxGroupSize} Travelers
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-emerald-400" />
                {pkg.destinations.join(' → ')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content + Sticky Booking Form */}
      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-7">
          <section>
            <h2 className="font-display text-2xl font-bold text-ink">
              Expedition Overview
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted">{pkg.highlights}</p>

            <div className="mt-6 grid grid-cols-1 gap-4 rounded-xl border border-line bg-surface p-5 sm:grid-cols-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-subtle">
                  Destinations
                </p>
                <p className="mt-1 text-sm font-semibold text-ink">
                  {pkg.destinations.length} Key Stops
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-subtle">
                  Group Savings
                </p>
                <p className="mt-1 text-sm font-semibold text-ok-text tabular-nums">
                  {pkg.groupDiscountPct}% off for 4+ guests
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-subtle">
                  Included Logistics
                </p>
                <p className="mt-1 text-sm font-semibold text-ink">
                  Certified Guide & Transfers
                </p>
              </div>
            </div>
          </section>

          {routePresets.length > 0 && (
            <section>
              <EthiopiaExplorerMap
                eyebrow="Route & Stops"
                title="Expedition Route Map"
                description="Inspect key stops along this itinerary and check overland driving distance from Addis Ababa."
                presets={routePresets}
                enableSearch={false}
                enableRouteFromAddis={true}
                mapHeightClass="h-[340px]"
              />
            </section>
          )}

          <section>
            <h2 className="font-display text-2xl font-bold text-ink">
              Day-by-Day Itinerary
            </h2>
            <div className="mt-5 space-y-4">
              {pkg.itinerary.map((day) => (
                <div
                  key={day.day}
                  className="rounded-xl border border-line bg-surface p-5 transition-colors hover:border-accent/50"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-widest text-ok-text tabular-nums">
                      Day {day.day} · {day.destination}
                    </span>
                    <span className="flex items-center gap-1.5 text-xs font-medium text-muted">
                      <Utensils className="h-3.5 w-3.5 text-[#D4AF37]" />
                      {day.meals}
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-display text-lg font-bold text-ink">
                    {day.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{day.activities}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Sticky Reservation Panel */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl shadow-black/30">
            <div className="border-b border-line bg-header px-6 py-5 text-ink">
              <p className="text-xs font-semibold uppercase tracking-widest text-warn-text">
                Instant Reservation
              </p>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="font-display text-3xl font-extrabold text-ink tabular-nums">
                  {formatEtb(pkg.priceEtb)}
                </span>
                <span className="text-xs text-muted">per traveler</span>
              </div>
            </div>

            {confirmed ? (
              <div className="space-y-4 p-6">
                <div className="flex items-start gap-3 rounded-xl border border-ok-border/35 bg-ok-bg/60 p-4">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-ok-text" />
                  <div>
                    <p className="font-display text-base font-bold text-ink">
                      Tour Booking Received
                    </p>
                    <p className="mt-1 text-sm text-ink-3">
                      Reference Code:{' '}
                      <strong className="font-mono text-ink">{confirmed.bookingCode}</strong>
                    </p>
                  </div>
                </div>
                <div className="space-y-2 border-y border-line py-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted">Departure Date</span>
                    <span className="font-semibold text-ink tabular-nums">
                      {confirmed.startDate}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Party Size</span>
                    <span className="font-semibold text-ink">{confirmed.unitLabel}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Total Amount</span>
                    <span className="font-bold text-ok-text tabular-nums">
                      {formatEtb(confirmed.totalEtb)}
                    </span>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  {customer && (
                    <button
                      type="button"
                      onClick={onViewBookings}
                      className="w-full rounded-lg bg-accent py-2.5 text-sm font-semibold text-accent-contrast hover:bg-accent-hover"
                    >
                      View in My Bookings
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setConfirmed(null)}
                    className="w-full rounded-lg border border-line-strong bg-surface-elevated py-2.5 text-sm font-semibold text-ink-2 hover:bg-surface-hover"
                  >
                    Book Another Date
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleBook} className="space-y-4 p-6">
                {error && (
                  <div className="rounded-lg border border-bad-border/35 bg-bad-bg/60 px-3.5 py-2.5 text-sm text-bad-text">
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted">
                      Departure Date
                    </label>
                    <input
                      type="date"
                      required
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted">
                      Travelers
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={pkg.maxGroupSize}
                      required
                      value={travelers}
                      onChange={(e) =>
                        setTravelers(Math.min(pkg.maxGroupSize, Math.max(1, Number(e.target.value) || 1)))
                      }
                      className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Lead traveler full name"
                    className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted">
                      Phone / WhatsApp
                    </label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+251 911 000 000"
                      className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted">
                    Special Requests (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Dietary preferences, hotel upgrades, or guide language..."
                    className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
                  />
                </div>

                <div className="rounded-xl border border-line bg-surface-alt p-4">
                  <div className="flex items-center justify-between text-xs text-muted">
                    <span>
                      {formatEtb(pkg.priceEtb)} × {travelers} traveler{travelers > 1 ? 's' : ''}
                    </span>
                    <span className="text-ink-2 tabular-nums">{formatEtb(pkg.priceEtb * travelers)}</span>
                  </div>
                  {hasGroupDiscount && (
                    <div className="mt-1 flex items-center justify-between text-xs font-semibold text-ok-text">
                      <span>Group Discount ({pkg.groupDiscountPct}%)</span>
                      <span className="tabular-nums">
                        -{formatEtb(pkg.priceEtb * travelers - totalEtb)}
                      </span>
                    </div>
                  )}
                  <div className="mt-2.5 flex items-center justify-between border-t border-line pt-2.5">
                    <span className="text-sm font-bold text-ink">Estimated Total</span>
                    <span className="font-display text-xl font-extrabold text-ink tabular-nums">
                      {formatEtb(totalEtb)}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg bg-accent py-3 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover disabled:opacity-60"
                >
                  {submitting ? 'Confirming Reservation...' : 'Book This Tour Package'}
                </button>

                <p className="flex items-center justify-center gap-1.5 text-xs text-muted">
                  <ShieldCheck className="h-4 w-4 text-accent" />
                  No upfront penalty · Local ETB payment options
                </p>
              </form>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
