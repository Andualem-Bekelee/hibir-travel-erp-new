import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Building2,
  Calendar,
  Car,
  Compass,
  MapPin,
  Plane,
  Search,
  ShieldCheck,
  Star,
  Users,
} from 'lucide-react';
import {
  ETHIOPIAN_DESTINATIONS,
  HERO_IMAGE,
  getHotelAmenities,
  getHotelImage,
  getPackageImage,
} from '../../data/portalCatalog';
import { formatEtb } from '../../lib/api';
import type { PortalHotelSummary, PortalTourPackage } from '../../types/erp';
import EthiopiaExplorerMap, { type MapLocationPreset } from './EthiopiaExplorerMap';
import type { PortalPage } from './PortalNavbar';

export type SearchServiceTab = 'tours' | 'hotels' | 'flights' | 'cars';

export interface PortalSearchIntent {
  service: SearchServiceTab;
  query: string;
  date: string;
  guests: number;
}

interface HomePageProps {
  packages: PortalTourPackage[];
  hotels: PortalHotelSummary[];
  onSearchSubmit: (intent: PortalSearchIntent) => void;
  onSelectTour: (pkg: PortalTourPackage) => void;
  onSelectHotel: (hotel: PortalHotelSummary) => void;
  onNavigate: (page: PortalPage, supportTab?: 'about' | 'contact' | 'faq') => void;
}

