import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Globe2,
  LayoutDashboard,
  MapPin,
  Plane,
  RefreshCw,
  Search,
  Send,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  formatEtb,
  foreignGet,
  foreignPatch,
  foreignPost,
  setForeignBranchToken,
  uploadForeignImageDataUrl,
  uploadForeignImageFile,
} from '../../lib/api';
import { ImageUploadField } from '../ui/ImageUploadField';
import { ThemeSelector } from '../ui/ThemeSelector';
import type {
  Branch,
  Customer,
  ForeignBranchDispatch,
  TourPackage,
} from '../../types/erp';

interface ForeignBranchPortalProps {
  onBackHome: () => void;
  onOpenErp: () => void;
}

interface SessionResponse {
  token: string;
  activeBranch: Branch;
  foreignBranches: Branch[];
}

interface OverviewResponse {
  foreignBranches: Branch[];
  customers: Customer[];
  packages: TourPackage[];
  dispatches: ForeignBranchDispatch[];
}

export default function ForeignBranchPortal({
  onBackHome,
  onOpenErp,
}: ForeignBranchPortalProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [branches, setBranches] = useState<Branch[]>([]);
  const [activeBranchId, setActiveBranchId] = useState('');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [packages, setPackages] = useState<TourPackage[]>([]);
  const [dispatches, setDispatches] = useState<ForeignBranchDispatch[]>([]);

  // Customer search & selection
  const [customerQuery, setCustomerQuery] = useState('');
  const [customerFilter, setCustomerFilter] = useState<'All' | 'Group' | 'Individual' | 'Corporate'>('All');
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<string[]>([]);

  // Dispatch form
  const [dispatchType, setDispatchType] = useState<'Group' | 'Individual'>('Group');
  const [groupName, setGroupName] = useState('');
  const [leaderCustomerId, setLeaderCustomerId] = useState('');
  const [travelerCount, setTravelerCount] = useState('2');
  const [selectedPackageId, setSelectedPackageId] = useState('');
  const [arrivalDate, setArrivalDate] = useState('2026-12-22');
  const [departureDate, setDepartureDate] = useState('2026-12-29');
  const [flightNumber, setFlightNumber] = useState('ET 601 (DXB-ADD)');
  const [dispatchNotes, setDispatchNotes] = useState('');
  const [sendingDispatch, setSendingDispatch] = useState(false);

  // Add new foreign customer modal
  const [newCustomerOpen, setNewCustomerOpen] = useState(false);
  const [custName, setCustName] = useState('');
  const [custEmail, setCustEmail] = useState('');
  const [custPhone, setCustPhone] = useState('+971 ');
  const [custNationality, setCustNationality] = useState('United Arab Emirates');
  const [custPassport, setCustPassport] = useState('');
  const [custType, setCustType] = useState<Customer['customerType']>('Individual');
  const [custNotes, setCustNotes] = useState('');
  const [custPhotoUrl, setCustPhotoUrl] = useState('');
  const [savingCustomer, setSavingCustomer] = useState(false);
  const [previewImage, setPreviewImage] = useState<{ title: string; url: string } | null>(null);

  // Dispatch history filter
  const [dispatchFilter, setDispatchFilter] = useState<
    'All' | 'Group' | 'Individual' | 'Sent to HQ' | 'Received by HQ' | 'Scheduled'
  >('All');

  const loadOverview = useCallback(async (preferredBranchId?: string) => {
    setLoading(true);
    setError('');
    try {
      const session = await foreignPost<SessionResponse>('/api/foreign-branch/session', {
        branchId: preferredBranchId || undefined,
      });
      setForeignBranchToken(session.token);
      setActiveBranchId(session.activeBranch.id);

      const data = await foreignGet<OverviewResponse>('/api/foreign-branch/overview');
      setBranches(data.foreignBranches);
      setCustomers(data.customers);
      setPackages(data.packages);
      setDispatches(data.dispatches);
      if (data.packages.length > 0) {
        setSelectedPackageId((prev) => prev || data.packages[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to Foreign Branch Portal.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const activeBranch = useMemo(
    () => branches.find((b) => b.id === activeBranchId) ?? branches[0] ?? null,
    [branches, activeBranchId]
  );

  const filteredCustomers = useMemo(() => {
    const q = customerQuery.trim().toLowerCase();
    return customers.filter((c) => {
      if (customerFilter !== 'All' && c.customerType !== customerFilter) return false;
      if (!q) return true;
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.nationality.toLowerCase().includes(q) ||
        c.passportNumber.toLowerCase().includes(q)
      );
    });
  }, [customers, customerQuery, customerFilter]);

  const selectedCustomers = useMemo(
    () =>
      selectedCustomerIds
        .map((id) => customers.find((c) => c.id === id))
        .filter((c): c is Customer => Boolean(c)),
    [selectedCustomerIds, customers]
  );

  useEffect(() => {
    if (selectedCustomers.length > 0) {
      if (!selectedCustomerIds.includes(leaderCustomerId)) {
        setLeaderCustomerId(selectedCustomers[0].id);
      }
      setTravelerCount(String(Math.max(selectedCustomers.length, Number(travelerCount) || 1)));
    }
  }, [selectedCustomers, selectedCustomerIds, leaderCustomerId, travelerCount]);

  const toggleCustomerSelection = (id: string) => {
    setSelectedCustomerIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectFilteredCustomers = () => {
    const ids = filteredCustomers.map((c) => c.id);
    setSelectedCustomerIds((prev) => Array.from(new Set([...prev, ...ids])));
  };

  const handleRegisterCustomer = async (e: FormEvent) => {
    e.preventDefault();
    setSavingCustomer(true);
    setError('');
    try {
      const created = await foreignPost<Customer>('/api/foreign-branch/customers', {
        fullName: custName,
        email: custEmail,
        phone: custPhone,
        nationality: custNationality,
        passportNumber: custPassport || 'PENDING',
        customerType: custType,
        branchName: activeBranch?.managerName ?? 'Foreign Branch Officer',
        idDocumentImageUrl: custPhotoUrl || undefined,
        notes: custNotes,
      });
      setCustomers((prev) => [created, ...prev]);
      setSelectedCustomerIds((prev) => [created.id, ...prev]);
      setNewCustomerOpen(false);
      setCustName('');
      setCustEmail('');
      setCustPhone('+971 ');
      setCustPassport('');
      setCustNotes('');
      setCustPhotoUrl('');
      setNotice(`Registered ${created.fullName} and added to your selection.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register customer.');
    } finally {
      setSavingCustomer(false);
    }
  };

  const handleSendToHibir = async (e: FormEvent) => {
    e.preventDefault();
    if (selectedCustomerIds.length === 0) {
      setError('Please select at least one customer from the directory before sending.');
      return;
    }
    setSendingDispatch(true);
    setError('');
    setNotice('');
    try {
      const res = await foreignPost<{ created: ForeignBranchDispatch[] }>(
        '/api/foreign-branch/dispatches',
        {
          branchId: activeBranch?.id ?? 'br-5',
          dispatchType,
          customerIds: selectedCustomerIds,
          groupName: dispatchType === 'Group' ? groupName : undefined,
          leaderCustomerId: dispatchType === 'Group' ? leaderCustomerId : undefined,
          travelerCount: dispatchType === 'Group' ? Number(travelerCount) || selectedCustomerIds.length : 1,
          packageId: selectedPackageId,
          packageName: packages.find((p) => p.id === selectedPackageId)?.name,
          arrivalDate,
          departureDate,
          flightNumber,
          notes: dispatchNotes,
        }
      );
      setDispatches((prev) => [...res.created, ...prev]);
      setSelectedCustomerIds([]);
      setGroupName('');
      setDispatchNotes('');
      const codes = res.created.map((d) => d.dispatchCode).join(', ');
      setNotice(
        dispatchType === 'Group'
          ? `Group dispatch ${codes} sent to Hibir Travel Addis Ababa HQ.`
          : `Sent ${res.created.length} individual traveler dispatch${res.created.length > 1 ? 'es' : ''} (${codes}) to Hibir Travel HQ.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send dispatch to Hibir Travel.');
    } finally {
      setSendingDispatch(false);
    }
  };

  const handleCancelDispatch = async (id: string) => {
    setError('');
    try {
      const updated = await foreignPatch<ForeignBranchDispatch>(
        `/api/foreign-branch/dispatches/${id}/status`,
        { status: 'Cancelled' }
      );
      setDispatches((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update dispatch status.');
    }
  };

  const filteredDispatches = useMemo(() => {
    return dispatches.filter((d) => {
      if (dispatchFilter === 'All') return true;
      if (dispatchFilter === 'Group' || dispatchFilter === 'Individual') {
        return d.dispatchType === dispatchFilter;
      }
      return d.status === dispatchFilter;
    });
  }, [dispatches, dispatchFilter]);

  const groupDispatchesCount = dispatches.filter((d) => d.dispatchType === 'Group').length;
  const individualDispatchesCount = dispatches.filter((d) => d.dispatchType === 'Individual').length;
  const totalTravelersSent = dispatches
    .filter((d) => d.status !== 'Cancelled')
    .reduce((sum, d) => sum + d.travelerCount, 0);

  return (
    <div className="min-h-screen bg-canvas text-ink-2">
      {/* Brand Header anchored in the Hibir leaf logo & lime-olive palette */}
      <header className="sticky top-0 z-30 border-b border-[#B2D235]/45 bg-header/95 text-ink backdrop-blur-md">
        <div className="mx-auto flex h-[74px] max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-elevated p-1.5 shadow-sm">
              <img
                src="/assets/aistudio/hibir-logo_ea574db4.png"
                alt="ሂብር ኢትዮጵያ ጉዞዎች logo"
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <h1 className="truncate font-display text-lg font-bold tracking-tight text-ink sm:text-xl">
                ሂብር ኢትዮጵያ ጉዞዎች
              </h1>
              <p className="truncate text-xs font-medium text-ok-text">
                Hibir Ethiopia Tours · Foreign Branch Dispatch Portal
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <ThemeSelector compact />
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-line-strong bg-surface-elevated px-3 py-2 text-xs font-semibold text-ink-2 transition-colors hover:border-[#B2D235] hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Main Website</span>
              <span className="sm:hidden">Home</span>
            </button>
            <button
              type="button"
              onClick={onOpenErp}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#B2D235] px-3.5 py-2 text-xs font-bold text-black transition-colors hover:bg-[#C3E04B]"
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              <span>HQ Staff ERP</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-7 sm:px-6 lg:px-8">
        {/* Foreign Branch Identity & KPI Bar */}
        <section className="rounded-2xl border border-[#B2D235]/40 bg-surface p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 border-b border-line pb-5 md:flex-row md:items-center">
            <div className="flex items-start gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#B2D235]/45 bg-[#B2D235]/15 text-ok-text">
                <Globe2 className="h-5 w-5" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-ok-text">
                  <span>{activeBranch?.code ?? 'FBR-DXB'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeBranch?.city ?? 'Dubai'}, {activeBranch?.country ?? 'United Arab Emirates'}</span>
                  <span aria-hidden="true">·</span>
                  <span>Branch Lead: {activeBranch?.managerName ?? 'Rahel Tesfaye'}</span>
                </div>
                <h2 className="mt-1 font-display text-xl font-bold text-ink">
                  Select Foreign Branch Customers & Dispatch to Hibir Travel HQ
                </h2>
                <p className="mt-0.5 text-sm text-muted">
                  Choose travelers below and forward them to Addis Ababa headquarters either as a coordinated group or as individual departures.
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {branches.length > 1 && (
                <select
                  value={activeBranchId}
                  onChange={(e) => void loadOverview(e.target.value)}
                  aria-label="Select foreign branch desk"
                  className="rounded-lg border border-line-strong bg-surface-alt px-3 py-2 text-xs font-semibold text-ink focus:border-[#B2D235] focus:outline-none"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.code} · {b.city}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={() => setNewCustomerOpen(true)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#B2D235]/50 bg-[#B2D235]/15 px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:bg-[#B2D235]/25"
              >
                <UserPlus className="h-3.5 w-3.5 text-ok-text" />
                <span>Add Foreign Customer</span>
              </button>
              <button
                type="button"
                onClick={() => void loadOverview(activeBranchId)}
                disabled={loading}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-line-strong bg-surface-elevated px-3 py-2 text-xs font-semibold text-ink-2 hover:bg-surface-hover"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-xl border border-line bg-surface-alt p-4">
              <p className="text-xs font-medium text-muted">Available Customers</p>
              <p className="mt-1 font-mono text-2xl font-bold text-ink tabular-nums">
                {customers.length}
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface-alt p-4">
              <p className="text-xs font-medium text-muted">Group Dispatches Sent</p>
              <p className="mt-1 font-mono text-2xl font-bold text-ok-text tabular-nums">
                {groupDispatchesCount}
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface-alt p-4">
              <p className="text-xs font-medium text-muted">Individual Dispatches</p>
              <p className="mt-1 font-mono text-2xl font-bold text-ink tabular-nums">
                {individualDispatchesCount}
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface-alt p-4">
              <p className="text-xs font-medium text-muted">Total Travelers Forwarded</p>
              <p className="mt-1 font-mono text-2xl font-bold text-ok-text tabular-nums">
                {totalTravelersSent} pax
              </p>
            </div>
          </div>
        </section>

        {error && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-bad-border/35 bg-bad-bg/60 px-4 py-3 text-sm text-bad-text">
            <span>{error}</span>
            <button type="button" onClick={() => setError('')} className="text-bad-text hover:text-ink">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {notice && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#B2D235]/50 bg-ok-bg/60 px-4 py-3 text-sm font-medium text-ok-text">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-ok-text" />
              <span>{notice}</span>
            </div>
            <button type="button" onClick={() => setNotice('')} className="text-ok-text hover:text-ink">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Main 2-Column Customer Selection + Dispatch Form */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left: Select Customers Directory */}
          <div className="rounded-2xl border border-line bg-surface p-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-ink">
                  1. Select Customers to Forward
                </h3>
                <p className="text-xs text-muted">
                  Check one customer for an individual trip or multiple customers for a group dispatch.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={selectFilteredCustomers}
                  className="rounded-lg border border-line-strong bg-surface-elevated px-2.5 py-1.5 text-xs font-semibold text-ink-2 hover:bg-surface-hover"
                >
                  Select All Shown
                </button>
                {selectedCustomerIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedCustomerIds([])}
                    className="rounded-lg border border-line-strong bg-surface-elevated px-2.5 py-1.5 text-xs font-semibold text-muted hover:text-ink"
                  >
                    Clear ({selectedCustomerIds.length})
                  </button>
                )}
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
                <input
                  type="search"
                  value={customerQuery}
                  onChange={(e) => setCustomerQuery(e.target.value)}
                  placeholder="Search by customer name, passport, nationality..."
                  className="w-full rounded-lg border border-line-strong bg-surface-alt py-2 pl-9 pr-3 text-sm text-ink placeholder:text-subtle focus:border-[#B2D235] focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-1 rounded-lg border border-line bg-surface-alt p-1">
                {(['All', 'Group', 'Individual', 'Corporate'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setCustomerFilter(tab)}
                    className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      customerFilter === tab
                        ? 'bg-surface-hover text-ink shadow-sm'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 overflow-x-auto rounded-xl border border-line">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-surface-alt text-xs font-semibold text-muted">
                    <th className="w-10 px-3 py-2.5 text-center">Pick</th>
                    <th className="px-3 py-2.5">Customer</th>
                    <th className="px-3 py-2.5">Nationality & Passport</th>
                    <th className="px-3 py-2.5">Category</th>
                    <th className="px-3 py-2.5 text-right">Quick Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/80">
                  {filteredCustomers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-xs text-muted">
                        No customers match your filter. Add a new customer using &ldquo;Add Foreign Customer&rdquo;.
                      </td>
                    </tr>
                  ) : (
                    filteredCustomers.map((c) => {
                      const isSelected = selectedCustomerIds.includes(c.id);
                      return (
                        <tr
                          key={c.id}
                          onClick={() => toggleCustomerSelection(c.id)}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? 'bg-[#B2D235]/15' : 'hover:bg-surface-elevated/70'
                          }`}
                        >
                          <td className="px-3 py-2.5 text-center">
                            <span
                              className={`inline-flex h-5 w-5 items-center justify-center rounded border ${
                                isSelected
                                  ? 'border-[#B2D235] bg-[#B2D235] text-black'
                                  : 'border-line-strong bg-surface-alt'
                              }`}
                            >
                              {isSelected && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                            </span>
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2.5">
                              {c.idDocumentImageUrl && (
                                <button
                                  type="button"
                                  title={`View photo of ${c.fullName}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setPreviewImage({
                                      title: `${c.fullName} · Customer Photo`,
                                      url: c.idDocumentImageUrl!,
                                    });
                                  }}
                                  className="shrink-0 overflow-hidden rounded-lg border border-line-strong bg-surface-elevated transition-transform hover:scale-105"
                                >
                                  <img
                                    src={c.idDocumentImageUrl}
                                    alt={c.fullName}
                                    referrerPolicy="no-referrer"
                                    className="h-9 w-9 object-cover"
                                  />
                                </button>
                              )}
                              <div className="min-w-0">
                                <p className="font-semibold text-ink">{c.fullName}</p>
                                <p className="text-xs text-muted">
                                  {c.email} · {c.phone}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-xs">
                            <p className="font-medium text-ink-2">{c.nationality}</p>
                            <p className="font-mono text-muted tabular-nums">{c.passportNumber}</p>
                          </td>
                          <td className="px-3 py-2.5 text-xs font-medium text-ink-3">
                            {c.customerType}
                          </td>
                          <td
                            className="px-3 py-2.5 text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setDispatchType('Individual');
                                setSelectedCustomerIds([c.id]);
                              }}
                              className="whitespace-nowrap rounded-md border border-line-strong bg-surface-elevated px-2.5 py-1 text-xs font-semibold text-ink-2 hover:border-[#B2D235] hover:text-ink"
                            >
                              Pick Individual
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right: Dispatch Form (Send by Group or Individual to Hibir Travel HQ) */}
          <form
            onSubmit={handleSendToHibir}
            className="rounded-2xl border border-[#B2D235]/40 bg-surface p-5 lg:col-span-5"
          >
            <h3 className="font-display text-base font-bold text-ink">
              2. Send to Hibir Travel HQ
            </h3>
            <p className="text-xs text-muted">
              Choose whether selected customers are forwarded together as a group or as individual bookings.
            </p>

            {/* Segmented Mode Selector */}
            <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl border border-line bg-surface-alt p-1">
              <button
                type="button"
                onClick={() => setDispatchType('Group')}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors ${
                  dispatchType === 'Group'
                    ? 'bg-[#B2D235] text-black shadow-sm'
                    : 'text-muted hover:text-ink'
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                <span>Send by Group</span>
              </button>
              <button
                type="button"
                onClick={() => setDispatchType('Individual')}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors ${
                  dispatchType === 'Individual'
                    ? 'bg-[#B2D235] text-black shadow-sm'
                    : 'text-muted hover:text-ink'
                }`}
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>Send by Individual</span>
              </button>
            </div>

            {/* Selected Customers Preview */}
            <div className="mt-4 rounded-xl border border-line bg-surface-alt p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-ink">
                  Selected Travelers ({selectedCustomers.length})
                </span>
                <span className="font-medium text-ok-text">
                  {dispatchType === 'Group' ? '1 Group Dispatch' : `${selectedCustomers.length || 0} Individual Dispatch${selectedCustomers.length === 1 ? '' : 'es'}`}
                </span>
              </div>
              {selectedCustomers.length === 0 ? (
                <p className="mt-1.5 text-xs text-muted">
                  No customers selected yet. Click rows on the left to choose travelers.
                </p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selectedCustomers.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleCustomerSelection(c.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#B2D235]/50 bg-[#B2D235]/15 px-2 py-1 text-xs font-medium text-ink hover:border-bad-border/60"
                    >
                      <span>{c.fullName}</span>
                      <X className="h-3 w-3 text-muted" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-4 space-y-3.5">
              {dispatchType === 'Group' && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink-3">
                      Group Name *
                    </label>
                    <input
                      required
                      value={groupName}
                      onChange={(e) => setGroupName(e.target.value)}
                      placeholder="e.g. Dubai Diaspora Heritage Group"
                      className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-[#B2D235] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-ink-3">
                        Group Leader
                      </label>
                      <select
                        value={leaderCustomerId}
                        onChange={(e) => setLeaderCustomerId(e.target.value)}
                        className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-[#B2D235] focus:outline-none"
                      >
                        {selectedCustomers.length === 0 ? (
                          <option value="">Select customers first</option>
                        ) : (
                          selectedCustomers.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.fullName}
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-ink-3">
                        Total Group Size (Pax)
                      </label>
                      <input
                        type="number"
                        min={Math.max(1, selectedCustomers.length)}
                        value={travelerCount}
                        onChange={(e) => setTravelerCount(e.target.value)}
                        className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-[#B2D235] focus:outline-none"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-3">
                  Ethiopia Tour Package
                </label>
                <select
                  value={selectedPackageId}
                  onChange={(e) => setSelectedPackageId(e.target.value)}
                  className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-[#B2D235] focus:outline-none"
                >
                  {packages.map((pkg) => (
                    <option key={pkg.id} value={pkg.id}>
                      {pkg.code} · {pkg.name} ({formatEtb(pkg.priceUsd * 125)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-3">
                    Arrival Date
                  </label>
                  <input
                    type="date"
                    value={arrivalDate}
                    onChange={(e) => setArrivalDate(e.target.value)}
                    className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 font-mono text-sm text-ink focus:border-[#B2D235] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-3">
                    Departure Date
                  </label>
                  <input
                    type="date"
                    value={departureDate}
                    onChange={(e) => setDepartureDate(e.target.value)}
                    className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 font-mono text-sm text-ink focus:border-[#B2D235] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-3">
                  Inbound Flight / Route Info
                </label>
                <div className="relative">
                  <Plane className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ok-text" />
                  <input
                    value={flightNumber}
                    onChange={(e) => setFlightNumber(e.target.value)}
                    placeholder="ET 601 (DXB-ADD)"
                    className="w-full rounded-lg border border-line-strong bg-surface-alt py-2 pl-9 pr-3 font-mono text-sm text-ink placeholder:text-subtle focus:border-[#B2D235] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-3">
                  Handoff Notes for Addis Ababa HQ
                </label>
                <textarea
                  rows={2}
                  value={dispatchNotes}
                  onChange={(e) => setDispatchNotes(e.target.value)}
                  placeholder="Hotel preference, language guide, airport VIP pickup..."
                  className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-[#B2D235] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={sendingDispatch || selectedCustomerIds.length === 0}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#B2D235] px-4 py-3 text-sm font-bold text-black transition-colors hover:bg-[#C3E04B] disabled:cursor-not-allowed disabled:opacity-55"
              >
                <Send className="h-4 w-4" />
                <span>
                  {sendingDispatch
                    ? 'Sending to Hibir Travel HQ...'
                    : dispatchType === 'Group'
                      ? 'Send Group to Hibir Travel'
                      : `Send ${selectedCustomerIds.length || ''} Individual${selectedCustomerIds.length === 1 ? '' : 's'} to Hibir Travel`}
                </span>
              </button>
            </div>
          </form>
        </section>

        {/* Dispatches History & HQ Sync Status */}
        <section className="rounded-2xl border border-line bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <div>
              <h3 className="font-display text-base font-bold text-ink">
                Sent Dispatches to Hibir Travel HQ ({filteredDispatches.length})
              </h3>
              <p className="text-xs text-muted">
                Real-time handoff queue synchronized with ሂብር ኢትዮጵያ ጉዞዎች Addis Ababa operations.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1 rounded-lg border border-line bg-surface-alt p-1">
              {(['All', 'Group', 'Individual', 'Sent to HQ', 'Received by HQ', 'Scheduled'] as const).map(
                (tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setDispatchFilter(tab)}
                    className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      dispatchFilter === tab
                        ? 'bg-surface-hover text-ink shadow-sm'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    {tab}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-alt text-xs font-semibold text-muted">
                  <th className="px-4 py-2.5">Code & Mode</th>
                  <th className="px-4 py-2.5">Group / Individual & Travelers</th>
                  <th className="px-4 py-2.5">Package & Notes</th>
                  <th className="px-4 py-2.5">Arrival / Departure</th>
                  <th className="px-4 py-2.5">HQ Status</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/80">
                {filteredDispatches.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-xs text-muted">
                      No dispatches match this filter yet.
                    </td>
                  </tr>
                ) : (
                  filteredDispatches.map((d) => (
                    <tr key={d.id} className="hover:bg-surface-elevated/70">
                      <td className="px-4 py-3">
                        <div className="font-mono text-xs font-bold text-ink">
                          {d.dispatchCode}
                        </div>
                        <div className="mt-0.5 text-xs font-semibold text-ok-text">
                          {d.dispatchType} · {d.branchCode}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-ink">{d.groupName}</div>
                        <div className="mt-0.5 text-xs text-muted">
                          {d.travelerCount} pax ·{' '}
                          {d.customers.map((c) => `${c.fullName} (${c.passportNumber})`).join(', ')}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-xs font-semibold text-ink-2">{d.packageName}</div>
                        <div className="mt-0.5 max-w-xs truncate text-xs text-muted">
                          {d.notes}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-ink-3 tabular-nums">
                        <div>
                          {d.arrivalDate} → {d.departureDate}
                        </div>
                        <div className="text-subtle">{d.flightNumber}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-xs font-semibold ${
                            d.status === 'Scheduled'
                              ? 'text-ok-text'
                              : d.status === 'Cancelled'
                                ? 'text-bad-text'
                                : d.status === 'Received by HQ'
                                  ? 'text-ok-text'
                                  : 'text-warn-text'
                          }`}
                        >
                          {d.status}
                          {d.linkedTourCode ? ` (${d.linkedTourCode})` : ''}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {d.status === 'Sent to HQ' && (
                          <button
                            type="button"
                            onClick={() => void handleCancelDispatch(d.id)}
                            className="rounded-md border border-line-strong px-2.5 py-1 text-xs font-semibold text-ink-3 hover:border-bad-border/60 hover:text-bad-text"
                          >
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Add Foreign Customer Modal */}
      {newCustomerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-line bg-surface p-6 shadow-2xl shadow-black/60">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div className="flex items-center gap-2.5">
                <img
                  src="/assets/aistudio/hibir-logo_ea574db4.png"
                  alt="Hibir logo"
                  referrerPolicy="no-referrer"
                  className="h-6 w-6 object-contain"
                />
                <h3 className="font-display text-base font-bold text-ink">
                  Register Foreign Branch Customer
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setNewCustomerOpen(false);
                  setCustPhotoUrl('');
                }}
                className="rounded-lg p-1 text-muted hover:bg-surface-elevated hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleRegisterCustomer} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-ink-3">Full Name *</label>
                  <input
                    required
                    value={custName}
                    onChange={(e) => setCustName(e.target.value)}
                    placeholder="e.g. Nadia Al-Hashimi"
                    className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-[#B2D235] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-3">Email *</label>
                  <input
                    type="email"
                    required
                    value={custEmail}
                    onChange={(e) => setCustEmail(e.target.value)}
                    placeholder="nadia@example.ae"
                    className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-[#B2D235] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-3">Phone</label>
                  <input
                    value={custPhone}
                    onChange={(e) => setCustPhone(e.target.value)}
                    className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-[#B2D235] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-3">Nationality</label>
                  <input
                    value={custNationality}
                    onChange={(e) => setCustNationality(e.target.value)}
                    className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-[#B2D235] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-3">Passport Number</label>
                  <input
                    value={custPassport}
                    onChange={(e) => setCustPassport(e.target.value)}
                    placeholder="AE4918204"
                    className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 font-mono text-sm uppercase text-ink placeholder:text-subtle focus:border-[#B2D235] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-ink-3">Traveler Profile</label>
                  <select
                    value={custType}
                    onChange={(e) => setCustType(e.target.value as Customer['customerType'])}
                    className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-[#B2D235] focus:outline-none"
                  >
                    <option value="Individual">Individual</option>
                    <option value="Group">Group</option>
                    <option value="Corporate">Corporate</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <ImageUploadField
                    label="Customer Photo / Passport Photo"
                    helperText="Upload an image or capture photo with camera (PNG, JPG, WebP)"
                    value={custPhotoUrl}
                    onChange={setCustPhotoUrl}
                    enableCamera
                    onUploadFile={uploadForeignImageFile}
                    onUploadDataUrl={uploadForeignImageDataUrl}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-ink-3">Notes</label>
                  <input
                    value={custNotes}
                    onChange={(e) => setCustNotes(e.target.value)}
                    placeholder="Dietary, visa status, or room request"
                    className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-[#B2D235] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setNewCustomerOpen(false);
                    setCustPhotoUrl('');
                  }}
                  className="rounded-lg border border-line-strong bg-surface-elevated px-4 py-2 text-xs font-semibold text-ink-3 hover:bg-surface-hover"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCustomer}
                  className="rounded-lg bg-[#B2D235] px-4 py-2 text-xs font-bold text-black hover:bg-[#C3E04B]"
                >
                  {savingCustomer ? 'Saving...' : 'Save & Select Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {previewImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-line bg-surface p-4 shadow-2xl shadow-black/60"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-line pb-2.5">
              <h4 className="font-display text-sm font-bold text-ink">{previewImage.title}</h4>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="rounded-lg p-1 text-muted hover:bg-surface-elevated hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 overflow-hidden rounded-xl border border-line bg-black">
              <img
                src={previewImage.url}
                alt={previewImage.title}
                referrerPolicy="no-referrer"
                className="max-h-[65vh] w-full object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
