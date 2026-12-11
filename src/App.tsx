import { useCallback, useEffect, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import ErpWorkspace from './components/ErpWorkspace';
import BookingHistoryView from './components/portal/BookingHistoryView';
import FlightsAndCarsView from './components/portal/FlightsAndCarsView';
import ForeignBranchPortal from './components/portal/ForeignBranchPortal';
import HomePage, { type PortalSearchIntent } from './components/portal/HomePage';
import HotelsCatalogView from './components/portal/HotelsCatalogView';
import LoginPage from './components/portal/LoginPage';
import PortalAuthModal from './components/portal/PortalAuthModal';
import PortalFooter from './components/portal/PortalFooter';
import PortalNavbar, { type PortalPage } from './components/portal/PortalNavbar';
import SupportPagesView from './components/portal/SupportPagesView';
import TourDetailView from './components/portal/TourDetailView';
import ToursView from './components/portal/ToursView';
import {
  clearCustomerSession,
  getStoredCustomerToken,
  getStoredDemoBookings,
  getStoredDemoCustomer,
  portalGet,
  saveStoredDemoBookings,
  setCustomerToken,
} from './lib/api';
import type {
  PortalBooking,
  PortalCatalogResponse,
  PortalCustomerUser,
  PortalHotelSummary,
  PortalTourPackage,
} from './types/erp';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

function isErpLocation(): boolean {
  const path = window.location.pathname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  return path.startsWith('/erp') || path.startsWith('/staff') || params.get('portal') === 'erp';
}

function isForeignBranchLocation(): boolean {
  const path = window.location.pathname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  return path.startsWith('/foreign-branch') || params.get('portal') === 'foreign-branch';
}

function getInitialPortalPage(): PortalPage {
  const path = window.location.pathname.toLowerCase();
  if (path.startsWith('/login') || path.startsWith('/register')) {
    return 'login';
  }
  return 'home';
}

export default function App() {
  const [showErp, setShowErp] = useState<boolean>(() => isErpLocation());
  const [showForeignBranch, setShowForeignBranch] = useState<boolean>(() => isForeignBranchLocation());
  const [currentPage, setCurrentPage] = useState<PortalPage>(() => getInitialPortalPage());
  const [loginMode, setLoginMode] = useState<'login' | 'register'>(() =>
    window.location.pathname.toLowerCase().startsWith('/register') ? 'register' : 'login'
  );
  const [catalog, setCatalog] = useState<PortalCatalogResponse | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');

  // Navigation context
  const [selectedTour, setSelectedTour] = useState<PortalTourPackage | null>(null);
  const [selectedHotel, setSelectedHotel] = useState<PortalHotelSummary | null>(null);
  const [tourSearchQuery, setTourSearchQuery] = useState('');
  const [hotelSearchQuery, setHotelSearchQuery] = useState('');
  const [flightsCarsTab, setFlightsCarsTab] = useState<'flights' | 'cars'>('flights');
  const [flightsCarsQuery, setFlightsCarsQuery] = useState('');
  const [preferredDate, setPreferredDate] = useState('2026-12-18');
  const [preferredGuests, setPreferredGuests] = useState(2);
  const [supportTab, setSupportTab] = useState<'about' | 'contact' | 'faq'>('about');

  // Customer account & booking history (sample client-side login)
  const [customer, setCustomer] = useState<PortalCustomerUser | null>(() =>
    getStoredDemoCustomer()
  );
  const [restoringSession, setRestoringSession] = useState<boolean>(() =>
    !getStoredDemoCustomer() && Boolean(getStoredCustomerToken())
  );
  const [bookings, setBookings] = useState<PortalBooking[]>(() =>
    getStoredDemoBookings<PortalBooking>()
  );
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | null>(null);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setShowErp(isErpLocation());
      setShowForeignBranch(isForeignBranchLocation());
      setCurrentPage(getInitialPortalPage());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const openErp = () => {
    window.history.pushState({}, '', '/erp');
    setShowForeignBranch(false);
    setShowErp(true);
    window.scrollTo({ top: 0 });
  };

  const openForeignBranch = () => {
    window.history.pushState({}, '', '/foreign-branch');
    setShowErp(false);
    setShowForeignBranch(true);
    window.scrollTo({ top: 0 });
  };

  const closeErp = () => {
    window.history.pushState({}, '', '/');
    setShowErp(false);
    setShowForeignBranch(false);
    window.scrollTo({ top: 0 });
  };

  const loadCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError('');
    try {
      const data = await portalGet<PortalCatalogResponse>('/api/portal/catalog');
      setCatalog(data);
    } catch (err) {
      setCatalogError(err instanceof Error ? err.message : 'Unable to load travel catalog.');
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  const loadMyBookings = useCallback(async () => {
    const storedToken = getStoredCustomerToken();
    if (!storedToken) {
      setBookings(getStoredDemoBookings<PortalBooking>());
      setBookingsLoading(false);
      return;
    }
    setBookingsLoading(true);
    try {
      const list = await portalGet<PortalBooking[]>('/api/portal/bookings');
      setBookings(list);
    } catch {
      setBookings(getStoredDemoBookings<PortalBooking>());
    } finally {
      setBookingsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (getStoredDemoCustomer()) {
      setRestoringSession(false);
      return;
    }
    const storedToken = getStoredCustomerToken();
    if (!storedToken) {
      setRestoringSession(false);
      return;
    }
    setCustomerToken(storedToken);
    let active = true;
    void (async () => {
      try {
        const res = await portalGet<{ user: PortalCustomerUser }>('/api/portal/me');
        if (!active) return;
        setCustomer(res.user);
        void loadMyBookings();
      } catch {
        if (!active) return;
        clearCustomerSession();
      } finally {
        if (active) {
          setRestoringSession(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [loadMyBookings]);

  const navigateTo = useCallback(
    (page: PortalPage, nextSupportTab?: 'about' | 'contact' | 'faq') => {
      if (nextSupportTab) {
        setSupportTab(nextSupportTab);
      }
      setCurrentPage(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handleSearchSubmit = (intent: PortalSearchIntent) => {
    setPreferredDate(intent.date || '2026-12-18');
    setPreferredGuests(Math.max(1, intent.guests || 2));
    if (intent.service === 'tours') {
      setTourSearchQuery(intent.query);
      navigateTo('tours');
    } else if (intent.service === 'hotels') {
      setHotelSearchQuery(intent.query);
      setSelectedHotel(null);
      navigateTo('hotels');
    } else if (intent.service === 'flights') {
      setFlightsCarsTab('flights');
      setFlightsCarsQuery(intent.query);
      navigateTo('flights-cars');
    } else {
      setFlightsCarsTab('cars');
      setFlightsCarsQuery(intent.query);
      navigateTo('flights-cars');
    }
  };

  const handleSelectTour = (pkg: PortalTourPackage) => {
    setSelectedTour(pkg);
    navigateTo('tour-detail');
  };

  const handleSelectHotelFromHome = (hotel: PortalHotelSummary) => {
    setSelectedHotel(hotel);
    setHotelSearchQuery('');
    navigateTo('hotels');
  };

  const openLoginPage = useCallback((mode: 'login' | 'register') => {
    setLoginMode(mode);
    setCurrentPage('login');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleAuthSuccess = (user: PortalCustomerUser) => {
    setCustomer(user);
    setAuthModalMode(null);
    void loadMyBookings();
    const path = window.location.pathname.toLowerCase();
    if (path.startsWith('/login') || path.startsWith('/register')) {
      window.history.replaceState({}, '', '/');
    }
    if (currentPage === 'login') {
      navigateTo('home');
    }
  };

  const handleLogout = () => {
    clearCustomerSession();
    setCustomer(null);
    setBookings([]);
    setLoginMode('login');
    navigateTo('home');
  };

  const handleBookingCreated = (booking: PortalBooking) => {
    if (customer) {
      setBookings((prev) => {
        const next = [booking, ...prev];
        saveStoredDemoBookings(next);
        return next;
      });
    }
  };

  const handleBookingUpdated = (updated: PortalBooking) => {
    setBookings((prev) => {
      const next = prev.map((b) => (b.id === updated.id ? updated : b));
      saveStoredDemoBookings(next);
      return next;
    });
  };

  if (showErp) {
    return (
      <ErpWorkspace
        onBackToWebsite={closeErp}
        onOpenForeignBranch={openForeignBranch}
      />
    );
  }

  if (showForeignBranch) {
    return (
      <ForeignBranchPortal
        onBackHome={closeErp}
        onOpenErp={openErp}
      />
    );
  }

  if (restoringSession) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-ink-2">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#D4AF37]/45 bg-surface-elevated p-2 shadow-sm">
          <img
            src="/assets/aistudio/hibir-logo_ea574db4.png"
            alt="Hibir Ethiopia Tours"
            referrerPolicy="no-referrer"
            className="h-full w-full object-contain"
          />
        </div>
        <p className="mt-4 font-display text-base font-bold text-ink">
          Hibir Ethiopia Tours
        </p>
        <p className="mt-1 text-xs text-muted">Verifying your traveler session...</p>
      </div>
    );
  }

  if (!customer) {
    return (
      <LoginPage
        key={`gate-${loginMode}`}
        initialMode={loginMode}
        onSuccess={handleAuthSuccess}
        onOpenErp={openErp}
        onOpenForeignBranch={openForeignBranch}
      />
    );
  }

  const portalShell = (
    <div className="flex min-h-screen flex-col bg-canvas text-ink-2">
      {gmpQuotaExceeded && (
        <div className="sticky top-0 z-50 border-b border-warn-border/35 bg-warn-bg px-4 py-2.5 text-center text-xs text-warn-text shadow-sm md:text-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-ink underline hover:text-accent"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      <PortalNavbar
        currentPage={currentPage}
        onNavigate={(p) => navigateTo(p)}
        customer={customer}
        bookingsCount={bookings.filter((b) => b.status !== 'Cancelled').length}
        onOpenAuth={(mode) => openLoginPage(mode)}
        onLogout={handleLogout}
        onOpenErp={openErp}
        onOpenForeignBranch={openForeignBranch}
      />

      <main className="flex-1">
        {catalogLoading && !catalog ? (
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="h-[460px] animate-pulse rounded-2xl border border-line bg-surface-elevated" />
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-64 animate-pulse rounded-xl border border-line bg-surface-elevated" />
              ))}
            </div>
          </div>
        ) : catalogError || !catalog ? (
          <div className="mx-auto max-w-2xl px-4 py-20 text-center">
            <h1 className="font-display text-2xl font-bold text-ink">
              Unable to Connect to Hibir Travel
            </h1>
            <p className="mt-2 text-sm text-muted">
              {catalogError || 'Please refresh the page to load Ethiopian destinations and fares.'}
            </p>
            <button
              type="button"
              onClick={() => void loadCatalog()}
              className="mt-5 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-contrast hover:bg-accent-hover"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            {currentPage === 'home' && (
              <HomePage
                packages={catalog.packages}
                hotels={catalog.hotels}
                onSearchSubmit={handleSearchSubmit}
                onSelectTour={handleSelectTour}
                onSelectHotel={handleSelectHotelFromHome}
                onNavigate={navigateTo}
              />
            )}

            {currentPage === 'tours' && (
              <ToursView
                key={`tours-${tourSearchQuery}`}
                packages={catalog.packages}
                initialSearch={tourSearchQuery}
                onSelectTour={handleSelectTour}
              />
            )}

            {currentPage === 'tour-detail' && selectedTour && (
              <TourDetailView
                key={selectedTour.id}
                pkg={selectedTour}
                customer={customer}
                initialDate={preferredDate}
                initialTravelers={preferredGuests}
                onBack={() => navigateTo('tours')}
                onBookingCreated={handleBookingCreated}
                onViewBookings={() => navigateTo('bookings')}
              />
            )}

            {currentPage === 'hotels' && (
              <HotelsCatalogView
                key={`hotels-${hotelSearchQuery}-${selectedHotel?.id ?? 'none'}`}
                hotels={catalog.hotels}
                customer={customer}
                initialSearch={hotelSearchQuery}
                initialDate={preferredDate}
                preselectedHotel={selectedHotel}
                onClearPreselected={() => setSelectedHotel(null)}
                onBookingCreated={handleBookingCreated}
                onViewBookings={() => navigateTo('bookings')}
              />
            )}

            {currentPage === 'flights-cars' && (
              <FlightsAndCarsView
                key={`fc-${flightsCarsTab}-${flightsCarsQuery}`}
                flights={catalog.flightsCatalog}
                vehicles={catalog.vehicles}
                customer={customer}
                initialTab={flightsCarsTab}
                initialQuery={flightsCarsQuery}
                initialDate={preferredDate}
                onBookingCreated={handleBookingCreated}
                onViewBookings={() => navigateTo('bookings')}
              />
            )}

            {currentPage === 'bookings' && (
              <BookingHistoryView
                customer={customer}
                bookings={bookings}
                loading={bookingsLoading}
                onOpenAuth={(mode) => openLoginPage(mode)}
                onNavigate={(p) => navigateTo(p)}
                onBookingUpdated={handleBookingUpdated}
              />
            )}

            {currentPage === 'support' && (
              <SupportPagesView
                key={`support-${supportTab}`}
                customer={customer}
                initialTab={supportTab}
              />
            )}

            {currentPage === 'login' && (
              <LoginPage
                key={`login-${loginMode}`}
                initialMode={loginMode}
                onSuccess={handleAuthSuccess}
                onBackHome={() => navigateTo('home')}
                onOpenErp={openErp}
                onOpenForeignBranch={openForeignBranch}
              />
            )}
          </>
        )}
      </main>

      <PortalFooter
        onNavigate={navigateTo}
        onOpenErp={openErp}
        onOpenForeignBranch={openForeignBranch}
      />

      {authModalMode && (
        <PortalAuthModal
          initialMode={authModalMode}
          onClose={() => setAuthModalMode(null)}
          onSuccess={handleAuthSuccess}
        />
      )}
    </div>
  );

  if (!MAPS_API_KEY) {
    return portalShell;
  }

  return (
    <APIProvider
      apiKey={MAPS_API_KEY}
      language="en"
      region="ET"
      libraries={['places', 'marker', 'routes']}
    >
      {portalShell}
    </APIProvider>
  );
}
