import {
  BarChart3,
  Briefcase,
  Building2,
  Car,
  Compass,
  CreditCard,
  Globe2,
  Layers,
  MapPin,
  Plane,
  Users,
  X,
} from 'lucide-react';
import type { ComponentType } from 'react';
import type { StaffPermissions, StaffSessionUser } from '../types/erp';

export type NavSectionId =
  | 'dashboard'
  | 'crm'
  | 'packages'
  | 'flights'
  | 'hotels'
  | 'fleet'
  | 'operations'
  | 'finance'
  | 'hrm'
  | 'extensions';

interface NavItem {
  id: NavSectionId;
  label: string;
  group: 'Core Modules' | 'Agency Extensions';
  icon: ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Reporting & Dashboard', group: 'Core Modules', icon: BarChart3 },
  { id: 'crm', label: 'CRM & Inquiries', group: 'Core Modules', icon: Users },
  { id: 'packages', label: 'Tour Packages', group: 'Core Modules', icon: Compass },
  { id: 'flights', label: 'Flights & Tickets', group: 'Core Modules', icon: Plane },
  { id: 'hotels', label: 'Hotel Reservations', group: 'Core Modules', icon: Building2 },
  { id: 'fleet', label: 'Fleet & Transport', group: 'Core Modules', icon: Car },
  { id: 'operations', label: 'Tour Operations', group: 'Core Modules', icon: MapPin },
  { id: 'finance', label: 'Accounting & Finance', group: 'Core Modules', icon: CreditCard },
  { id: 'hrm', label: 'Human Resources', group: 'Core Modules', icon: Briefcase },
  { id: 'extensions', label: 'Agency Modules', group: 'Agency Extensions', icon: Layers },
];

interface SidebarProps {
  active: NavSectionId;
  onSelect: (id: NavSectionId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenStorefront: () => void;
  onOpenForeignBranch?: () => void;
  permissions?: StaffPermissions;
  currentUser?: StaffSessionUser | null;
}

export function Sidebar({
  active,
  onSelect,
  mobileOpen,
  onCloseMobile,
  onOpenStorefront,
  onOpenForeignBranch,
  permissions,
  currentUser,
}: SidebarProps) {
  const canViewModule = (id: NavSectionId) =>
    !permissions || Boolean(permissions.modules[id]?.view);

  const coreItems = NAV_ITEMS.filter((i) => i.group === 'Core Modules' && canViewModule(i.id));
  const extItems = NAV_ITEMS.filter((i) => i.group === 'Agency Extensions' && canViewModule(i.id));

  const navContent = (
    <div className="flex h-full flex-col border-r border-line bg-surface">
      <div className="flex h-14 items-center justify-between border-b border-line px-4">
        <button
          type="button"
          onClick={() => {
            onSelect('dashboard');
            onCloseMobile();
          }}
          className="flex items-center gap-2 text-left font-semibold tracking-tight text-ink whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#B2D235]"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line-strong bg-surface-elevated p-1">
            <img
              src="/assets/aistudio/hibir-logo_ea574db4.png"
              alt="ሂብር ኢትዮጵያ ጉዞዎች"
              referrerPolicy="no-referrer"
              className="h-full w-full object-contain"
            />
          </span>
          <span className="text-sm font-bold text-ink">ሂብር ኢትዮጵያ ጉዞዎች</span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="rounded-md p-1 text-muted hover:bg-surface-hover hover:text-ink lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="ERP Modules">
        <div>
          <p className="px-3 pb-2 text-xs font-medium text-subtle">Core Modules</p>
          <ul className="space-y-0.5">
            {coreItems.map((item) => {
              const Icon = item.icon;
              const isActive = active === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(item.id);
                      onCloseMobile();
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'border border-ok-border/35 bg-ok-bg/60 text-ok-text'
                        : 'border border-transparent text-muted hover:bg-surface-elevated hover:text-ink'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${isActive ? 'text-ok-text' : 'text-subtle'}`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="border-t border-line pt-4">
          <p className="px-3 pb-2 text-xs font-medium text-subtle">Agency Extensions</p>
          <ul className="space-y-0.5">
            {extItems.map((item) => {
              const Icon = item.icon;
              const isActive = active === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(item.id);
                      onCloseMobile();
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'border border-ok-border/35 bg-ok-bg/60 text-ok-text'
                        : 'border border-transparent text-muted hover:bg-surface-elevated hover:text-ink'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${isActive ? 'text-ok-text' : 'text-subtle'}`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                </li>
              );
            })}
            <li>
              <button
                type="button"
                onClick={() => {
                  onOpenStorefront();
                  onCloseMobile();
                }}
                className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface-elevated hover:text-ink whitespace-nowrap"
              >
                <Globe2 className="h-4 w-4 shrink-0 text-subtle" />
                <span className="truncate">Online Booking Portal</span>
              </button>
            </li>
            {onOpenForeignBranch && (
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onOpenForeignBranch();
                    onCloseMobile();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-md border border-[#B2D235]/50 bg-[#B2D235]/15 px-3 py-2 text-sm font-semibold text-ink transition-colors hover:bg-[#B2D235]/25 whitespace-nowrap"
                >
                  <Globe2 className="h-4 w-4 shrink-0 text-ok-text" />
                  <span className="truncate">Foreign Branch Portal</span>
                </button>
              </li>
            )}
          </ul>
        </div>
      </nav>

      <div className="border-t border-line px-5 py-3 text-xs text-subtle">
        <p className="font-medium text-ink-2 truncate">
          {currentUser ? currentUser.fullName : 'Hibir Ethiopia Tours'}
        </p>
        <p className="mt-0.5 truncate">
          {currentUser ? `${currentUser.role} · ${currentUser.branch}` : 'Addis Ababa HQ · Multi-Branch'}
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 lg:block">{navContent}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="fixed inset-0 bg-black/80 backdrop-blur-xs" onClick={onCloseMobile} />
          <aside className="relative z-10 w-64 max-w-[80vw]">{navContent}</aside>
        </div>
      )}
    </>
  );
}
