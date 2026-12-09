import { useState, type FormEvent } from 'react';
import { Download, Plus } from 'lucide-react';
import type { CommissionRule, FinanceTransaction, Invoice, VendorBill } from '../types/erp';
import { apiPatch, apiPost, exportRowsToCsv, formatCurrency } from '../lib/api';
import { Modal } from './ui/Modal';
import { StatusText } from './ui/StatusText';

interface FinanceViewProps {
  invoices: Invoice[];
  bills: VendorBill[];
  transactions: FinanceTransaction[];
  commissions: CommissionRule[];
  onReload: () => void;
}

export function FinanceView({
  invoices,
  bills,
  transactions,
  commissions,
  onReload,
}: FinanceViewProps) {
  const [tab, setTab] = useState<'invoices' | 'bills' | 'ledger' | 'pnl'>('invoices');
  const [invModalOpen, setInvModalOpen] = useState(false);
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [trxModalOpen, setTrxModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Invoice form
  const [customerName, setCustomerName] = useState('');
  const [reference, setReference] = useState('');
  const [subtotalUsd, setSubtotalUsd] = useState('3500');
  const [taxRatePct, setTaxRatePct] = useState('15');
  const [paidUsd, setPaidUsd] = useState('0');
  const [dueDate, setDueDate] = useState('2026-12-15');

  // Bill form
  const [vendorName, setVendorName] = useState('');
  const [billCategory, setBillCategory] = useState<VendorBill['category']>('Hotel');
  const [billAmount, setBillAmount] = useState('1200');
  const [billDue, setBillDue] = useState('2026-12-12');

  // Ledger transaction form
  const [trxType, setTrxType] = useState<'Income' | 'Expense'>('Expense');
  const [trxCategory, setTrxCategory] = useState('Office & Permits');
  const [trxDesc, setTrxDesc] = useState('');
  const [trxAmount, setTrxAmount] = useState('250');

  const totalInvoiced = invoices.reduce((s, i) => s + i.totalUsd, 0);
  const totalCollected = invoices.reduce((s, i) => s + i.paidUsd, 0);
  const totalTaxVat = invoices.reduce((s, i) => s + i.taxUsd, 0);
  const totalVendorBills = bills.reduce((s, b) => s + b.amountUsd, 0);
  const totalCommissions = commissions.reduce((s, c) => s + c.commissionUsd, 0);
  const otherExpenses = transactions
    .filter((t) => t.type === 'Expense')
    .reduce((s, t) => s + t.amountUsd, 0);
  const netProfit = totalInvoiced - totalVendorBills - totalCommissions - otherExpenses;

  const handleCreateInvoice = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiPost('/api/finance/invoices', {
        customerName,
        reference,
        subtotalUsd: Number(subtotalUsd) || 0,
        taxRatePct: Number(taxRatePct) || 15,
        paidUsd: Number(paidUsd) || 0,
        dueDate,
      });
      setInvModalOpen(false);
      setCustomerName('');
      setReference('');
      onReload();
    } finally {
      setSaving(false);
    }
  };

  const handleRecordInvoicePayment = async (inv: Invoice) => {
    await apiPatch(`/api/finance/invoices/${inv.id}`, { paidUsd: inv.totalUsd });
    onReload();
  };

  const handleCreateBill = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiPost('/api/finance/bills', {
        vendorName,
        category: billCategory,
        amountUsd: Number(billAmount) || 0,
        dueDate: billDue,
      });
      setBillModalOpen(false);
      setVendorName('');
      onReload();
    } finally {
      setSaving(false);
    }
  };

  const handlePayBill = async (bill: VendorBill) => {
    await apiPatch(`/api/finance/bills/${bill.id}`, { paidUsd: bill.amountUsd });
    onReload();
  };

  const handleCreateTransaction = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiPost('/api/finance/transactions', {
        type: trxType,
        category: trxCategory,
        description: trxDesc,
        amountUsd: Number(trxAmount) || 0,
      });
      setTrxModalOpen(false);
      setTrxDesc('');
      onReload();
    } finally {
      setSaving(false);
    }
  };

  const handleExportPnL = () => {
    exportRowsToCsv(
      'hibir-profit-and-loss.csv',
      ['Line Item', 'Amount (USD)'],
      [
        ['Gross Invoiced Revenue', totalInvoiced],
        ['VAT Tax Collected (15%)', totalTaxVat],
        ['Net Revenue Excl. Tax', totalInvoiced - totalTaxVat],
        ['Supplier & Vendor Bills', -totalVendorBills],
        ['Sales & Partner Commissions', -totalCommissions],
        ['Operating & Fleet Ledger Expenses', -otherExpenses],
        ['Net Profit / Loss', netProfit],
      ]
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-ink">Accounting & Finance</h1>
          <p className="mt-0.5 text-sm text-muted">
            Customer invoicing & payments · Supplier bills · Income & expenses · VAT tax & Profit & Loss
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setBillModalOpen(true)}
            className="rounded-md border border-line-strong bg-surface-elevated px-3 py-2 text-xs font-medium text-ink-2 hover:bg-surface-hover whitespace-nowrap"
          >
            + Supplier Bill
          </button>
          <button
            type="button"
            onClick={() => setTrxModalOpen(true)}
            className="rounded-md border border-line-strong bg-surface-elevated px-3 py-2 text-xs font-medium text-ink-2 hover:bg-surface-hover whitespace-nowrap"
          >
            + Ledger Entry
          </button>
          <button
            type="button"
            onClick={() => setInvModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3.5 py-2 text-xs font-medium text-accent-contrast hover:bg-accent-hover whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            New Customer Invoice
          </button>
        </div>
      </div>

      {/* Financial Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-line bg-surface p-4">
          <p className="text-xs font-medium text-muted">Customer Invoiced / Collected</p>
          <p className="mt-1 font-mono text-xl font-semibold text-ink tabular-nums">
            {formatCurrency(totalInvoiced)}
          </p>
          <p className="mt-0.5 text-xs text-ok-text tabular-nums">
            Collected: {formatCurrency(totalCollected)}
          </p>
        </div>
        <div className="rounded-lg border border-line bg-surface p-4">
          <p className="text-xs font-medium text-muted">Supplier Payables</p>
          <p className="mt-1 font-mono text-xl font-semibold text-ink tabular-nums">
            {formatCurrency(totalVendorBills)}
          </p>
          <p className="mt-0.5 text-xs text-subtle tabular-nums">
            Commissions accrued: {formatCurrency(totalCommissions)}
          </p>
        </div>
        <div className="rounded-lg border border-line bg-surface p-4">
          <p className="text-xs font-medium text-muted">Tax Management (VAT 15%)</p>
          <p className="mt-1 font-mono text-xl font-semibold text-ink tabular-nums">
            {formatCurrency(totalTaxVat)}
          </p>
          <p className="mt-0.5 text-xs text-subtle">Standard Ethiopian Tour VAT</p>
        </div>
        <div className="rounded-lg border border-line bg-surface p-4">
          <p className="text-xs font-medium text-muted">Estimated Net Profit</p>
          <p
            className={`mt-1 font-mono text-xl font-semibold tabular-nums ${
              netProfit >= 0 ? 'text-ok-text' : 'text-bad-text'
            }`}
          >
            {formatCurrency(netProfit)}
          </p>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface p-2">
        <div className="flex flex-wrap items-center gap-1">
          {[
            { id: 'invoices', label: `Customer Invoices (${invoices.length})` },
            { id: 'bills', label: `Supplier Bills (${bills.length})` },
            { id: 'ledger', label: `Income & Expense Ledger (${transactions.length})` },
            { id: 'pnl', label: 'Profit & Loss Statement' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === item.id
                  ? 'bg-accent text-accent-contrast'
                  : 'text-muted hover:bg-surface-elevated hover:text-ink'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        {tab === 'pnl' && (
          <button
            type="button"
            onClick={handleExportPnL}
            className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface-elevated px-3 py-1.5 text-xs font-medium text-ink-2 hover:bg-surface-hover"
          >
            <Download className="h-3.5 w-3.5" />
            Download P&L CSV
          </button>
        )}
      </div>

      {/* Tab Content */}
      {tab === 'invoices' && (
        <div className="overflow-hidden rounded-lg border border-line bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-alt text-xs font-medium text-muted">
                  <th className="px-4 py-2.5">Invoice #</th>
                  <th className="px-4 py-2.5">Customer & Ref</th>
                  <th className="px-4 py-2.5">Due Date</th>
                  <th className="px-4 py-2.5 text-right">Subtotal</th>
                  <th className="px-4 py-2.5 text-right">VAT Tax</th>
                  <th className="px-4 py-2.5 text-right">Total / Paid</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/80">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-surface-elevated/70">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-ink">
                      {inv.invoiceNumber}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-ink">{inv.customerName}</div>
                      <div className="font-mono text-xs text-subtle">Ref: {inv.reference}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted tabular-nums">{inv.dueDate}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-ink-3 tabular-nums">
                      {formatCurrency(inv.subtotalUsd)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-ink-3 tabular-nums">
                      {formatCurrency(inv.taxUsd)} ({inv.taxRatePct}%)
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                      <div className="font-semibold text-ink">{formatCurrency(inv.totalUsd)}</div>
                      <div className="text-[11px] text-subtle">Paid: {formatCurrency(inv.paidUsd)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusText status={inv.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {inv.status !== 'Paid' && (
                        <button
                          type="button"
                          onClick={() => handleRecordInvoicePayment(inv)}
                          className="rounded border border-ok-border/35 bg-ok-bg/50 px-2.5 py-1 text-xs font-medium text-ok-text hover:bg-ok-bg/80 whitespace-nowrap"
                        >
                          Record Full Payment
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'bills' && (
        <div className="overflow-hidden rounded-lg border border-line bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-alt text-xs font-medium text-muted">
                  <th className="px-4 py-2.5">Bill #</th>
                  <th className="px-4 py-2.5">Supplier / Vendor</th>
                  <th className="px-4 py-2.5">Category</th>
                  <th className="px-4 py-2.5">Due Date</th>
                  <th className="px-4 py-2.5 text-right">Amount / Paid</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/80">
                {bills.map((bill) => (
                  <tr key={bill.id} className="hover:bg-surface-elevated/70">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-ink">
                      {bill.billNumber}
                    </td>
                    <td className="px-4 py-3 font-medium text-ink">{bill.vendorName}</td>
                    <td className="px-4 py-3 text-xs text-muted">{bill.category}</td>
                    <td className="px-4 py-3 font-mono text-xs text-muted tabular-nums">{bill.dueDate}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                      <div className="font-semibold text-ink">{formatCurrency(bill.amountUsd)}</div>
                      <div className="text-[11px] text-subtle">Paid: {formatCurrency(bill.paidUsd)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusText status={bill.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {bill.status !== 'Paid' && (
                        <button
                          type="button"
                          onClick={() => handlePayBill(bill)}
                          className="rounded border border-line-strong bg-surface-elevated px-2.5 py-1 text-xs font-medium text-ink-2 hover:bg-surface-hover whitespace-nowrap"
                        >
                          Pay Vendor Bill
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'ledger' && (
        <div className="overflow-hidden rounded-lg border border-line bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-alt text-xs font-medium text-muted">
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Type</th>
                  <th className="px-4 py-2.5">Category</th>
                  <th className="px-4 py-2.5">Description</th>
                  <th className="px-4 py-2.5">Branch</th>
                  <th className="px-4 py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/80">
                {transactions.map((t) => (
                  <tr key={t.id} className="hover:bg-surface-elevated/70">
                    <td className="px-4 py-2.5 font-mono text-xs text-muted tabular-nums">{t.date}</td>
                    <td className="px-4 py-2.5 text-xs font-medium">
                      <span className={t.type === 'Income' ? 'text-ok-text' : 'text-bad-text'}>
                        {t.type}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-ink-3">{t.category}</td>
                    <td className="px-4 py-2.5 text-xs text-ink">{t.description}</td>
                    <td className="px-4 py-2.5 text-xs text-subtle">{t.branch}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs font-medium text-ink tabular-nums">
                      {t.type === 'Expense' ? '-' : '+'}
                      {formatCurrency(t.amountUsd)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'pnl' && (
        <div className="rounded-lg border border-line bg-surface p-6 max-w-2xl">
          <h2 className="text-sm font-semibold text-ink">Statement of Profit & Loss (Current Period)</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between border-b border-line/80 pb-2">
              <dt className="text-muted">Gross Customer Invoiced Revenue</dt>
              <dd className="font-mono font-semibold text-ink tabular-nums">{formatCurrency(totalInvoiced)}</dd>
            </div>
            <div className="flex justify-between border-b border-line/80 pb-2">
              <dt className="text-muted">Less: VAT Liability (15%)</dt>
              <dd className="font-mono text-muted tabular-nums">-{formatCurrency(totalTaxVat)}</dd>
            </div>
            <div className="flex justify-between border-b border-line/80 pb-2">
              <dt className="text-muted">Less: Supplier & Vendor Bills (Airlines, Hotels, Partners)</dt>
              <dd className="font-mono text-bad-text tabular-nums">-{formatCurrency(totalVendorBills)}</dd>
            </div>
            <div className="flex justify-between border-b border-line/80 pb-2">
              <dt className="text-muted">Less: Agent & Sub-Agent Commissions</dt>
              <dd className="font-mono text-bad-text tabular-nums">-{formatCurrency(totalCommissions)}</dd>
            </div>
            <div className="flex justify-between border-b border-line pb-3">
              <dt className="text-muted">Less: Operating & Fleet Expenses</dt>
              <dd className="font-mono text-bad-text tabular-nums">-{formatCurrency(otherExpenses)}</dd>
            </div>
            <div className="flex justify-between pt-1 text-base font-semibold">
              <dt className="text-ink">Net Operating Profit</dt>
              <dd className={`font-mono tabular-nums ${netProfit >= 0 ? 'text-ok-text' : 'text-bad-text'}`}>
                {formatCurrency(netProfit)}
              </dd>
            </div>
          </dl>
        </div>
      )}

      {/* New Invoice Modal */}
      <Modal open={invModalOpen} onClose={() => setInvModalOpen(false)} title="Create Customer Invoice">
        <form onSubmit={handleCreateInvoice} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-ink-3">Customer Name *</label>
              <input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Tour / Booking Reference</label>
              <input
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="e.g. OP-2026-14"
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Subtotal (USD)</label>
              <input
                type="number"
                min="0"
                value={subtotalUsd}
                onChange={(e) => setSubtotalUsd(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Tax Rate (%)</label>
              <input
                type="number"
                min="0"
                value={taxRatePct}
                onChange={(e) => setTaxRatePct(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-ink-3">Initial Payment Received (USD)</label>
              <input
                type="number"
                min="0"
                value={paidUsd}
                onChange={(e) => setPaidUsd(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setInvModalOpen(false)}
              className="rounded-md border border-line-strong bg-surface-elevated px-4 py-2 text-xs font-medium text-ink-3 hover:bg-surface-hover"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-accent px-4 py-2 text-xs font-medium text-accent-contrast hover:bg-accent-hover"
            >
              Issue Invoice
            </button>
          </div>
        </form>
      </Modal>

      {/* New Bill Modal */}
      <Modal open={billModalOpen} onClose={() => setBillModalOpen(false)} title="Record Supplier / Vendor Bill">
        <form onSubmit={handleCreateBill} className="space-y-4">
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-ink-3">Vendor Name *</label>
              <input
                required
                value={vendorName}
                onChange={(e) => setVendorName(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Category</label>
              <select
                value={billCategory}
                onChange={(e) => setBillCategory(e.target.value as VendorBill['category'])}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="Airline">Airline</option>
                <option value="Hotel">Hotel</option>
                <option value="Transport">Transport</option>
                <option value="Tour Partner">Tour Partner</option>
                <option value="Operations">Operations</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink-3">Amount (USD)</label>
                <input
                  type="number"
                  min="0"
                  value={billAmount}
                  onChange={(e) => setBillAmount(e.target.value)}
                  className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-3">Due Date</label>
                <input
                  type="date"
                  value={billDue}
                  onChange={(e) => setBillDue(e.target.value)}
                  className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
                />
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setBillModalOpen(false)}
              className="rounded-md border border-line-strong bg-surface-elevated px-4 py-2 text-xs font-medium text-ink-3 hover:bg-surface-hover"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-accent px-4 py-2 text-xs font-medium text-accent-contrast hover:bg-accent-hover"
            >
              Save Bill
            </button>
          </div>
        </form>
      </Modal>

      {/* New Ledger Transaction Modal */}
      <Modal open={trxModalOpen} onClose={() => setTrxModalOpen(false)} title="Record Income / Expense Entry">
        <form onSubmit={handleCreateTransaction} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-ink-3">Type</label>
              <select
                value={trxType}
                onChange={(e) => setTrxType(e.target.value as 'Income' | 'Expense')}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="Income">Income</option>
                <option value="Expense">Expense</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Amount (USD)</label>
              <input
                type="number"
                min="0"
                value={trxAmount}
                onChange={(e) => setTrxAmount(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-3">Category</label>
            <input
              value={trxCategory}
              onChange={(e) => setTrxCategory(e.target.value)}
              className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-3">Description *</label>
            <input
              required
              value={trxDesc}
              onChange={(e) => setTrxDesc(e.target.value)}
              className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTrxModalOpen(false)}
              className="rounded-md border border-line-strong bg-surface-elevated px-4 py-2 text-xs font-medium text-ink-3 hover:bg-surface-hover"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-accent px-4 py-2 text-xs font-medium text-accent-contrast hover:bg-accent-hover"
            >
              Post Entry
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
