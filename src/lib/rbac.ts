import type {
  Employee,
  ModuleId,
  ModulePermission,
  RolePermissionTemplate,
  StaffPermissions,
  StaffRole,
} from '../types/erp.ts';

export const ALL_MODULES: Array<{ id: ModuleId; label: string }> = [
  { id: 'dashboard', label: 'Reporting & Dashboard' },
  { id: 'crm', label: 'CRM & Inquiries' },
  { id: 'packages', label: 'Tour Packages' },
  { id: 'flights', label: 'Flights & Tickets' },
  { id: 'hotels', label: 'Hotel Reservations' },
  { id: 'fleet', label: 'Fleet & Transport' },
  { id: 'operations', label: 'Tour Operations' },
  { id: 'finance', label: 'Accounting & Finance' },
  { id: 'hrm', label: 'Human Resources' },
  { id: 'extensions', label: 'Agency Modules' },
];

export const STAFF_ROLES: StaffRole[] = [
  'System Admin',
  'Operations Manager',
  'Branch Manager',
  'Travel Consultant',
  'Accountant',
  'Tour Guide',
  'Driver',
];

function buildModules(
  overrides: Partial<Record<ModuleId, ModulePermission>>,
  fallback: ModulePermission = { view: false, manage: false }
): Record<ModuleId, ModulePermission> {
  const result = {} as Record<ModuleId, ModulePermission>;
  for (const mod of ALL_MODULES) {
    const entry = overrides[mod.id];
    result[mod.id] = entry ? { view: entry.view, manage: entry.manage } : { ...fallback };
  }
  return result;
}

export const DEFAULT_ROLE_TEMPLATES: RolePermissionTemplate[] = [
  {
    id: 'role-system-admin',
    role: 'System Admin',
    description: 'Full unrestricted administrative access across all ERP modules, finance, and staff security.',
    permissions: {
      modules: buildModules({}, { view: true, manage: true }),
      canDeleteRecords: true,
      canApproveLeavesAndPayroll: true,
      canManageRoles: true,
      canExportReports: true,
    },
  },
  {
    id: 'role-operations-manager',
    role: 'Operations Manager',
    description: 'Full operational leadership across tours, CRM, partner bookings, HR approvals, and role oversight.',
    permissions: {
      modules: buildModules({}, { view: true, manage: true }),
      canDeleteRecords: true,
      canApproveLeavesAndPayroll: true,
      canManageRoles: true,
      canExportReports: true,
    },
  },
  {
    id: 'role-branch-manager',
    role: 'Branch Manager',
    description: 'Branch-level management of sales, tours, fleet, hotels, and leave approvals with read-only finance.',
    permissions: {
      modules: buildModules(
        {
          finance: { view: true, manage: false },
        },
        { view: true, manage: true }
      ),
      canDeleteRecords: false,
      canApproveLeavesAndPayroll: true,
      canManageRoles: false,
      canExportReports: true,
    },
  },
  {
    id: 'role-travel-consultant',
    role: 'Travel Consultant',
    description: 'Front-desk sales & reservations for CRM leads, packages, flights, hotels, and tour handoffs.',
    permissions: {
      modules: buildModules({
        dashboard: { view: true, manage: false },
        crm: { view: true, manage: true },
        packages: { view: true, manage: true },
        flights: { view: true, manage: true },
        hotels: { view: true, manage: true },
        operations: { view: true, manage: true },
        extensions: { view: true, manage: false },
      }),
      canDeleteRecords: false,
      canApproveLeavesAndPayroll: false,
      canManageRoles: false,
      canExportReports: true,
    },
  },
  {
    id: 'role-accountant',
    role: 'Accountant',
    description: 'Full accounting, invoicing, vendor bills, payroll disbursement, and financial report exports.',
    permissions: {
      modules: buildModules({
        dashboard: { view: true, manage: false },
        crm: { view: true, manage: false },
        flights: { view: true, manage: false },
        hotels: { view: true, manage: false },
        finance: { view: true, manage: true },
        hrm: { view: true, manage: false },
        extensions: { view: true, manage: false },
      }),
      canDeleteRecords: false,
      canApproveLeavesAndPayroll: true,
      canManageRoles: false,
      canExportReports: true,
    },
  },
  {
    id: 'role-tour-guide',
    role: 'Tour Guide',
    description: 'Field itinerary execution, daily activity checklists, and read-only access to hotel & fleet details.',
    permissions: {
      modules: buildModules({
        dashboard: { view: true, manage: false },
        packages: { view: true, manage: false },
        hotels: { view: true, manage: false },
        fleet: { view: true, manage: false },
        operations: { view: true, manage: true },
      }),
      canDeleteRecords: false,
      canApproveLeavesAndPayroll: false,
      canManageRoles: false,
      canExportReports: false,
    },
  },
  {
    id: 'role-driver',
    role: 'Driver',
    description: 'Vehicle trip logs, fuel/maintenance entries, and read-only view of assigned tour schedules.',
    permissions: {
      modules: buildModules({
        dashboard: { view: true, manage: false },
        fleet: { view: true, manage: true },
        operations: { view: true, manage: false },
      }),
      canDeleteRecords: false,
      canApproveLeavesAndPayroll: false,
      canManageRoles: false,
      canExportReports: false,
    },
  },
];

