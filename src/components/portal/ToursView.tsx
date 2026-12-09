import { useMemo, useState } from 'react';
import { ArrowRight, Calendar, Search, Users } from 'lucide-react';
import { getPackageImage } from '../../data/portalCatalog';
import { formatEtb } from '../../lib/api';
import type { PortalTourPackage } from '../../types/erp';

interface ToursViewProps {
  packages: PortalTourPackage[];
  initialSearch?: string;
  onSelectTour: (pkg: PortalTourPackage) => void;
}

export default function ToursView({
  packages,
  initialSearch = '',
  onSelectTour,
}: ToursViewProps) {
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState<'All' | 'Domestic' | 'International'>('All');
  const [tourType, setTourType] = useState<'All' | 'Group' | 'Individual'>('All');
  const [durationFilter, setDurationFilter] = useState<'All' | 'short' | 'extended'>('All');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return packages.filter((pkg) => {
      if (category !== 'All' && pkg.category !== category) return false;
      if (tourType !== 'All' && pkg.tourType !== tourType) return false;
      if (durationFilter === 'short' && pkg.durationDays > 5) return false;
      if (durationFilter === 'extended' && pkg.durationDays <= 5) return false;
      if (!q) return true;
      return (
        pkg.name.toLowerCase().includes(q) ||
        pkg.highlights.toLowerCase().includes(q) ||
        pkg.destinations.some((d) => d.toLowerCase().includes(q))
      );
    });
  }, [packages, search, category, tourType, durationFilter]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-line pb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-warn-text">
          Guided Expeditions & Circuits
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Tour Packages
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
          Compare transparent ETB per-traveler rates, complete day-by-day itineraries, and group
          savings across Ethiopia and curated international departures.
        </p>

        {/* Filter Bar */}
        <div className="mt-6 grid grid-cols-1 gap-3 rounded-xl border border-line bg-surface p-4 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search destination, Lalibela, Danakil, Bale..."
              className="w-full rounded-lg border border-line-strong bg-surface-alt py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as 'All' | 'Domestic' | 'International')}
              className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            >
              <option value="All">All Regions</option>
              <option value="Domestic">Domestic Ethiopia</option>
              <option value="International">International</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={tourType}
              onChange={(e) => setTourType(e.target.value as 'All' | 'Group' | 'Individual')}
              className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            >
              <option value="All">Group & Private</option>
              <option value="Group">Group Departures</option>
              <option value="Individual">Private / Individual</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={durationFilter}
              onChange={(e) => setDurationFilter(e.target.value as 'All' | 'short' | 'extended')}
              className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            >
              <option value="All">Any Duration</option>
              <option value="short">Short Breaks (1–5 Days)</option>
              <option value="extended">Grand Circuits (6+ Days)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="mt-10 rounded-xl border border-line bg-surface p-10 text-center">
          <p className="font-display text-lg font-bold text-ink">
            No tour packages match your current filters.
          </p>
          <p className="mt-1 text-sm text-muted">
            Clear your search or filter selections to view all available Ethiopian and international circuits.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('All');
              setTourType('All');
              setDurationFilter('All');
            }}
            className="mt-4 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-contrast hover:bg-accent-hover"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((pkg) => (
            <article
              key={pkg.id}
              className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface transition-all hover:border-accent/60 hover:shadow-xl hover:shadow-black/30"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-black">
                <img
                  src={getPackageImage(pkg)}
                  alt={pkg.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                />
              </div>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-ok-text">
                  <span>
                    {pkg.category} · {pkg.tourType}
                  </span>
                  <span className="text-warn-text tabular-nums">
                    {pkg.groupDiscountPct}% Group Discount
                  </span>
                </div>

                <h2 className="mt-2 font-display text-xl font-bold leading-snug text-ink">
                  {pkg.name}
                </h2>

                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted">
                  <span className="flex items-center gap-1 tabular-nums">
                    <Calendar className="h-3.5 w-3.5 text-ok-text" />
                    {pkg.durationDays} Days
                  </span>
                  <span className="flex items-center gap-1 tabular-nums">
                    <Users className="h-3.5 w-3.5 text-ok-text" />
                    Max {pkg.maxGroupSize} guests
                  </span>
                </div>

                <p className="mt-2 text-xs font-medium text-muted">
                  {pkg.destinations.join(' → ')}
                </p>

                <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">
                  {pkg.highlights}
                </p>

                <div className="mt-5 flex items-end justify-between border-t border-line pt-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-subtle">
                      Starting Price
                    </p>
                    <p className="font-display text-2xl font-bold text-ink tabular-nums">
                      {formatEtb(pkg.priceEtb)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectTour(pkg)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2.5 text-xs font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
                  >
                    <span>Itinerary & Book</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
