import { useState, type FormEvent } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import type { TourPackage } from '../types/erp';
import { apiPost, formatCurrency } from '../lib/api';
import { Modal } from './ui/Modal';
import { ThemeSelector } from './ui/ThemeSelector';

interface OnlineBookingPortalProps {
  packages: TourPackage[];
  onBackToErp: () => void;
  onSubmitted: () => void;
}

export function OnlineBookingPortal({
  packages,
  onBackToErp,
  onSubmitted,
}: OnlineBookingPortalProps) {
  const [selectedPkg, setSelectedPkg] = useState<TourPackage | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredDate, setPreferredDate] = useState('2027-01-20');
  const [travelersCount, setTravelersCount] = useState('2');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedCode, setSubmittedCode] = useState('');

  const activePackages = packages.filter((p) => p.active);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPkg) return;
    setSubmitting(true);
    try {
      const pax = Math.max(1, Number(travelersCount) || 1);
      const reqCode = `WEB-2026-${Math.floor(100 + Math.random() * 899)}`;
      await apiPost('/api/extensions/onlineBookings', {
        requestCode: reqCode,
        customerName,
        email,
        phone,
        packageId: selectedPkg.id,
        packageName: selectedPkg.name,
        preferredDate,
        travelersCount: pax,
        estimatedTotalUsd: pax * selectedPkg.priceUsd,
        notes,
        status: 'Pending Review',
      });
      setSubmittedCode(reqCode);
      setSelectedPkg(null);
      setCustomerName('');
      setEmail('');
      setPhone('');
      setNotes('');
      onSubmitted();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink-2">
      <header className="border-b border-line bg-header">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-6 py-4">
          <span className="shrink-0 whitespace-nowrap text-lg font-bold tracking-tight text-ink">
            Hibir Ethiopia Tours
          </span>
          <nav className="hidden items-center gap-6 text-sm font-medium text-muted md:flex">
            <a href="#domestic-tours" className="whitespace-nowrap hover:text-ink">Domestic</a>
            <a href="#international-tours" className="whitespace-nowrap hover:text-ink">International</a>
          </nav>
          <div className="flex shrink-0 items-center gap-2.5">
            <ThemeSelector compact />
            <button
              type="button"
              onClick={onBackToErp}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-line-strong bg-surface-elevated px-3.5 py-2 text-xs font-medium text-ink-2 hover:bg-surface-hover"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Return to ERP Console
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-6 py-10">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight text-ink [text-wrap:balance]">
            Curated Ethiopian & International Tour Packages
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Browse live packages published from the Hibir Travel ERP catalog. Submitted reservation requests flow directly into the Agency Modules queue for instant conversion to confirmed operations.
          </p>
        </div>

        {submittedCode && (
          <div className="flex items-center gap-2.5 rounded-lg border border-ok-border/35 bg-ok-bg/60 px-4 py-3 text-sm text-ok-text">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-ok-text" />
            <span>
              Reservation request <strong className="font-mono text-ink">{submittedCode}</strong> received! Return to the ERP Console under Agency Modules → Online Bookings to approve and convert it.
            </span>
          </div>
        )}

        <div id="domestic-tours" className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {activePackages.map((pkg) => (
            <article
              key={pkg.id}
              className="flex flex-col justify-between rounded-lg border border-line bg-surface p-6"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-muted">
                  <span>{pkg.category} · {pkg.tourType} Tour</span>
                  <span className="font-mono tabular-nums">{pkg.durationDays} Days</span>
                </div>
                <h2 className="mt-2 text-lg font-semibold text-ink">{pkg.name}</h2>
                <p className="mt-2 text-xs leading-relaxed text-muted">{pkg.highlights}</p>
                <p className="mt-3 text-xs text-subtle">
                  Route: {pkg.destinations.join(' → ')}
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-line/80 pt-4">
                <div>
                  <span className="text-xs text-subtle">From</span>
                  <p className="font-mono text-lg font-semibold text-ink tabular-nums">
                    {formatCurrency(pkg.priceUsd)}
                    <span className="text-xs font-normal text-subtle"> / person</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPkg(pkg)}
                  className="whitespace-nowrap rounded-md bg-accent px-4 py-2 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
                >
                  Request Reservation
                </button>
              </div>
            </article>
          ))}
        </div>
      </main>

      <Modal
        open={Boolean(selectedPkg)}
        onClose={() => setSelectedPkg(null)}
        title={`Reserve: ${selectedPkg?.name ?? ''}`}
        subtitle={
          selectedPkg ? `${selectedPkg.durationDays} Days · ${formatCurrency(selectedPkg.priceUsd)} per traveler` : ''
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-ink-3">Full Name *</label>
              <input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Email *</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Phone</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Preferred Departure Date</label>
              <input
                type="date"
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 font-mono text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Travelers Count</label>
              <input
                type="number"
                min="1"
                value={travelersCount}
                onChange={(e) => setTravelersCount(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 font-mono text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-3">Special Requests</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSelectedPkg(null)}
              className="rounded-md border border-line-strong bg-surface-elevated px-4 py-2 text-xs font-medium text-ink-3 hover:bg-surface-hover"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-accent px-4 py-2 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
            >
              {submitting ? 'Submitting...' : 'Submit Booking Request'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
