import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type {
  Branch,
  CommissionRule,
  Customer,
  DashboardSummary,
  Employee,
  FinanceTransaction,
  FleetLog,
  FlightBooking,
  ForeignBranchDispatch,
  Hotel,
  HotelReservation,
  Invoice,
  LeaveRequest,
  NotificationLog,
  OnlineBookingRequest,
  PayrollRecord,
  ProcurementOrder,
  RolePermissionTemplate,
  StaffPermissions,
  StaffSessionUser,
  StaffSwitcherEntry,
  Supplier,
  TourOperation,
  TourPackage,
  TravelDocument,
  Vehicle,
  VendorBill,
  VisaApplication,
} from '../types/erp';
import { apiGet, apiPost, setAuthToken } from '../lib/api';
import { DEFAULT_ROLE_TEMPLATES } from '../lib/rbac';
import { CrmView } from './CrmView';
import { DashboardView } from './DashboardView';
import { ExtensionsView } from './ExtensionsView';
import { FinanceView } from './FinanceView';
import { FleetView } from './FleetView';
import { FlightsView } from './FlightsView';
import { HeaderBar } from './HeaderBar';
import { HotelsView } from './HotelsView';
import { HrmView } from './HrmView';
import { OperationsView } from './OperationsView';
import { PackagesView } from './PackagesView';
import { NAV_ITEMS, Sidebar, type NavSectionId } from './Sidebar';

interface ErpWorkspaceProps {
  onBackToWebsite: () => void;
  onOpenForeignBranch?: () => void;
}

