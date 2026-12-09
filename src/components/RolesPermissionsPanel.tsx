import { useEffect, useState } from 'react';
import { ShieldCheck, UserCog } from 'lucide-react';
import type {
  Employee,
  ModuleId,
  RolePermissionTemplate,
  StaffPermissions,
  StaffRole,
} from '../types/erp';
import {
  ALL_MODULES,
  DEFAULT_ROLE_TEMPLATES,
  STAFF_ROLES,
  clonePermissions,
  getDefaultPermissionsForRole,
  resolveEmployeePermissions,
} from '../lib/rbac';
import { apiPatch, apiPut } from '../lib/api';
import { Modal } from './ui/Modal';

interface RolesPermissionsPanelProps {
  employees: Employee[];
  roleTemplates: RolePermissionTemplate[];
  currentUserId: string;
  canManageRoles: boolean;
  onReload: () => Promise<void>;
  onSwitchStaff?: (employeeId: string) => Promise<void>;
}

export function RolesPermissionsPanel({
  employees,
  roleTemplates,
  currentUserId,
  canManageRoles,
  onReload,
  onSwitchStaff,
}: RolesPermissionsPanelProps) {
  const effectiveTemplates = roleTemplates.length > 0 ? roleTemplates : DEFAULT_ROLE_TEMPLATES;
  const [selectedRole, setSelectedRole] = useState<StaffRole>('Travel Consultant');
  const activeTemplate =
    effectiveTemplates.find((t) => t.role === selectedRole) ?? effectiveTemplates[0];

  const [draftRolePerms, setDraftRolePerms] = useState<StaffPermissions>(() =>
    clonePermissions(activeTemplate.permissions)
  );
  const [savingRole, setSavingRole] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  // Per-staff custom permission modal state
  const [editingStaff, setEditingStaff] = useState<Employee | null>(null);
  const [staffRoleDraft, setStaffRoleDraft] = useState<StaffRole>('Travel Consultant');
  const [staffStatusDraft, setStaffStatusDraft] = useState<'Active' | 'Suspended'>('Active');
  const [staffPermsDraft, setStaffPermsDraft] = useState<StaffPermissions>(() =>
    getDefaultPermissionsForRole('Travel Consultant', effectiveTemplates)
  );
  const [savingStaff, setSavingStaff] = useState(false);

  useEffect(() => {
    const found =
      effectiveTemplates.find((t) => t.role === selectedRole) ?? effectiveTemplates[0];
    setDraftRolePerms(clonePermissions(found.permissions));
  }, [selectedRole, effectiveTemplates]);

  const toggleModulePerm = (
    perms: StaffPermissions,
    modId: ModuleId,
    field: 'view' | 'manage',
    checked: boolean
  ): StaffPermissions => {
    const next = clonePermissions(perms);
    if (field === 'view') {
      next.modules[modId].view = checked;
      if (!checked) next.modules[modId].manage = false;
    } else {
      next.modules[modId].manage = checked;
      if (checked) next.modules[modId].view = true;
    }
    return next;
  };

  const handleSaveRoleTemplate = async (applyToStaff: boolean) => {
    if (!canManageRoles) return;
    setSavingRole(true);
    setFeedback('');
    setError('');
    try {
      await apiPut(`/api/rbac/roles/${encodeURIComponent(activeTemplate.id)}`, {
        permissions: draftRolePerms,
        applyToStaff,
      });
      await onReload();
      setFeedback(
        applyToStaff
          ? `Saved ${selectedRole} template and applied to all ${selectedRole} staff.`
          : `Saved ${selectedRole} permission template.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save role template.');
    } finally {
      setSavingRole(false);
    }
  };

  const openEditStaffModal = (emp: Employee) => {
    setEditingStaff(emp);
    setStaffRoleDraft(emp.role);
    setStaffStatusDraft(emp.accessStatus === 'Suspended' ? 'Suspended' : 'Active');
    setStaffPermsDraft(resolveEmployeePermissions(emp, effectiveTemplates));
    setError('');
  };

  const handleQuickRoleChange = async (emp: Employee, nextRole: StaffRole) => {
    if (!canManageRoles) return;
    setError('');
    setFeedback('');
    try {
      await apiPatch(`/api/hrm/employees/${emp.id}/permissions`, {
        role: nextRole,
        accessStatus: emp.accessStatus === 'Suspended' ? 'Suspended' : 'Active',
        resetToRoleDefault: true,
      });
      await onReload();
      setFeedback(`Updated ${emp.fullName} to ${nextRole} with default role permissions.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update staff role.');
    }
  };

  const handleToggleAccessStatus = async (emp: Employee) => {
    if (!canManageRoles) return;
    setError('');
    setFeedback('');
    const nextStatus = emp.accessStatus === 'Suspended' ? 'Active' : 'Suspended';
    try {
      await apiPatch(`/api/hrm/employees/${emp.id}/permissions`, {
        role: emp.role,
        accessStatus: nextStatus,
        permissions: resolveEmployeePermissions(emp, effectiveTemplates),
      });
      await onReload();
      setFeedback(`${emp.fullName} access status set to ${nextStatus}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update staff access status.');
    }
  };

  const handleSaveStaffPermissions = async (resetToRoleDefault = false) => {
    if (!editingStaff || !canManageRoles) return;
    setSavingStaff(true);
    setError('');
    setFeedback('');
    try {
      await apiPatch(`/api/hrm/employees/${editingStaff.id}/permissions`, {
        role: staffRoleDraft,
        accessStatus: staffStatusDraft,
        permissions: resetToRoleDefault
          ? getDefaultPermissionsForRole(staffRoleDraft, effectiveTemplates)
          : staffPermsDraft,
        resetToRoleDefault,
      });
      setEditingStaff(null);
      await onReload();
      setFeedback(`Updated access permissions for ${editingStaff.fullName}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save staff permissions.');
    } finally {
      setSavingStaff(false);
    }
  };

  return (
    <div className="space-y-6">
      {!canManageRoles && (
        <div className="rounded-lg border border-warn-border/35 bg-warn-bg/50 px-4 py-3 text-xs text-warn-text">
          Read-only view: Your current role does not include permission to modify staff roles or security matrices.
        </div>
      )}

      {feedback && (
        <div className="rounded-lg border border-ok-border/35 bg-ok-bg/50 px-4 py-2.5 text-xs font-medium text-ok-text">
          {feedback}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-bad-border/35 bg-bad-bg/50 px-4 py-2.5 text-xs font-medium text-bad-text">
          {error}
        </div>
      )}

      {/* Section 1: Role Permission Matrix */}
      <section className="overflow-hidden rounded-lg border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-ink">Role Permission Templates</h2>
            <p className="mt-0.5 text-xs text-muted">
              Configure module visibility, edit rights, and approval authority per staff role.
            </p>
          </div>
          {canManageRoles && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={savingRole}
                onClick={() => void handleSaveRoleTemplate(false)}
                className="rounded-md border border-line-strong bg-surface-elevated px-3 py-1.5 text-xs font-medium text-ink-2 hover:bg-surface-hover disabled:opacity-50 whitespace-nowrap"
              >
                Save Role Template
              </button>
              <button
                type="button"
                disabled={savingRole}
                onClick={() => void handleSaveRoleTemplate(true)}
                className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-accent-contrast hover:bg-accent-hover disabled:opacity-50 whitespace-nowrap"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Save & Apply to {selectedRole}s
              </button>
            </div>
          )}
        </div>

        {/* Role selector strip */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-line bg-surface-alt px-5 py-2.5">
          {STAFF_ROLES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setSelectedRole(r)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                selectedRole === r
                  ? 'bg-accent text-accent-contrast'
                  : 'border border-line-strong bg-surface-elevated text-ink-3 hover:bg-surface-hover hover:text-ink'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 divide-y divide-line lg:grid-cols-3 lg:divide-x lg:divide-y-0">
          {/* Module Matrix */}
          <div className="lg:col-span-2 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-line bg-surface-alt font-medium text-muted">
                  <th className="px-5 py-2.5">ERP Module</th>
                  <th className="px-4 py-2.5 text-center">View Module</th>
                  <th className="px-4 py-2.5 text-center">Create & Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/80">
                {ALL_MODULES.map((mod) => {
                  const modPerm = draftRolePerms.modules[mod.id] ?? { view: false, manage: false };
                  return (
                    <tr key={mod.id} className="hover:bg-surface-elevated/70">
                      <td className="px-5 py-2.5 font-medium text-ink-2">{mod.label}</td>
                      <td className="px-4 py-2.5 text-center">
                        <input
                          type="checkbox"
                          disabled={!canManageRoles}
                          checked={modPerm.view}
                          aria-label={`${selectedRole} view ${mod.label}`}
                          onChange={(e) =>
                            setDraftRolePerms((prev) =>
                              toggleModulePerm(prev, mod.id, 'view', e.target.checked)
                            )
                          }
                          className="h-4 w-4 rounded border-line-strong bg-surface-alt accent-accent text-accent focus:ring-accent"
                        />
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <input
                          type="checkbox"
                          disabled={!canManageRoles}
                          checked={modPerm.manage}
                          aria-label={`${selectedRole} manage ${mod.label}`}
                          onChange={(e) =>
                            setDraftRolePerms((prev) =>
                              toggleModulePerm(prev, mod.id, 'manage', e.target.checked)
                            )
                          }
                          className="h-4 w-4 rounded border-line-strong bg-surface-alt accent-accent text-accent focus:ring-accent"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Privileged Capabilities */}
          <div className="p-5 space-y-4">
            <div>
              <h3 className="text-xs font-semibold text-ink">{selectedRole} Capabilities</h3>
              <p className="mt-1 text-xs text-muted leading-relaxed">
                {activeTemplate.description}
              </p>
            </div>
            <div className="space-y-3 border-t border-line pt-4 text-xs">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!canManageRoles}
                  checked={draftRolePerms.canDeleteRecords}
                  onChange={(e) =>
                    setDraftRolePerms((prev) => ({ ...prev, canDeleteRecords: e.target.checked }))
                  }
                  className="mt-0.5 h-4 w-4 rounded border-line-strong bg-surface-alt accent-accent text-accent"
                />
                <span>
                  <span className="block font-medium text-ink-2">Delete & Cancel Records</span>
                  <span className="text-[11px] text-subtle">
                    Delete customers, packages, flights, or extensions.
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!canManageRoles}
                  checked={draftRolePerms.canApproveLeavesAndPayroll}
                  onChange={(e) =>
                    setDraftRolePerms((prev) => ({
                      ...prev,
                      canApproveLeavesAndPayroll: e.target.checked,
                    }))
                  }
                  className="mt-0.5 h-4 w-4 rounded border-line-strong bg-surface-alt accent-accent text-accent"
                />
                <span>
                  <span className="block font-medium text-ink-2">Approve Leaves & Disburse Payroll</span>
                  <span className="text-[11px] text-subtle">
                    Approve HR leave requests and release monthly staff pay.
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!canManageRoles || selectedRole === 'System Admin'}
                  checked={draftRolePerms.canManageRoles}
                  onChange={(e) =>
                    setDraftRolePerms((prev) => ({ ...prev, canManageRoles: e.target.checked }))
                  }
                  className="mt-0.5 h-4 w-4 rounded border-line-strong bg-surface-alt accent-accent text-accent"
                />
                <span>
                  <span className="block font-medium text-ink-2">Manage Staff Roles & Security</span>
                  <span className="text-[11px] text-subtle">
                    Edit role templates, suspend accounts, and preview staff views.
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!canManageRoles}
                  checked={draftRolePerms.canExportReports}
                  onChange={(e) =>
                    setDraftRolePerms((prev) => ({ ...prev, canExportReports: e.target.checked }))
                  }
                  className="mt-0.5 h-4 w-4 rounded border-line-strong bg-surface-alt accent-accent text-accent"
                />
                <span>
                  <span className="block font-medium text-ink-2">Export Reports & CSV</span>
                  <span className="text-[11px] text-subtle">
                    Download financial statements, group rosters, and booking logs.
                  </span>
                </span>
              </label>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Per-Staff User Access Table */}
      <section className="overflow-hidden rounded-lg border border-line bg-surface">
        <div className="border-b border-line px-5 py-4">
          <h2 className="text-sm font-semibold text-ink">Staff User Accounts & Custom Permissions</h2>
          <p className="mt-0.5 text-xs text-muted">
            Assign individual roles, grant module overrides, suspend accounts, or preview any staff member&apos;s workspace.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-alt text-xs font-medium text-muted">
                <th className="px-4 py-2.5">Staff Member</th>
                <th className="px-4 py-2.5">Assigned Role</th>
                <th className="px-4 py-2.5">Module Coverage</th>
                <th className="px-4 py-2.5">Account Status</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/80">
              {employees.map((emp) => {
                const perms = resolveEmployeePermissions(emp, effectiveTemplates);
                const viewCount = ALL_MODULES.filter((m) => perms.modules[m.id]?.view).length;
                const editCount = ALL_MODULES.filter((m) => perms.modules[m.id]?.manage).length;
                const status = emp.accessStatus === 'Suspended' ? 'Suspended' : 'Active';
                const isSelf = emp.id === currentUserId;

                return (
                  <tr key={emp.id} className="hover:bg-surface-elevated/70">
                    <td className="px-4 py-3">
                      <div className="font-medium text-ink">
                        {emp.fullName}
                        {isSelf && (
                          <span className="ml-2 text-[11px] font-medium text-ok-text">(Current Session)</span>
                        )}
                      </div>
                      <div className="font-mono text-xs text-subtle">
                        {emp.employeeCode} · {emp.branch} · {emp.email || 'No email'}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {canManageRoles ? (
                        <select
                          value={emp.role}
                          aria-label={`Role for ${emp.fullName}`}
                          onChange={(e) =>
                            void handleQuickRoleChange(emp, e.target.value as StaffRole)
                          }
                          className="rounded border border-line-strong bg-surface-alt px-2.5 py-1 text-xs font-medium text-ink focus:border-accent focus:outline-none"
                        >
                          {STAFF_ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-xs font-medium text-ink-2">{emp.role}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-3 tabular-nums">
                      <div>
                        {viewCount}/{ALL_MODULES.length} view · {editCount} edit
                      </div>
                      <div className="text-[11px] text-subtle">
                        {emp.customPermissions ? 'Custom overrides' : 'Role template'}
                        {perms.canManageRoles ? ' · Role Admin' : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium">
                      <span className={status === 'Active' ? 'text-ok-text' : 'text-bad-text'}>
                        {status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {canManageRoles && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditStaffModal(emp)}
                              className="inline-flex items-center gap-1 rounded border border-line-strong bg-surface-elevated px-2.5 py-1 text-xs font-medium text-ink-2 hover:bg-surface-hover whitespace-nowrap"
                            >
                              <UserCog className="h-3.5 w-3.5" />
                              Permissions
                            </button>
                            {!isSelf && (
                              <button
                                type="button"
                                onClick={() => void handleToggleAccessStatus(emp)}
                                className={`rounded border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                                  status === 'Active'
                                    ? 'border-bad-border/35 bg-bad-bg/50 text-bad-text hover:bg-bad-bg/80'
                                    : 'border-ok-border/35 bg-ok-bg/50 text-ok-text hover:bg-ok-bg/80'
                                }`}
                              >
                                {status === 'Active' ? 'Suspend' : 'Activate'}
                              </button>
                            )}
                            {onSwitchStaff && status === 'Active' && !isSelf && (
                              <button
                                type="button"
                                onClick={() => void onSwitchStaff(emp.id)}
                                className="rounded border border-ok-border/35 bg-ok-bg/50 px-2.5 py-1 text-xs font-medium text-ok-text hover:bg-ok-bg/80 whitespace-nowrap"
                              >
                                Preview
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Edit Staff Permissions Modal */}
      <Modal
        open={Boolean(editingStaff)}
        onClose={() => setEditingStaff(null)}
        title={`Configure Permissions — ${editingStaff?.fullName ?? ''}`}
        subtitle={`${editingStaff?.employeeCode ?? ''} · ${editingStaff?.branch ?? ''}`}
      >
        {editingStaff && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-ink-3">Assigned Role</label>
                <select
                  value={staffRoleDraft}
                  onChange={(e) => {
                    const nextR = e.target.value as StaffRole;
                    setStaffRoleDraft(nextR);
                    setStaffPermsDraft(getDefaultPermissionsForRole(nextR, effectiveTemplates));
                  }}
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
                <label className="block text-xs font-medium text-ink-3">Account Status</label>
                <select
                  disabled={editingStaff.id === currentUserId}
                  value={staffStatusDraft}
                  onChange={(e) => setStaffStatusDraft(e.target.value as 'Active' | 'Suspended')}
                  className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none disabled:bg-surface-elevated disabled:text-subtle"
                >
                  <option value="Active">Active</option>
                  <option value="Suspended">Suspended</option>
                </select>
              </div>
            </div>

            <div className="overflow-hidden rounded-md border border-line">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-line bg-surface-alt font-medium text-muted">
                    <th className="px-3 py-2">Module</th>
                    <th className="px-3 py-2 text-center">View</th>
                    <th className="px-3 py-2 text-center">Create / Edit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/80">
                  {ALL_MODULES.map((mod) => {
                    const mp = staffPermsDraft.modules[mod.id] ?? { view: false, manage: false };
                    return (
                      <tr key={mod.id} className="hover:bg-surface-elevated/50">
                        <td className="px-3 py-2 font-medium text-ink-2">{mod.label}</td>
                        <td className="px-3 py-2 text-center">
                          <input
                            type="checkbox"
                            checked={mp.view}
                            onChange={(e) =>
                              setStaffPermsDraft((prev) =>
                                toggleModulePerm(prev, mod.id, 'view', e.target.checked)
                              )
                            }
                            className="h-4 w-4 rounded border-line-strong bg-surface-alt accent-accent text-accent"
                          />
                        </td>
                        <td className="px-3 py-2 text-center">
                          <input
                            type="checkbox"
                            checked={mp.manage}
                            onChange={(e) =>
                              setStaffPermsDraft((prev) =>
                                toggleModulePerm(prev, mod.id, 'manage', e.target.checked)
                              )
                            }
                            className="h-4 w-4 rounded border-line-strong bg-surface-alt accent-accent text-accent"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 gap-2 rounded-md border border-line bg-surface-alt p-3 text-xs text-ink-3 sm:grid-cols-2">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={staffPermsDraft.canDeleteRecords}
                  onChange={(e) =>
                    setStaffPermsDraft((prev) => ({ ...prev, canDeleteRecords: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-line-strong bg-surface-alt accent-accent text-accent"
                />
                <span>Delete / Cancel Records</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={staffPermsDraft.canApproveLeavesAndPayroll}
                  onChange={(e) =>
                    setStaffPermsDraft((prev) => ({
                      ...prev,
                      canApproveLeavesAndPayroll: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-line-strong bg-surface-alt accent-accent text-accent"
                />
                <span>Approve Leaves & Payroll</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  disabled={editingStaff.id === currentUserId}
                  checked={staffPermsDraft.canManageRoles}
                  onChange={(e) =>
                    setStaffPermsDraft((prev) => ({ ...prev, canManageRoles: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-line-strong bg-surface-alt accent-accent text-accent"
                />
                <span>Manage Staff Roles</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={staffPermsDraft.canExportReports}
                  onChange={(e) =>
                    setStaffPermsDraft((prev) => ({ ...prev, canExportReports: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-line-strong bg-surface-alt accent-accent text-accent"
                />
                <span>Export CSV Reports</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <button
                type="button"
                disabled={savingStaff}
                onClick={() => void handleSaveStaffPermissions(true)}
                className="rounded-md border border-line-strong bg-surface-elevated px-3 py-2 text-xs font-medium text-ink-2 hover:bg-surface-hover"
              >
                Reset to {staffRoleDraft} Default
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingStaff(null)}
                  className="rounded-md border border-line-strong bg-surface-elevated px-4 py-2 text-xs font-medium text-ink-3 hover:bg-surface-hover"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingStaff}
                  onClick={() => void handleSaveStaffPermissions(false)}
                  className="rounded-md bg-accent px-4 py-2 text-xs font-medium text-accent-contrast hover:bg-accent-hover disabled:opacity-50"
                >
                  {savingStaff ? 'Saving...' : 'Save Permissions'}
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
