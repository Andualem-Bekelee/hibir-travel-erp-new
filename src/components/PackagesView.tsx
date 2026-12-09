import { useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { ItineraryDay, TourPackage } from '../types/erp';
import { apiDelete, apiPatch, apiPost, formatCurrency } from '../lib/api';
import { Modal, SlideOver } from './ui/Modal';
import { StatusText } from './ui/StatusText';

interface PackagesViewProps {
  packages: TourPackage[];
  onReload: () => void;
}

export function PackagesView({ packages, onReload }: PackagesViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<'All' | 'Domestic' | 'International'>('All');
  const [typeFilter, setTypeFilter] = useState<'All' | 'Group' | 'Individual'>('All');
  const [createOpen, setCreateOpen] = useState(false);
  const [activePackage, setActivePackage] = useState<TourPackage | null>(null);
  const [saving, setSaving] = useState(false);

  // New Package form
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<'Domestic' | 'International'>('Domestic');
  const [tourType, setTourType] = useState<'Group' | 'Individual'>('Group');
  const [durationDays, setDurationDays] = useState('5');
  const [destinations, setDestinations] = useState('Addis Ababa, Lalibela');
  const [priceUsd, setPriceUsd] = useState('1850');
  const [groupDiscountPct, setGroupDiscountPct] = useState('10');
  const [maxGroupSize, setMaxGroupSize] = useState('12');
  const [highlights, setHighlights] = useState('');

  // Itinerary builder state
  const [dayTitle, setDayTitle] = useState('');
  const [dayDest, setDayDest] = useState('');
  const [dayActivities, setDayActivities] = useState('');
  const [dayMeals, setDayMeals] = useState('Breakfast, Lunch, Dinner');

  const filtered = packages.filter((p) => {
    const matchCat = categoryFilter === 'All' || p.category === categoryFilter;
    const matchType = typeFilter === 'All' || p.tourType === typeFilter;
    return matchCat && matchType;
  });

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiPost('/api/packages', {
        code: code || undefined,
        name,
        category,
        tourType,
        durationDays: Number(durationDays) || 3,
        destinations: destinations
          .split(',')
          .map((d) => d.trim())
          .filter(Boolean),
        priceUsd: Number(priceUsd) || 1000,
        groupDiscountPct: Number(groupDiscountPct) || 0,
        maxGroupSize: Number(maxGroupSize) || 10,
        highlights,
        itinerary: [
          {
            day: 1,
            title: 'Arrival & Welcome Briefing',
            destination: destinations.split(',')[0]?.trim() || 'Addis Ababa',
            activities: 'Airport meet-and-greet and orientation tour',
            meals: 'Dinner',
          },
        ],
      });
      setCreateOpen(false);
      setCode('');
      setName('');
      setHighlights('');
      onReload();
    } finally {
      setSaving(false);
    }
  };

  const handleAddItineraryDay = async (e: FormEvent) => {
    e.preventDefault();
    if (!activePackage || !dayTitle.trim()) return;
    const nextDay: ItineraryDay = {
      day: (activePackage.itinerary?.length ?? 0) + 1,
      title: dayTitle,
      destination: dayDest || activePackage.destinations[0] || 'En Route',
      activities: dayActivities,
      meals: dayMeals,
    };
    const updated = await apiPatch<TourPackage>(`/api/packages/${activePackage.id}`, {
      itinerary: [...(activePackage.itinerary ?? []), nextDay],
    });
    setActivePackage(updated);
    setDayTitle('');
    setDayDest('');
    setDayActivities('');
    onReload();
  };

  const handleToggleActive = async (pkg: TourPackage) => {
    await apiPatch(`/api/packages/${pkg.id}`, { active: !pkg.active });
    onReload();
  };

  const handleDelete = async (id: string) => {
    await apiDelete(`/api/packages/${id}`);
    if (activePackage?.id === id) setActivePackage(null);
    onReload();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-ink">Tour Package Management</h1>
          <p className="mt-0.5 text-sm text-muted">
            Domestic & international packages · Day-by-day itineraries · Group & individual pricing
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3.5 py-2 text-xs font-medium text-accent-contrast transition-colors hover:bg-accent-hover whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          Create Tour Package
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface p-3">
        <div className="flex items-center gap-1 rounded-md border border-line bg-surface-alt p-1">
          {(['All', 'Domestic', 'International'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
                categoryFilter === cat ? 'bg-surface-hover text-ink shadow-xs' : 'text-muted hover:text-ink'
              }`}
            >
              {cat} Tours
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1 rounded-md border border-line bg-surface-alt p-1">
          {(['All', 'Group', 'Individual'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
                typeFilter === t ? 'bg-surface-hover text-ink shadow-xs' : 'text-muted hover:text-ink'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Package Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {filtered.map((pkg) => (
          <article
            key={pkg.id}
            className="flex flex-col justify-between rounded-lg border border-line bg-surface p-5"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs text-muted font-mono">
                    {pkg.code} · {pkg.category} · {pkg.tourType}
                  </div>
                  <h2 className="mt-1 text-base font-semibold text-ink">{pkg.name}</h2>
                </div>
                <StatusText status={pkg.active ? 'Active' : 'Inactive'} />
              </div>

              <p className="mt-2 text-xs text-muted leading-relaxed">{pkg.highlights}</p>

              <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-line pt-3 text-xs">
                <div>
                  <dt className="text-muted">Price / Traveler</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-ink tabular-nums">
                    {formatCurrency(pkg.priceUsd)}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">Duration</dt>
                  <dd className="mt-0.5 font-mono font-medium text-ink-2 tabular-nums">
                    {pkg.durationDays} Days
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">Group Discount</dt>
                  <dd className="mt-0.5 font-mono font-medium text-ok-text tabular-nums">
                    {pkg.groupDiscountPct}% (max {pkg.maxGroupSize})
                  </dd>
                </div>
              </dl>

              <p className="mt-3 text-xs text-muted">
                <span className="font-medium text-ink-2">Destinations:</span>{' '}
                {pkg.destinations.join(' → ')}
              </p>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
              <button
                type="button"
                onClick={() => setActivePackage(pkg)}
                className="rounded-md border border-line-strong bg-surface-elevated px-3 py-1.5 text-xs font-medium text-ink-2 hover:bg-surface-hover"
              >
                Manage Itinerary ({pkg.itinerary?.length ?? 0} days)
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleActive(pkg)}
                  className="text-xs font-medium text-muted hover:text-ink"
                >
                  {pkg.active ? 'Pause' : 'Activate'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(pkg.id)}
                  aria-label={`Delete ${pkg.name}`}
                  className="rounded p-1 text-subtle hover:bg-bad-bg/60 hover:text-bad-text"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Create Package Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Tour Package"
        subtitle="Configure pricing, destinations, duration, and tour classification."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-ink-3">Package Code</label>
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. ET-OMO-07"
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Scope</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as 'Domestic' | 'International')}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="Domestic">Domestic</option>
                <option value="International">International</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-ink-3">Package Title *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Omo Valley Cultural Immersion"
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Tour Type</label>
              <select
                value={tourType}
                onChange={(e) => setTourType(e.target.value as 'Group' | 'Individual')}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="Group">Group</option>
                <option value="Individual">Individual</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Duration (Days)</label>
              <input
                type="number"
                min="1"
                value={durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Price per Traveler (USD)</label>
              <input
                type="number"
                min="0"
                value={priceUsd}
                onChange={(e) => setPriceUsd(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Group Discount (%)</label>
              <input
                type="number"
                min="0"
                max="50"
                value={groupDiscountPct}
                onChange={(e) => setGroupDiscountPct(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Max Group Size</label>
              <input
                type="number"
                min="1"
                value={maxGroupSize}
                onChange={(e) => setMaxGroupSize(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Destinations (comma-separated)</label>
              <input
                value={destinations}
                onChange={(e) => setDestinations(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-3">Highlights</label>
            <textarea
              rows={2}
              value={highlights}
              onChange={(e) => setHighlights(e.target.value)}
              className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
            />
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
              {saving ? 'Saving...' : 'Create Package'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Itinerary SlideOver */}
      <SlideOver
        open={Boolean(activePackage)}
        onClose={() => setActivePackage(null)}
        title={activePackage?.name ?? ''}
        subtitle={
          activePackage
            ? `${activePackage.code} · ${activePackage.durationDays} Days · ${formatCurrency(activePackage.priceUsd)}`
            : ''
        }
      >
        {activePackage && (
          <div className="space-y-6">
            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-ink">Day-by-Day Itinerary</h3>
              {activePackage.itinerary.length === 0 ? (
                <p className="text-xs text-muted">No itinerary days added yet.</p>
              ) : (
                <ol className="space-y-3">
                  {activePackage.itinerary.map((day) => (
                    <li key={day.day} className="rounded-md border border-line bg-surface-alt p-3.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-semibold text-ok-text">Day {day.day}</span>
                        <span className="text-muted">{day.destination}</span>
                      </div>
                      <p className="mt-1 font-medium text-ink">{day.title}</p>
                      <p className="mt-1 text-ink-3">{day.activities}</p>
                      <p className="mt-1 text-[11px] text-subtle">Meals: {day.meals}</p>
                    </li>
                  ))}
                </ol>
              )}
            </div>

            <form onSubmit={handleAddItineraryDay} className="space-y-3 border-t border-line pt-5">
              <h3 className="text-xs font-semibold text-ink">
                Add Day {(activePackage.itinerary?.length ?? 0) + 1}
              </h3>
              <input
                required
                value={dayTitle}
                onChange={(e) => setDayTitle(e.target.value)}
                placeholder="Day title (e.g. Lake Tana Island Monasteries)"
                className="w-full rounded-md border border-line-strong bg-surface-alt px-3 py-1.5 text-xs text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
              <input
                value={dayDest}
                onChange={(e) => setDayDest(e.target.value)}
                placeholder="Destination stop"
                className="w-full rounded-md border border-line-strong bg-surface-alt px-3 py-1.5 text-xs text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
              <textarea
                rows={2}
                value={dayActivities}
                onChange={(e) => setDayActivities(e.target.value)}
                placeholder="Planned excursions & logistics"
                className="w-full rounded-md border border-line-strong bg-surface-alt px-3 py-1.5 text-xs text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
              <input
                value={dayMeals}
                onChange={(e) => setDayMeals(e.target.value)}
                placeholder="Meals included"
                className="w-full rounded-md border border-line-strong bg-surface-alt px-3 py-1.5 text-xs text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
              <button
                type="submit"
                className="w-full rounded-md bg-accent px-3 py-2 text-xs font-medium text-accent-contrast hover:bg-accent-hover"
              >
                Append Itinerary Day
              </button>
            </form>
          </div>
        )}
      </SlideOver>
    </div>
  );
}