export default function ErpWorkspace({ onBackToWebsite, onOpenForeignBranch }: ErpWorkspaceProps) {
  const [active, setActive] = useState<NavSectionId>('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hrmInitialTab, setHrmInitialTab] = useState<'directory' | 'leaves' | 'payroll' | 'roles'>('directory');

  const [currentUser, setCurrentUser] = useState<StaffSessionUser | null>(null);
  const [switcherList, setSwitcherList] = useState<StaffSwitcherEntry[]>([]);
  const [adminReturnToken, setAdminReturnToken] = useState('');
  const [isPreviewingStaff, setIsPreviewingStaff] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);
  const [sessionError, setSessionError] = useState('');

  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [packages, setPackages] = useState<TourPackage[]>([]);
  const [flights, setFlights] = useState<FlightBooking[]>([]);
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [hotelReservations, setHotelReservations] = useState<HotelReservation[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [fleetLogs, setFleetLogs] = useState<FleetLog[]>([]);
  const [operations, setOperations] = useState<TourOperation[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [bills, setBills] = useState<VendorBill[]>([]);
  const [transactions, setTransactions] = useState<FinanceTransaction[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [payroll, setPayroll] = useState<PayrollRecord[]>([]);
  const [roleTemplates, setRoleTemplates] = useState<RolePermissionTemplate[]>([]);
  const [visas, setVisas] = useState<VisaApplication[]>([]);
  const [documents, setDocuments] = useState<TravelDocument[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [procurement, setProcurement] = useState<ProcurementOrder[]>([]);
  const [commissions, setCommissions] = useState<CommissionRule[]>([]);
  const [onlineBookings, setOnlineBookings] = useState<OnlineBookingRequest[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [notifications, setNotifications] = useState<NotificationLog[]>([]);
  const [foreignDispatches, setForeignDispatches] = useState<ForeignBranchDispatch[]>([]);

  const permissions: StaffPermissions =
    currentUser?.permissions ?? DEFAULT_ROLE_TEMPLATES[0].permissions;

  const loadPermittedData = useCallback(async (perms: StaffPermissions) => {
    setLoading(true);
    try {
      const m = perms.modules;
      const safe = <T,>(enabled: boolean, path: string, fallback: T): Promise<T> =>
        enabled ? apiGet<T>(path).catch(() => fallback) : Promise.resolve(fallback);

      const [
        dashRes,
        custRes,
        pkgRes,
        fltRes,
        htlRes,
        hresRes,
        vehRes,
        flogRes,
        opRes,
        invRes,
        billRes,
        trxRes,
        empRes,
        lvRes,
        payRes,
        roleRes,
        visRes,
        docRes,
        supRes,
        poRes,
        comRes,
        webRes,
        brRes,
        notRes,
        fbdRes,
      ] = await Promise.all([
        safe<DashboardSummary | null>(m.dashboard.view, '/api/dashboard', null),
        safe<Customer[]>(m.crm.view, '/api/crm/customers', []),
        safe<TourPackage[]>(m.packages.view || m.operations.view, '/api/packages', []),
        safe<FlightBooking[]>(m.flights.view, '/api/flights', []),
        safe<Hotel[]>(m.hotels.view, '/api/hotels', []),
        safe<HotelReservation[]>(m.hotels.view, '/api/hotel-reservations', []),
        safe<Vehicle[]>(m.fleet.view, '/api/fleet/vehicles', []),
        safe<FleetLog[]>(m.fleet.view, '/api/fleet/logs', []),
        safe<TourOperation[]>(m.operations.view, '/api/operations', []),
        safe<Invoice[]>(m.finance.view, '/api/finance/invoices', []),
        safe<VendorBill[]>(m.finance.view, '/api/finance/bills', []),
        safe<FinanceTransaction[]>(m.finance.view, '/api/finance/transactions', []),
        safe<Employee[]>(m.hrm.view || perms.canManageRoles, '/api/hrm/employees', []),
        safe<LeaveRequest[]>(m.hrm.view || perms.canApproveLeavesAndPayroll, '/api/hrm/leaves', []),
        safe<PayrollRecord[]>(m.hrm.view || perms.canApproveLeavesAndPayroll, '/api/hrm/payroll', []),
        safe<RolePermissionTemplate[]>(m.hrm.view || perms.canManageRoles, '/api/rbac/roles', []),
        safe<VisaApplication[]>(m.extensions.view, '/api/extensions/visas', []),
        safe<TravelDocument[]>(m.extensions.view, '/api/extensions/documents', []),
        safe<Supplier[]>(m.extensions.view, '/api/extensions/suppliers', []),
        safe<ProcurementOrder[]>(m.extensions.view, '/api/extensions/procurement', []),
        safe<CommissionRule[]>(m.extensions.view || m.finance.view, '/api/extensions/commissions', []),
        safe<OnlineBookingRequest[]>(m.extensions.view, '/api/extensions/onlineBookings', []),
        safe<Branch[]>(m.extensions.view, '/api/extensions/branches', []),
        safe<NotificationLog[]>(m.extensions.view, '/api/extensions/notifications', []),
        safe<ForeignBranchDispatch[]>(m.extensions.view, '/api/extensions/foreignDispatches', []),
      ]);

      setDashboard(dashRes);
      setCustomers(custRes);
      setPackages(pkgRes);
      setFlights(fltRes);
      setHotels(htlRes);
      setHotelReservations(hresRes);
      setVehicles(vehRes);
      setFleetLogs(flogRes);
      setOperations(opRes);
      setInvoices(invRes);
      setBills(billRes);
      setTransactions(trxRes);
      setEmployees(empRes);
      setLeaves(lvRes);
      setPayroll(payRes);
      setRoleTemplates(roleRes);
      setVisas(visRes);
      setDocuments(docRes);
      setSuppliers(supRes);
      setProcurement(poRes);
      setCommissions(comRes);
      setOnlineBookings(webRes);
      setBranches(brRes);
      setNotifications(notRes);
      setForeignDispatches(fbdRes);
    } finally {
      setLoading(false);
    }
  }, []);

  const bootstrapSession = useCallback(async () => {
    setSessionError('');
    try {
      const boot = await apiPost<{
        token: string;
        adminReturnToken?: string;
        user: StaffSessionUser;
        switcherList: StaffSwitcherEntry[];
      }>('/api/auth/bootstrap', {});
      setAuthToken(boot.token);
      setCurrentUser(boot.user);
      setSwitcherList(boot.switcherList);
      if (boot.adminReturnToken) {
        setAdminReturnToken(boot.adminReturnToken);
      }
      setIsPreviewingStaff(false);
      setSessionReady(true);
      await loadPermittedData(boot.user.permissions);
    } catch (err) {
      setSessionError(err instanceof Error ? err.message : 'Unable to start ERP session.');
      setLoading(false);
    }
  }, [loadPermittedData]);

  useEffect(() => {
    void bootstrapSession();
  }, [bootstrapSession]);

  const reloadCurrentSession = useCallback(async () => {
    try {
      const me = await apiGet<{ user: StaffSessionUser; switcherList: StaffSwitcherEntry[] }>('/api/auth/me');
      setCurrentUser(me.user);
      setSwitcherList(me.switcherList);
      await loadPermittedData(me.user.permissions);
    } catch {
      await bootstrapSession();
    }
  }, [bootstrapSession, loadPermittedData]);

  const handleSwitchStaff = async (employeeId: string) => {
    const res = await apiPost<{
      token: string;
      user: StaffSessionUser;
      switcherList: StaffSwitcherEntry[];
    }>('/api/auth/switch-staff', {
      employeeId,
      returnToken: adminReturnToken || undefined,
    });
    setAuthToken(res.token);
    setCurrentUser(res.user);
    setSwitcherList(res.switcherList);
    setIsPreviewingStaff(!res.user.permissions.canManageRoles);

    if (!res.user.permissions.modules[active]?.view) {
      const firstPermitted = NAV_ITEMS.find((item) => res.user.permissions.modules[item.id]?.view);
      if (firstPermitted) {
        setActive(firstPermitted.id);
      }
    }
    await loadPermittedData(res.user.permissions);
  };

  const handleReturnAdmin = async () => {
    if (!adminReturnToken) {
      await bootstrapSession();
      return;
    }
    setAuthToken(adminReturnToken);
    setIsPreviewingStaff(false);
    await reloadCurrentSession();
  };

  const activeLabel = NAV_ITEMS.find((i) => i.id === active)?.label ?? 'Dashboard';

  if (sessionError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
        <div className="max-w-md rounded-xl border border-line bg-surface p-6 text-center shadow-2xl">
          <h1 className="text-lg font-semibold text-ink">Staff ERP Session Unavailable</h1>
          <p className="mt-2 text-sm text-muted">{sessionError}</p>
          <div className="mt-5 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => void bootstrapSession()}
              className="rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={onBackToWebsite}
              className="rounded-lg border border-line-strong bg-surface-elevated px-4 py-2 text-xs font-semibold text-ink-2 transition-colors hover:bg-surface-hover"
            >
              Back to Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!sessionReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-muted">
        Loading Hibir Travel ERP Workspace...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-canvas text-ink-2">
      <Sidebar
        active={active}
        onSelect={(id) => {
          setHrmInitialTab('directory');
          setActive(id);
        }}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onOpenStorefront={onBackToWebsite}
        onOpenForeignBranch={onOpenForeignBranch}
        permissions={permissions}
        currentUser={currentUser}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between border-b border-line bg-header px-4 py-2 text-xs text-ink-3 sm:px-6">
          <span>Internal Operations & ERP Dashboard · All 10 Agency Modules</span>
          <button
            type="button"
            onClick={onBackToWebsite}
            className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface-elevated px-2.5 py-1 font-semibold text-ink transition-colors hover:bg-surface-hover"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Customer Website</span>
          </button>
        </div>

        <HeaderBar
          activeLabel={activeLabel}
          onOpenMobile={() => setMobileOpen(true)}
          onNavigate={(nav) => {
            setHrmInitialTab('directory');
            setActive(nav);
          }}
          onOpenRolesTab={() => {
            setHrmInitialTab('roles');
            setActive('hrm');
          }}
          currentUser={currentUser}
          permissions={permissions}
          switcherList={switcherList}
          canSwitchStaff={Boolean(permissions.canManageRoles || adminReturnToken)}
          isPreviewingStaff={isPreviewingStaff}
          onSwitchStaff={handleSwitchStaff}
          onReturnAdmin={handleReturnAdmin}
          onReload={reloadCurrentSession}
          customers={customers}
          packages={packages}
          flights={flights}
          hotels={hotels}
          hotelReservations={hotelReservations}
          operations={operations}
          invoices={invoices}
          employees={employees}
          leaves={leaves}
          vehicles={vehicles}
          visas={visas}
          onlineBookings={onlineBookings}
          notifications={notifications}
        />

        <main className="flex-1 p-4 sm:p-6">
          {active === 'dashboard' && (
            <DashboardView
              data={dashboard}
              loading={loading}
              onRefresh={() => void reloadCurrentSession()}
              onNavigate={(section) => setActive(section)}
            />
          )}

          {active === 'crm' && (
            <CrmView customers={customers} onReload={() => void reloadCurrentSession()} />
          )}

          {active === 'packages' && (
            <PackagesView packages={packages} onReload={() => void reloadCurrentSession()} />
          )}

          {active === 'flights' && (
            <FlightsView flights={flights} onReload={() => void reloadCurrentSession()} />
          )}

          {active === 'hotels' && (
            <HotelsView
              hotels={hotels}
              reservations={hotelReservations}
              flights={flights}
              onReload={() => void reloadCurrentSession()}
            />
          )}

          {active === 'fleet' && (
            <FleetView
              vehicles={vehicles}
              logs={fleetLogs}
              onReload={() => void reloadCurrentSession()}
            />
          )}

          {active === 'operations' && (
            <OperationsView
              operations={operations}
              packages={packages}
              onReload={() => void reloadCurrentSession()}
            />
          )}

          {active === 'finance' && (
            <FinanceView
              invoices={invoices}
              bills={bills}
              transactions={transactions}
              commissions={commissions}
              onReload={() => void reloadCurrentSession()}
            />
          )}

          {active === 'hrm' && (
            <HrmView
              employees={employees}
              leaves={leaves}
              payroll={payroll}
              roleTemplates={roleTemplates}
              currentUser={currentUser}
              permissions={permissions}
              initialTab={hrmInitialTab}
              onReload={reloadCurrentSession}
              onSwitchStaff={handleSwitchStaff}
            />
          )}

          {active === 'extensions' && (
            <ExtensionsView
              visas={visas}
              documents={documents}
              suppliers={suppliers}
              procurement={procurement}
              commissions={commissions}
              onlineBookings={onlineBookings}
              branches={branches}
              notifications={notifications}
              foreignDispatches={foreignDispatches}
              packages={packages}
              onReload={() => void reloadCurrentSession()}
              onOpenStorefront={onBackToWebsite}
              onOpenForeignBranch={onOpenForeignBranch}
            />
          )}
        </main>
      </div>
    </div>
  );
}
