import { useEffect, useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import type {
  Employee,
  LeaveRequest,
  PayrollRecord,
  RolePermissionTemplate,
  StaffPermissions,
  StaffRole,
  StaffSessionUser,
} from '../types/erp';
import { apiPatch, apiPost, formatCurrency } from '../lib/api';
import { STAFF_ROLES } from '../lib/rbac';
import { Modal } from './ui/Modal';
import { StatusText } from './ui/StatusText';
import { RolesPermissionsPanel } from './RolesPermissionsPanel';

interface HrmViewProps {
  employees: Employee[];
  leaves: LeaveRequest[];
  payroll: PayrollRecord[];
  roleTemplates: RolePermissionTemplate[];
  currentUser: StaffSessionUser | null;
  permissions: StaffPermissions;
  initialTab?: 'directory' | 'leaves' | 'payroll' | 'roles';
  onReload: () => Promise<void>;
  onSwitchStaff?: (employeeId: string) => Promise<void>;
}

export function HrmView({
  employees,
  leaves,
  payroll,
  roleTemplates,
  currentUser,
  permissions,
  initialTab = 'directory',
  onReload,
  onSwitchStaff,
}: HrmViewProps) {
  const [tab, setTab] = useState<'directory' | 'leaves' | 'payroll' | 'roles'>(initialTab);
  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  // Employee form
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<StaffRole>('Tour Guide');
  const [branch, setBranch] = useState('Addis Ababa HQ');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [baseSalaryUsd, setBaseSalaryUsd] = useState('900');
  const [assignedTour, setAssignedTour] = useState('Standby');

  // Leave form
  const [leaveEmpId, setLeaveEmpId] = useState(employees[0]?.id ?? '');
  const [leaveType, setLeaveType] = useState<LeaveRequest['leaveType']>('Annual');
  const [startDate, setStartDate] = useState('2026-12-10');
  const [endDate, setEndDate] = useState('2026-12-12');
  const [days, setDays] = useState('3');
  const [reason, setReason] = useState('');

  const handleRegisterEmployee = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiPost('/api/hrm/employees', {
        fullName,
        role,
        department: role === 'Tour Guide' ? 'Field Guiding' : role === 'Driver' ? 'Fleet & Logistics' : 'Operations',
        branch,
        email,
        phone,
        baseSalaryUsd: Number(baseSalaryUsd) || 800,
        assignedTour,
      });
      setEmpModalOpen(false);
      setFullName('');
      setEmail('');
      onReload();
    } finally {
      setSaving(false);
    }
  };

  const handleAttendance = async (emp: Employee, attendanceToday: Employee['attendanceToday']) => {
    await apiPatch(`/api/hrm/employees/${emp.id}`, { attendanceToday });
    onReload();
  };

  const handleCreateLeave = async (e: FormEvent) => {
    e.preventDefault();
    const emp = employees.find((x) => x.id === (leaveEmpId || employees[0]?.id));
    if (!emp) return;
    setSaving(true);
    try {
      await apiPost('/api/hrm/leaves', {
        employeeId: emp.id,
        employeeName: emp.fullName,
        leaveType,
        startDate,
        endDate,
        days: Number(days) || 1,
        reason,
      });
      setLeaveModalOpen(false);
      setReason('');
      onReload();
    } finally {
      setSaving(false);
    }
  };

  const handleLeaveDecision = async (leave: LeaveRequest, status: 'Approved' | 'Rejected') => {
    await apiPatch(`/api/hrm/leaves/${leave.id}`, { status });
    onReload();
  };

  const handleMarkPayrollPaid = async (record: PayrollRecord) => {
    await apiPatch(`/api/hrm/payroll/${record.id}`, { status: 'Paid' });
    onReload();
  };

  const handleGeneratePayrollRow = async () => {
    const firstUnbilled = employees.find(
      (e) => !payroll.some((p) => p.employeeId === e.id && p.month === '2026-11')
    );
    if (!firstUnbilled) return;
    await apiPost('/api/hrm/payroll', {
      employeeId: firstUnbilled.id,
      employeeName: firstUnbilled.fullName,
      role: firstUnbilled.role,
      month: '2026-11',
      baseSalaryUsd: firstUnbilled.baseSalaryUsd,
      allowanceUsd: 120,
    });
    onReload();
  };

  const canManageHrm = Boolean(permissions.modules.hrm?.manage);
  const canApprove = Boolean(permissions.canApproveLeavesAndPayroll);
  const canManageRoles = Boolean(permissions.canManageRoles);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-ink">Human Resource Management (HRM)</h1>
          <p className="mt-0.5 text-sm text-muted">
            Employee registration · Daily attendance · Leave & payroll · Staff roles & permissions
          </p>
        </div>
        {canManageHrm && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setLeaveEmpId(employees[0]?.id ?? '');
                setLeaveModalOpen(true);
              }}
              className="rounded-md border border-line-strong bg-surface-elevated px-3 py-2 text-xs font-medium text-ink-2 hover:bg-surface-hover whitespace-nowrap"
            >
              + Leave Request
            </button>
            <button
              type="button"
              onClick={() => setEmpModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3.5 py-2 text-xs font-medium text-accent-contrast hover:bg-accent-hover whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Register Employee
            </button>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface p-2">
        <div className="flex flex-wrap items-center gap-1">
          {[
            { id: 'directory', label: `Staff Directory & Attendance (${employees.length})` },
            { id: 'leaves', label: `Leave Management (${leaves.length})` },
            { id: 'payroll', label: `Monthly Payroll (${payroll.length})` },
            { id: 'roles', label: 'Roles & Permissions' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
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
        {tab === 'payroll' && canManageHrm && (
          <button
            type="button"
            onClick={handleGeneratePayrollRow}
            className="rounded-md border border-line-strong bg-surface-elevated px-3 py-1.5 text-xs font-medium text-ink-2 hover:bg-surface-hover"
          >
            Run Missing Staff Payroll
          </button>
        )}
      </div>

      {tab === 'directory' && (
        <div className="overflow-hidden rounded-lg border border-line bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-alt text-xs font-medium text-muted">
                  <th className="px-4 py-2.5">Code & Staff Member</th>
                  <th className="px-4 py-2.5">Role & Branch</th>
                  <th className="px-4 py-2.5">Tour / Desk Assignment</th>
                  <th className="px-4 py-2.5 text-right">Base Salary</th>
                  <th className="px-4 py-2.5">Attendance Today</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/80">
                {employees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-surface-elevated/70">
                    <td className="px-4 py-3">
                      <div className="font-medium text-ink">{emp.fullName}</div>
                      <div className="font-mono text-xs text-subtle">
                        {emp.employeeCode} · {emp.phone}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-xs font-medium text-ink-2">{emp.role}</div>
                      <div className="text-xs text-subtle">{emp.branch}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-3">{emp.assignedTour}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-medium text-ink tabular-nums">
                      {formatCurrency(emp.baseSalaryUsd)}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        disabled={!canManageHrm}
                        value={emp.attendanceToday}
                        aria-label={`Attendance for ${emp.fullName}`}
                        onChange={(e) =>
                          handleAttendance(emp, e.target.value as Employee['attendanceToday'])
                        }
                        className="rounded border border-line-strong bg-surface-alt px-2.5 py-1 text-xs font-medium text-ink focus:border-accent focus:outline-none disabled:bg-surface-elevated disabled:text-subtle"
                      >
                        <option value="Present">Present</option>
                        <option value="On Tour">On Tour</option>
                        <option value="Leave">Leave</option>
                        <option value="Absent">Absent</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'leaves' && (
        <div className="overflow-hidden rounded-lg border border-line bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-alt text-xs font-medium text-muted">
                  <th className="px-4 py-2.5">Employee</th>
                  <th className="px-4 py-2.5">Leave Type</th>
                  <th className="px-4 py-2.5">Period</th>
                  <th className="px-4 py-2.5">Reason</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Decision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/80">
                {leaves.map((lv) => (
                  <tr key={lv.id} className="hover:bg-surface-elevated/70">
                    <td className="px-4 py-3 font-medium text-ink">{lv.employeeName}</td>
                    <td className="px-4 py-3 text-xs text-ink-3">{lv.leaveType}</td>
                    <td className="px-4 py-3 font-mono text-xs text-muted tabular-nums">
                      {lv.startDate} → {lv.endDate} ({lv.days}d)
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">{lv.reason}</td>
                    <td className="px-4 py-3">
                      <StatusText status={lv.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {lv.status === 'Pending' && canApprove && (
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleLeaveDecision(lv, 'Approved')}
                            className="rounded border border-ok-border/35 bg-ok-bg/50 px-2.5 py-1 text-xs font-medium text-ok-text hover:bg-ok-bg/80"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleLeaveDecision(lv, 'Rejected')}
                            className="rounded border border-bad-border/35 bg-bad-bg/50 px-2.5 py-1 text-xs font-medium text-bad-text hover:bg-bad-bg/80"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'payroll' && (
        <div className="overflow-hidden rounded-lg border border-line bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-alt text-xs font-medium text-muted">
                  <th className="px-4 py-2.5">Employee</th>
                  <th className="px-4 py-2.5">Month</th>
                  <th className="px-4 py-2.5 text-right">Base Salary</th>
                  <th className="px-4 py-2.5 text-right">Field Allowance</th>
                  <th className="px-4 py-2.5 text-right">Tax Deduction</th>
                  <th className="px-4 py-2.5 text-right">Net Pay</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/80">
                {payroll.map((pay) => (
                  <tr key={pay.id} className="hover:bg-surface-elevated/70">
                    <td className="px-4 py-3">
                      <div className="font-medium text-ink">{pay.employeeName}</div>
                      <div className="text-xs text-subtle">{pay.role}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted">{pay.month}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-ink-3 tabular-nums">
                      {formatCurrency(pay.baseSalaryUsd)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-ink-3 tabular-nums">
                      {formatCurrency(pay.allowanceUsd)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-bad-text tabular-nums">
                      -{formatCurrency(pay.taxDeductionUsd)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-ink tabular-nums">
                      {formatCurrency(pay.netPayUsd)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusText status={pay.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {pay.status === 'Pending' && canApprove && (
                        <button
                          type="button"
                          onClick={() => handleMarkPayrollPaid(pay)}
                          className="rounded border border-ok-border/35 bg-ok-bg/50 px-2.5 py-1 text-xs font-medium text-ok-text hover:bg-ok-bg/80"
                        >
                          Disburse Pay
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

      {tab === 'roles' && (
        <RolesPermissionsPanel
          employees={employees}
          roleTemplates={roleTemplates}
          currentUserId={currentUser?.id ?? ''}
          canManageRoles={canManageRoles}
          onReload={onReload}
          onSwitchStaff={onSwitchStaff}
        />
      )}

      {/* Register Employee Modal */}
      <Modal open={empModalOpen} onClose={() => setEmpModalOpen(false)} title="Register Staff Member">
        <form onSubmit={handleRegisterEmployee} className="space-y-4">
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
              <label className="block text-xs font-medium text-ink-3">Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as StaffRole)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              >
                {STAFF_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Branch</label>
              <input
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Monthly Salary (USD)</label>
              <input
                type="number"
                min="0"
                value={baseSalaryUsd}
                onChange={(e) => setBaseSalaryUsd(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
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
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-ink-3">Assigned Tour / Responsibility</label>
              <input
                value={assignedTour}
                onChange={(e) => setAssignedTour(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEmpModalOpen(false)}
              className="rounded-md border border-line-strong bg-surface-elevated px-4 py-2 text-xs font-medium text-ink-3 hover:bg-surface-hover"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-accent px-4 py-2 text-xs font-medium text-accent-contrast hover:bg-accent-hover"
            >
              Save Employee
            </button>
          </div>
        </form>
      </Modal>

      {/* Leave Request Modal */}
      <Modal open={leaveModalOpen} onClose={() => setLeaveModalOpen(false)} title="Submit Leave Request">
        <form onSubmit={handleCreateLeave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-ink-3">Staff Member</label>
              <select
                value={leaveEmpId}
                onChange={(e) => setLeaveEmpId(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              >
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.fullName} ({e.role})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Leave Type</label>
              <select
                value={leaveType}
                onChange={(e) => setLeaveType(e.target.value as LeaveRequest['leaveType'])}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="Annual">Annual</option>
                <option value="Field Rest">Field Rest</option>
                <option value="Sick">Sick</option>
                <option value="Emergency">Emergency</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Total Days</label>
              <input
                type="number"
                min="1"
                value={days}
                onChange={(e) => setDays(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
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
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-3">Reason</label>
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setLeaveModalOpen(false)}
              className="rounded-md border border-line-strong bg-surface-elevated px-4 py-2 text-xs font-medium text-ink-3 hover:bg-surface-hover"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-accent px-4 py-2 text-xs font-medium text-accent-contrast hover:bg-accent-hover"
            >
              Submit Request
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
