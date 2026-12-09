import { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Check, ChevronDown, Menu, Search, Shield, UserCheck, X } from 'lucide-react';
import type {
  Customer,
  Employee,
  FlightBooking,
  Hotel,
  HotelReservation,
  Invoice,
  LeaveRequest,
  NotificationLog,
  OnlineBookingRequest,
  StaffPermissions,
  StaffSessionUser,
  StaffSwitcherEntry,
  TourOperation,
  TourPackage,
  Vehicle,
  VisaApplication,
} from '../types/erp';
import type { NavSectionId } from './Sidebar';
import { ALL_MODULES } from '../lib/rbac';
import { apiPatch } from '../lib/api';
import { ThemeSelector } from './ui/ThemeSelector';

interface SearchResult {
  id: string;
  module: NavSectionId;
  moduleLabel: string;
  title: string;
  subtitle: string;
}

interface AlertItem {
  id: string;
  module: NavSectionId;
  category: string;
  title: string;
  detail: string;
  timestamp: string;
  severity: 'info' | 'warning' | 'urgent';
  notificationLogId?: string;
  logStatus?: 'Queued' | 'Sent';
}

interface HeaderBarProps {
  activeLabel: string;
  onOpenMobile: () => void;
  onNavigate: (nav: NavSectionId) => void;
  onOpenRolesTab: () => void;
  currentUser: StaffSessionUser | null;
  permissions: StaffPermissions;
  switcherList: StaffSwitcherEntry[];
  canSwitchStaff: boolean;
  isPreviewingStaff: boolean;
  onSwitchStaff: (employeeId: string) => Promise<void>;
  onReturnAdmin: () => Promise<void>;
  onReload: () => Promise<void>;
  customers: Customer[];
  packages: TourPackage[];
  flights: FlightBooking[];
  hotels: Hotel[];
  hotelReservations: HotelReservation[];
  operations: TourOperation[];
  invoices: Invoice[];
  employees: Employee[];
  leaves: LeaveRequest[];
  vehicles: Vehicle[];
  visas: VisaApplication[];
  onlineBookings: OnlineBookingRequest[];
  notifications: NotificationLog[];
}

