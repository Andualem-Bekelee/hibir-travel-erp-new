import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  APILoadingStatus,
  AdvancedMarker,
  InfoWindow,
  Map,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  ArrowRight,
  Compass,
  Loader2,
  MapPin,
  Navigation,
  Search,
  Star,
  X,
} from 'lucide-react';
import { useTheme } from '../../lib/theme';

export interface MapLocationPreset {
  id: string;
  label: string;
  subtitle: string;
  searchQuery: string;
  ctaLabel?: string;
}

interface ResolvedMapPlace {
  presetId: string;
  label: string;
  subtitle: string;
  placeId: string;
  displayName: string;
  formattedAddress: string;
  location: google.maps.LatLngLiteral;
  viewport?: google.maps.LatLngBounds | null;
  rating?: number | null;
}

interface RouteSummary {
  destinationLabel: string;
  distanceKm: number;
  durationText: string;
}

interface EthiopiaExplorerMapProps {
  title: string;
  eyebrow?: string;
  description?: string;
  presets: MapLocationPreset[];
  enableSearch?: boolean;
  enableRouteFromAddis?: boolean;
  mapHeightClass?: string;
  onActionClick?: (preset: MapLocationPreset, resolved: ResolvedMapPlace) => void;
}

// Session-only in-memory place cache (clears on reload, zero persistent storage)
const sessionPlaceCache: Record<string, ResolvedMapPlace> = {};

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('QuotaExceeded') ||
    msg.includes('429')
  );
}

