import { useState, type FormEvent } from 'react';
import { Plus, RotateCcw } from 'lucide-react';
import type { FlightBooking } from '../types/erp';
import { apiPatch, apiPost, formatCurrency } from '../lib/api';
import { Modal } from './ui/Modal';
import { StatusText } from './ui/StatusText';
import { ImageUploadField } from './ui/ImageUploadField';

interface FlightsViewProps {
  flights: FlightBooking[];
  onReload: () => void;
}

export function FlightsView({ flights, onReload }: FlightsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | FlightBooking['status']>('All');
  const [createOpen, setCreateOpen] = useState(false);
  const [refundFlight, setRefundFlight] = useState<FlightBooking | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [saving, setSaving] = useState(false);

  // Create form
  const [passengerName, setPassengerName] = useState('');
  const [passportNumber, setPassportNumber] = useState('');
  const [airline, setAirline] = useState('Ethiopian Airlines');
  const [flightNumber, setFlightNumber] = useState('ET 120');
  const [origin, setOrigin] = useState('ADD (Addis Ababa)');
  const [destination, setDestination] = useState('LLI (Lalibela)');
  const [departureDate, setDepartureDate] = useState('2026-12-10 07:30');
  const [arrivalDate, setArrivalDate] = useState('2026-12-10 08:45');
  const [cabinClass, setCabinClass] = useState<FlightBooking['cabinClass']>('Economy');
  const [fareUsd, setFareUsd] = useState('245');
  const [status, setStatus] = useState<FlightBooking['status']>('Ticketed');
  const [idDocumentImageUrl, setIdDocumentImageUrl] = useState('');
  const [previewDoc, setPreviewDoc] = useState<{ title: string; url: string } | null>(null);

  const filtered = flights.filter((f) => statusFilter === 'All' || f.status === statusFilter);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiPost('/api/flights', {
        passengerName,
        passportNumber,
        airline,
        flightNumber,
        origin,
        destination,
        departureDate,
        arrivalDate,
        cabinClass,
        fareUsd: Number(fareUsd) || 0,
        status,
        idDocumentImageUrl: idDocumentImageUrl || undefined,
      });
      setCreateOpen(false);
      setPassengerName('');
      setPassportNumber('');
      setIdDocumentImageUrl('');
      onReload();
    } finally {
      setSaving(false);
    }
  };

  const handleIssueTicket = async (flight: FlightBooking) => {
    await apiPatch(`/api/flights/${flight.id}`, { status: 'Ticketed' });
    onReload();
  };

  const handleProcessRefund = async (e: FormEvent) => {
    e.preventDefault();
    if (!refundFlight) return;
    setSaving(true);
    try {
      const amount = Number(refundAmount) || 0;
      await apiPatch(`/api/flights/${refundFlight.id}`, {
        status: amount > 0 ? 'Refunded' : 'Cancelled',
        refundAmountUsd: amount,
        cancellationReason: cancelReason || 'Passenger requested cancellation',
      });
      setRefundFlight(null);
      setRefundAmount('');
      setCancelReason('');
      onReload();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-ink">Flight & Ticket Booking</h1>
          <p className="mt-0.5 text-sm text-muted">
            PNR reservations · Passenger passport records · Ticket issuance · Cancellations & refunds
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3.5 py-2 text-xs font-medium text-accent-contrast transition-colors hover:bg-accent-hover whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          New Flight Booking
        </button>
      </div>

      {/* Status Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface p-3">
        <div className="flex flex-wrap items-center gap-1 rounded-md border border-line bg-surface-alt p-1">
          {(['All', 'Reserved', 'Ticketed', 'Cancelled', 'Refunded'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
                statusFilter === st ? 'bg-surface-hover text-ink shadow-xs' : 'text-muted hover:text-ink'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <div className="text-xs text-muted font-mono tabular-nums">
          {filtered.length} records shown
        </div>
      </div>

      {/* Flights Table */}
      <div className="overflow-hidden rounded-lg border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-alt text-xs font-medium text-muted">
                <th className="px-4 py-2.5">PNR / Ticket #</th>
                <th className="px-4 py-2.5">Passenger & Passport</th>
                <th className="px-4 py-2.5">Airline & Route</th>
                <th className="px-4 py-2.5">Schedule</th>
                <th className="px-4 py-2.5 text-right">Fare / Refund</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/80">
              {filtered.map((flt) => (
                <tr key={flt.id} className="hover:bg-surface-elevated/70">
                  <td className="px-4 py-3 font-mono text-xs">
                    <div className="font-semibold text-ink">{flt.pnr}</div>
                    <div className="text-[11px] text-muted">{flt.ticketNumber}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-ink">{flt.passengerName}</div>
                    <div className="font-mono text-xs text-muted">
                      Passport: {flt.passportNumber || 'N/A'} · {flt.cabinClass}
                    </div>
                    {flt.idDocumentImageUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewDoc({
                            title: `${flt.passengerName} · National ID / Passport`,
                            url: flt.idDocumentImageUrl!,
                          })
                        }
                        className="mt-1 text-[11px] font-medium text-ok-text hover:underline"
                      >
                        View ID / Passport
                      </button>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-xs font-medium text-ink">
                      {flt.airline} · <span className="font-mono">{flt.flightNumber}</span>
                    </div>
                    <div className="text-xs text-muted">
                      {flt.origin} → {flt.destination}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-ink-3 tabular-nums">
                    <div>Dep: {flt.departureDate}</div>
                    <div className="text-[11px] text-subtle">Issued: {flt.issuedDate}</div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                    <div className="font-medium text-ink">{formatCurrency(flt.fareUsd)}</div>
                    {flt.refundAmountUsd > 0 && (
                      <div className="text-[11px] text-bad-text">
                        Refunded: {formatCurrency(flt.refundAmountUsd)}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatusText status={flt.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {flt.status === 'Reserved' && (
                        <button
                          type="button"
                          onClick={() => handleIssueTicket(flt)}
                          className="rounded border border-ok-border/35 bg-ok-bg/50 px-2 py-1 text-xs font-medium text-ok-text hover:bg-ok-bg/80 whitespace-nowrap"
                        >
                          Issue Ticket
                        </button>
                      )}
                      {(flt.status === 'Reserved' || flt.status === 'Ticketed') && (
                        <button
                          type="button"
                          onClick={() => {
                            setRefundFlight(flt);
                            setRefundAmount(String(Math.round(flt.fareUsd * 0.85)));
                          }}
                          className="inline-flex items-center gap-1 rounded border border-line-strong bg-surface-elevated px-2 py-1 text-xs font-medium text-ink-2 hover:bg-surface-hover whitespace-nowrap"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Cancel / Refund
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

      {/* Create Flight Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New Flight Reservation & Ticket Record"
        subtitle="Creates PNR reservation and passenger ticket entry."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-ink-3">Passenger Name *</label>
              <input
                required
                value={passengerName}
                onChange={(e) => setPassengerName(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Passport Number</label>
              <input
                value={passportNumber}
                onChange={(e) => setPassportNumber(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <ImageUploadField
                label="National ID or Passport Image"
                helperText="Upload National ID or Passport copy (PNG, JPG, WebP)"
                value={idDocumentImageUrl}
                onChange={setIdDocumentImageUrl}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Airline</label>
              <input
                value={airline}
                onChange={(e) => setAirline(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Flight Number</label>
              <input
                value={flightNumber}
                onChange={(e) => setFlightNumber(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Origin Airport</label>
              <input
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Destination Airport</label>
              <input
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Departure</label>
              <input
                value={departureDate}
                onChange={(e) => setDepartureDate(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Arrival</label>
              <input
                value={arrivalDate}
                onChange={(e) => setArrivalDate(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Cabin Class</label>
              <select
                value={cabinClass}
                onChange={(e) => setCabinClass(e.target.value as FlightBooking['cabinClass'])}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="Economy">Economy</option>
                <option value="Business">Business</option>
                <option value="First">First</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Fare (USD)</label>
              <input
                type="number"
                min="0"
                value={fareUsd}
                onChange={(e) => setFareUsd(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Initial Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as FlightBooking['status'])}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="Reserved">Reserved</option>
                <option value="Ticketed">Ticketed</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-md border border-line-strong bg-surface-elevated px-4 py-2 text-xs font-medium text-ink-3 hover:bg-surface-hover"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-accent px-4 py-2 text-xs font-medium text-accent-contrast hover:bg-accent-hover"
            >
              {saving ? 'Saving...' : 'Save Flight Booking'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Cancel & Refund Modal */}
      <Modal
        open={Boolean(refundFlight)}
        onClose={() => setRefundFlight(null)}
        title={`Cancel / Refund Ticket ${refundFlight?.pnr ?? ''}`}
        subtitle={`${refundFlight?.passengerName ?? ''} · Original Fare ${formatCurrency(refundFlight?.fareUsd ?? 0)}`}
      >
        <form onSubmit={handleProcessRefund} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-ink-3">Refund Amount (USD)</label>
            <input
              type="number"
              min="0"
              max={refundFlight?.fareUsd ?? 10000}
              value={refundAmount}
              onChange={(e) => setRefundAmount(e.target.value)}
              className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-muted">Enter 0 to mark ticket Cancelled without refund.</p>
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-3">Cancellation Reason</label>
            <input
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="e.g. Schedule change or client cancellation"
              className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setRefundFlight(null)}
              className="rounded-md border border-line-strong bg-surface-elevated px-4 py-2 text-xs font-medium text-ink-3 hover:bg-surface-hover"
            >
              Keep Ticket
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-rose-600 px-4 py-2 text-xs font-medium text-white hover:bg-rose-700"
            >
              Confirm Cancellation / Refund
            </button>
          </div>
        </form>
      </Modal>

      {/* ID / Passport Preview Modal */}
      <Modal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.title ?? 'National ID / Passport Image'}
      >
        {previewDoc && (
          <div className="space-y-4">
            <img
              src={previewDoc.url}
              alt={previewDoc.title}
              referrerPolicy="no-referrer"
              className="max-h-[65vh] w-full rounded-md border border-line object-contain bg-surface-alt"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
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
