import { useState } from 'react';
import { Download, RefreshCw, Search, X } from 'lucide-react';
import type { DashboardSummary } from '../types/erp';
import { exportRowsToCsv, formatCurrency } from '../lib/api';
import { StatusText } from './ui/StatusText';
import type { NavSectionId } from './Sidebar';

interface DashboardViewProps {
  data: DashboardSummary | null;
  loading: boolean;
  onRefresh: () => void;
  onNavigate: (section: NavSectionId) => void;
}

type GroupViewMode = 'groups' | 'individualArrivals' | 'cancelled';
type GroupSearchField = 'all' | 'members' | 'code';
type CancelledSearchField = 'all' | 'name' | 'code';

export function DashboardView({ data, loading, onRefresh, onNavigate }: DashboardViewProps) {
  const [groupMode, setGroupMode] = useState<GroupViewMode>('groups');
  const [groupSearchField, setGroupSearchField] = useState<GroupSearchField>('all');
  const [groupQuery, setGroupQuery] = useState('');
  const [arrivalDateFilter, setArrivalDateFilter] = useState('');
  const [departureDateFilter, setDepartureDateFilter] = useState('');

  const [individualQuery, setIndividualQuery] = useState('');
  const [individualArrivalDate, setIndividualArrivalDate] = useState('');

  const [cancelledField, setCancelledField] = useState<CancelledSearchField>('all');
  const [cancelledQuery, setCancelledQuery] = useState('');
  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-lg border border-line bg-surface" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-lg border border-line bg-surface" />
      </div>
    );
  }

  if (!data) return null;

  const handleExportSummary = () => {
    exportRowsToCsv(
      'hibir-erp-profitability-report.csv',
      ['Tour Package', 'Category', 'Bookings', 'Revenue (USD)', 'Estimated Cost (USD)', 'Profit (USD)', 'Margin (%)'],
      data.tourProfitability.map((row) => [
        row.packageName,
        row.category,
        row.bookings,
        row.revenueUsd,
        row.estimatedCostUsd,
        row.profitUsd,
        row.marginPct,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-ink">Executive Reporting & Operations Overview</h1>
          <p className="mt-0.5 text-sm text-muted">
            Live financial, booking, group roster, and fleet cost aggregation across all branches.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface-elevated px-3 py-2 text-xs font-medium text-ink-2 transition-colors hover:bg-surface-hover whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleExportSummary}
            className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3.5 py-2 text-xs font-medium text-accent-contrast transition-colors hover:bg-accent-hover whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Export Report CSV
          </button>
        </div>
      </div>

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-line bg-surface p-5">
          <p className="text-xs font-medium text-muted">Total Bookings</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-ink tabular-nums">
            {data.totalBookings}
          </p>
          <p className="mt-1 text-xs text-muted">
            {data.activeToursCount} active tours · {data.flightStats.total} flights · {data.hotelStats.totalReservations} hotel blocks
          </p>
        </div>

        <div className="rounded-lg border border-line bg-surface p-5">
          <p className="text-xs font-medium text-muted">Total Revenue (Invoiced)</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-ink tabular-nums">
            {formatCurrency(data.totalRevenueUsd)}
          </p>
          <p className="mt-1 text-xs text-muted tabular-nums">
            VAT liability included: {formatCurrency(data.taxLiabilityUsd)}
          </p>
        </div>

        <div className="rounded-lg border border-line bg-surface p-5">
          <p className="text-xs font-medium text-muted">Net Operating Profit</p>
          <p
            className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${
              data.netProfitUsd >= 0 ? 'text-ok-text' : 'text-bad-text'
            }`}
          >
            {formatCurrency(data.netProfitUsd)}
          </p>
          <p className="mt-1 text-xs text-muted tabular-nums">
            Total expenses: {formatCurrency(data.totalExpensesUsd)}
          </p>
        </div>

        <div className="rounded-lg border border-line bg-surface p-5">
          <p className="text-xs font-medium text-muted">Outstanding Receivables</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-warn-text tabular-nums">
            {formatCurrency(data.outstandingPaymentsUsd)}
          </p>
          <p className="mt-1 text-xs text-muted tabular-nums">
            Hotel payables pending: {formatCurrency(data.hotelStats.outstandingHotelUsd)}
          </p>
        </div>
      </div>

      {/* Tour Profitability Report */}
      <section className="rounded-lg border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-ink">Tour Profitability Report</h2>
            <p className="text-xs text-muted">Margin analysis by active domestic and international tour circuit</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('packages')}
            className="text-xs font-medium text-ok-text hover:underline whitespace-nowrap"
          >
            Manage Packages →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-alt text-xs font-medium text-muted">
                <th className="px-5 py-2.5">Tour Package</th>
                <th className="px-4 py-2.5">Scope</th>
                <th className="px-4 py-2.5 text-right">Departures</th>
                <th className="px-4 py-2.5 text-right">Revenue</th>
                <th className="px-4 py-2.5 text-right">Est. Cost</th>
                <th className="px-4 py-2.5 text-right">Net Profit</th>
                <th className="px-5 py-2.5 text-right">Margin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/80">
              {data.tourProfitability.map((row) => (
                <tr key={row.packageName} className="hover:bg-surface-elevated/70">
                  <td className="px-5 py-2.5 font-medium text-ink">{row.packageName}</td>
                  <td className="px-4 py-2.5 text-xs text-muted">{row.category}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs text-ink-3 tabular-nums">
                    {row.bookings}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs text-ink tabular-nums">
                    {formatCurrency(row.revenueUsd)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs text-muted tabular-nums">
                    {formatCurrency(row.estimatedCostUsd)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs font-medium text-ok-text tabular-nums">
                    {formatCurrency(row.profitUsd)}
                  </td>
                  <td className="px-5 py-2.5 text-right font-mono text-xs text-ink-3 tabular-nums">
                    {row.marginPct}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Group Informations Roster & 7-Mode Search (PDF Module 9 / Page 3) */}
      {(() => {
        const q = groupQuery.trim().toLowerCase();
        const filteredGroups = data.groupInformations.filter((grp) => {
          if (arrivalDateFilter && grp.startDate !== arrivalDateFilter) return false;
          if (departureDateFilter && grp.endDate !== departureDateFilter) return false;
          if (!q) return true;
          if (groupSearchField === 'members') {
            return (
              grp.travelers.some((m) => m.toLowerCase().includes(q)) ||
              grp.memberArrivals.some((a) => a.name.toLowerCase().includes(q))
            );
          }
          if (groupSearchField === 'code') {
            return grp.tourCode.toLowerCase().includes(q);
          }
          return (
            grp.tourCode.toLowerCase().includes(q) ||
            grp.groupName.toLowerCase().includes(q) ||
            grp.leaderName.toLowerCase().includes(q) ||
            grp.travelers.some((m) => m.toLowerCase().includes(q))
          );
        });

        const indivQ = individualQuery.trim().toLowerCase();
        const individualRows = data.groupInformations.flatMap((grp) =>
          (grp.memberArrivals ?? []).map((arr) => ({
            ...arr,
            groupId: grp.id,
            tourCode: grp.tourCode,
            groupName: grp.groupName,
            groupStatus: grp.status,
          }))
        ).filter((row) => {
          if (individualArrivalDate && row.arrivalDate !== individualArrivalDate) return false;
          if (!indivQ) return true;
          return (
            row.name.toLowerCase().includes(indivQ) ||
            row.tourCode.toLowerCase().includes(indivQ) ||
            row.groupName.toLowerCase().includes(indivQ) ||
            row.flightNumber.toLowerCase().includes(indivQ)
          );
        });

        const cancelQ = cancelledQuery.trim().toLowerCase();
        const cancelledGroups = data.groupInformations
          .filter((grp) => grp.status === 'Cancelled')
          .filter((grp) => {
            if (!cancelQ) return true;
            if (cancelledField === 'name') {
              return grp.groupName.toLowerCase().includes(cancelQ);
            }
            if (cancelledField === 'code') {
              return grp.tourCode.toLowerCase().includes(cancelQ);
            }
            return (
              grp.groupName.toLowerCase().includes(cancelQ) ||
              grp.tourCode.toLowerCase().includes(cancelQ)
            );
          });

        const hasGroupFilters = Boolean(groupQuery || arrivalDateFilter || departureDateFilter);

        return (
          <section className="rounded-lg border border-line bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
              <div>
                <h2 className="text-sm font-semibold text-ink">Group Informations</h2>
                <p className="text-xs text-muted">
                  Search groups by members, arrival/departure dates, group code, individual arrivals, or cancelled groups
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1 rounded-md border border-line bg-surface-alt p-1">
                  <button
                    type="button"
                    onClick={() => setGroupMode('groups')}
                    className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      groupMode === 'groups'
                        ? 'bg-surface-hover text-ink shadow-xs'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    Groups ({data.groupInformations.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setGroupMode('individualArrivals')}
                    className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      groupMode === 'individualArrivals'
                        ? 'bg-surface-hover text-ink shadow-xs'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    Individual Arrivals
                  </button>
                  <button
                    type="button"
                    onClick={() => setGroupMode('cancelled')}
                    className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      groupMode === 'cancelled'
                        ? 'bg-surface-hover text-ink shadow-xs'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    Cancelled Groups (
                    {data.groupInformations.filter((g) => g.status === 'Cancelled').length})
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('operations')}
                  className="text-xs font-medium text-ok-text hover:underline whitespace-nowrap"
                >
                  Open Tour Operations →
                </button>
              </div>
            </div>

            {/* Search & Filter Toolbar */}
            <div className="border-b border-line bg-surface-alt/70 px-5 py-3">
              {groupMode === 'groups' && (
                <div className="flex flex-wrap items-end gap-3">
                  <div className="min-w-[160px]">
                    <label className="block text-[11px] font-medium text-muted">
                      Search By
                    </label>
                    <select
                      value={groupSearchField}
                      onChange={(e) => setGroupSearchField(e.target.value as GroupSearchField)}
                      className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-2.5 py-1.5 text-xs font-medium text-ink focus:border-accent focus:outline-none"
                    >
                      <option value="all">All Group Fields</option>
                      <option value="members">Group Members</option>
                      <option value="code">Group Code</option>
                    </select>
                  </div>

                  <div className="min-w-[220px] flex-1">
                    <label className="block text-[11px] font-medium text-muted">
                      {groupSearchField === 'members'
                        ? 'Group Member Name'
                        : groupSearchField === 'code'
                          ? 'Group Code'
                          : 'Group Member, Code, or Group Name'}
                    </label>
                    <div className="relative mt-1">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-subtle" />
                      <input
                        type="search"
                        value={groupQuery}
                        onChange={(e) => setGroupQuery(e.target.value)}
                        placeholder={
                          groupSearchField === 'members'
                            ? 'e.g. Hans Weber, Amina Noor...'
                            : groupSearchField === 'code'
                              ? 'e.g. OP-2026-11...'
                              : 'Search member name, group code, or name...'
                        }
                        className="w-full rounded-md border border-line-strong bg-surface-alt py-1.5 pl-8 pr-3 text-xs text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-muted">
                      Arrival Date
                    </label>
                    <input
                      type="date"
                      value={arrivalDateFilter}
                      onChange={(e) => setArrivalDateFilter(e.target.value)}
                      aria-label="Search group by arrival date"
                      className="mt-1 rounded-md border border-line-strong bg-surface-alt px-2.5 py-1.5 font-mono text-xs text-ink focus:border-accent focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-muted">
                      Departure Date
                    </label>
                    <input
                      type="date"
                      value={departureDateFilter}
                      onChange={(e) => setDepartureDateFilter(e.target.value)}
                      aria-label="Search group by departure date"
                      className="mt-1 rounded-md border border-line-strong bg-surface-alt px-2.5 py-1.5 font-mono text-xs text-ink focus:border-accent focus:outline-none"
                    />
                  </div>

                  {hasGroupFilters && (
                    <button
                      type="button"
                      onClick={() => {
                        setGroupQuery('');
                        setArrivalDateFilter('');
                        setDepartureDateFilter('');
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-line-strong bg-surface-elevated px-2.5 py-1.5 text-xs font-medium text-ink-3 hover:bg-surface-hover whitespace-nowrap"
                    >
                      <X className="h-3.5 w-3.5" />
                      Clear
                    </button>
                  )}
                </div>
              )}

              {groupMode === 'individualArrivals' && (
                <div className="flex flex-wrap items-end gap-3">
                  <div className="min-w-[240px] flex-1">
                    <label className="block text-[11px] font-medium text-muted">
                      Search Individual Arrivals in Group (Traveler Name, Group Code, or Flight)
                    </label>
                    <div className="relative mt-1">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-subtle" />
                      <input
                        type="search"
                        value={individualQuery}
                        onChange={(e) => setIndividualQuery(e.target.value)}
                        placeholder="e.g. Sofia Keller, ET 737, OP-2026-11..."
                        className="w-full rounded-md border border-line-strong bg-surface-alt py-1.5 pl-8 pr-3 text-xs text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-muted">
                      Individual Arrival Date
                    </label>
                    <input
                      type="date"
                      value={individualArrivalDate}
                      onChange={(e) => setIndividualArrivalDate(e.target.value)}
                      aria-label="Search individual arrivals by date"
                      className="mt-1 rounded-md border border-line-strong bg-surface-alt px-2.5 py-1.5 font-mono text-xs text-ink focus:border-accent focus:outline-none"
                    />
                  </div>
                  {(individualQuery || individualArrivalDate) && (
                    <button
                      type="button"
                      onClick={() => {
                        setIndividualQuery('');
                        setIndividualArrivalDate('');
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-line-strong bg-surface-elevated px-2.5 py-1.5 text-xs font-medium text-ink-3 hover:bg-surface-hover whitespace-nowrap"
                    >
                      <X className="h-3.5 w-3.5" />
                      Clear
                    </button>
                  )}
                </div>
              )}

              {groupMode === 'cancelled' && (
                <div className="flex flex-wrap items-end gap-3">
                  <div className="min-w-[180px]">
                    <label className="block text-[11px] font-medium text-muted">
                      Search Cancelled Group By
                    </label>
                    <select
                      value={cancelledField}
                      onChange={(e) => setCancelledField(e.target.value as CancelledSearchField)}
                      className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-2.5 py-1.5 text-xs font-medium text-ink focus:border-accent focus:outline-none"
                    >
                      <option value="all">Group Name or Code</option>
                      <option value="name">Cancelled Group Name</option>
                      <option value="code">Cancelled Group Code</option>
                    </select>
                  </div>
                  <div className="min-w-[240px] flex-1">
                    <label className="block text-[11px] font-medium text-muted">
                      {cancelledField === 'name'
                        ? 'Cancelled Group Name'
                        : cancelledField === 'code'
                          ? 'Cancelled Group Code'
                          : 'Cancelled Group Name or Code'}
                    </label>
                    <div className="relative mt-1">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-subtle" />
                      <input
                        type="search"
                        value={cancelledQuery}
                        onChange={(e) => setCancelledQuery(e.target.value)}
                        placeholder={
                          cancelledField === 'code'
                            ? 'e.g. OP-2026-08...'
                            : 'e.g. Bavaria Alpine Club or OP-2026-08...'
                        }
                        className="w-full rounded-md border border-line-strong bg-surface-alt py-1.5 pl-8 pr-3 text-xs text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
                      />
                    </div>
                  </div>
                  {cancelledQuery && (
                    <button
                      type="button"
                      onClick={() => setCancelledQuery('')}
                      className="inline-flex items-center gap-1 rounded-md border border-line-strong bg-surface-elevated px-2.5 py-1.5 text-xs font-medium text-ink-3 hover:bg-surface-hover whitespace-nowrap"
                    >
                      <X className="h-3.5 w-3.5" />
                      Clear
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Table Content by Active Mode */}
            <div className="overflow-x-auto">
              {groupMode === 'groups' && (
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-line bg-surface-alt text-xs font-medium text-muted">
                      <th className="px-5 py-2.5">Group Code</th>
                      <th className="px-4 py-2.5">Group Name & Leader</th>
                      <th className="px-4 py-2.5">Group Members</th>
                      <th className="px-4 py-2.5">Arrival Date</th>
                      <th className="px-4 py-2.5">Departure Date</th>
                      <th className="px-4 py-2.5 text-right">Pax</th>
                      <th className="px-4 py-2.5">Guide</th>
                      <th className="px-5 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/80">
                    {filteredGroups.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-5 py-8 text-center text-xs text-muted">
                          No groups match your search criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredGroups.map((grp) => {
                        const matchedMembers = q
                          ? grp.travelers.filter((m) => m.toLowerCase().includes(q))
                          : [];
                        return (
                          <tr key={grp.id} className="hover:bg-surface-elevated/70">
                            <td className="px-5 py-2.5 font-mono text-xs font-medium text-ink">
                              {grp.tourCode}
                            </td>
                            <td className="px-4 py-2.5">
                              <div className="font-medium text-ink">{grp.groupName}</div>
                              <div className="text-xs text-muted">Leader: {grp.leaderName}</div>
                            </td>
                            <td className="max-w-xs px-4 py-2.5 text-xs text-muted">
                              {matchedMembers.length > 0 ? (
                                <span className="font-medium text-ok-text">
                                  Matched: {matchedMembers.join(', ')}
                                </span>
                              ) : (
                                <span title={grp.travelers.join(', ')}>
                                  {grp.travelers.slice(0, 3).join(', ')}
                                  {grp.travelers.length > 3
                                    ? ` +${grp.travelers.length - 3} more`
                                    : ''}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-2.5 font-mono text-xs text-ink-3 tabular-nums">
                              {grp.startDate}
                            </td>
                            <td className="px-4 py-2.5 font-mono text-xs text-ink-3 tabular-nums">
                              {grp.endDate}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono text-xs text-ink tabular-nums">
                              {grp.paxCount}
                            </td>
                            <td className="px-4 py-2.5 text-xs text-ink-3">{grp.assignedGuide}</td>
                            <td className="px-5 py-2.5">
                              <StatusText status={grp.status} />
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              )}

              {groupMode === 'individualArrivals' && (
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-line bg-surface-alt text-xs font-medium text-muted">
                      <th className="px-5 py-2.5">Traveler Name</th>
                      <th className="px-4 py-2.5">Group Code</th>
                      <th className="px-4 py-2.5">Group Name</th>
                      <th className="px-4 py-2.5">Individual Arrival Date</th>
                      <th className="px-4 py-2.5">Departure Date</th>
                      <th className="px-4 py-2.5">Flight / Routing</th>
                      <th className="px-4 py-2.5">Notes</th>
                      <th className="px-5 py-2.5">Group Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/80">
                    {individualRows.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-5 py-8 text-center text-xs text-muted">
                          No individual member arrivals match your search.
                        </td>
                      </tr>
                    ) : (
                      individualRows.map((row, idx) => (
                        <tr key={`${row.groupId}-${row.name}-${idx}`} className="hover:bg-surface-elevated/70">
                          <td className="px-5 py-2.5 font-medium text-ink">{row.name}</td>
                          <td className="px-4 py-2.5 font-mono text-xs text-ink-3">{row.tourCode}</td>
                          <td className="px-4 py-2.5 text-xs text-ink-3">{row.groupName}</td>
                          <td className="px-4 py-2.5 font-mono text-xs font-medium text-ok-text tabular-nums">
                            {row.arrivalDate}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-xs text-muted tabular-nums">
                            {row.departureDate}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-xs text-ink-3">
                            {row.flightNumber}
                          </td>
                          <td className="px-4 py-2.5 text-xs text-muted">{row.notes || '—'}</td>
                          <td className="px-5 py-2.5">
                            <StatusText status={row.groupStatus} />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              )}

              {groupMode === 'cancelled' && (
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-line bg-surface-alt text-xs font-medium text-muted">
                      <th className="px-5 py-2.5">Group Code</th>
                      <th className="px-4 py-2.5">Cancelled Group Name</th>
                      <th className="px-4 py-2.5">Leader</th>
                      <th className="px-4 py-2.5">Planned Arrival → Departure</th>
                      <th className="px-4 py-2.5 text-right">Pax</th>
                      <th className="px-4 py-2.5">Cancelled Date</th>
                      <th className="px-4 py-2.5">Cancellation Reason</th>
                      <th className="px-5 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/80">
                    {cancelledGroups.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-5 py-8 text-center text-xs text-muted">
                          No cancelled groups match your name or code search.
                        </td>
                      </tr>
                    ) : (
                      cancelledGroups.map((grp) => (
                        <tr key={grp.id} className="hover:bg-surface-elevated/70">
                          <td className="px-5 py-2.5 font-mono text-xs font-medium text-ink">
                            {grp.tourCode}
                          </td>
                          <td className="px-4 py-2.5 font-medium text-ink">{grp.groupName}</td>
                          <td className="px-4 py-2.5 text-xs text-ink-3">{grp.leaderName}</td>
                          <td className="px-4 py-2.5 font-mono text-xs text-muted tabular-nums">
                            {grp.startDate} → {grp.endDate}
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono text-xs text-ink-3 tabular-nums">
                            {grp.paxCount}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-xs text-muted tabular-nums">
                            {grp.cancelledAt || '—'}
                          </td>
                          <td className="px-4 py-2.5 text-xs text-muted">
                            {grp.cancellationReason || 'No reason recorded'}
                          </td>
                          <td className="px-5 py-2.5">
                            <StatusText status={grp.status} />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        );
      })()}

      {/* Secondary Reporting Grid: Customer Stats, Flight & Hotel Reports, Expense Breakdown */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-lg border border-line bg-surface p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-ink">Customer Statistics</h3>
            <button
              type="button"
              onClick={() => onNavigate('crm')}
              className="text-xs font-medium text-ok-text hover:underline"
            >
              CRM
            </button>
          </div>
          <dl className="mt-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between border-b border-line/80 pb-2">
              <dt className="text-muted">Total Registered Clients</dt>
              <dd className="font-mono font-semibold text-ink tabular-nums">{data.customersStats.total}</dd>
            </div>
            <div className="flex items-center justify-between border-b border-line/80 pb-2">
              <dt className="text-muted">Qualified / Won Pipeline</dt>
              <dd className="font-mono font-medium text-ok-text tabular-nums">{data.customersStats.qualifiedLeads}</dd>
            </div>
            <div className="flex items-center justify-between border-b border-line/80 pb-2">
              <dt className="text-muted">Individual Travelers</dt>
              <dd className="font-mono text-ink-3 tabular-nums">{data.customersStats.individual}</dd>
            </div>
            <div className="flex items-center justify-between border-b border-line/80 pb-2">
              <dt className="text-muted">Corporate Accounts</dt>
              <dd className="font-mono text-ink-3 tabular-nums">{data.customersStats.corporate}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted">Group Accounts</dt>
              <dd className="font-mono text-ink-3 tabular-nums">{data.customersStats.group}</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-lg border border-line bg-surface p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-ink">Flight & Hotel Reports</h3>
            <button
              type="button"
              onClick={() => onNavigate('flights')}
              className="text-xs font-medium text-ok-text hover:underline"
            >
              Bookings
            </button>
          </div>
          <dl className="mt-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between border-b border-line/80 pb-2">
              <dt className="text-muted">Tickets Issued</dt>
              <dd className="font-mono font-semibold text-ok-text tabular-nums">{data.flightStats.ticketed}</dd>
            </div>
            <div className="flex items-center justify-between border-b border-line/80 pb-2">
              <dt className="text-muted">Flight Reservations Pending</dt>
              <dd className="font-mono text-warn-text tabular-nums">{data.flightStats.reserved}</dd>
            </div>
            <div className="flex items-center justify-between border-b border-line/80 pb-2">
              <dt className="text-muted">Net Air Fare Volume</dt>
              <dd className="font-mono font-medium text-ink tabular-nums">{formatCurrency(data.flightStats.totalFareUsd)}</dd>
            </div>
            <div className="flex items-center justify-between border-b border-line/80 pb-2">
              <dt className="text-muted">Hotel Guests Checked In</dt>
              <dd className="font-mono text-ink-3 tabular-nums">{data.hotelStats.checkedIn}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted">Partner Room Availability</dt>
              <dd className="font-mono text-ink-3 tabular-nums">
                {data.hotelStats.availableRooms} / {data.hotelStats.totalRooms} rooms
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-lg border border-line bg-surface p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-ink">Expense Reports</h3>
            <button
              type="button"
              onClick={() => onNavigate('finance')}
              className="text-xs font-medium text-ok-text hover:underline"
            >
              Finance
            </button>
          </div>
          <dl className="mt-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between border-b border-line/80 pb-2">
              <dt className="text-muted">Supplier & Vendor Bills</dt>
              <dd className="font-mono font-medium text-ink tabular-nums">
                {formatCurrency(data.expenseBreakdown.supplierBillsUsd)}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-line/80 pb-2">
              <dt className="text-muted">Fleet Fuel & Maintenance</dt>
              <dd className="font-mono text-ink-3 tabular-nums">
                {formatCurrency(data.expenseBreakdown.fleetUsd)}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-line/80 pb-2">
              <dt className="text-muted">Staff Payroll Disbursements</dt>
              <dd className="font-mono text-ink-3 tabular-nums">
                {formatCurrency(data.expenseBreakdown.payrollUsd)}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-line/80 pb-2">
              <dt className="text-muted">Other Operating Expenses</dt>
              <dd className="font-mono text-ink-3 tabular-nums">
                {formatCurrency(data.expenseBreakdown.operatingUsd)}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="font-medium text-ink">Total Operating Outflow</dt>
              <dd className="font-mono font-semibold text-ink tabular-nums">
                {formatCurrency(data.totalExpensesUsd)}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