export default function HomePage({
  packages,
  hotels,
  onSearchSubmit,
  onSelectTour,
  onSelectHotel,
  onNavigate,
}: HomePageProps) {
  const [activeTab, setActiveTab] = useState<SearchServiceTab>('tours');
  const [query, setQuery] = useState('');
  const [date, setDate] = useState('2026-12-15');
  const [guests, setGuests] = useState(2);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearchSubmit({
      service: activeTab,
      query: query.trim(),
      date,
      guests,
    });
  };

  const featuredTours = packages.slice(0, 6);
  const featuredHotels = hotels.slice(0, 3);

  const destinationMapPresets = useMemo<MapLocationPreset[]>(
    () =>
      ETHIOPIAN_DESTINATIONS.map((dest) => ({
        id: dest.id,
        label: dest.name,
        subtitle: `${dest.region} · ${dest.bestSeason}`,
        searchQuery: `${dest.name}, Ethiopia`,
        ctaLabel: dest.id === 'dest-bishoftu' ? 'Explore Hotels' : 'Explore Tours',
      })),
    []
  );

  return (
    <div>
      {/* 1. Large Destination Hero Image + Multi-Service Search */}
      <section className="relative bg-canvas">
        <div className="relative h-[540px] w-full overflow-hidden bg-black sm:h-[580px]">
          <img
            src={HERO_IMAGE}
            alt="Simien Mountains golden highland ridges in northern Ethiopia"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/50 to-canvas" />

          <div className="relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-center px-4 pb-20 sm:px-6 lg:px-8">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
              Discover Ethiopia & Beyond · Priced Transparently in ETB
            </p>
            <h1 className="mt-3 max-w-3xl font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Extraordinary Journeys Across the Roof of Africa
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-zinc-200 sm:text-lg">
              Reserve UNESCO heritage circuits in Lalibela, Simien highland treks, lakeside eco-lodges,
              Ethiopian Airlines flights, and private 4x4 expeditions in one place.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium tracking-wide text-zinc-200 sm:text-sm">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Licensed Ethiopian Tour Operator
              </span>
              <span className="text-zinc-400">·</span>
              <span>Instant ETB Quotations</span>
              <span className="text-zinc-400">·</span>
              <span>24/7 Addis Ababa Concierge</span>
            </div>
          </div>
        </div>

        {/* 2. Prominent Multi-Service Search Dock */}
        <div className="relative z-20 mx-auto -mt-20 max-w-6xl px-4 pb-10 sm:px-6 lg:px-8">
          <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl shadow-black/40">
            <div className="flex flex-wrap border-b border-line bg-surface-alt px-2 pt-2 sm:px-4">
              {(
                [
                  { id: 'tours', label: 'Tour Packages', icon: Compass },
                  { id: 'hotels', label: 'Hotels & Lodges', icon: Building2 },
                  { id: 'flights', label: 'Flights', icon: Plane },
                  { id: 'cars', label: '4x4 Car Rentals', icon: Car },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
                      active
                        ? 'border-accent bg-surface text-ink'
                        : 'border-transparent text-muted hover:text-ink'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${active ? 'text-accent' : 'text-subtle'}`} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={handleSubmit}
              className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-12 sm:items-end sm:p-5"
            >
              <div className="sm:col-span-5">
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                  {activeTab === 'flights'
                    ? 'Destination or Airport'
                    : activeTab === 'cars'
                    ? 'Vehicle Type or Region'
                    : 'Destination or Experience'}
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-accent" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={
                      activeTab === 'tours'
                        ? 'Lalibela, Danakil, Bale Mountains, Simien...'
                        : activeTab === 'hotels'
                        ? 'Addis Ababa, Bishoftu, Bahir Dar, Lalibela...'
                        : activeTab === 'flights'
                        ? 'Lalibela (LLI), Bahir Dar (BJR), Dubai (DXB)...'
                        : '4x4 Land Cruiser, Minivan, Coaster Bus...'
                    }
                    className="w-full rounded-lg border border-line-strong bg-surface-alt py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
                  />
                </div>
              </div>

              <div className="sm:col-span-3">
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                  {activeTab === 'hotels' ? 'Check-in Date' : 'Preferred Date'}
                </label>
                <div className="relative">
                  <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full rounded-lg border border-line-strong bg-surface-alt py-2.5 pl-9 pr-3 text-sm text-ink tabular-nums focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                  {activeTab === 'cars' ? 'Rental Days' : 'Travelers'}
                </label>
                <div className="relative">
                  <Users className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={guests}
                    onChange={(e) => setGuests(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full rounded-lg border border-line-strong bg-surface-alt py-2.5 pl-9 pr-3 text-sm text-ink tabular-nums focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
                >
                  <Search className="h-4 w-4" />
                  <span>Search</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* 3. Iconic Ethiopian Destinations */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-warn-text">
              Signature Regions
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-ink">
              Explore Ethiopia’s Iconic Destinations
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('tours')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-ok-text transition-colors hover:text-accent"
          >
            <span>Browse all itineraries</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {ETHIOPIAN_DESTINATIONS.map((dest) => (
            <button
              key={dest.id}
              type="button"
              onClick={() =>
                onSearchSubmit({
                  service: dest.id === 'dest-bishoftu' ? 'hotels' : 'tours',
                  query: dest.searchQuery,
                  date,
                  guests,
                })
              }
              className="group overflow-hidden rounded-xl border border-line bg-surface text-left transition-all hover:border-accent/60 hover:shadow-xl hover:shadow-black/30"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-black">
                <img
                  src={dest.image}
                  alt={dest.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-[#D4AF37]">
                    {dest.region} · {dest.bestSeason}
                  </p>
                  <h3 className="mt-0.5 font-display text-xl font-bold">{dest.name}</h3>
                </div>
              </div>
              <div className="p-4">
                <p className="line-clamp-2 text-sm leading-relaxed text-muted">{dest.tagline}</p>
                <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                  <span className="text-xs font-medium text-muted">
                    From{' '}
                    <strong className="font-semibold text-ink tabular-nums">
                      {formatEtb(dest.startingEtb)}
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-ok-text transition-transform group-hover:translate-x-0.5">
                    Explore <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 3b. Interactive Ethiopia Map */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <EthiopiaExplorerMap
          eyebrow="Interactive Map & Route Planner"
          title="Interactive Ethiopia Destination & Route Map"
          description="Pin Ethiopia’s UNESCO landmarks, search lodges and airports, or calculate overland driving distance and duration from Addis Ababa."
          presets={destinationMapPresets}
          enableSearch={true}
          enableRouteFromAddis={true}
          onActionClick={(preset) => {
            const matchedDest = ETHIOPIAN_DESTINATIONS.find((d) => d.id === preset.id);
            onSearchSubmit({
              service: matchedDest?.id === 'dest-bishoftu' ? 'hotels' : 'tours',
              query: matchedDest?.searchQuery || preset.label,
              date,
              guests,
            });
          }}
        />
      </section>

      {/* 4. Featured Tour Packages */}
      <section className="border-y border-line bg-surface-alt">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-warn-text">
                Guided Circuits
              </p>
              <h2 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-ink">
                Curated Tour Packages
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('tours')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-ok-text hover:text-accent"
            >
              <span>View all packages</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredTours.map((pkg) => (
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
                  <p className="text-xs font-semibold uppercase tracking-wider text-ok-text tabular-nums">
                    {pkg.durationDays} Days · {pkg.category} · {pkg.tourType}
                  </p>
                  <h3 className="mt-1.5 font-display text-lg font-bold leading-snug text-ink">
                    {pkg.name}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-muted">
                    {pkg.destinations.join(' · ')}
                  </p>
                  <p className="mt-3 line-clamp-2 flex-1 text-sm leading-relaxed text-muted">
                    {pkg.highlights}
                  </p>

                  <div className="mt-5 flex items-end justify-between border-t border-line pt-4">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-subtle">
                        Per traveler
                      </p>
                      <p className="font-display text-xl font-bold text-ink tabular-nums">
                        {formatEtb(pkg.priceEtb)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectTour(pkg)}
                      className="rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
                    >
                      View Itinerary
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Featured Hotels & Eco-Lodges */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-warn-text">
              Handpicked Stays
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-ink">
              Partner Hotels & Eco-Lodges
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('hotels')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-ok-text hover:text-accent"
          >
            <span>Explore all hotels</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {featuredHotels.map((hotel) => (
            <article
              key={hotel.id}
              className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface transition-all hover:border-accent/60 hover:shadow-xl hover:shadow-black/30"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-black">
                <img
                  src={getHotelImage(hotel)}
                  alt={hotel.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-wider text-ok-text">
                    {hotel.city}, {hotel.country}
                  </span>
                  <span className="flex items-center gap-0.5 text-[#D4AF37]">
                    {Array.from({ length: hotel.stars }).map((_, idx) => (
                      <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </span>
                </div>
                <h3 className="mt-1.5 font-display text-lg font-bold text-ink">
                  {hotel.name}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-muted">
                  {getHotelAmenities(hotel).slice(0, 3).join(' · ')}
                </p>
                <div className="mt-5 flex items-end justify-between border-t border-line pt-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-subtle">
                      Nightly from
                    </p>
                    <p className="font-display text-xl font-bold text-ink tabular-nums">
                      {formatEtb(hotel.standardRateEtb)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectHotel(hotel)}
                    className="rounded-lg border border-line-strong bg-surface-elevated px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-accent hover:bg-accent hover:text-accent-contrast"
                  >
                    Book Stay
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 6. Flights & 4x4 Transfers + Custom Concierge Banner */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-8 text-ink">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-warn-text">
                Air & Ground Mobility
              </p>
              <h3 className="mt-2 font-display text-2xl font-bold text-ink">
                Domestic Flights & Chauffeur 4x4 Rentals
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Book Ethiopian Airlines connections from Addis Ababa to Lalibela, Gondar, Bahir Dar,
                Axum, and Dubai alongside expedition-ready Land Cruisers and executive minivans.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('flights-cars')}
                className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
              >
                <Plane className="h-4 w-4" />
                <span>Search Flights & Cars</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-line bg-surface-alt p-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ok-text">
                Tailor-Made Planning
              </p>
              <h3 className="mt-2 font-display text-2xl font-bold text-ink">
                Planning a Custom Group or Corporate Retreat?
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Our bilingual Ethiopian travel consultants arrange bespoke multi-region itineraries,
                private charters, embassy delegations, and conference logistics.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('support', 'contact')}
                className="inline-flex items-center gap-2 rounded-lg bg-ink px-5 py-2.5 text-sm font-semibold text-canvas transition-opacity hover:opacity-90"
              >
                <span>Speak With an Advisor</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('support', 'about')}
                className="inline-flex items-center gap-2 rounded-lg border border-line-strong bg-surface-elevated px-5 py-2.5 text-sm font-semibold text-ink-2 transition-colors hover:border-accent hover:text-ink"
              >
                <span>About Hibir Travel</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
