import { useState, type FormEvent } from 'react';
import { MessageSquarePlus, Plus, Search, Trash2 } from 'lucide-react';
import type { Customer } from '../types/erp';
import { apiDelete, apiPatch, apiPost, formatCurrency } from '../lib/api';
import { Modal, SlideOver } from './ui/Modal';
import { StatusText } from './ui/StatusText';
import { ImageUploadField } from './ui/ImageUploadField';

interface CrmViewProps {
  customers: Customer[];
  onReload: () => void;
}

const LEAD_STAGES: Customer['leadStatus'][] = [
  'New',
  'Contacted',
  'Qualified',
  'Proposal Sent',
  'Won',
  'Lost',
];

export function CrmView({ customers, onReload }: CrmViewProps) {
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('All');
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Form states
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [nationality, setNationality] = useState('Ethiopia');
  const [passportNumber, setPassportNumber] = useState('');
  const [customerType, setCustomerType] = useState<Customer['customerType']>('Individual');
  const [leadSource, setLeadSource] = useState<Customer['leadSource']>('Website');
  const [opportunityTitle, setOpportunityTitle] = useState('');
  const [opportunityValue, setOpportunityValue] = useState('2500');
  const [followUpDate, setFollowUpDate] = useState('2026-12-06');
  const [assignedAgent, setAssignedAgent] = useState('Dawit Bekele');
  const [notes, setNotes] = useState('');
  const [idDocumentImageUrl, setIdDocumentImageUrl] = useState('');
  const [previewDoc, setPreviewDoc] = useState<{ title: string; url: string } | null>(null);

  // Comm form
  const [commChannel, setCommChannel] = useState<'Call' | 'Email' | 'WhatsApp' | 'In-Person'>('Call');
  const [commSummary, setCommSummary] = useState('');

  const filtered = customers.filter((c) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      c.fullName.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.opportunityTitle.toLowerCase().includes(q) ||
      c.nationality.toLowerCase().includes(q);
    const matchesStage = stageFilter === 'All' || c.leadStatus === stageFilter;
    return matchesSearch && matchesStage;
  });

  const pipelineTotal = customers
    .filter((c) => c.leadStatus !== 'Lost')
    .reduce((sum, c) => sum + c.opportunityValue, 0);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await apiPost('/api/crm/customers', {
        fullName,
        email,
        phone,
        nationality,
        passportNumber,
        customerType,
        leadSource,
        leadStatus: 'New',
        opportunityTitle: opportunityTitle || `${fullName} Tour Inquiry`,
        opportunityValue: Number(opportunityValue) || 0,
        probability: 40,
        followUpDate,
        assignedAgent,
        notes,
        idDocumentImageUrl: idDocumentImageUrl || undefined,
      });
      setCreateOpen(false);
      setFullName('');
      setEmail('');
      setPhone('');
      setPassportNumber('');
      setIdDocumentImageUrl('');
      setOpportunityTitle('');
      setNotes('');
      onReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save customer.');
    } finally {
      setSaving(false);
    }
  };

  const handleStageChange = async (customerId: string, nextStatus: Customer['leadStatus']) => {
    const probability =
      nextStatus === 'Won' ? 100 : nextStatus === 'Lost' ? 0 : nextStatus === 'Proposal Sent' ? 75 : 50;
    const updated = await apiPatch<Customer>(`/api/crm/customers/${customerId}`, {
      leadStatus: nextStatus,
      probability,
    });
    if (selectedCustomer?.id === customerId) {
      setSelectedCustomer(updated);
    }
    onReload();
  };

  const handleAddCommunication = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer || !commSummary.trim()) return;
    setSaving(true);
    try {
      const updated = await apiPost<Customer>(
        `/api/crm/customers/${selectedCustomer.id}/communications`,
        {
          channel: commChannel,
          summary: commSummary,
          author: selectedCustomer.assignedAgent,
        }
      );
      setSelectedCustomer(updated);
      setCommSummary('');
      onReload();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await apiDelete(`/api/crm/customers/${id}`);
    if (selectedCustomer?.id === id) setSelectedCustomer(null);
    onReload();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-ink">Customer Relationship Management (CRM)</h1>
          <p className="mt-0.5 text-sm text-muted">
            Client profiles · Lead & inquiry pipeline · Follow-up scheduling · Communication history
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3.5 py-2 text-xs font-medium text-accent-contrast transition-colors hover:bg-accent-hover whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          Register Customer / Lead
        </button>
      </div>

      {/* Pipeline Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-line bg-surface p-4">
          <p className="text-xs font-medium text-muted">Total Customers & Leads</p>
          <p className="mt-1 font-mono text-xl font-semibold text-ink tabular-nums">
            {customers.length}
          </p>
        </div>
        <div className="rounded-lg border border-line bg-surface p-4">
          <p className="text-xs font-medium text-muted">Active Opportunity Pipeline</p>
          <p className="mt-1 font-mono text-xl font-semibold text-ok-text tabular-nums">
            {formatCurrency(pipelineTotal)}
          </p>
        </div>
        <div className="rounded-lg border border-line bg-surface p-4">
          <p className="text-xs font-medium text-muted">Scheduled Follow-Ups</p>
          <p className="mt-1 font-mono text-xl font-semibold text-ink tabular-nums">
            {customers.filter((c) => c.leadStatus !== 'Won' && c.leadStatus !== 'Lost').length}
          </p>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface p-3">
        <div className="relative min-w-[240px] flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search client, opportunity, nationality..."
            className="w-full rounded-md border border-line-strong bg-surface-alt py-1.5 pl-9 pr-3 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1 rounded-md border border-line bg-surface-alt p-1">
          {['All', ...LEAD_STAGES].map((stage) => (
            <button
              key={stage}
              type="button"
              onClick={() => setStageFilter(stage)}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                stageFilter === stage
                  ? 'bg-surface-hover text-ink shadow-xs'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {stage}
            </button>
          ))}
        </div>
      </div>

      {/* Customer & Opportunity Table */}
      <div className="overflow-hidden rounded-lg border border-line bg-surface">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-ink">No matching customers or leads</p>
            <p className="mt-1 text-xs text-muted">
              Adjust your search filter or register a new customer inquiry.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-alt text-xs font-medium text-muted">
                  <th className="px-4 py-2.5">Customer & Profile</th>
                  <th className="px-4 py-2.5">Sales Opportunity</th>
                  <th className="px-4 py-2.5 text-right">Est. Value</th>
                  <th className="px-4 py-2.5">Follow-Up</th>
                  <th className="px-4 py-2.5">Stage</th>
                  <th className="px-4 py-2.5">Agent</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/80">
                {filtered.map((cust) => (
                  <tr key={cust.id} className="hover:bg-surface-elevated/70">
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setSelectedCustomer(cust)}
                        className="text-left font-medium text-ink hover:text-ok-text"
                      >
                        {cust.fullName}
                      </button>
                      <div className="mt-0.5 text-xs text-muted">
                        {cust.customerType} · {cust.nationality} · {cust.phone || cust.email}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-xs font-medium text-ink-2">{cust.opportunityTitle}</div>
                      <div className="mt-0.5 text-xs text-subtle">Source: {cust.leadSource}</div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-medium text-ink tabular-nums">
                      {formatCurrency(cust.opportunityValue)}
                      <div className="text-[11px] text-muted">{cust.probability}% prob</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-ink-3 tabular-nums">
                      {cust.followUpDate}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={cust.leadStatus}
                        aria-label={`Lead stage for ${cust.fullName}`}
                        onChange={(e) =>
                          handleStageChange(cust.id, e.target.value as Customer['leadStatus'])
                        }
                        className="rounded border border-line-strong bg-surface-alt px-2 py-1 text-xs font-medium text-ink-2 focus:border-accent focus:outline-none"
                      >
                        {LEAD_STAGES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-3">{cust.assignedAgent}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedCustomer(cust)}
                          title="Communication history & profile"
                          className="rounded border border-line-strong bg-surface-elevated px-2 py-1 text-xs font-medium text-ink-2 hover:bg-surface-hover whitespace-nowrap"
                        >
                          History ({cust.communications?.length ?? 0})
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(cust.id)}
                          aria-label={`Delete ${cust.fullName}`}
                          className="rounded p-1 text-subtle hover:bg-bad-bg/60 hover:text-bad-text"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Register Customer Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Register Customer & Sales Inquiry"
        subtitle="Creates a CRM profile, lead record, and sales opportunity."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {error && (
            <p className="rounded border border-bad-border/35 bg-bad-bg/50 px-3 py-2 text-xs text-bad-text">
              {error}
            </p>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-ink-3">Full Name *</label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Customer Type</label>
              <select
                value={customerType}
                onChange={(e) => setCustomerType(e.target.value as Customer['customerType'])}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="Individual">Individual</option>
                <option value="Corporate">Corporate</option>
                <option value="Group">Group</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Phone</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Nationality</label>
              <input
                value={nationality}
                onChange={(e) => setNationality(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Passport Number</label>
              <input
                value={passportNumber}
                onChange={(e) => setPassportNumber(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <ImageUploadField
                label="National ID or Passport Image"
                helperText="Upload National ID or Passport copy (PNG, JPG, WebP)"
                value={idDocumentImageUrl}
                onChange={setIdDocumentImageUrl}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-ink-3">Sales Opportunity Title</label>
              <input
                value={opportunityTitle}
                onChange={(e) => setOpportunityTitle(e.target.value)}
                placeholder="e.g. Lalibela & Simien 7-Day Group Tour"
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Opportunity Value (USD)</label>
              <input
                type="number"
                min="0"
                value={opportunityValue}
                onChange={(e) => setOpportunityValue(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Next Follow-Up Date</label>
              <input
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Lead Source</label>
              <select
                value={leadSource}
                onChange={(e) => setLeadSource(e.target.value as Customer['leadSource'])}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="Website">Website</option>
                <option value="Referral">Referral</option>
                <option value="Walk-In">Walk-In</option>
                <option value="Agency Partner">Agency Partner</option>
                <option value="Corporate">Corporate</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Assigned Agent</label>
              <input
                value={assignedAgent}
                onChange={(e) => setAssignedAgent(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-3">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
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
              className="rounded-md bg-accent px-4 py-2 text-xs font-medium text-accent-contrast hover:bg-accent-hover disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Customer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Customer Detail & Communication History Slide-Over */}
      <SlideOver
        open={Boolean(selectedCustomer)}
        onClose={() => setSelectedCustomer(null)}
        title={selectedCustomer?.fullName ?? ''}
        subtitle={
          selectedCustomer
            ? `${selectedCustomer.customerType} · ${selectedCustomer.nationality} · Passport ${selectedCustomer.passportNumber || 'N/A'}`
            : ''
        }
      >
        {selectedCustomer && (
          <div className="space-y-6">
            <div className="rounded-lg border border-line bg-surface-alt p-4 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-medium text-ink-3">Opportunity</span>
                <StatusText status={selectedCustomer.leadStatus} />
              </div>
              <p className="text-sm font-medium text-ink">{selectedCustomer.opportunityTitle}</p>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-muted tabular-nums">
                <span>Value: {formatCurrency(selectedCustomer.opportunityValue)}</span>
                <span>Follow-up: {selectedCustomer.followUpDate}</span>
                <span>Agent: {selectedCustomer.assignedAgent}</span>
              </div>
              {selectedCustomer.notes && (
                <p className="border-t border-line pt-2 text-muted">{selectedCustomer.notes}</p>
              )}
            </div>

            {selectedCustomer.idDocumentImageUrl && (
              <div className="rounded-lg border border-line bg-surface-alt p-3">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-semibold text-ink-2">National ID / Passport Image</span>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewDoc({
                        title: `${selectedCustomer.fullName} · National ID / Passport`,
                        url: selectedCustomer.idDocumentImageUrl!,
                      })
                    }
                    className="text-xs font-medium text-ok-text hover:underline"
                  >
                    View Full Image
                  </button>
                </div>
                <img
                  src={selectedCustomer.idDocumentImageUrl}
                  alt={`${selectedCustomer.fullName} ID or Passport`}
                  referrerPolicy="no-referrer"
                  className="h-32 w-full rounded border border-line object-cover bg-surface"
                />
              </div>
            )}

            <form onSubmit={handleAddCommunication} className="space-y-3 border-b border-line pb-5">
              <h3 className="text-xs font-semibold text-ink">Log Communication / Follow-Up</h3>
              <div className="flex gap-2">
                <select
                  value={commChannel}
                  onChange={(e) => setCommChannel(e.target.value as typeof commChannel)}
                  className="rounded-md border border-line-strong bg-surface-alt px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                >
                  <option value="Call">Call</option>
                  <option value="Email">Email</option>
                  <option value="WhatsApp">WhatsApp</option>
                  <option value="In-Person">In-Person</option>
                </select>
                <input
                  value={commSummary}
                  onChange={(e) => setCommSummary(e.target.value)}
                  placeholder="Summary of call, email, or meeting..."
                  className="flex-1 rounded-md border border-line-strong bg-surface-alt px-3 py-1.5 text-xs text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={saving || !commSummary.trim()}
                  className="inline-flex items-center gap-1 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-accent-contrast hover:bg-accent-hover disabled:opacity-50 whitespace-nowrap"
                >
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  Log
                </button>
              </div>
            </form>

            <div>
              <h3 className="text-xs font-semibold text-ink">Communication History</h3>
              {selectedCustomer.communications.length === 0 ? (
                <p className="mt-3 text-xs text-muted">No communication records logged yet.</p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {selectedCustomer.communications.map((entry) => (
                    <li key={entry.id} className="rounded-md border border-line bg-surface-alt p-3 text-xs">
                      <div className="flex items-center justify-between text-muted">
                        <span className="font-medium text-ink-2">{entry.channel}</span>
                        <span className="font-mono tabular-nums">{entry.date}</span>
                      </div>
                      <p className="mt-1.5 text-ink-3 leading-relaxed">{entry.summary}</p>
                      <p className="mt-1 text-[11px] text-subtle">Logged by {entry.author}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </SlideOver>

      {/* ID / Passport Preview Modal */}
      <Modal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.title ?? 'National ID / Passport Image'}
      >
        {previewDoc && (
          <div className="space-y-4">
            <img
              src={previewDoc.url}
              alt={previewDoc.title}
              referrerPolicy="no-referrer"
              className="max-h-[65vh] w-full rounded-md border border-line object-contain bg-surface-alt"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="rounded-md border border-line-strong bg-surface-elevated px-4 py-2 text-xs font-medium text-ink-3 hover:bg-surface-hover"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
