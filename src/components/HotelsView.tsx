import { useState, type FormEvent } from 'react';
import { Building2, Plus } from 'lucide-react';
import type { FlightBooking, Hotel, HotelReservation } from '../types/erp';
import { apiPatch, apiPost, formatCurrency } from '../lib/api';
import { Modal } from './ui/Modal';
import { StatusText } from './ui/StatusText';
import { ImageUploadField } from './ui/ImageUploadField';

interface HotelsViewProps {
  hotels: Hotel[];
  reservations: HotelReservation[];
  flights?: FlightBooking[];
  onReload: () => void;
}

export function HotelsView({ hotels, reservations, flights = [], onReload }: HotelsViewProps) {
  const [hotelModalOpen, setHotelModalOpen] = useState(false);
  const [resModalOpen, setResModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Hotel registration
  const [hotelName, setHotelName] = useState('');
  const [city, setCity] = useState('Addis Ababa');
  const [country, setCountry] = useState('Ethiopia');
  const [stars, setStars] = useState('4');
  const [totalRooms, setTotalRooms] = useState('30');
  const [standardRateUsd, setStandardRateUsd] = useState('160');
  const [contactPhone, setContactPhone] = useState('');
  const [hotelImageUrl, setHotelImageUrl] = useState('');

  // Reservation form
  const [selectedHotelId, setSelectedHotelId] = useState(hotels[0]?.id ?? '');
  const [selectedFlightId, setSelectedFlightId] = useState('');
  const [guestName, setGuestName] = useState('');
  const [roomType, setRoomType] = useState<HotelReservation['roomType']>('Deluxe');
  const [roomsCount, setRoomsCount] = useState('2');
  const [nights, setNights] = useState('3');
  const [checkInDate, setCheckInDate] = useState('2026-12-10');
  const [checkOutDate, setCheckOutDate] = useState('2026-12-13');
  const [paidUsd, setPaidUsd] = useState('0');
  const [roomImageUrl, setRoomImageUrl] = useState('');
  const [previewImage, setPreviewImage] = useState<{ title: string; url: string } | null>(null);

  const handleRegisterHotel = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiPost('/api/hotels', {
        name: hotelName,
        city,
        country,
        stars: Number(stars) || 4,
        totalRooms: Number(totalRooms) || 20,
        availableRooms: Number(totalRooms) || 20,
        standardRateUsd: Number(standardRateUsd) || 150,
        contactPhone,
        imageUrl: hotelImageUrl || undefined,
      });
      setHotelModalOpen(false);
      setHotelName('');
      setContactPhone('');
      setHotelImageUrl('');
      onReload();
    } finally {
      setSaving(false);
    }
  };

  const handleCreateReservation = async (e: FormEvent) => {
    e.preventDefault();
    const targetHotelId = selectedHotelId || hotels[0]?.id;
    if (!targetHotelId) return;
    setSaving(true);
    try {
      await apiPost('/api/hotel-reservations', {
        hotelId: targetHotelId,
        guestName,
        roomType,
        roomsCount: Number(roomsCount) || 1,
        nights: Number(nights) || 1,
        checkInDate,
        checkOutDate,
        paidUsd: Number(paidUsd) || 0,
        roomImageUrl: roomImageUrl || undefined,
      });
      setResModalOpen(false);
      setSelectedFlightId('');
      setGuestName('');
      setRoomImageUrl('');
      onReload();
    } finally {
      setSaving(false);
    }
  };

  const handleCheckStatus = async (res: HotelReservation, next: HotelReservation['checkStatus']) => {
    await apiPatch(`/api/hotel-reservations/${res.id}`, { checkStatus: next });
    onReload();
  };

  const handleMarkPaid = async (res: HotelReservation) => {
    await apiPatch(`/api/hotel-reservations/${res.id}`, { paidUsd: res.totalUsd });
    onReload();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-ink">Hotel Reservation Management</h1>
          <p className="mt-0.5 text-sm text-muted">
            Partner hotel registry · Room availability · Check-in / Check-out · Room pricing & payment tracking
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setHotelModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface-elevated px-3 py-2 text-xs font-medium text-ink-2 hover:bg-surface-hover whitespace-nowrap shrink-0"
          >
            <Building2 className="h-3.5 w-3.5" />
            Register Hotel
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedHotelId(hotels[0]?.id ?? '');
              setSelectedFlightId('');
              setResModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3.5 py-2 text-xs font-medium text-accent-contrast hover:bg-accent-hover whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            New Room Reservation
          </button>
        </div>
      </div>

      {/* Partner Hotels & Availability */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {hotels.map((hotel) => (
          <div key={hotel.id} className="rounded-lg border border-line bg-surface p-4">
            <div className="flex items-start gap-3">
              {hotel.imageUrl && (
                <button
                  type="button"
                  onClick={() =>
                    setPreviewImage({
                      title: `${hotel.name} (${hotel.city})`,
                      url: hotel.imageUrl!,
                    })
                  }
                  title="View hotel image"
                  className="shrink-0 overflow-hidden rounded border border-line-strong hover:border-accent focus:outline-none"
                >
                  <img
                    src={hotel.imageUrl}
                    alt={hotel.name}
                    referrerPolicy="no-referrer"
                    className="h-12 w-16 object-cover bg-surface-elevated"
                  />
                </button>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-sm font-semibold text-ink">{hotel.name}</h2>
                  <span className="font-mono text-xs text-warn-text shrink-0">{hotel.stars}★</span>
                </div>
                <p className="mt-0.5 text-xs text-muted">
                  {hotel.city}, {hotel.country}
                </p>
              </div>
            </div>
            <dl className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs">
              <div>
                <dt className="text-muted">Available</dt>
                <dd className="font-mono font-semibold text-ok-text tabular-nums">
                  {hotel.availableRooms} / {hotel.totalRooms} rooms
                </dd>
              </div>
              <div className="text-right">
                <dt className="text-muted">Base Rate</dt>
                <dd className="font-mono font-semibold text-ink tabular-nums">
                  {formatCurrency(hotel.standardRateUsd)}/nt
                </dd>
              </div>
            </dl>
          </div>
        ))}
      </section>

      {/* Reservations Table */}
      <div className="overflow-hidden rounded-lg border border-line bg-surface">
        <div className="border-b border-line px-5 py-3.5">
          <h2 className="text-sm font-semibold text-ink">Active Hotel Reservations</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-alt text-xs font-medium text-muted">
                <th className="px-4 py-2.5">Code & Hotel</th>
                <th className="px-4 py-2.5">Guest / Group</th>
                <th className="px-4 py-2.5">Room Allocation</th>
                <th className="px-4 py-2.5">Check-In / Out</th>
                <th className="px-4 py-2.5 text-right">Total / Paid</th>
                <th className="px-4 py-2.5">Stay Status</th>
                <th className="px-4 py-2.5">Payment</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/80">
              {reservations.map((res) => (
                <tr key={res.id} className="hover:bg-surface-elevated/70">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {res.roomImageUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewImage({
                              title: `${res.hotelName} · ${res.roomType} Room (${res.reservationCode})`,
                              url: res.roomImageUrl!,
                            })
                          }
                          title="View room image"
                          className="shrink-0 overflow-hidden rounded border border-line-strong hover:border-accent focus:outline-none"
                        >
                          <img
                            src={res.roomImageUrl}
                            alt={`${res.hotelName} ${res.roomType} room`}
                            referrerPolicy="no-referrer"
                            className="h-10 w-14 object-cover bg-surface-elevated"
                          />
                        </button>
                      )}
                      <div>
                        <div className="font-mono text-xs font-semibold text-ink">{res.reservationCode}</div>
                        <div className="text-xs text-muted">{res.hotelName}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-medium text-ink">{res.guestName}</td>
                  <td className="px-4 py-3 text-xs text-ink-3 tabular-nums">
                    {res.roomsCount} × {res.roomType} ({res.nights} nts)
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-muted tabular-nums">
                    {res.checkInDate} → {res.checkOutDate}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                    <div className="font-semibold text-ink">{formatCurrency(res.totalUsd)}</div>
                    <div className="text-[11px] text-muted">Paid: {formatCurrency(res.paidUsd)}</div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusText status={res.checkStatus} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusText status={res.paymentStatus} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {res.checkStatus === 'Confirmed' && (
                        <button
                          type="button"
                          onClick={() => handleCheckStatus(res, 'Checked In')}
                          className="rounded border border-line-strong bg-surface-elevated px-2 py-1 text-xs font-medium text-ink-2 hover:bg-surface-hover whitespace-nowrap"
                        >
                          Check In
                        </button>
                      )}
                      {res.checkStatus === 'Checked In' && (
                        <button
                          type="button"
                          onClick={() => handleCheckStatus(res, 'Checked Out')}
                          className="rounded border border-line-strong bg-surface-elevated px-2 py-1 text-xs font-medium text-ink-2 hover:bg-surface-hover whitespace-nowrap"
                        >
                          Check Out
                        </button>
                      )}
                      {res.paymentStatus !== 'Paid' && (
                        <button
                          type="button"
                          onClick={() => handleMarkPaid(res)}
                          className="rounded border border-ok-border/35 bg-ok-bg/50 px-2 py-1 text-xs font-medium text-ok-text hover:bg-ok-bg/80 whitespace-nowrap"
                        >
                          Settle Balance
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Register Hotel Modal */}
      <Modal
        open={hotelModalOpen}
        onClose={() => {
          setHotelModalOpen(false);
          setHotelImageUrl('');
        }}
        title="Register Partner Hotel"
      >
        <form onSubmit={handleRegisterHotel} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-ink-3">Hotel Name *</label>
              <input
                required
                value={hotelName}
                onChange={(e) => setHotelName(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">City</label>
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Country</label>
              <input
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Star Rating</label>
              <input
                type="number"
                min="1"
                max="5"
                value={stars}
                onChange={(e) => setStars(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Total Contracted Rooms</label>
              <input
                type="number"
                min="1"
                value={totalRooms}
                onChange={(e) => setTotalRooms(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Nightly Rate (USD)</label>
              <input
                type="number"
                min="1"
                value={standardRateUsd}
                onChange={(e) => setStandardRateUsd(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Contact Phone</label>
              <input
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <ImageUploadField
                label="Partner Hotel Image"
                helperText="Upload hotel exterior or lobby photo (PNG, JPG, WebP)"
                value={hotelImageUrl}
                onChange={setHotelImageUrl}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setHotelModalOpen(false);
                setHotelImageUrl('');
              }}
              className="rounded-md border border-line-strong bg-surface-elevated px-4 py-2 text-xs font-medium text-ink-3 hover:bg-surface-hover"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-accent px-4 py-2 text-xs font-medium text-accent-contrast hover:bg-accent-hover"
            >
              Save Hotel
            </button>
          </div>
        </form>
      </Modal>

      {/* New Reservation Modal */}
      <Modal
        open={resModalOpen}
        onClose={() => {
          setResModalOpen(false);
          setSelectedFlightId('');
        }}
        title="New Hotel Room Reservation"
      >
        <form onSubmit={handleCreateReservation} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-ink-3">Select Partner Hotel *</label>
              <select
                value={selectedHotelId}
                onChange={(e) => setSelectedHotelId(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              >
                {hotels.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} ({h.city} — {formatCurrency(h.standardRateUsd)}/night)
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-ink-3">
                Flight Reservation Guest (Optional)
              </label>
              <select
                value={selectedFlightId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedFlightId(id);
                  const matched = flights.find((flt) => flt.id === id);
                  if (matched) {
                    setGuestName(matched.passengerName);
                  }
                }}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="">-- Optional: Pick guest from Flight & Ticket Records --</option>
                {flights.map((flt) => (
                  <option key={flt.id} value={flt.id}>
                    {flt.passengerName} · {flt.pnr} ({flt.flightNumber}: {flt.origin} → {flt.destination})
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-ink-3">Guest / Group Name *</label>
              <input
                required
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Type guest / group name or pick from flight records above"
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Room Type</label>
              <select
                value={roomType}
                onChange={(e) => setRoomType(e.target.value as HotelReservation['roomType'])}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="Standard">Standard</option>
                <option value="Deluxe">Deluxe</option>
                <option value="Suite">Suite</option>
                <option value="Twin">Twin</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Rooms Count</label>
              <input
                type="number"
                min="1"
                value={roomsCount}
                onChange={(e) => setRoomsCount(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Check-In Date</label>
              <input
                type="date"
                value={checkInDate}
                onChange={(e) => setCheckInDate(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Check-Out Date</label>
              <input
                type="date"
                value={checkOutDate}
                onChange={(e) => setCheckOutDate(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Nights</label>
              <input
                type="number"
                min="1"
                value={nights}
                onChange={(e) => setNights(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Deposit Paid (USD)</label>
              <input
                type="number"
                min="0"
                value={paidUsd}
                onChange={(e) => setPaidUsd(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <ImageUploadField
                label="Hotel & Room Image"
                helperText="Upload hotel or room photo (PNG, JPG, WebP)"
                value={roomImageUrl}
                onChange={setRoomImageUrl}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setResModalOpen(false)}
              className="rounded-md border border-line-strong bg-surface-elevated px-4 py-2 text-xs font-medium text-ink-3 hover:bg-surface-hover"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-accent px-4 py-2 text-xs font-medium text-accent-contrast hover:bg-accent-hover"
            >
              Confirm Reservation
            </button>
          </div>
        </form>
      </Modal>

      {/* Room Image Preview Modal */}
      <Modal
        open={Boolean(previewImage)}
        onClose={() => setPreviewImage(null)}
        title={previewImage?.title ?? 'Hotel Room Image'}
      >
        {previewImage && (
          <div className="space-y-4">
            <img
              src={previewImage.url}
              alt={previewImage.title}
              referrerPolicy="no-referrer"
              className="max-h-[65vh] w-full rounded-md border border-line object-contain bg-surface-alt"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="rounded-md border border-line-strong bg-surface-elevated px-4 py-2 text-xs font-medium text-ink-3 hover:bg-surface-hover"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