export function clonePermissions(perms: StaffPermissions): StaffPermissions {
  const modules = {} as Record<ModuleId, ModulePermission>;
  for (const mod of ALL_MODULES) {
    const entry = perms.modules?.[mod.id];
    modules[mod.id] = {
      view: Boolean(entry?.view),
      manage: Boolean(entry?.view && entry?.manage),
    };
  }
  return {
    modules,
    canDeleteRecords: Boolean(perms.canDeleteRecords),
    canApproveLeavesAndPayroll: Boolean(perms.canApproveLeavesAndPayroll),
    canManageRoles: Boolean(perms.canManageRoles),
    canExportReports: Boolean(perms.canExportReports),
  };
}

export function getDefaultPermissionsForRole(
  role: StaffRole,
  templates: RolePermissionTemplate[] = DEFAULT_ROLE_TEMPLATES
): StaffPermissions {
  const found =
    templates.find((t) => t.role === role) ??
    DEFAULT_ROLE_TEMPLATES.find((t) => t.role === role) ??
    DEFAULT_ROLE_TEMPLATES[3];
  return clonePermissions(found.permissions);
}

export function resolveEmployeePermissions(
  employee: Employee,
  templates: RolePermissionTemplate[] = DEFAULT_ROLE_TEMPLATES
): StaffPermissions {
  if (employee.permissions && employee.customPermissions) {
    return clonePermissions(employee.permissions);
  }
  if (employee.permissions) {
    return clonePermissions(employee.permissions);
  }
  return getDefaultPermissionsForRole(employee.role, templates);
}

export function normalizePermissionsInput(raw: unknown, fallback: StaffPermissions): StaffPermissions {
  if (!raw || typeof raw !== 'object') {
    return clonePermissions(fallback);
  }
  const obj = raw as Record<string, unknown>;
  const rawModules = (obj.modules && typeof obj.modules === 'object' ? obj.modules : {}) as Record<
    string,
    unknown
  >;
  const modules = {} as Record<ModuleId, ModulePermission>;
  for (const mod of ALL_MODULES) {
    const m = rawModules[mod.id];
    if (m && typeof m === 'object') {
      const mObj = m as Record<string, unknown>;
      const view = Boolean(mObj.view);
      const manage = view && Boolean(mObj.manage);
      modules[mod.id] = { view, manage };
    } else {
      modules[mod.id] = { ...fallback.modules[mod.id] };
    }
  }
  return {
    modules,
    canDeleteRecords:
      typeof obj.canDeleteRecords === 'boolean' ? obj.canDeleteRecords : fallback.canDeleteRecords,
    canApproveLeavesAndPayroll:
      typeof obj.canApproveLeavesAndPayroll === 'boolean'
        ? obj.canApproveLeavesAndPayroll
        : fallback.canApproveLeavesAndPayroll,
    canManageRoles:
      typeof obj.canManageRoles === 'boolean' ? obj.canManageRoles : fallback.canManageRoles,
    canExportReports:
      typeof obj.canExportReports === 'boolean' ? obj.canExportReports : fallback.canExportReports,
  };
}
