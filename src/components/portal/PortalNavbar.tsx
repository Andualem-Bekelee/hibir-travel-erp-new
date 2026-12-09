import { useState } from 'react';
import {
  CalendarCheck,
  Globe2,
  LayoutDashboard,
  LogOut,
  Menu,
  User,
  X,
} from 'lucide-react';
import type { PortalCustomerUser } from '../../types/erp';
import { ThemeSelector } from '../ui/ThemeSelector';

export type PortalPage =
  | 'home'
  | 'tours'
  | 'tour-detail'
  | 'hotels'
  | 'flights-cars'
  | 'bookings'
  | 'support'
  | 'login';

interface PortalNavbarProps {
  currentPage: PortalPage;
  onNavigate: (page: PortalPage) => void;
  customer: PortalCustomerUser | null;
  bookingsCount: number;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onLogout: () => void;
  onOpenErp: () => void;
  onOpenForeignBranch: () => void;
}

const NAV_LINKS: Array<{ id: PortalPage; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'tours', label: 'Tours' },
  { id: 'hotels', label: 'Hotels' },
  { id: 'flights-cars', label: 'Flights & Cars' },
  { id: 'support', label: 'Support' },
];

export default function PortalNavbar({
  currentPage,
  onNavigate,
  customer,
  bookingsCount,
  onOpenAuth,
  onLogout,
  onOpenErp,
  onOpenForeignBranch,
}: PortalNavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (page: PortalPage) => {
    onNavigate(page);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-header/90 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Wordmark with official Hibir logo */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 text-left focus:outline-none whitespace-nowrap shrink-0"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#B2D235]/50 bg-surface-elevated p-1.5">
            <img
              src="/assets/aistudio/hibir-logo_ea574db4.png"
              alt="ሂብር ኢትዮጵያ ጉዞዎች"
              referrerPolicy="no-referrer"
              className="h-full w-full object-contain"
            />
          </span>
          <span className="whitespace-nowrap font-display text-base font-bold tracking-tight text-ink sm:text-lg">
            ሂብር <span className="text-[#8BAE18]">ኢትዮጵያ ጉዞዎች</span>
          </span>
        </button>

        {/* Zone 2: Primary Single-Line Navigation */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          {NAV_LINKS.map((link) => {
            const active =
              currentPage === link.id || (link.id === 'tours' && currentPage === 'tour-detail');
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleNav(link.id)}
                className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-surface-elevated text-ink font-semibold border border-line'
                    : 'text-muted hover:bg-surface-elevated/70 hover:text-ink'
                }`}
              >
                {link.label}
              </button>
            );
          })}
          {customer && (
            <button
              type="button"
              onClick={() => handleNav('bookings')}
              className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                currentPage === 'bookings'
                  ? 'bg-surface-elevated text-ink font-semibold border border-line'
                  : 'text-muted hover:bg-surface-elevated/70 hover:text-ink'
              }`}
            >
              My Bookings{bookingsCount > 0 ? ` (${bookingsCount})` : ''}
            </button>
          )}
        </nav>

        {/* Zone 3: Theme Switcher, Foreign Branch, Staff ERP & Customer Account CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <ThemeSelector compact />

          <button
            type="button"
            onClick={onOpenForeignBranch}
            className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#8BAE18]/45 bg-[#B2D235]/15 px-3 py-2 text-xs font-bold text-[#8BAE18] transition-colors hover:bg-[#B2D235] hover:text-black lg:inline-flex"
          >
            <Globe2 className="h-3.5 w-3.5" />
            <span>Foreign Branch</span>
          </button>

          <button
            type="button"
            onClick={onOpenErp}
            className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg border border-line-strong bg-surface-alt px-3 py-2 text-xs font-semibold text-ink-2 transition-colors hover:border-[#8BAE18] hover:text-ink md:inline-flex"
          >
            <LayoutDashboard className="h-3.5 w-3.5 text-[#8BAE18]" />
            <span>Staff ERP</span>
          </button>

          {customer ? (
            <div className="hidden items-center gap-2 md:flex">
              <button
                type="button"
                onClick={() => handleNav('bookings')}
                className="flex items-center gap-2 rounded-lg border border-line bg-surface-elevated px-3 py-1.5 text-sm font-medium text-ink-2 transition-colors hover:border-accent"
              >
                <User className="h-4 w-4 text-accent" />
                <span className="max-w-[130px] truncate">{customer.fullName}</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                title="Sign out"
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-muted transition-colors hover:bg-surface-elevated hover:text-ink"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="hidden items-center gap-2 whitespace-nowrap rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover md:inline-flex"
            >
              <User className="h-4 w-4" />
              <span>Sign In / Register</span>
            </button>
          )}

          {/* Mobile Menu Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface-alt text-ink md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-line bg-surface px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => {
              const active =
                currentPage === link.id || (link.id === 'tours' && currentPage === 'tour-detail');
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => handleNav(link.id)}
                  className={`rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
                    active ? 'bg-surface-hover text-ink' : 'text-ink-3 hover:bg-surface-elevated'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleNav('bookings')}
              className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
                currentPage === 'bookings'
                  ? 'bg-surface-hover text-ink'
                  : 'text-ink-3 hover:bg-surface-elevated'
              }`}
            >
              <CalendarCheck className="h-4 w-4" />
              <span>My Bookings{customer && bookingsCount > 0 ? ` (${bookingsCount})` : ''}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenForeignBranch();
              }}
              className="flex items-center gap-2 rounded-lg border border-[#8BAE18]/40 bg-[#B2D235]/15 px-3 py-2.5 text-left text-sm font-semibold text-[#8BAE18] hover:bg-[#B2D235]/25"
            >
              <Globe2 className="h-4 w-4" />
              <span>Foreign Branch Portal (ሂብር ኢትዮጵያ ጉዞዎች)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenErp();
              }}
              className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-accent hover:bg-surface-elevated"
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>Staff ERP Dashboard</span>
            </button>
          </div>

          <div className="mt-4 border-t border-line pt-4">
            {customer ? (
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-ink">{customer.fullName}</p>
                  <p className="text-xs text-muted">{customer.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onLogout();
                    setMobileOpen(false);
                  }}
                  className="rounded-lg border border-line-strong bg-surface-elevated px-3 py-1.5 text-xs font-semibold text-ink-2"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth('login');
                  }}
                  className="rounded-lg border border-line-strong bg-surface-elevated px-3 py-2 text-sm font-semibold text-ink"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth('register');
                  }}
                  className="rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-accent-contrast"
                >
                  Create Account
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
