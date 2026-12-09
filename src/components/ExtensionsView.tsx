import { useState, type FormEvent } from 'react';
import { Check, Plus, Send } from 'lucide-react';
import type {
  Branch,
  CommissionRule,
  ForeignBranchDispatch,
  NotificationLog,
  OnlineBookingRequest,
  ProcurementOrder,
  Supplier,
  TourPackage,
  TravelDocument,
  VisaApplication,
} from '../types/erp';
import { apiPatch, apiPost, formatCurrency } from '../lib/api';
import { Modal } from './ui/Modal';
import { StatusText } from './ui/StatusText';

type ExtensionTab =
  | 'visas'
  | 'documents'
  | 'suppliers'
  | 'procurement'
  | 'commissions'
  | 'onlineBookings'
  | 'branches'
  | 'foreignDispatches'
  | 'notifications';

interface ExtensionsViewProps {
  visas: VisaApplication[];
  documents: TravelDocument[];
  suppliers: Supplier[];
  procurement: ProcurementOrder[];
  commissions: CommissionRule[];
  onlineBookings: OnlineBookingRequest[];
  branches: Branch[];
  notifications: NotificationLog[];
  foreignDispatches?: ForeignBranchDispatch[];
  packages: TourPackage[];
  onReload: () => void;
  onOpenStorefront: () => void;
  onOpenForeignBranch?: () => void;
}