function formatDurationMs(durationMillis: number): string {
  const totalMinutes = Math.max(1, Math.round(durationMillis / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours === 0) return `${mins} min`;
  return mins > 0 ? `${hours} hr ${mins} min` : `${hours} hr`;
}

function toLatLngLiteral(
  loc: google.maps.LatLng | google.maps.LatLngLiteral
): google.maps.LatLngLiteral {
  return {
    lat: typeof loc.lat === 'function' ? loc.lat() : loc.lat,
    lng: typeof loc.lng === 'function' ? loc.lng() : loc.lng,
  };
}

function ExplorerMapInner({
  presets,
  enableSearch = true,
  enableRouteFromAddis = true,
  mapHeightClass = 'h-[420px] lg:h-[500px]',
  onActionClick,
}: Omit<EthiopiaExplorerMapProps, 'title' | 'eyebrow' | 'description'>) {
  const map = useMap();
  const { isLight } = useTheme();
  const placesLib = useMapsLibrary('places');
  const routesLib = useMapsLibrary('routes');
  const apiStatus = useApiLoadingStatus();
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [originMarkerRef, originMarker] = useAdvancedMarkerRef();

  const [selectedPresetId, setSelectedPresetId] = useState<string>(presets[0]?.id ?? '');
  const [activePlace, setActivePlace] = useState<ResolvedMapPlace | null>(null);
  const [addisOriginPlace, setAddisOriginPlace] = useState<ResolvedMapPlace | null>(null);
  const [infoWindowOpen, setInfoWindowOpen] = useState(false);
  const [originInfoOpen, setOriginInfoOpen] = useState(false);
  const [resolvingPlace, setResolvingPlace] = useState(false);
  const [placeError, setPlaceError] = useState('');

  // Autocomplete state
  const [searchInput, setSearchInput] = useState('');
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [searchingSuggestions, setSearchingSuggestions] = useState(false);
  const [autocompleteError, setAutocompleteError] = useState('');
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const lastAutocompleteKeyRef = useRef<string | null>(null);

  // Route polyline & state (all imperative SDK objects stored in useRef)
  const routePolylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastPlaceKeyRef = useRef<string | null>(null);
  const placeRequestIdRef = useRef(0);
  const lastRouteKeyRef = useRef<string | null>(null);
  const routeRequestIdRef = useRef(0);
  const [computingRoute, setComputingRoute] = useState(false);
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const [routeError, setRouteError] = useState('');

  const clearPolylines = useCallback(() => {
    routePolylinesRef.current.forEach((line) => line.setMap(null));
    routePolylinesRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearPolylines();
    };
  }, [clearPolylines]);

  const focusMapOnPlace = useCallback(
    (resolved: ResolvedMapPlace) => {
      if (!map) return;
      if (resolved.viewport) {
        map.fitBounds(resolved.viewport);
      } else {
        map.panTo(resolved.location);
        map.setZoom(11);
      }
    },
    [map]
  );

  const resolvePlaceByText = useCallback(
    async (
      query: string,
      presetId: string,
      label: string,
      subtitle: string
    ): Promise<ResolvedMapPlace | null> => {
      const cacheKey = query.trim().toLowerCase();
      if (sessionPlaceCache[cacheKey]) {
        return {
          ...sessionPlaceCache[cacheKey],
          presetId,
          label,
          subtitle,
        };
      }
      if (!placesLib) return null;

      const response = await placesLib.Place.searchByText({
        textQuery: query,
        fields: ['id', 'displayName', 'formattedAddress', 'location', 'viewport', 'rating'],
        maxResultCount: 1,
        language: 'en',
        region: 'ET',
      });

      const first = response.places?.[0];
      if (!first || !first.location) {
        return null;
      }

      const resolved: ResolvedMapPlace = {
        presetId,
        label,
        subtitle,
        placeId: first.id ?? cacheKey,
        displayName: first.displayName ?? label,
        formattedAddress: first.formattedAddress ?? 'Ethiopia',
        location: toLatLngLiteral(first.location),
        viewport: first.viewport ?? null,
        rating: first.rating ?? null,
      };
      sessionPlaceCache[cacheKey] = resolved;
      return resolved;
    },
    [placesLib]
  );

  // Resolve selected preset when presets change or selection changes
  useEffect(() => {
    const preset = presets.find((p) => p.id === selectedPresetId) ?? presets[0];
    if (!preset || !placesLib) return;

    const requestKey = `${preset.id}::${preset.searchQuery}`;
    if (lastPlaceKeyRef.current === requestKey && activePlace?.presetId === preset.id) {
      return;
    }

    const cached = sessionPlaceCache[preset.searchQuery.trim().toLowerCase()];
    if (cached) {
      const hydrated: ResolvedMapPlace = {
        ...cached,
        presetId: preset.id,
        label: preset.label,
        subtitle: preset.subtitle,
      };
      lastPlaceKeyRef.current = requestKey;
      setActivePlace(hydrated);
      setInfoWindowOpen(true);
      setOriginInfoOpen(false);
      setPlaceError('');
      clearPolylines();
      setRouteSummary(null);
      setRouteError('');
      setAddisOriginPlace(null);
      focusMapOnPlace(hydrated);
      return;
    }

    let cancelled = false;
    const reqId = ++placeRequestIdRef.current;
    lastPlaceKeyRef.current = requestKey;
    setResolvingPlace(true);
    setPlaceError('');
    clearPolylines();
    setRouteSummary(null);
    setRouteError('');
    setAddisOriginPlace(null);

    resolvePlaceByText(preset.searchQuery, preset.id, preset.label, preset.subtitle)
      .then((resolved) => {
        if (cancelled || reqId !== placeRequestIdRef.current) return;
        if (!resolved) {
          setPlaceError(`Could not locate "${preset.label}" on Google Maps.`);
          return;
        }
        setActivePlace(resolved);
        setInfoWindowOpen(true);
        setOriginInfoOpen(false);
        focusMapOnPlace(resolved);
      })
      .catch((err: unknown) => {
        if (cancelled || reqId !== placeRequestIdRef.current) return;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setPlaceError(
          err instanceof Error ? err.message : 'Unable to load destination details from Google Maps.'
        );
      })
      .finally(() => {
        if (!cancelled && reqId === placeRequestIdRef.current) {
          setResolvingPlace(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    presets,
    selectedPresetId,
    placesLib,
    activePlace?.presetId,
    resolvePlaceByText,
    focusMapOnPlace,
    clearPolylines,
  ]);

  // Debounced Places (New) Autocomplete suggestions
  useEffect(() => {
    if (!enableSearch || !placesLib) return;
    const trimmed = searchInput.trim();
    if (trimmed.length < 2) {
      lastAutocompleteKeyRef.current = null;
      setSuggestions([]);
      setAutocompleteError('');
      setSearchingSuggestions(false);
      return;
    }

    if (lastAutocompleteKeyRef.current === trimmed) return;

    let cancelled = false;
    let completed = false;
    const timerId = window.setTimeout(() => {
      if (cancelled) return;
      lastAutocompleteKeyRef.current = trimmed;
      const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new AutocompleteSessionToken();
      }
      setSearchingSuggestions(true);
      setAutocompleteError('');

      AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: trimmed,
        sessionToken: sessionTokenRef.current,
        includedRegionCodes: ['ET'],
        language: 'en',
        region: 'ET',
      })
        .then((res) => {
          if (cancelled) return;
          completed = true;
          setSuggestions(res.suggestions ?? []);
          setSearchingSuggestions(false);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          completed = true;
          setSuggestions([]);
          setSearchingSuggestions(false);
          if (isQuotaError(err)) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
          setAutocompleteError(
            err instanceof Error ? err.message : 'Place search is temporarily unavailable.'
          );
        });
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
      if (!completed && lastAutocompleteKeyRef.current === trimmed) {
        lastAutocompleteKeyRef.current = null;
      }
    };
  }, [enableSearch, placesLib, searchInput]);

  const handleSelectSuggestion = async (
    suggestion: google.maps.places.AutocompleteSuggestion
  ) => {
    if (!placesLib || !suggestion.placePrediction) return;
    const place = suggestion.placePrediction.toPlace();
    setResolvingPlace(true);
    setPlaceError('');
    clearPolylines();
    setRouteSummary(null);
    setRouteError('');
    setAddisOriginPlace(null);

    try {
      await place.fetchFields({
        fields: ['id', 'displayName', 'formattedAddress', 'location', 'viewport', 'rating'],
      });
      sessionTokenRef.current = null;
      lastAutocompleteKeyRef.current = null;
      setSearchInput('');
      setSuggestions([]);

      if (!place.location) {
        setPlaceError('Selected place has no map coordinates available.');
        return;
      }

      const resolved: ResolvedMapPlace = {
        presetId: `custom-${place.id || Date.now()}`,
        label: place.displayName ?? 'Selected Ethiopian Place',
        subtitle: 'Custom Search Result',
        placeId: place.id ?? String(Date.now()),
        displayName: place.displayName ?? 'Selected Ethiopian Place',
        formattedAddress: place.formattedAddress ?? 'Ethiopia',
        location: toLatLngLiteral(place.location),
        viewport: place.viewport ?? null,
        rating: place.rating ?? null,
      };
      setSelectedPresetId(resolved.presetId);
      setActivePlace(resolved);
      setInfoWindowOpen(true);
      setOriginInfoOpen(false);
      focusMapOnPlace(resolved);
    } catch (err: unknown) {
      if (isQuotaError(err)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      setPlaceError(err instanceof Error ? err.message : 'Failed to load place details.');
    } finally {
      setResolvingPlace(false);
    }
  };

  const handleSearchSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    if (!trimmed || !placesLib) return;
    if (suggestions.length > 0) {
      await handleSelectSuggestion(suggestions[0]);
      return;
    }

    setResolvingPlace(true);
    setPlaceError('');
    clearPolylines();
    setRouteSummary(null);
    setRouteError('');
    setAddisOriginPlace(null);

    try {
      const resolved = await resolvePlaceByText(
        trimmed,
        `search-${trimmed}`,
        trimmed,
        'Search Result'
      );
      if (!resolved) {
        setPlaceError(`No matching location found for "${trimmed}".`);
        return;
      }
      setSuggestions([]);
      setSelectedPresetId(resolved.presetId);
      setActivePlace(resolved);
      setInfoWindowOpen(true);
      setOriginInfoOpen(false);
      focusMapOnPlace(resolved);
    } catch (err: unknown) {
      if (isQuotaError(err)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      setPlaceError(err instanceof Error ? err.message : 'Unable to search location.');
    } finally {
      setResolvingPlace(false);
    }
  };

  const handleComputeRouteFromAddis = async () => {
    if (!activePlace || !routesLib || !placesLib || !map) return;

    const reqKey = `ADD->${activePlace.placeId}`;
    if (lastRouteKeyRef.current === reqKey && routeSummary) return;

    const reqId = ++routeRequestIdRef.current;
    lastRouteKeyRef.current = reqKey;
    setComputingRoute(true);
    setRouteError('');
    clearPolylines();

    try {
      const origin = await resolvePlaceByText(
        'Addis Ababa, Ethiopia',
        'origin-addis',
        'Addis Ababa',
        'Departure Hub'
      );
      if (reqId !== routeRequestIdRef.current) return;
      if (!origin) {
        setRouteError('Could not resolve Addis Ababa starting point.');
        return;
      }

      const response = await routesLib.Route.computeRoutes({
        origin: origin.location,
        destination: activePlace.location,
        travelMode: 'DRIVING',
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      });
      if (reqId !== routeRequestIdRef.current) return;

      const route = response.routes?.[0];
      if (!route) {
        setRouteError('No driving route is available between Addis Ababa and this destination.');
        return;
      }

      const lines = route.createPolylines();
      lines.forEach((line: google.maps.Polyline) => {
        line.setOptions({
          strokeColor: '#00A86B',
          strokeOpacity: 0.95,
          strokeWeight: 4,
        });
        line.setMap(map);
      });
      routePolylinesRef.current = lines;
      setAddisOriginPlace(origin);

      if (route.viewport) {
        map.fitBounds(route.viewport);
      }

      const distanceKm = Math.round((route.distanceMeters ?? 0) / 1000);
      const durationText = formatDurationMs(route.durationMillis ?? 0);
      setRouteSummary({
        destinationLabel: activePlace.displayName,
        distanceKm,
        durationText,
      });
    } catch (err: unknown) {
      if (reqId !== routeRequestIdRef.current) return;
      if (isQuotaError(err)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      setRouteError(
        err instanceof Error ? err.message : 'Unable to load route data. Please check your network.'
      );
    } finally {
      if (reqId === routeRequestIdRef.current) {
        setComputingRoute(false);
      }
    }
  };

  const activePreset = presets.find((p) => p.id === activePlace?.presetId);
  const isAddisActive =
    activePlace?.displayName.toLowerCase().includes('addis ababa') ||
    activePlace?.formattedAddress.toLowerCase().startsWith('addis ababa');

  if (apiStatus === APILoadingStatus.FAILED || apiStatus === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="rounded-2xl border border-warn-border/35 bg-warn-bg/50 p-6 text-sm text-warn-text">
        Unable to load Google Maps right now. You can still browse all Ethiopian destinations and
        itineraries above.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-line bg-surface shadow-xl shadow-black/30 lg:grid-cols-12">
      {/* Left Sidebar: Place Search & Destination Presets */}
      <div className="flex flex-col justify-between border-b border-line bg-surface-alt p-5 lg:col-span-5 lg:border-b-0 lg:border-r">
        <div className="space-y-4">
          {enableSearch && (
            <div className="relative">
              <form onSubmit={(e) => void handleSearchSubmit(e)} className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search Ethiopian city, landmark, or hotel..."
                  aria-label="Search Ethiopian destinations on map"
                  className="w-full rounded-xl border border-line-strong bg-surface py-2.5 pl-9 pr-9 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
                />
                {searchInput && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setSearchInput('');
                      setSuggestions([]);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:text-ink"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </form>

              {autocompleteError && (
                <p className="mt-1.5 text-xs text-bad-text">{autocompleteError}</p>
              )}

              {(searchingSuggestions || suggestions.length > 0) && (
                <div className="absolute left-0 right-0 top-full z-30 mt-1.5 overflow-hidden rounded-xl border border-line-strong bg-surface shadow-2xl shadow-black/50">
                  {searchingSuggestions ? (
                    <div className="flex items-center gap-2 px-3.5 py-2.5 text-xs text-muted">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
                      <span>Searching Ethiopia places...</span>
                    </div>
                  ) : (
                    <ul className="max-h-56 divide-y divide-line overflow-y-auto">
                      {suggestions.map((suggestion) => {
                        const pred = suggestion.placePrediction;
                        if (!pred) return null;
                        return (
                          <li key={pred.placeId || pred.text.text}>
                            <button
                              type="button"
                              onClick={() => void handleSelectSuggestion(suggestion)}
                              className="flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left text-xs text-ink-2 transition-colors hover:bg-surface-elevated hover:text-ink"
                            >
                              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                              <span>{pred.text.text}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Destination / Stop List */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              Select Pin Location ({presets.length})
            </p>
            <div className="mt-2.5 grid max-h-[260px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-1">
              {presets.map((preset) => {
                const isSelected = preset.id === selectedPresetId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setSelectedPresetId(preset.id)}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                      isSelected
                        ? 'border-accent bg-surface shadow-sm ring-1 ring-accent/40'
                        : 'border-line bg-surface/70 hover:border-line-strong hover:bg-surface-elevated'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{preset.label}</p>
                      <p className="truncate text-xs text-muted">{preset.subtitle}</p>
                    </div>
                    <MapPin
                      className={`h-4 w-4 shrink-0 ${
                        isSelected ? 'text-accent' : 'text-subtle'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Active Place Card & Route Summary */}
        <div className="mt-4 border-t border-line pt-4">
          {placeError ? (
            <p className="text-xs text-bad-text">{placeError}</p>
          ) : activePlace ? (
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-bold text-ink">
                    {activePlace.displayName}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">{activePlace.formattedAddress}</p>
                </div>
                {typeof activePlace.rating === 'number' && (
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#D4AF37] tabular-nums">
                    <Star className="h-3.5 w-3.5 fill-current" />
                    {activePlace.rating.toFixed(1)}
                  </span>
                )}
              </div>

              {routeSummary && (
                <div className="rounded-lg border border-ok-border/35 bg-ok-bg/60 px-3 py-2 text-xs text-ok-text">
                  Drive from Addis Ababa to <strong className="text-ink">{routeSummary.destinationLabel}</strong>:{' '}
                  <span className="font-semibold text-ok-text tabular-nums">
                    {routeSummary.distanceKm} km · {routeSummary.durationText}
                  </span>
                </div>
              )}

              {routeError && <p className="text-xs text-bad-text">{routeError}</p>}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {enableRouteFromAddis && !isAddisActive && (
                  <button
                    type="button"
                    disabled={computingRoute || !routesLib}
                    onClick={() => void handleComputeRouteFromAddis()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-surface-elevated px-3 py-1.5 text-xs font-semibold text-ink-2 transition-colors hover:border-accent hover:text-ok-text disabled:opacity-60"
                  >
                    {computingRoute ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
                    ) : (
                      <Navigation className="h-3.5 w-3.5 text-accent" />
                    )}
                    <span>
                      {computingRoute ? 'Calculating Route...' : 'Drive Route from Addis Ababa'}
                    </span>
                  </button>
                )}

                {activePreset && onActionClick && (
                  <button
                    type="button"
                    onClick={() => onActionClick(activePreset, activePlace)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
                  >
                    <span>{activePreset.ctaLabel || 'Explore Packages'}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-muted">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
              <span>Locating destination on Google Maps...</span>
            </div>
          )}
        </div>
      </div>

      {/* Right Interactive Google Map */}
      <div className={`relative w-full bg-surface-alt lg:col-span-7 ${mapHeightClass}`}>
        <Map
          mapId="DEMO_MAP_ID"
          colorScheme={isLight ? 'LIGHT' : 'DARK'}
          defaultCenter={{ lat: 22.54992, lng: 0 }}
          defaultZoom={3}
          gestureHandling="cooperative"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          style={{ width: '100%', height: '100%' }}
        >
          {addisOriginPlace && (
            <>
              <AdvancedMarker
                ref={originMarkerRef}
                position={addisOriginPlace.location}
                title={addisOriginPlace.displayName}
                onClick={() => setOriginInfoOpen(true)}
              >
                <Pin background="#0B1F3A" borderColor="#D4AF37" glyphColor="#D4AF37" />
              </AdvancedMarker>
              {originInfoOpen && originMarker && (
                <InfoWindow anchor={originMarker} onCloseClick={() => setOriginInfoOpen(false)}>
                  <div className="max-w-[200px] text-xs text-[#0B1F3A]">
                    <p className="font-bold">{addisOriginPlace.displayName}</p>
                    <p className="mt-0.5 text-slate-600">Hibir Departure Hub</p>
                  </div>
                </InfoWindow>
              )}
            </>
          )}

          {activePlace && (
            <>
              <AdvancedMarker
                ref={markerRef}
                position={activePlace.location}
                title={activePlace.displayName}
                onClick={() => setInfoWindowOpen(true)}
              >
                <Pin background="#00A86B" borderColor="#0B1F3A" glyphColor="#FFFFFF" />
              </AdvancedMarker>

              {infoWindowOpen && marker && (
                <InfoWindow
                  anchor={marker}
                  maxWidth={260}
                  onCloseClick={() => setInfoWindowOpen(false)}
                >
                  <div className="p-0.5 text-[#0B1F3A]">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#00A86B]">
                      {activePlace.subtitle}
                    </p>
                    <p className="mt-0.5 font-display text-sm font-bold">
                      {activePlace.displayName}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">{activePlace.formattedAddress}</p>
                    {activePreset && onActionClick && (
                      <button
                        type="button"
                        onClick={() => onActionClick(activePreset, activePlace)}
                        className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-[#00A86B] hover:text-[#0B1F3A]"
                      >
                        <span>{activePreset.ctaLabel || 'Explore Packages'}</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </InfoWindow>
              )}
            </>
          )}
        </Map>

        {resolvingPlace && (
          <div className="pointer-events-none absolute left-3 top-3 z-10 flex items-center gap-1.5 rounded-lg border border-line-strong bg-surface-alt/95 px-3 py-1.5 text-xs font-semibold text-ink shadow-sm">
            <Compass className="h-3.5 w-3.5 animate-spin text-accent" />
            <span>Pinning location...</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function EthiopiaExplorerMap({
  title,
  eyebrow = 'Interactive Travel Map',
  description,
  presets,
  enableSearch = true,
  enableRouteFromAddis = true,
  mapHeightClass,
  onActionClick,
}: EthiopiaExplorerMapProps) {
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

  return (
    <div>
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-warn-text">
            {eyebrow}
          </p>
          <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {title}
          </h2>
          {description && (
            <p className="mt-1.5 max-w-2xl text-sm text-muted">{description}</p>
          )}
        </div>
      </div>

      {!apiKey ? (
        <div className="rounded-2xl border border-line bg-surface p-6 text-sm text-muted">
          Google Maps key is not configured yet. Add <code className="font-mono text-ink-2">VITE_GOOGLE_MAPS_API_KEY</code> to
          view the interactive Ethiopia destination map.
        </div>
      ) : (
        <ExplorerMapInner
          presets={presets}
          enableSearch={enableSearch}
          enableRouteFromAddis={enableRouteFromAddis}
          mapHeightClass={mapHeightClass}
          onActionClick={onActionClick}
        />
      )}
    </div>
  );
}