export function HeaderBar({
  activeLabel,
  onOpenMobile,
  onNavigate,
  onOpenRolesTab,
  currentUser,
  permissions,
  switcherList,
  canSwitchStaff,
  isPreviewingStaff,
  onSwitchStaff,
  onReturnAdmin,
  onReload,
  customers,
  packages,
  flights,
  hotels,
  hotelReservations,
  operations,
  invoices,
  employees,
  leaves,
  vehicles,
  visas,
  onlineBookings,
  notifications,
}: HeaderBarProps) {
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [busyNotifId, setBusyNotifId] = useState('');

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const searchWrapRef = useRef<HTMLDivElement | null>(null);
  const notifWrapRef = useRef<HTMLDivElement | null>(null);
  const profileWrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchFocused(true);
      } else if (e.key === 'Escape') {
        setSearchFocused(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchWrapRef.current && !searchWrapRef.current.contains(target)) {
        setSearchFocused(false);
      }
      if (notifWrapRef.current && !notifWrapRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (profileWrapRef.current && !profileWrapRef.current.contains(target)) {
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  const searchResults = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const results: SearchResult[] = [];
    const pushIf = (item: SearchResult) => {
      if (results.length < 10 && permissions.modules[item.module]?.view) {
        results.push(item);
      }
    };

    for (const op of operations) {
      if (
        op.tourCode.toLowerCase().includes(q) ||
        op.groupName.toLowerCase().includes(q) ||
        op.leaderName.toLowerCase().includes(q) ||
        op.packageName.toLowerCase().includes(q) ||
        (op.travelers ?? []).some((t) => t.toLowerCase().includes(q))
      ) {
        pushIf({
          id: `op-${op.id}`,
          module: 'operations',
          moduleLabel: 'Tour Operations',
          title: `${op.tourCode} · ${op.groupName}`,
          subtitle: `${op.startDate} → ${op.endDate} · ${op.status} · Guide: ${op.assignedGuide}`,
        });
      }
    }

    for (const cust of customers) {
      if (
        cust.fullName.toLowerCase().includes(q) ||
        cust.email.toLowerCase().includes(q) ||
        cust.passportNumber.toLowerCase().includes(q) ||
        cust.opportunityTitle.toLowerCase().includes(q)
      ) {
        pushIf({
          id: `cust-${cust.id}`,
          module: 'crm',
          moduleLabel: 'CRM & Inquiries',
          title: cust.fullName,
          subtitle: `${cust.customerType} · ${cust.leadStatus} · ${cust.opportunityTitle}`,
        });
      }
    }

    for (const flt of flights) {
      if (
        flt.pnr.toLowerCase().includes(q) ||
        flt.passengerName.toLowerCase().includes(q) ||
        flt.flightNumber.toLowerCase().includes(q) ||
        flt.passportNumber.toLowerCase().includes(q)
      ) {
        pushIf({
          id: `flt-${flt.id}`,
          module: 'flights',
          moduleLabel: 'Flights & Tickets',
          title: `${flt.pnr} · ${flt.passengerName}`,
          subtitle: `${flt.airline} ${flt.flightNumber} · ${flt.origin} → ${flt.destination}`,
        });
      }
    }

    for (const res of hotelReservations) {
      if (
        res.reservationCode.toLowerCase().includes(q) ||
        res.hotelName.toLowerCase().includes(q) ||
        res.guestName.toLowerCase().includes(q)
      ) {
        pushIf({
          id: `hres-${res.id}`,
          module: 'hotels',
          moduleLabel: 'Hotel Reservations',
          title: `${res.reservationCode} · ${res.hotelName}`,
          subtitle: `Guest: ${res.guestName} · ${res.roomsCount} ${res.roomType} · ${res.checkStatus}`,
        });
      }
    }

    for (const h of hotels) {
      if (h.name.toLowerCase().includes(q) || h.city.toLowerCase().includes(q)) {
        pushIf({
          id: `htl-${h.id}`,
          module: 'hotels',
          moduleLabel: 'Partner Hotels',
          title: h.name,
          subtitle: `${h.city}, ${h.country} · ${h.availableRooms}/${h.totalRooms} rooms available`,
        });
      }
    }

    for (const pkg of packages) {
      if (
        pkg.name.toLowerCase().includes(q) ||
        pkg.code.toLowerCase().includes(q) ||
        pkg.destinations.some((d) => d.toLowerCase().includes(q))
      ) {
        pushIf({
          id: `pkg-${pkg.id}`,
          module: 'packages',
          moduleLabel: 'Tour Packages',
          title: `${pkg.code} · ${pkg.name}`,
          subtitle: `${pkg.category} · ${pkg.durationDays} days · $${pkg.priceUsd}`,
        });
      }
    }

    for (const inv of invoices) {
      if (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.customerName.toLowerCase().includes(q) ||
        inv.reference.toLowerCase().includes(q)
      ) {
        pushIf({
          id: `inv-${inv.id}`,
          module: 'finance',
          moduleLabel: 'Accounting & Finance',
          title: `${inv.invoiceNumber} · ${inv.customerName}`,
          subtitle: `Due ${inv.dueDate} · $${inv.totalUsd} · ${inv.status}`,
        });
      }
    }

    for (const emp of employees) {
      if (
        emp.fullName.toLowerCase().includes(q) ||
        emp.employeeCode.toLowerCase().includes(q) ||
        emp.role.toLowerCase().includes(q)
      ) {
        pushIf({
          id: `emp-${emp.id}`,
          module: 'hrm',
          moduleLabel: 'Human Resources',
          title: `${emp.employeeCode} · ${emp.fullName}`,
          subtitle: `${emp.role} · ${emp.branch} · ${emp.attendanceToday}`,
        });
      }
    }

    return results;
  }, [
    query,
    permissions,
    operations,
    customers,
    flights,
    hotelReservations,
    hotels,
    packages,
    invoices,
    employees,
  ]);

  const alerts = useMemo<AlertItem[]>(() => {
    const items: AlertItem[] = [];

    if (permissions.modules.extensions?.view) {
      for (const n of notifications) {
        items.push({
          id: `log-${n.id}`,
          module: 'extensions',
          category: `${n.triggerType} (${n.channel})`,
          title: n.subject,
          detail: `To: ${n.recipient}`,
          timestamp: n.scheduledFor,
          severity: n.status === 'Queued' ? 'warning' : 'info',
          notificationLogId: n.id,
          logStatus: n.status,
        });
      }
      for (const wb of onlineBookings) {
        if (wb.status === 'Pending Review') {
          items.push({
            id: `web-${wb.id}`,
            module: 'extensions',
            category: 'Online Booking Request',
            title: `${wb.requestCode} · ${wb.customerName}`,
            detail: `${wb.packageName} (${wb.travelersCount} pax)`,
            timestamp: wb.preferredDate,
            severity: 'warning',
          });
        }
      }
      for (const v of visas) {
        if (v.status === 'Submitted' || v.status === 'Processing') {
          items.push({
            id: `visa-${v.id}`,
            module: 'extensions',
            category: 'Visa Desk',
            title: `${v.applicantName} — ${v.destinationCountry}`,
            detail: `${v.visaType} · Status: ${v.status}`,
            timestamp: v.appointmentDate,
            severity: 'info',
          });
        }
      }
    }

    if (permissions.modules.finance?.view) {
      for (const inv of invoices) {
        if (inv.status === 'Unpaid' || inv.status === 'Overdue' || inv.status === 'Partial') {
          const bal = Math.max(0, inv.totalUsd - inv.paidUsd);
          items.push({
            id: `fin-${inv.id}`,
            module: 'finance',
            category: 'Receivable Balance',
            title: `${inv.invoiceNumber} · ${inv.customerName}`,
            detail: `$${bal.toLocaleString()} outstanding (${inv.status})`,
            timestamp: `Due ${inv.dueDate}`,
            severity: inv.status === 'Overdue' || inv.status === 'Unpaid' ? 'urgent' : 'warning',
          });
        }
      }
    }

    if (permissions.modules.hrm?.view || permissions.canApproveLeavesAndPayroll) {
      for (const lv of leaves) {
        if (lv.status === 'Pending') {
          items.push({
            id: `lv-${lv.id}`,
            module: 'hrm',
            category: 'Leave Approval',
            title: `${lv.employeeName} (${lv.days} days)`,
            detail: `${lv.leaveType} · ${lv.startDate} → ${lv.endDate}`,
            timestamp: 'Pending Review',
            severity: 'warning',
          });
        }
      }
    }

    if (permissions.modules.fleet?.view) {
      for (const veh of vehicles) {
        if (veh.status === 'Maintenance') {
          items.push({
            id: `veh-${veh.id}`,
            module: 'fleet',
            category: 'Fleet Maintenance',
            title: `${veh.plateNumber} · ${veh.model}`,
            detail: `Currently in workshop maintenance`,
            timestamp: `Next service ${veh.nextServiceKm} km`,
            severity: 'info',
          });
        }
      }
    }

    return items.filter((a) => !dismissedIds.includes(a.id));
  }, [
    permissions,
    notifications,
    onlineBookings,
    visas,
    invoices,
    leaves,
    vehicles,
    dismissedIds,
  ]);

  const unreadCount = alerts.filter((a) => a.logStatus !== 'Sent').length;
  const permittedModulesCount = ALL_MODULES.filter((m) => permissions.modules[m.id]?.view).length;

  const handleMarkNotificationSent = async (item: AlertItem) => {
    if (!item.notificationLogId) return;
    setBusyNotifId(item.id);
    try {
      await apiPatch(`/api/extensions/notifications/${item.notificationLogId}`, { status: 'Sent' });
      await onReload();
    } finally {
      setBusyNotifId('');
    }
  };

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-line bg-header px-4 sm:px-6">
      {/* Left Zone: Mobile menu + Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0 shrink-0">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Open navigation menu"
          className="rounded-md p-1.5 text-muted hover:bg-surface-elevated hover:text-ink lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2 text-sm truncate">
          <span className="hidden sm:inline text-subtle">Hibir Ethiopia ERP</span>
          <span className="hidden sm:inline text-line-strong" aria-hidden="true">/</span>
          <span className="font-medium text-ink truncate max-w-[160px] sm:max-w-[220px]">
            {activeLabel}
          </span>
        </div>
      </div>

      {/* Center Zone: Global ERP Header Search Bar */}
      <div ref={searchWrapRef} className="relative flex-1 max-w-md">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-subtle" />
          <input
            ref={searchInputRef}
            type="search"
            value={query}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchFocused(true);
            }}
            placeholder="Search tours, clients, PNRs, hotels, invoices..."
            aria-label="Global ERP search"
            className="w-full rounded-md border border-line-strong bg-surface-alt py-1.5 pl-8 pr-14 text-xs text-ink placeholder:text-subtle focus:border-accent focus:bg-surface focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2 rounded p-0.5 text-muted hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <span className="pointer-events-none absolute right-2.5 hidden sm:inline font-mono text-[10px] text-subtle">
              ⌘K
            </span>
          )}
        </div>

        {searchFocused && query.trim() !== '' && (
          <div className="absolute left-0 right-0 top-full mt-1.5 overflow-hidden rounded-lg border border-line bg-surface shadow-2xl z-30">
            {searchResults.length === 0 ? (
              <div className="px-4 py-5 text-center text-xs text-muted">
                No permitted records matching &ldquo;{query}&rdquo;.
              </div>
            ) : (
              <ul className="max-h-80 divide-y divide-line/80 overflow-y-auto">
                {searchResults.map((res) => (
                  <li key={res.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate(res.module);
                        setSearchFocused(false);
                        setQuery('');
                      }}
                      className="flex w-full items-start justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-surface-elevated"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-ink">{res.title}</p>
                        <p className="mt-0.5 truncate text-[11px] text-muted">{res.subtitle}</p>
                      </div>
                      <span className="shrink-0 text-[11px] font-medium text-ok-text whitespace-nowrap">
                        {res.moduleLabel}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Right Zone: Color Theme Selector, Notifications, Active Staff Role Switcher, Primary CTA */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        <ThemeSelector compact />

        {/* Notifications Bell */}
        <div ref={notifWrapRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            aria-label="Open notifications"
            className="relative flex h-8 w-8 items-center justify-center rounded-md border border-line-strong bg-surface-elevated text-ink-3 hover:bg-surface-hover hover:text-ink"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent px-1 font-mono text-[10px] font-semibold text-accent-contrast tabular-nums">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-full mt-1.5 w-80 sm:w-96 overflow-hidden rounded-lg border border-line bg-surface shadow-2xl z-30">
              <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
                <div>
                  <h3 className="text-xs font-semibold text-ink">Notifications & Alerts</h3>
                  <p className="text-[11px] text-muted tabular-nums">
                    {unreadCount} active alerts across permitted modules
                  </p>
                </div>
                {alerts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setDismissedIds((prev) => [...prev, ...alerts.map((a) => a.id)])}
                    className="text-[11px] font-medium text-ok-text hover:underline whitespace-nowrap"
                  >
                    Clear all
                  </button>
                )}
              </div>

              {alerts.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-muted">
                  All caught up. No pending alerts right now.
                </div>
              ) : (
                <ul className="max-h-80 divide-y divide-line/80 overflow-y-auto">
                  {alerts.map((item) => (
                    <li key={item.id} className="px-4 py-3 hover:bg-surface-elevated/70">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onNavigate(item.module);
                            setNotifOpen(false);
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <span
                              className={`font-medium ${
                                item.severity === 'urgent'
                                  ? 'text-bad-text'
                                  : item.severity === 'warning'
                                    ? 'text-warn-text'
                                    : 'text-muted'
                              }`}
                            >
                              {item.category}
                            </span>
                            <span className="text-subtle" aria-hidden="true">·</span>
                            <span className="font-mono text-subtle tabular-nums">{item.timestamp}</span>
                          </div>
                          <p className="mt-0.5 truncate text-xs font-medium text-ink">{item.title}</p>
                          <p className="mt-0.5 truncate text-[11px] text-muted">{item.detail}</p>
                        </button>
                        <div className="flex shrink-0 items-center gap-1">
                          {item.notificationLogId &&
                            item.logStatus === 'Queued' &&
                            permissions.modules.extensions?.manage && (
                              <button
                                type="button"
                                disabled={busyNotifId === item.id}
                                onClick={() => void handleMarkNotificationSent(item)}
                                title="Mark notification sent"
                                className="rounded border border-ok-border/35 bg-ok-bg/50 px-1.5 py-0.5 text-[10px] font-medium text-ok-text hover:opacity-90 whitespace-nowrap"
                              >
                                Send
                              </button>
                            )}
                          <button
                            type="button"
                            onClick={() => setDismissedIds((prev) => [...prev, item.id])}
                            aria-label="Dismiss notification"
                            className="rounded p-1 text-muted hover:bg-surface-hover hover:text-ink"
                          >
                            <Check className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Staff User & Role Switcher */}
        <div ref={profileWrapRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2 rounded-md border border-line-strong bg-surface-elevated px-2.5 py-1.5 text-left text-xs hover:bg-surface-hover whitespace-nowrap shrink-0"
          >
            <UserCheck className="h-3.5 w-3.5 text-ok-text shrink-0" />
            <span className="hidden md:inline font-medium text-ink max-w-[130px] truncate">
              {currentUser?.fullName ?? 'Staff User'}
            </span>
            <span className="hidden xl:inline text-subtle" aria-hidden="true">·</span>
            <span className="hidden xl:inline text-muted max-w-[120px] truncate">
              {currentUser?.role ?? 'Role'}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-muted shrink-0" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-full mt-1.5 w-72 overflow-hidden rounded-lg border border-line bg-surface shadow-2xl z-30">
              <div className="border-b border-line px-4 py-3">
                <p className="text-xs font-semibold text-ink">
                  {currentUser?.fullName ?? 'Staff Session'}
                </p>
                <p className="mt-0.5 text-[11px] text-muted">
                  {currentUser?.role} · {currentUser?.branch}
                </p>
                <p className="mt-1 text-[11px] text-muted tabular-nums">
                  Access: {permittedModulesCount} of {ALL_MODULES.length} modules
                </p>
              </div>

              {(permissions.canManageRoles || permissions.modules.hrm?.view) && (
                <div className="border-b border-line p-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenRolesTab();
                      setProfileOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs font-medium text-ink-2 hover:bg-surface-elevated"
                  >
                    <Shield className="h-3.5 w-3.5 text-ok-text" />
                    Manage Staff Roles & Permissions
                  </button>
                </div>
              )}

              {isPreviewingStaff && (
                <div className="border-b border-line bg-warn-bg/40 p-2">
                  <button
                    type="button"
                    onClick={() => {
                      void onReturnAdmin();
                      setProfileOpen(false);
                    }}
                    className="w-full rounded-md border border-warn-border/40 bg-surface-elevated px-2.5 py-1.5 text-xs font-medium text-warn-text hover:bg-surface-hover"
                  >
                    Return to Manager Session
                  </button>
                </div>
              )}

              {canSwitchStaff && switcherList.length > 0 && (
                <div className="p-2">
                  <p className="px-2 pb-1.5 text-[11px] font-medium text-subtle">
                    Switch Staff Account Preview
                  </p>
                  <ul className="max-h-56 space-y-0.5 overflow-y-auto">
                    {switcherList.map((staff) => {
                      const isCurrent = staff.id === currentUser?.id;
                      const suspended = staff.accessStatus === 'Suspended';
                      return (
                        <li key={staff.id}>
                          <button
                            type="button"
                            disabled={suspended || isCurrent}
                            onClick={() => {
                              void onSwitchStaff(staff.id);
                              setProfileOpen(false);
                            }}
                            className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs ${
                              isCurrent
                                ? 'border border-ok-border/30 bg-ok-bg/60 text-ok-text font-medium'
                                : suspended
                                  ? 'opacity-50 cursor-not-allowed text-subtle'
                                  : 'text-ink-3 hover:bg-surface-elevated hover:text-ink'
                            }`}
                          >
                            <span className="truncate">{staff.fullName}</span>
                            <span className="shrink-0 text-[11px] text-muted">
                              {suspended ? 'Suspended' : staff.role}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Primary Action */}
        {permissions.modules.operations?.manage && (
          <button
            type="button"
            onClick={() => onNavigate('operations')}
            className="hidden sm:inline-flex rounded-md bg-accent px-3.5 py-1.5 text-xs font-medium text-accent-contrast transition-colors hover:bg-accent-hover whitespace-nowrap shrink-0"
          >
            Schedule Tour
          </button>
        )}
      </div>
    </header>
  );
}
