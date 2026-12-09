import { useState, type FormEvent } from 'react';
import { CheckSquare, Plus, Square } from 'lucide-react';
import type { TourActivity, TourOperation, TourPackage } from '../types/erp';
import { apiPatch, apiPost } from '../lib/api';
import { Modal, SlideOver } from './ui/Modal';
import { StatusText } from './ui/StatusText';

interface OperationsViewProps {
  operations: TourOperation[];
  packages: TourPackage[];
  onReload: () => void;
}

export function OperationsView({ operations, packages, onReload }: OperationsViewProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const [activeOp, setActiveOp] = useState<TourOperation | null>(null);
  const [saving, setSaving] = useState(false);

  // New operation form
  const [groupName, setGroupName] = useState('');
  const [leaderName, setLeaderName] = useState('');
  const [packageName, setPackageName] = useState(packages[0]?.name ?? 'Northern Historic Circuit');
  const [destinations, setDestinations] = useState('Addis Ababa, Lalibela, Simien Mountains');
  const [startDate, setStartDate] = useState('2026-12-15');
  const [endDate, setEndDate] = useState('2026-12-22');
  const [assignedGuide, setAssignedGuide] = useState('Solomon Tsegaye');
  const [assignedVehicle, setAssignedVehicle] = useState('ET-3-B49201');
  const [paxCount, setPaxCount] = useState('6');
  const [travelersInput, setTravelersInput] = useState('');
  const [specialRequirements, setSpecialRequirements] = useState('');

  // SlideOver edits
  const [newActivityTitle, setNewActivityTitle] = useState('');
  const [newActivityDay, setNewActivityDay] = useState('1');
  const [newActivityTime, setNewActivityTime] = useState('09:00');
  const [newActivityLocation, setNewActivityLocation] = useState('');
  const [newTravelerName, setNewTravelerName] = useState('');
  const [reportDraft, setReportDraft] = useState('');

  const uniqueDestinations = Array.from(
    new Set(operations.flatMap((o) => o.destinations))
  ).sort();

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiPost('/api/operations', {
        groupName,
        leaderName: leaderName || groupName,
        packageName,
        destinations,
        startDate,
        endDate,
        assignedGuide,
        assignedVehicle,
        paxCount: Number(paxCount) || 2,
        travelers: travelersInput
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        specialRequirements,
      });
      setCreateOpen(false);
      setGroupName('');
      setLeaderName('');
      setTravelersInput('');
      setSpecialRequirements('');
      onReload();
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (op: TourOperation, next: TourOperation['status']) => {
    const patch: Partial<TourOperation> = { status: next };
    if (next === 'Cancelled') {
      patch.cancelledAt = new Date().toISOString().slice(0, 10);
      if (!op.cancellationReason) {
        patch.cancellationReason = 'Cancelled from Tour Operations console.';
      }
    }
    const updated = await apiPatch<TourOperation>(`/api/operations/${op.id}`, patch);
    if (activeOp?.id === op.id) setActiveOp(updated);
    onReload();
  };

  const handleToggleActivity = async (op: TourOperation, actId: string) => {
    const nextActivities = op.activities.map((a) =>
      a.id === actId ? { ...a, completed: !a.completed } : a
    );
    const updated = await apiPatch<TourOperation>(`/api/operations/${op.id}`, {
      activities: nextActivities,
    });
    setActiveOp(updated);
    onReload();
  };

  const handleAddActivity = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeOp || !newActivityTitle.trim()) return;
    const item: TourActivity = {
      id: `act-${Date.now()}`,
      day: Number(newActivityDay) || 1,
      time: newActivityTime,
      title: newActivityTitle,
      location: newActivityLocation || activeOp.destinations[0] || 'Field',
      completed: false,
    };
    const updated = await apiPatch<TourOperation>(`/api/operations/${activeOp.id}`, {
      activities: [...activeOp.activities, item],
    });
    setActiveOp(updated);
    setNewActivityTitle('');
    setNewActivityLocation('');
    onReload();
  };

  const handleAddTraveler = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeOp || !newTravelerName.trim()) return;
    const name = newTravelerName.trim();
    const travelers = [...activeOp.travelers, name];
    const memberArrivals = [
      ...(activeOp.memberArrivals ?? []),
      {
        name,
        arrivalDate: activeOp.startDate,
        departureDate: activeOp.endDate,
        flightNumber: 'Pending',
      },
    ];
    const updated = await apiPatch<TourOperation>(`/api/operations/${activeOp.id}`, {
      travelers,
      memberArrivals,
      paxCount: Math.max(activeOp.paxCount, travelers.length),
    });
    setActiveOp(updated);
    setNewTravelerName('');
    onReload();
  };

  const handleSaveReport = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeOp) return;
    const updated = await apiPatch<TourOperation>(`/api/operations/${activeOp.id}`, {
      completionReport: reportDraft,
      status: 'Completed',
    });
    setActiveOp(updated);
    onReload();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-ink">Tour Operations Management</h1>
          <p className="mt-0.5 text-sm text-muted">
            Tour scheduling · Guide assignment · Tourist/group registration · Activity timeline · Completion reports
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3.5 py-2 text-xs font-medium text-accent-contrast hover:bg-accent-hover whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          Schedule Tour Departure
        </button>
      </div>

      {/* Destination Management Directory */}
      <section className="rounded-lg border border-line bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-semibold text-ink">Active Operating Destinations</h2>
          <span className="font-mono text-xs text-muted tabular-nums">
            {uniqueDestinations.length} destinations covered
          </span>
        </div>
        <p className="mt-2 text-xs text-muted leading-relaxed">
          {uniqueDestinations.join(' · ')}
        </p>
      </section>

      {/* Tour Operations Table */}
      <div className="overflow-hidden rounded-lg border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-alt text-xs font-medium text-muted">
                <th className="px-4 py-2.5">Tour Code & Group</th>
                <th className="px-4 py-2.5">Package & Destinations</th>
                <th className="px-4 py-2.5">Dates</th>
                <th className="px-4 py-2.5">Guide & Vehicle</th>
                <th className="px-4 py-2.5 text-right">Pax</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Operations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/80">
              {operations.map((op) => (
                <tr key={op.id} className="hover:bg-surface-elevated/70">
                  <td className="px-4 py-3">
                    <div className="font-mono text-xs font-semibold text-ink">{op.tourCode}</div>
                    <div className="font-medium text-ink">{op.groupName}</div>
                    <div className="text-xs text-muted">Leader: {op.leaderName}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-xs font-medium text-ink-2">{op.packageName}</div>
                    <div className="mt-0.5 text-xs text-muted">{op.destinations.join(' → ')}</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-ink-3 tabular-nums">
                    <div>{op.startDate}</div>
                    <div className="text-subtle">to {op.endDate}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div className="font-medium text-ink-2">{op.assignedGuide}</div>
                    <div className="font-mono text-muted">{op.assignedVehicle}</div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-ink tabular-nums">
                    {op.paxCount}
                  </td>
                  <td className="px-4 py-3">
                    <StatusText status={op.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveOp(op);
                        setReportDraft(op.completionReport || '');
                      }}
                      className="rounded border border-line-strong bg-surface-elevated px-2.5 py-1 text-xs font-medium text-ink-2 hover:bg-surface-hover whitespace-nowrap"
                    >
                      Roster & Report
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Tour Operation Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Schedule Tour Operation"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-ink-3">Group / Party Name *</label>
              <input
                required
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Group Leader</label>
              <input
                value={leaderName}
                onChange={(e) => setLeaderName(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-ink-3">Tour Package</label>
              <select
                value={packageName}
                onChange={(e) => setPackageName(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              >
                {packages.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-ink-3">Destinations (comma-separated)</label>
              <input
                value={destinations}
                onChange={(e) => setDestinations(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Assigned Guide</label>
              <input
                value={assignedGuide}
                onChange={(e) => setAssignedGuide(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Assigned Vehicle</label>
              <input
                value={assignedVehicle}
                onChange={(e) => setAssignedVehicle(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Passenger Count</label>
              <input
                type="number"
                min="1"
                value={paxCount}
                onChange={(e) => setPaxCount(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Travelers (comma-separated)</label>
              <input
                value={travelersInput}
                onChange={(e) => setTravelersInput(e.target.value)}
                placeholder="Jane Doe, John Doe"
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-3">Special Requirements</label>
            <textarea
              rows={2}
              value={specialRequirements}
              onChange={(e) => setSpecialRequirements(e.target.value)}
              className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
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
              Schedule Tour
            </button>
          </div>
        </form>
      </Modal>

      {/* Operations Detail Drawer: Roster, Activities, Completion Report */}
      <SlideOver
        open={Boolean(activeOp)}
        onClose={() => setActiveOp(null)}
        title={activeOp ? `${activeOp.tourCode} · ${activeOp.groupName}` : ''}
        subtitle={activeOp ? `${activeOp.startDate} to ${activeOp.endDate} · Guide: ${activeOp.assignedGuide}` : ''}
      >
        {activeOp && (
          <div className="space-y-6">
            <div className="flex items-center justify-between rounded-lg border border-line bg-surface-alt p-3.5 text-xs">
              <span className="font-medium text-ink-3">Departure Status</span>
              <select
                value={activeOp.status}
                onChange={(e) =>
                  handleStatusChange(activeOp, e.target.value as TourOperation['status'])
                }
                className="rounded border border-line-strong bg-surface-elevated px-2.5 py-1 text-xs font-medium text-ink focus:border-accent focus:outline-none"
              >
                <option value="Scheduled">Scheduled</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>

            {/* Tourist / Group Roster */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold text-ink">
                Tourist Registration Roster ({activeOp.travelers.length} registered / {activeOp.paxCount} pax)
              </h3>
              <ul className="grid grid-cols-2 gap-1.5 text-xs">
                {activeOp.travelers.map((t, i) => (
                  <li key={`${t}-${i}`} className="rounded border border-line bg-surface-alt px-2.5 py-1.5 text-ink-3">
                    {i + 1}. {t}
                  </li>
                ))}
              </ul>
              <form onSubmit={handleAddTraveler} className="flex gap-2">
                <input
                  value={newTravelerName}
                  onChange={(e) => setNewTravelerName(e.target.value)}
                  placeholder="Add traveler full name..."
                  className="flex-1 rounded-md border border-line-strong bg-surface-alt px-3 py-1.5 text-xs text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-md border border-line-strong bg-surface-elevated px-3 py-1.5 text-xs font-medium text-ink-2 hover:bg-surface-hover"
                >
                  Add Tourist
                </button>
              </form>
            </div>

            {/* Activity Scheduling */}
            <div className="space-y-3 border-t border-line pt-5">
              <h3 className="text-xs font-semibold text-ink">Activity Schedule</h3>
              <ul className="space-y-2">
                {activeOp.activities.map((act) => (
                  <li
                    key={act.id}
                    className="flex items-start gap-2.5 rounded border border-line bg-surface-alt p-2.5 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleActivity(activeOp, act.id)}
                      className="mt-0.5 text-ok-text"
                      aria-label={`Toggle ${act.title}`}
                    >
                      {act.completed ? (
                        <CheckSquare className="h-4 w-4" />
                      ) : (
                        <Square className="h-4 w-4 text-subtle" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-[11px] text-muted">
                        Day {act.day} · {act.time} · {act.location}
                      </div>
                      <p className={act.completed ? 'line-through text-subtle' : 'text-ink font-medium'}>
                        {act.title}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
              <form onSubmit={handleAddActivity} className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min="1"
                  value={newActivityDay}
                  onChange={(e) => setNewActivityDay(e.target.value)}
                  placeholder="Day"
                  className="rounded-md border border-line-strong bg-surface-alt px-2.5 py-1.5 text-xs font-mono text-ink"
                />
                <input
                  value={newActivityTime}
                  onChange={(e) => setNewActivityTime(e.target.value)}
                  placeholder="Time"
                  className="rounded-md border border-line-strong bg-surface-alt px-2.5 py-1.5 text-xs font-mono text-ink"
                />
                <input
                  value={newActivityLocation}
                  onChange={(e) => setNewActivityLocation(e.target.value)}
                  placeholder="Location"
                  className="rounded-md border border-line-strong bg-surface-alt px-2.5 py-1.5 text-xs text-ink placeholder:text-subtle"
                />
                <input
                  value={newActivityTitle}
                  onChange={(e) => setNewActivityTitle(e.target.value)}
                  placeholder="New activity description..."
                  className="col-span-2 rounded-md border border-line-strong bg-surface-alt px-2.5 py-1.5 text-xs text-ink placeholder:text-subtle"
                />
                <button
                  type="submit"
                  className="rounded-md border border-line-strong bg-surface-elevated px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-hover"
                >
                  Add Activity
                </button>
              </form>
            </div>

            {/* Tour Completion Report */}
            <form onSubmit={handleSaveReport} className="space-y-3 border-t border-line pt-5">
              <h3 className="text-xs font-semibold text-ink">Tour Completion Report</h3>
              <textarea
                rows={3}
                value={reportDraft}
                onChange={(e) => setReportDraft(e.target.value)}
                placeholder="Document final tour execution, guide notes, client feedback, and field incidents..."
                className="w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-xs text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
              <button
                type="submit"
                className="w-full rounded-md bg-accent px-3 py-2 text-xs font-medium text-accent-contrast hover:bg-accent-hover"
              >
                Submit Report & Mark Tour Completed
              </button>
            </form>
          </div>
        )}
      </SlideOver>
    </div>
  );
}
