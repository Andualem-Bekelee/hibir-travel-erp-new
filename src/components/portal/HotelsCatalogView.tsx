import { useMemo, useState, type FormEvent } from 'react';
import { CheckCircle2, MapPin, Search, Star, X } from 'lucide-react';
import { getHotelAmenities, getHotelImage } from '../../data/portalCatalog';
import { formatEtb, portalPost } from '../../lib/api';
import type { PortalBooking, PortalCustomerUser, PortalHotelSummary } from '../../types/erp';

interface HotelsCatalogViewProps {
  hotels: PortalHotelSummary[];
  customer: PortalCustomerUser | null;
  initialSearch?: string;
  initialDate?: string;
  preselectedHotel?: PortalHotelSummary | null;
  onClearPreselected?: () => void;
  onBookingCreated: (booking: PortalBooking) => void;
  onViewBookings: () => void;
}

const ROOM_MULTIPLIER: Record<'Standard' | 'Twin' | 'Deluxe' | 'Suite', number> = {
  Standard: 1,
  Twin: 1.05,
  Deluxe: 1.35,
  Suite: 1.75,
};

export default function HotelsCatalogView({
  hotels,
  customer,
  initialSearch = '',
  initialDate = '2026-12-15',
  preselectedHotel = null,
  onClearPreselected,
  onBookingCreated,
  onViewBookings,
}: HotelsCatalogViewProps) {
  const [search, setSearch] = useState(initialSearch);
  const [cityFilter, setCityFilter] = useState('All');
  const [starsFilter, setStarsFilter] = useState<'All' | '5' | '4'>('All');

  const [selectedHotel, setSelectedHotel] = useState<PortalHotelSummary | null>(preselectedHotel);
  const [roomType, setRoomType] = useState<'Standard' | 'Twin' | 'Deluxe' | 'Suite'>('Deluxe');
  const [roomsCount, setRoomsCount] = useState(1);
  const [checkInDate, setCheckInDate] = useState(initialDate);
  const [checkOutDate, setCheckOutDate] = useState('2026-12-18');
  const [guestName, setGuestName] = useState(customer?.fullName ?? '');
  const [guestEmail, setGuestEmail] = useState(customer?.email ?? '');
  const [guestPhone, setGuestPhone] = useState(customer?.phone ?? '+251 ');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<PortalBooking | null>(null);

  const cities = useMemo(
    () => ['All', ...Array.from(new Set(hotels.map((h) => h.city)))],
    [hotels]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return hotels.filter((h) => {
      if (cityFilter !== 'All' && h.city !== cityFilter) return false;
      if (starsFilter !== 'All' && h.stars !== Number(starsFilter)) return false;
      if (!q) return true;
      return (
        h.name.toLowerCase().includes(q) ||
        h.city.toLowerCase().includes(q) ||
        h.country.toLowerCase().includes(q)
      );
    });
  }, [hotels, search, cityFilter, starsFilter]);

  const nights = useMemo(() => {
    const diff = Math.round(
      (new Date(checkOutDate).getTime() - new Date(checkInDate).getTime()) / (1000 * 60 * 60 * 24)
    );
    return Number.isFinite(diff) && diff >= 1 ? Math.min(30, diff) : 1;
  }, [checkInDate, checkOutDate]);

  const openHotelModal = (hotel: PortalHotelSummary) => {
    setSelectedHotel(hotel);
    setConfirmed(null);
    setError('');
    setGuestName(customer?.fullName ?? guestName);
    setGuestEmail(customer?.email ?? guestEmail);
    setGuestPhone(customer?.phone ?? guestPhone);
  };

  const closeModal = () => {
    setSelectedHotel(null);
    setConfirmed(null);
    setError('');
    onClearPreselected?.();
  };

  const handleBookHotel = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedHotel) return;
    setError('');
    setSubmitting(true);
    try {
      const booking = await portalPost<PortalBooking>('/api/portal/bookings', {
        serviceType: 'hotel',
        itemId: selectedHotel.id,
        customerName: guestName,
        customerEmail: guestEmail,
        customerPhone: guestPhone,
        startDate: checkInDate,
        endDate: checkOutDate,
        quantity: nights,
        roomType,
        roomsCount,
      });
      setConfirmed(booking);
      onBookingCreated(booking);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to confirm hotel reservation.');
    } finally {
      setSubmitting(false);
    }
  };

  const estimatedTotalEtb = selectedHotel
    ? Math.round(selectedHotel.standardRateEtb * ROOM_MULTIPLIER[roomType]) * nights * roomsCount
    : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-line pb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-warn-text">
          Hospitality Collection
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Hotels, Resorts & Eco-Lodges
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
          Verified partner properties across Addis Ababa, Bishoftu, Lalibela, Bahir Dar, Bale
          Mountains, and Dubai with transparent nightly ETB rates.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-3 rounded-xl border border-line bg-surface p-4 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search hotel name or city..."
              className="w-full rounded-lg border border-line-strong bg-surface-alt py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
            />
          </div>
          <div className="md:col-span-3">
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            >
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Cities' : c}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <select
              value={starsFilter}
              onChange={(e) => setStarsFilter(e.target.value as 'All' | '5' | '4')}
              className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            >
              <option value="All">All Star Ratings</option>
              <option value="5">5-Star Luxury</option>
              <option value="4">4-Star Boutique & Lodge</option>
            </select>
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((hotel) => (
          <article
            key={hotel.id}
            className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface transition-all hover:border-accent/60 hover:shadow-xl hover:shadow-black/30"
          >
            <div className="aspect-[4/3] w-full overflow-hidden bg-black">
              <img
                src={getHotelImage(hotel)}
                alt={hotel.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
              />
            </div>

            <div className="flex flex-1 flex-col p-5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-ok-text">
                  <MapPin className="h-3.5 w-3.5" />
                  {hotel.city}, {hotel.country}
                </span>
                <span className="flex items-center gap-0.5 text-[#D4AF37]">
                  {Array.from({ length: hotel.stars }).map((_, idx) => (
                    <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                  ))}
                </span>
              </div>

              <h2 className="mt-2 font-display text-xl font-bold text-ink">{hotel.name}</h2>

              <p className="mt-2 text-xs font-medium text-muted tabular-nums">
                {hotel.availableRooms} rooms available tonight
              </p>

              <p className="mt-3 flex-1 text-xs leading-relaxed text-muted">
                {getHotelAmenities(hotel).join(' · ')}
              </p>

              <div className="mt-5 flex items-end justify-between border-t border-line pt-4">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-subtle">
                    Standard Nightly
                  </p>
                  <p className="font-display text-2xl font-bold text-ink tabular-nums">
                    {formatEtb(hotel.standardRateEtb)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openHotelModal(hotel)}
                  className="rounded-lg bg-accent px-4 py-2.5 text-xs font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
                >
                  Reserve Room
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Hotel Room Booking Modal */}
      {selectedHotel && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Reserve room at ${selectedHotel.name}`}
        >
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl shadow-black/60">
            <div className="flex items-center justify-between border-b border-line bg-header px-6 py-4 text-ink">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-warn-text">
                  {selectedHotel.city} · {selectedHotel.stars}-Star Stay
                </p>
                <h2 className="mt-0.5 font-display text-lg font-bold text-ink">{selectedHotel.name}</h2>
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
                      Hotel Stay Confirmed
                    </p>
                    <p className="mt-1 text-sm text-ink-3">
                      Confirmation Code:{' '}
                      <strong className="font-mono text-ink">{confirmed.bookingCode}</strong>
                    </p>
                  </div>
                </div>
                <div className="space-y-2 border-y border-line py-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted">Room & Stay</span>
                    <span className="font-semibold text-ink">{confirmed.unitLabel}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Total Amount</span>
                    <span className="font-bold text-ok-text tabular-nums">
                      {formatEtb(confirmed.totalEtb)}
                    </span>
                  </div>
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
              <form onSubmit={handleBookHotel} className="space-y-4 p-6">
                {error && (
                  <div className="rounded-lg border border-bad-border/35 bg-bad-bg/60 px-3 py-2 text-sm text-bad-text">
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted">
                      Check-in
                    </label>
                    <input
                      type="date"
                      required
                      value={checkInDate}
                      onChange={(e) => setCheckInDate(e.target.value)}
                      className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted">
                      Check-out
                    </label>
                    <input
                      type="date"
                      required
                      value={checkOutDate}
                      onChange={(e) => setCheckOutDate(e.target.value)}
                      className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted">
                      Room Category
                    </label>
                    <select
                      value={roomType}
                      onChange={(e) =>
                        setRoomType(e.target.value as 'Standard' | 'Twin' | 'Deluxe' | 'Suite')
                      }
                      className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                    >
                      <option value="Standard">Standard Room</option>
                      <option value="Twin">Twin Room (+5%)</option>
                      <option value="Deluxe">Deluxe Suite (+35%)</option>
                      <option value="Suite">Executive Suite (+75%)</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted">
                      Rooms
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={roomsCount}
                      onChange={(e) => setRoomsCount(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted">
                    Guest Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Full name as on ID or passport"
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
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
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
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      placeholder="+251 911 000 000"
                      className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-line bg-surface-alt p-4">
                  <div className="text-xs text-muted">
                    {nights} night{nights > 1 ? 's' : ''} · {roomsCount} room
                    {roomsCount > 1 ? 's' : ''} ({roomType})
                  </div>
                  <div className="font-display text-xl font-extrabold text-ink tabular-nums">
                    {formatEtb(estimatedTotalEtb)}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg bg-accent py-3 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover disabled:opacity-60"
                >
                  {submitting ? 'Reserving...' : 'Confirm Hotel Reservation'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
