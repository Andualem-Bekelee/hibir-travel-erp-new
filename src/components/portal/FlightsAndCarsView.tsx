import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Car,
  CheckCircle2,
  Clock,
  Plane,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { formatEtb, portalPost } from '../../lib/api';
import type {
  PortalBooking,
  PortalCustomerUser,
  PortalFlightSchedule,
  PortalVehicleSummary,
} from '../../types/erp';

interface FlightsAndCarsViewProps {
  flights: PortalFlightSchedule[];
  vehicles: PortalVehicleSummary[];
  customer: PortalCustomerUser | null;
  initialTab?: 'flights' | 'cars';
  initialQuery?: string;
  initialDate?: string;
  onBookingCreated: (booking: PortalBooking) => void;
  onViewBookings: () => void;
}

export default function FlightsAndCarsView({
  flights,
  vehicles,
  customer,
  initialTab = 'flights',
  initialQuery = '',
  initialDate = '2026-12-18',
  onBookingCreated,
  onViewBookings,
}: FlightsAndCarsViewProps) {
  const [sectionTab, setSectionTab] = useState<'flights' | 'cars'>(initialTab);
  const [flightQuery, setFlightQuery] = useState(initialTab === 'flights' ? initialQuery : '');
  const [cabinClass, setCabinClass] = useState<'Economy' | 'Business'>('Economy');
  const [carQuery, setCarQuery] = useState(initialTab === 'cars' ? initialQuery : '');
  const [vehicleTypeFilter, setVehicleTypeFilter] = useState('All');

  // Active booking modal
  const [bookingFlight, setBookingFlight] = useState<PortalFlightSchedule | null>(null);
  const [bookingCar, setBookingCar] = useState<PortalVehicleSummary | null>(null);
  const [travelDate, setTravelDate] = useState(initialDate);
  const [quantity, setQuantity] = useState(1);
  const [customerName, setCustomerName] = useState(customer?.fullName ?? '');
  const [customerEmail, setCustomerEmail] = useState(customer?.email ?? '');
  const [customerPhone, setCustomerPhone] = useState(customer?.phone ?? '+251 ');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<PortalBooking | null>(null);

  const filteredFlights = useMemo(() => {
    const q = flightQuery.trim().toLowerCase();
    if (!q) return flights;
    return flights.filter(
      (f) =>
        f.destination.toLowerCase().includes(q) ||
        f.origin.toLowerCase().includes(q) ||
        f.flightNumber.toLowerCase().includes(q)
    );
  }, [flights, flightQuery]);

  const filteredVehicles = useMemo(() => {
    const q = carQuery.trim().toLowerCase();
    return vehicles.filter((v) => {
      if (vehicleTypeFilter !== 'All' && v.vehicleType !== vehicleTypeFilter) return false;
      if (!q) return true;
      return (
        v.model.toLowerCase().includes(q) ||
        v.vehicleType.toLowerCase().includes(q)
      );
    });
  }, [vehicles, carQuery, vehicleTypeFilter]);

  const openFlightBooking = (flight: PortalFlightSchedule) => {
    setBookingCar(null);
    setBookingFlight(flight);
    setQuantity(1);
    setConfirmed(null);
    setError('');
    setCustomerName(customer?.fullName ?? customerName);
    setCustomerEmail(customer?.email ?? customerEmail);
    setCustomerPhone(customer?.phone ?? customerPhone);
  };

  const openCarBooking = (car: PortalVehicleSummary) => {
    setBookingFlight(null);
    setBookingCar(car);
    setQuantity(3);
    setConfirmed(null);
    setError('');
    setCustomerName(customer?.fullName ?? customerName);
    setCustomerEmail(customer?.email ?? customerEmail);
    setCustomerPhone(customer?.phone ?? customerPhone);
  };

  const closeModal = () => {
    setBookingFlight(null);
    setBookingCar(null);
    setConfirmed(null);
    setError('');
  };

  const handleConfirmBooking = async (e: FormEvent) => {
    e.preventDefault();
    if (!bookingFlight && !bookingCar) return;
    setError('');
    setSubmitting(true);
    try {
      const created = await portalPost<PortalBooking>('/api/portal/bookings', {
        serviceType: bookingFlight ? 'flight' : 'car',
        itemId: bookingFlight ? bookingFlight.id : bookingCar!.id,
        customerName,
        customerEmail,
        customerPhone,
        startDate: travelDate,
        quantity,
        cabinClass: bookingFlight ? cabinClass : undefined,
      });
      setConfirmed(created);
      onBookingCreated(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to confirm booking.');
    } finally {
      setSubmitting(false);
    }
  };

  const modalEstimatedEtb = bookingFlight
    ? (cabinClass === 'Business' ? bookingFlight.businessEtb : bookingFlight.economyEtb) * quantity
    : bookingCar
    ? bookingCar.dailyRateEtb * quantity
    : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header + Section Switcher */}
      <div className="flex flex-col justify-between gap-6 border-b border-line pb-8 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-warn-text">
            Ethiopian Air & Private Transfers
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Flight Search & 4x4 Car Rentals
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
            Reserve daily Ethiopian Airlines domestic & international departures or book private
            chauffeur-driven Land Cruisers and VIP vans priced in ETB.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-line bg-surface-alt p-1">
          <button
            type="button"
            onClick={() => setSectionTab('flights')}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              sectionTab === 'flights'
                ? 'bg-accent text-accent-contrast shadow-sm'
                : 'text-muted hover:text-ink'
            }`}
          >
            <Plane className="h-4 w-4" />
            <span>Flight Search</span>
          </button>
          <button
            type="button"
            onClick={() => setSectionTab('cars')}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              sectionTab === 'cars'
                ? 'bg-accent text-accent-contrast shadow-sm'
                : 'text-muted hover:text-ink'
            }`}
          >
            <Car className="h-4 w-4" />
            <span>Car Rentals</span>
          </button>
        </div>
      </div>

      {/* FLIGHT SEARCH SECTION */}
      {sectionTab === 'flights' && (
        <div className="mt-8 space-y-6">
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-line bg-surface p-4 md:grid-cols-12">
            <div className="relative md:col-span-6">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
              <input
                type="text"
                value={flightQuery}
                onChange={(e) => setFlightQuery(e.target.value)}
                placeholder="Search route or airport (Lalibela, Bahir Dar, Gondar, Axum, Dubai)..."
                className="w-full rounded-lg border border-line-strong bg-surface-alt py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
            </div>
            <div className="md:col-span-3">
              <input
                type="date"
                value={travelDate}
                onChange={(e) => setTravelDate(e.target.value)}
                className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2.5 text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
              />
            </div>
            <div className="md:col-span-3">
              <select
                value={cabinClass}
                onChange={(e) => setCabinClass(e.target.value as 'Economy' | 'Business')}
                className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="Economy">Economy Cabin</option>
                <option value="Business">Cloud Nine Business</option>
              </select>
            </div>
          </div>

          <div className="space-y-4">
            {filteredFlights.map((flight) => {
              const fareEtb =
                cabinClass === 'Business' ? flight.businessEtb : flight.economyEtb;
              return (
                <div
                  key={flight.id}
                  className="flex flex-col justify-between gap-5 rounded-xl border border-line bg-surface p-5 transition-all hover:border-accent/50 hover:shadow-xl hover:shadow-black/30 md:flex-row md:items-center"
                >
                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-wider text-ok-text">
                      <span>{flight.airline}</span>
                      <span className="text-subtle">·</span>
                      <span className="font-mono text-ink">{flight.flightNumber}</span>
                      <span className="text-subtle">·</span>
                      <span className="text-muted">{flight.frequency} Direct</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 pt-1">
                      <div>
                        <p className="font-display text-xl font-bold text-ink tabular-nums">
                          {flight.departureTime}
                        </p>
                        <p className="text-xs font-medium text-muted">{flight.origin}</p>
                      </div>

                      <div className="flex flex-col items-center px-2">
                        <span className="flex items-center gap-1 text-[11px] font-medium text-muted tabular-nums">
                          <Clock className="h-3 w-3" />
                          {flight.duration}
                        </span>
                        <div className="mt-1 flex items-center gap-1 text-ok-text">
                          <span className="h-px w-10 bg-line-strong" />
                          <ArrowRight className="h-3.5 w-3.5" />
                        </div>
                      </div>

                      <div>
                        <p className="font-display text-xl font-bold text-ink tabular-nums">
                          {flight.arrivalTime}
                        </p>
                        <p className="text-xs font-medium text-muted">{flight.destination}</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-6 border-t border-line pt-4 md:border-t-0 md:pt-0">
                    <div className="text-left md:text-right">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-subtle">
                        {cabinClass} Fare
                      </p>
                      <p className="font-display text-2xl font-bold text-ink tabular-nums">
                        {formatEtb(fareEtb)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openFlightBooking(flight)}
                      className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
                    >
                      Select Flight
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CAR RENTAL SECTION */}
      {sectionTab === 'cars' && (
        <div className="mt-8 space-y-6">
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-line bg-surface p-4 md:grid-cols-12">
            <div className="relative md:col-span-7">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
              <input
                type="text"
                value={carQuery}
                onChange={(e) => setCarQuery(e.target.value)}
                placeholder="Search Land Cruiser, Coaster Bus, Minivan..."
                className="w-full rounded-lg border border-line-strong bg-surface-alt py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
            </div>
            <div className="md:col-span-5">
              <select
                value={vehicleTypeFilter}
                onChange={(e) => setVehicleTypeFilter(e.target.value)}
                className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="All">All Vehicle Classes</option>
                <option value="4x4 Land Cruiser">4x4 Land Cruiser</option>
                <option value="Minivan">Executive Minivan</option>
                <option value="Coaster Bus">Coaster Bus</option>
                <option value="Sedan">City Sedan</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {filteredVehicles.map((car) => (
              <div
                key={car.id}
                className="flex flex-col justify-between rounded-xl border border-line bg-surface p-6 transition-all hover:border-accent/60 hover:shadow-xl hover:shadow-black/30"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-ok-text">
                      {car.vehicleType}
                    </span>
                    <span className="text-xs font-semibold text-muted">
                      {car.status === 'Maintenance' ? 'Scheduled Service' : 'Ready for Dispatch'}
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-xl font-bold text-ink">
                    {car.model}
                  </h2>

                  <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted">
                    <span className="flex items-center gap-1.5 tabular-nums">
                      <Users className="h-4 w-4 text-ok-text" />
                      Up to {car.capacity} passengers
                    </span>
                    <span className="text-subtle">·</span>
                    <span>{car.transmission}</span>
                    <span className="text-subtle">·</span>
                    <span className="flex items-center gap-1 font-medium text-ink">
                      <ShieldCheck className="h-4 w-4 text-[#D4AF37]" />
                      Licensed Driver Included
                    </span>
                  </div>
                </div>

                <div className="mt-6 flex items-end justify-between border-t border-line pt-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-subtle">
                      Daily Charter Rate
                    </p>
                    <p className="font-display text-2xl font-bold text-ink tabular-nums">
                      {formatEtb(car.dailyRateEtb)}
                      <span className="text-xs font-normal text-muted"> / day</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCarBooking(car)}
                    className="rounded-lg bg-accent px-5 py-2.5 text-xs font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
                  >
                    Book Vehicle
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Shared Flight / Car Booking Modal */}
      {(bookingFlight || bookingCar) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl shadow-black/60">
            <div className="flex items-center justify-between border-b border-line bg-header px-6 py-4 text-ink">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-warn-text">
                  {bookingFlight ? 'Flight Reservation' : 'Private Vehicle Charter'}
                </p>
                <h2 className="mt-0.5 font-display text-lg font-bold text-ink">
                  {bookingFlight
                    ? `${bookingFlight.flightNumber} · ${bookingFlight.origin} → ${bookingFlight.destination}`
                    : bookingCar?.model}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-muted hover:bg-surface-elevated hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {confirmed ? (
              <div className="space-y-4 p-6">
                <div className="flex items-start gap-3 rounded-xl border border-ok-border/35 bg-ok-bg/60 p-4">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-ok-text" />
                  <div>
                    <p className="font-display text-base font-bold text-ink">
                      {bookingFlight ? 'Flight Seat Reserved' : 'Vehicle Charter Confirmed'}
                    </p>
                    <p className="mt-1 text-sm text-ink-3">
                      Reference Code:{' '}
                      <strong className="font-mono text-ink">{confirmed.bookingCode}</strong>
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between border-y border-line py-3 text-sm">
                  <span className="text-muted">{confirmed.unitLabel}</span>
                  <span className="font-bold text-ok-text tabular-nums">
                    {formatEtb(confirmed.totalEtb)}
                  </span>
                </div>
                <div className="flex gap-3">
                  {customer && (
                    <button
                      type="button"
                      onClick={() => {
                        closeModal();
                        onViewBookings();
                      }}
                      className="flex-1 rounded-lg bg-accent py-2.5 text-sm font-semibold text-accent-contrast hover:bg-accent-hover"
                    >
                      View My Bookings
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={closeModal}
                    className="flex-1 rounded-lg border border-line-strong bg-surface-elevated py-2.5 text-sm font-semibold text-ink-2 hover:bg-surface-hover"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirmBooking} className="space-y-4 p-6">
                {error && (
                  <div className="rounded-lg border border-bad-border/35 bg-bad-bg/60 px-3 py-2 text-sm text-bad-text">
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted">
                      {bookingFlight ? 'Departure Date' : 'Pickup Date'}
                    </label>
                    <input
                      type="date"
                      required
                      value={travelDate}
                      onChange={(e) => setTravelDate(e.target.value)}
                      className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted">
                      {bookingFlight ? 'Passengers' : 'Rental Days'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      required
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>

                {bookingFlight && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted">
                      Cabin Class
                    </label>
                    <select
                      value={cabinClass}
                      onChange={(e) => setCabinClass(e.target.value as 'Economy' | 'Business')}
                      className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                    >
                      <option value="Economy">
                        Economy ({formatEtb(bookingFlight.economyEtb)} / passenger)
                      </option>
                      <option value="Business">
                        Cloud Nine Business ({formatEtb(bookingFlight.businessEtb)} / passenger)
                      </option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted">
                    {bookingFlight ? 'Lead Passenger Name' : 'Primary Contact Name'}
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Full name as on passport/ID"
                    className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted">
                      Email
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
                      Phone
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

                <div className="flex items-center justify-between rounded-xl border border-line bg-surface-alt p-4">
                  <span className="text-xs font-medium text-muted">
                    {bookingFlight
                      ? `${cabinClass} · ${quantity} passenger${quantity > 1 ? 's' : ''}`
                      : `${quantity} day${quantity > 1 ? 's' : ''} with professional driver`}
                  </span>
                  <span className="font-display text-xl font-extrabold text-ink tabular-nums">
                    {formatEtb(modalEstimatedEtb)}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg bg-accent py-3 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover disabled:opacity-60"
                >
                  {submitting ? 'Confirming...' : 'Confirm Reservation'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