export function ExtensionsView({
  visas,
  documents,
  suppliers,
  procurement,
  commissions,
  onlineBookings,
  branches,
  notifications,
  foreignDispatches = [],
  onReload,
  onOpenStorefront,
  onOpenForeignBranch,
}: ExtensionsViewProps) {
  const [tab, setTab] = useState<ExtensionTab>('visas');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Generic dynamic form fields per active extension tab
  const [field1, setField1] = useState('');
  const [field2, setField2] = useState('');
  const [field3, setField3] = useState('');
  const [field4, setField4] = useState('');
  const [num1, setNum1] = useState('150');

  const tabs: Array<{ id: ExtensionTab; label: string }> = [
    { id: 'visas', label: `Visa Management (${visas.length})` },
    { id: 'documents', label: `Documents (${documents.length})` },
    { id: 'suppliers', label: `Suppliers (${suppliers.length})` },
    { id: 'procurement', label: `Procurement (${procurement.length})` },
    { id: 'commissions', label: `Commissions (${commissions.length})` },
    { id: 'onlineBookings', label: `Online Bookings (${onlineBookings.length})` },
    { id: 'branches', label: `Multi-Branch (${branches.length})` },
    { id: 'foreignDispatches', label: `Foreign Dispatches (${foreignDispatches.length})` },
    { id: 'notifications', label: `Notifications (${notifications.length})` },
  ];

  const resetForm = () => {
    setField1('');
    setField2('');
    setField3('');
    setField4('');
    setNum1('150');
  };

  const handleAddRecord = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      let payload: Record<string, unknown> = {};
      if (tab === 'visas') {
        payload = {
          applicantName: field1,
          passportNumber: field2,
          destinationCountry: field3 || 'United Arab Emirates',
          visaType: field4 || 'Tourist',
          submittedDate: new Date().toISOString().slice(0, 10),
          appointmentDate: '2026-12-10',
          requirementsMet: 'Passport + itinerary verified',
          feeUsd: Number(num1) || 120,
          status: 'Submitted',
        };
      } else if (tab === 'documents') {
        payload = {
          ownerName: field1,
          docType: field2 || 'Passport',
          documentNumber: field3,
          referenceTour: field4 || 'OP-2026-11',
          expiryDate: '2028-01-01',
          verified: false,
        };
      } else if (tab === 'suppliers') {
        payload = {
          name: field1,
          category: field2 || 'Hotel',
          city: field3 || 'Addis Ababa',
          contactPerson: field4,
          phone: '+251 110 000 000',
          email: 'partner@supplier.et',
          contractTerms: 'Net 15 Corporate Rate',
          status: 'Active',
        };
      } else if (tab === 'procurement') {
        payload = {
          poNumber: `PO-2026-${Math.floor(200 + Math.random() * 799)}`,
          supplierName: field1,
          itemDescription: field2,
          requestedBy: field3 || 'Dawit Bekele',
          requestDate: new Date().toISOString().slice(0, 10),
          amountUsd: Number(num1) || 500,
          status: 'Requested',
        };
      } else if (tab === 'commissions') {
        const bookingTotal = Number(num1) || 5000;
        const ratePct = Number(field4) || 5;
        payload = {
          agentName: field1,
          channel: field2 || 'Internal Sales',
          bookingReference: field3 || 'OP-2026-11',
          bookingTotalUsd: bookingTotal,
          ratePct,
          commissionUsd: Math.round((bookingTotal * ratePct) / 100),
          payoutStatus: 'Pending',
        };
      } else if (tab === 'branches') {
        payload = {
          code: field1.toUpperCase() || 'BR-NEW',
          name: field2,
          city: field3,
          managerName: field4,
          phone: '+251 116 000 000',
          staffCount: Number(num1) || 4,
          monthlyRevenueUsd: 8000,
          status: 'Active',
        };
      } else if (tab === 'notifications') {
        payload = {
          recipient: field1,
          channel: field2 || 'Email',
          subject: field3,
          triggerType: field4 || 'Booking Reminder',
          scheduledFor: new Date().toISOString().slice(0, 16).replace('T', ' '),
          status: 'Queued',
        };
      }

      await apiPost(`/api/extensions/${tab}`, payload);
      setAddModalOpen(false);
      resetForm();
      onReload();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-ink">Additional Agency Modules</h1>
          <p className="mt-0.5 text-sm text-muted">
            Visa tracking · Document vault · Suppliers & procurement · Commissions · Online bookings · Multi-branch & notifications
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onOpenForeignBranch && (
            <button
              type="button"
              onClick={onOpenForeignBranch}
              className="rounded-md bg-[#B2D235] px-3 py-2 text-xs font-bold text-black hover:bg-[#C3E04B] whitespace-nowrap"
            >
              Open Foreign Branch Portal
            </button>
          )}
          <button
            type="button"
            onClick={onOpenStorefront}
            className="rounded-md border border-line-strong bg-surface-elevated px-3 py-2 text-xs font-medium text-ink-2 hover:bg-surface-hover whitespace-nowrap"
          >
            Preview Public Booking Portal
          </button>
          {tab !== 'onlineBookings' && tab !== 'foreignDispatches' && (
            <button
              type="button"
              onClick={() => {
                resetForm();
                setAddModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3.5 py-2 text-xs font-medium text-accent-contrast hover:bg-accent-hover whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Record
            </button>
          )}
        </div>
      </div>

      {/* Module Tab Selector */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg border border-line bg-surface p-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === t.id
                ? 'bg-accent text-accent-contrast'
                : 'text-muted hover:bg-surface-elevated hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 1. Visa Management */}
      {tab === 'visas' && (
        <div className="overflow-hidden rounded-lg border border-line bg-surface">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-alt text-xs font-medium text-muted">
                <th className="px-4 py-2.5">Applicant & Passport</th>
                <th className="px-4 py-2.5">Destination & Type</th>
                <th className="px-4 py-2.5">Requirements Checklist</th>
                <th className="px-4 py-2.5 text-right">Fee</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/80">
              {visas.map((v) => (
                <tr key={v.id} className="hover:bg-surface-elevated/70">
                  <td className="px-4 py-3">
                    <div className="font-medium text-ink">{v.applicantName}</div>
                    <div className="font-mono text-xs text-subtle">{v.passportNumber}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div className="font-medium text-ink-2">{v.destinationCountry}</div>
                    <div className="text-subtle">{v.visaType} · Appt: {v.appointmentDate}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted">{v.requirementsMet}</td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-ink tabular-nums">
                    {formatCurrency(v.feeUsd)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusText status={v.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <select
                      value={v.status}
                      onChange={async (e) => {
                        await apiPatch(`/api/extensions/visas/${v.id}`, { status: e.target.value });
                        onReload();
                      }}
                      className="rounded border border-line-strong bg-surface-alt px-2 py-1 text-xs text-ink focus:border-accent focus:outline-none"
                    >
                      <option value="Submitted">Submitted</option>
                      <option value="Processing">Processing</option>
                      <option value="Approved">Approved</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 2. Document Management */}
      {tab === 'documents' && (
        <div className="overflow-hidden rounded-lg border border-line bg-surface">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-alt text-xs font-medium text-muted">
                <th className="px-4 py-2.5">Traveler / Owner</th>
                <th className="px-4 py-2.5">Document Type</th>
                <th className="px-4 py-2.5">Document #</th>
                <th className="px-4 py-2.5">Tour Reference</th>
                <th className="px-4 py-2.5">Expiry</th>
                <th className="px-4 py-2.5">Verification</th>
                <th className="px-4 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/80">
              {documents.map((doc) => (
                <tr key={doc.id} className="hover:bg-surface-elevated/70">
                  <td className="px-4 py-3 font-medium text-ink">{doc.ownerName}</td>
                  <td className="px-4 py-3 text-xs text-ink-3">{doc.docType}</td>
                  <td className="px-4 py-3 font-mono text-xs text-ink-2">{doc.documentNumber}</td>
                  <td className="px-4 py-3 font-mono text-xs text-subtle">{doc.referenceTour}</td>
                  <td className="px-4 py-3 font-mono text-xs text-muted tabular-nums">{doc.expiryDate}</td>
                  <td className="px-4 py-3">
                    <StatusText status={doc.verified ? 'Verified' : 'Pending'} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={async () => {
                        await apiPatch(`/api/extensions/documents/${doc.id}`, {
                          verified: !doc.verified,
                        });
                        onReload();
                      }}
                      className="rounded border border-line-strong bg-surface-elevated px-2.5 py-1 text-xs font-medium text-ink-2 hover:bg-surface-hover"
                    >
                      {doc.verified ? 'Mark Unverified' : 'Verify Document'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 3. Supplier Management */}
      {tab === 'suppliers' && (
        <div className="overflow-hidden rounded-lg border border-line bg-surface">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-alt text-xs font-medium text-muted">
                <th className="px-4 py-2.5">Supplier Name</th>
                <th className="px-4 py-2.5">Category & City</th>
                <th className="px-4 py-2.5">Contact Person</th>
                <th className="px-4 py-2.5">Contract Terms</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/80">
              {suppliers.map((sup) => (
                <tr key={sup.id} className="hover:bg-surface-elevated/70">
                  <td className="px-4 py-3 font-medium text-ink">{sup.name}</td>
                  <td className="px-4 py-3 text-xs text-muted">
                    {sup.category} · {sup.city}
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-3">
                    <div>{sup.contactPerson}</div>
                    <div className="text-subtle">{sup.phone}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted">{sup.contractTerms}</td>
                  <td className="px-4 py-3">
                    <StatusText status={sup.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 4. Procurement */}
      {tab === 'procurement' && (
        <div className="overflow-hidden rounded-lg border border-line bg-surface">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-alt text-xs font-medium text-muted">
                <th className="px-4 py-2.5">PO #</th>
                <th className="px-4 py-2.5">Supplier & Purchase Item</th>
                <th className="px-4 py-2.5">Requested By</th>
                <th className="px-4 py-2.5 text-right">Amount</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Workflow</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/80">
              {procurement.map((po) => (
                <tr key={po.id} className="hover:bg-surface-elevated/70">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-ink">{po.poNumber}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-ink">{po.supplierName}</div>
                    <div className="text-xs text-muted">{po.itemDescription}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted">
                    {po.requestedBy} · {po.requestDate}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs font-medium text-ink tabular-nums">
                    {formatCurrency(po.amountUsd)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusText status={po.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    {po.status === 'Requested' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await apiPatch(`/api/extensions/procurement/${po.id}`, { status: 'Approved' });
                          onReload();
                        }}
                        className="rounded border border-ok-border/35 bg-ok-bg/50 px-2.5 py-1 text-xs font-medium text-ok-text hover:bg-ok-bg/80"
                      >
                        Approve PO
                      </button>
                    )}
                    {po.status === 'Approved' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await apiPatch(`/api/extensions/procurement/${po.id}`, { status: 'Received' });
                          onReload();
                        }}
                        className="rounded border border-line-strong bg-surface-elevated px-2.5 py-1 text-xs font-medium text-ink-2 hover:bg-surface-hover"
                      >
                        Mark Received
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 5. Commission Management */}
      {tab === 'commissions' && (
        <div className="overflow-hidden rounded-lg border border-line bg-surface">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-alt text-xs font-medium text-muted">
                <th className="px-4 py-2.5">Agent / Partner</th>
                <th className="px-4 py-2.5">Channel</th>
                <th className="px-4 py-2.5">Booking Ref</th>
                <th className="px-4 py-2.5 text-right">Booking Total</th>
                <th className="px-4 py-2.5 text-right">Rate</th>
                <th className="px-4 py-2.5 text-right">Commission</th>
                <th className="px-4 py-2.5">Payout</th>
                <th className="px-4 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/80">
              {commissions.map((c) => (
                <tr key={c.id} className="hover:bg-surface-elevated/70">
                  <td className="px-4 py-3 font-medium text-ink">{c.agentName}</td>
                  <td className="px-4 py-3 text-xs text-muted">{c.channel}</td>
                  <td className="px-4 py-3 font-mono text-xs text-ink-3">{c.bookingReference}</td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-ink-2 tabular-nums">
                    {formatCurrency(c.bookingTotalUsd)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-muted tabular-nums">
                    {c.ratePct}%
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-ok-text tabular-nums">
                    {formatCurrency(c.commissionUsd)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusText status={c.payoutStatus} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    {c.payoutStatus === 'Pending' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await apiPatch(`/api/extensions/commissions/${c.id}`, {
                            payoutStatus: 'Paid',
                          });
                          onReload();
                        }}
                        className="rounded border border-ok-border/35 bg-ok-bg/50 px-2.5 py-1 text-xs font-medium text-ok-text hover:bg-ok-bg/80"
                      >
                        Mark Paid
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 6. Online Booking Requests */}
      {tab === 'onlineBookings' && (
        <div className="overflow-hidden rounded-lg border border-line bg-surface">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-alt text-xs font-medium text-muted">
                <th className="px-4 py-2.5">Request #</th>
                <th className="px-4 py-2.5">Traveler</th>
                <th className="px-4 py-2.5">Requested Package</th>
                <th className="px-4 py-2.5">Preferred Date</th>
                <th className="px-4 py-2.5 text-right">Pax / Est. Total</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/80">
              {onlineBookings.map((req) => (
                <tr key={req.id} className="hover:bg-surface-elevated/70">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-ink">
                    {req.requestCode}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-ink">{req.customerName}</div>
                    <div className="text-xs text-subtle">{req.email}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-xs font-medium text-ink-2">{req.packageName}</div>
                    <div className="text-xs text-subtle">{req.notes}</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-muted tabular-nums">
                    {req.preferredDate}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-ink-3 tabular-nums">
                    <div>{req.travelersCount} pax</div>
                    <div className="font-semibold text-ink">{formatCurrency(req.estimatedTotalUsd)}</div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusText status={req.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    {req.status === 'Pending Review' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await apiPost(`/api/extensions/onlineBookings/${req.id}/convert`, {});
                          onReload();
                        }}
                        className="inline-flex items-center gap-1 rounded border border-ok-border/35 bg-ok-bg/50 px-2.5 py-1 text-xs font-medium text-ok-text hover:bg-ok-bg/80 whitespace-nowrap"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approve & Convert
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 7. Multi-Branch Management */}
      {tab === 'branches' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {branches.map((br) => {
            const isForeign = br.branchType === 'Foreign' || br.code.startsWith('FBR');
            return (
              <div
                key={br.id}
                className={`rounded-lg border p-4 ${
                  isForeign ? 'border-[#B2D235]/50 bg-[#B2D235]/15' : 'border-line bg-surface'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs text-muted">
                      {br.code} · {isForeign ? 'Foreign Branch' : 'Domestic'}
                    </span>
                    <h3 className="text-sm font-semibold text-ink">{br.name}</h3>
                  </div>
                  <StatusText status={br.status} />
                </div>
                <p className="mt-1 text-xs text-muted">
                  {br.city}{br.country ? `, ${br.country}` : ''} · Manager: {br.managerName}
                </p>
                <dl className="mt-4 flex justify-between border-t border-line/80 pt-3 text-xs">
                  <div>
                    <dt className="text-subtle">Staff</dt>
                    <dd className="font-mono font-semibold text-ink tabular-nums">{br.staffCount}</dd>
                  </div>
                  <div className="text-right">
                    <dt className="text-subtle">Monthly Revenue</dt>
                    <dd className="font-mono font-semibold text-ok-text tabular-nums">
                      {formatCurrency(br.monthlyRevenueUsd)}
                    </dd>
                  </div>
                </dl>
                {isForeign && onOpenForeignBranch && (
                  <button
                    type="button"
                    onClick={onOpenForeignBranch}
                    className="mt-3 w-full rounded-md bg-[#B2D235] px-3 py-1.5 text-xs font-bold text-black hover:bg-[#C3E04B]"
                  >
                    Open Foreign Branch Portal
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 8. Foreign Branch Dispatches */}
      {tab === 'foreignDispatches' && (
        <div className="overflow-hidden rounded-lg border border-line bg-surface">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-alt text-xs font-medium text-muted">
                <th className="px-4 py-2.5">Code & Branch</th>
                <th className="px-4 py-2.5">Type & Travelers</th>
                <th className="px-4 py-2.5">Package & Notes</th>
                <th className="px-4 py-2.5">Dates & Flight</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">HQ Processing</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/80">
              {foreignDispatches.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-subtle">
                    No incoming foreign branch dispatches yet.
                  </td>
                </tr>
              ) : (
                foreignDispatches.map((d) => (
                  <tr key={d.id} className="hover:bg-surface-elevated/70">
                    <td className="px-4 py-3">
                      <div className="font-mono text-xs font-semibold text-ink">{d.dispatchCode}</div>
                      <div className="text-xs text-subtle">{d.branchCode}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-ink">
                        {d.dispatchType} · {d.groupName}
                      </div>
                      <div className="text-xs text-muted">
                        {d.travelerCount} pax · {d.customers.map((c) => c.fullName).join(', ')}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-xs font-medium text-ink-2">{d.packageName}</div>
                      <div className="text-xs text-subtle">{d.notes}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted tabular-nums">
                      <div>
                        {d.arrivalDate} → {d.departureDate}
                      </div>
                      <div className="text-subtle">{d.flightNumber}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-xs font-semibold text-ink-2">{d.status}</div>
                      {d.linkedTourCode && (
                        <div className="font-mono text-[11px] text-ok-text">{d.linkedTourCode}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {d.status === 'Sent to HQ' && (
                          <button
                            type="button"
                            onClick={async () => {
                              await apiPatch(`/api/extensions/foreignDispatches/${d.id}`, {
                                status: 'Received by HQ',
                              });
                              onReload();
                            }}
                            className="rounded border border-line-strong bg-surface-elevated px-2.5 py-1 text-xs font-medium text-ink-2 hover:bg-surface-hover whitespace-nowrap"
                          >
                            Mark Received
                          </button>
                        )}
                        {(d.status === 'Sent to HQ' || d.status === 'Received by HQ') && (
                          <button
                            type="button"
                            onClick={async () => {
                              await apiPost(`/api/extensions/foreignDispatches/${d.id}/schedule`, {});
                              onReload();
                            }}
                            className="inline-flex items-center gap-1 rounded border border-[#B2D235]/50 bg-[#B2D235]/20 px-2.5 py-1 text-xs font-semibold text-ink hover:bg-[#B2D235]/30 whitespace-nowrap"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Schedule Tour
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* 8. Notification Management */}
      {tab === 'notifications' && (
        <div className="overflow-hidden rounded-lg border border-line bg-surface">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-alt text-xs font-medium text-muted">
                <th className="px-4 py-2.5">Recipient</th>
                <th className="px-4 py-2.5">Channel & Trigger</th>
                <th className="px-4 py-2.5">Message Subject</th>
                <th className="px-4 py-2.5">Scheduled</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Dispatch</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/80">
              {notifications.map((n) => (
                <tr key={n.id} className="hover:bg-surface-elevated/70">
                  <td className="px-4 py-3 font-mono text-xs text-ink">{n.recipient}</td>
                  <td className="px-4 py-3 text-xs text-ink-3">
                    {n.channel} · {n.triggerType}
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-2">{n.subject}</td>
                  <td className="px-4 py-3 font-mono text-xs text-subtle tabular-nums">{n.scheduledFor}</td>
                  <td className="px-4 py-3">
                    <StatusText status={n.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    {n.status === 'Queued' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await apiPatch(`/api/extensions/notifications/${n.id}`, { status: 'Sent' });
                          onReload();
                        }}
                        className="inline-flex items-center gap-1 rounded border border-ok-border/35 bg-ok-bg/50 px-2.5 py-1 text-xs font-medium text-ok-text hover:bg-ok-bg/80"
                      >
                        <Send className="h-3 w-3" />
                        Send Now
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Generic Add Record Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title={`Add ${tabs.find((t) => t.id === tab)?.label.split(' (')[0] ?? 'Record'}`}
      >
        <form onSubmit={handleAddRecord} className="space-y-4">
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-ink-3">
                {tab === 'visas'
                  ? 'Applicant Name *'
                  : tab === 'documents'
                    ? 'Owner / Traveler Name *'
                    : tab === 'suppliers'
                      ? 'Supplier Name *'
                      : tab === 'procurement'
                        ? 'Supplier Name *'
                        : tab === 'commissions'
                          ? 'Agent / Partner Name *'
                          : tab === 'branches'
                            ? 'Branch Code *'
                            : 'Recipient Email / Phone *'}
              </label>
              <input
                required
                value={field1}
                onChange={(e) => setField1(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-3">
                {tab === 'visas'
                  ? 'Passport Number'
                  : tab === 'documents'
                    ? 'Document Type (Passport, Visa, E-Ticket, Voucher)'
                    : tab === 'suppliers'
                      ? 'Category (Airline, Hotel, Transport Provider, Tour Partner)'
                      : tab === 'procurement'
                        ? 'Item Description'
                        : tab === 'commissions'
                          ? 'Sales Channel (Internal Sales / Sub-Agent)'
                          : tab === 'branches'
                            ? 'Branch Name'
                            : 'Channel (Email / SMS)'}
              </label>
              <input
                value={field2}
                onChange={(e) => setField2(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-3">
                {tab === 'visas'
                  ? 'Destination Country'
                  : tab === 'documents'
                    ? 'Document Number'
                    : tab === 'suppliers'
                      ? 'City'
                      : tab === 'procurement'
                        ? 'Requested By'
                        : tab === 'commissions'
                          ? 'Booking Reference'
                          : tab === 'branches'
                            ? 'City'
                            : 'Notification Subject'}
              </label>
              <input
                value={field3}
                onChange={(e) => setField3(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-3">
                {tab === 'visas'
                  ? 'Visa Type (Tourist / Business / e-Visa)'
                  : tab === 'documents'
                    ? 'Tour Reference'
                    : tab === 'suppliers'
                      ? 'Contact Person'
                      : tab === 'commissions'
                        ? 'Commission Rate (%)'
                        : tab === 'branches'
                          ? 'Branch Manager'
                          : 'Trigger Type (Booking Reminder / Payment Due)'}
              </label>
              <input
                value={field4}
                onChange={(e) => setField4(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
            </div>

            {(tab === 'visas' || tab === 'procurement' || tab === 'commissions' || tab === 'branches') && (
              <div>
                <label className="block text-xs font-medium text-ink-3">
                  {tab === 'branches'
                    ? 'Staff Count'
                    : tab === 'commissions'
                      ? 'Booking Total (USD)'
                      : 'Amount / Fee (USD)'}
                </label>
                <input
                  type="number"
                  min="0"
                  value={num1}
                  onChange={(e) => setNum1(e.target.value)}
                  className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
                />
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="rounded-md border border-line-strong bg-surface-elevated px-4 py-2 text-xs font-medium text-ink-3 hover:bg-surface-hover"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-accent px-4 py-2 text-xs font-medium text-accent-contrast hover:bg-accent-hover"
            >
              {saving ? 'Saving...' : 'Save Record'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
