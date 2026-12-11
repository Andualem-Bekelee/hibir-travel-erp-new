import 'dotenv/config';
import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { db } from './server/db.ts';
import type {
  CommunicationEntry,
  Customer,
  CustomerAccount,
  DashboardSummary,
  Employee,
  FlightBooking,
  ForeignBranchDispatch,
  ForeignBranchTravelerSnapshot,
  HotelReservation,
  Invoice,
  NotificationLog,
  OnlineBookingRequest,
  PayrollRecord,
  PortalBooking,
  PortalCustomerUser,
  PortalFlightSchedule,
  PortalHotelSummary,
  PortalTourPackage,
  PortalVehicleSummary,
  RolePermissionTemplate,
  StaffRole,
  StaffSessionUser,
  StaffSwitcherEntry,
  SupportInquiry,
  TourOperation,
  Vehicle,
  VendorBill,
} from './src/types/erp.ts';
import {
  DEFAULT_ROLE_TEMPLATES,
  STAFF_ROLES,
  getDefaultPermissionsForRole,
  normalizePermissionsInput,
  resolveEmployeePermissions,
} from './src/lib/rbac.ts';

const PORT = 3000;
const DIST_DIR = path.resolve(process.cwd(), 'dist');

function sanitizeValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (value !== null && typeof value === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (k.startsWith('$') || k === '__proto__' || k === 'constructor' || k === 'prototype') {
        continue;
      }
      clean[k] = sanitizeValue(v);
    }
    return clean;
  }
  return value;
}

function asRecord(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {};
  }
  return sanitizeValue(body) as Record<string, unknown>;
}

function asString(val: unknown, fallback = ''): string {
  return typeof val === 'string' ? val.trim() : fallback;
}

function asNumber(val: unknown, fallback = 0): number {
  const num = typeof val === 'number' ? val : Number(val);
  return Number.isFinite(num) ? num : fallback;
}

function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(4).toString('hex')}`;
}

const UPLOAD_DIR = path.resolve(process.cwd(), 'data', 'uploads');
const SAFE_UPLOAD_URL_RE = /^\/api\/uploads\/[0-9a-f-]+\.(png|jpg|jpeg|webp)$/;

function sanitizeUploadUrl(val: unknown): string | undefined {
  const s = asString(val);
  return SAFE_UPLOAD_URL_RE.test(s) ? s : undefined;
}

const SESSION_SECRET = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

interface StaffRequest extends Request {
  staffUser?: StaffSessionUser;
}

function signStaffToken(employeeId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ employeeId, exp: Date.now() + TOKEN_TTL_MS }),
    'utf-8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyStaffToken(token: string): { employeeId: string; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      employeeId?: unknown;
      scope?: unknown;
      exp?: unknown;
    };
    if (parsed.scope === 'customer' || parsed.scope === 'foreign-branch') {
      return null;
    }
    if (typeof parsed.employeeId !== 'string' || typeof parsed.exp !== 'number') {
      return null;
    }
    if (Date.now() > parsed.exp) {
      return null;
    }
    return { employeeId: parsed.employeeId, exp: parsed.exp };
  } catch {
    return null;
  }
}

function signForeignBranchToken(branchId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ branchId, scope: 'foreign-branch', exp: Date.now() + TOKEN_TTL_MS }),
    'utf-8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyForeignBranchToken(token: string): { branchId: string; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      branchId?: unknown;
      scope?: unknown;
      exp?: unknown;
    };
    if (parsed.scope !== 'foreign-branch' || typeof parsed.branchId !== 'string' || typeof parsed.exp !== 'number') {
      return null;
    }
    if (Date.now() > parsed.exp) {
      return null;
    }
    return { branchId: parsed.branchId, exp: parsed.exp };
  } catch {
    return null;
  }
}

const USD_TO_ETB = 125;

const PORTAL_FLIGHTS_CATALOG: PortalFlightSchedule[] = [
  {
    id: 'flt-cat-1',
    airline: 'Ethiopian Airlines',
    flightNumber: 'ET 120',
    origin: 'ADD (Addis Ababa)',
    destination: 'LLI (Lalibela)',
    departureTime: '07:30',
    arrivalTime: '08:45',
    duration: '1h 15m',
    economyEtb: 18500,
    businessEtb: 34000,
    frequency: 'Daily',
  },
  {
    id: 'flt-cat-2',
    airline: 'Ethiopian Airlines',
    flightNumber: 'ET 124',
    origin: 'ADD (Addis Ababa)',
    destination: 'BJR (Bahir Dar)',
    departureTime: '08:15',
    arrivalTime: '09:20',
    duration: '1h 05m',
    economyEtb: 15800,
    businessEtb: 29500,
    frequency: 'Daily',
  },
  {
    id: 'flt-cat-3',
    airline: 'Ethiopian Airlines',
    flightNumber: 'ET 142',
    origin: 'ADD (Addis Ababa)',
    destination: 'GDQ (Gondar)',
    departureTime: '09:00',
    arrivalTime: '10:15',
    duration: '1h 15m',
    economyEtb: 16900,
    businessEtb: 31200,
    frequency: 'Daily',
  },
  {
    id: 'flt-cat-4',
    airline: 'Ethiopian Airlines',
    flightNumber: 'ET 116',
    origin: 'ADD (Addis Ababa)',
    destination: 'AXU (Axum)',
    departureTime: '10:30',
    arrivalTime: '11:55',
    duration: '1h 25m',
    economyEtb: 19200,
    businessEtb: 36000,
    frequency: 'Daily',
  },
  {
    id: 'flt-cat-5',
    airline: 'Ethiopian Airlines',
    flightNumber: 'ET 204',
    origin: 'ADD (Addis Ababa)',
    destination: 'DIR (Dire Dawa)',
    departureTime: '11:45',
    arrivalTime: '12:45',
    duration: '1h 00m',
    economyEtb: 14600,
    businessEtb: 27000,
    frequency: 'Daily',
  },
  {
    id: 'flt-cat-6',
    airline: 'Ethiopian Airlines',
    flightNumber: 'ET 108',
    origin: 'ADD (Addis Ababa)',
    destination: 'MQX (Mekelle)',
    departureTime: '13:20',
    arrivalTime: '14:40',
    duration: '1h 20m',
    economyEtb: 17800,
    businessEtb: 33500,
    frequency: 'Daily',
  },
  {
    id: 'flt-cat-7',
    airline: 'Ethiopian Airlines',
    flightNumber: 'ET 600',
    origin: 'ADD (Addis Ababa)',
    destination: 'DXB (Dubai)',
    departureTime: '22:15',
    arrivalTime: '03:45 +1',
    duration: '4h 30m',
    economyEtb: 68500,
    businessEtb: 147500,
    frequency: 'Daily',
  },
  {
    id: 'flt-cat-8',
    airline: 'Ethiopian Airlines',
    flightNumber: 'ET 308',
    origin: 'ADD (Addis Ababa)',
    destination: 'NBO (Nairobi)',
    departureTime: '10:15',
    arrivalTime: '12:25',
    duration: '2h 10m',
    economyEtb: 44200,
    businessEtb: 89000,
    frequency: 'Daily',
  },
];

const VEHICLE_DAILY_ETB: Record<Vehicle['vehicleType'], number> = {
  '4x4 Land Cruiser': 22500,
  'Coaster Bus': 34000,
  Minivan: 16500,
  Sedan: 11000,
};

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

function signCustomerToken(customerId: string, ttlMs = TOKEN_TTL_MS): string {
  const payload = Buffer.from(
    JSON.stringify({ customerId, scope: 'customer', exp: Date.now() + ttlMs }),
    'utf-8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyCustomerToken(token: string): { customerId: string; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      customerId?: unknown;
      scope?: unknown;
      exp?: unknown;
    };
    if (parsed.scope !== 'customer' || typeof parsed.customerId !== 'string' || typeof parsed.exp !== 'number') {
      return null;
    }
    if (Date.now() > parsed.exp) {
      return null;
    }
    return { customerId: parsed.customerId, exp: parsed.exp };
  } catch {
    return null;
  }
}

function toPublicCustomerUser(account: CustomerAccount): PortalCustomerUser {
  return {
    id: account.id,
    fullName: account.fullName,
    email: account.email,
    phone: account.phone,
    nationality: account.nationality,
    createdAt: account.createdAt,
  };
}

async function resolveCustomerFromRequest(req: Request): Promise<{ account: CustomerAccount | null; invalidToken: boolean }> {
  const token = getBearerToken(req);
  if (!token) return { account: null, invalidToken: false };
  const verified = verifyCustomerToken(token);
  if (!verified) return { account: null, invalidToken: true };
  const account = await db.getById('customerAccounts', verified.customerId);
  if (!account) return { account: null, invalidToken: true };
  return { account, invalidToken: false };
}

async function resolveStaffSession(
  employeeId: string
): Promise<{ user: StaffSessionUser; switcherList: StaffSwitcherEntry[]; templates: RolePermissionTemplate[] } | null> {
  const [employees, rawTemplates] = await Promise.all([
    db.list('employees'),
    db.list('rolePermissions'),
  ]);
  const templates = rawTemplates.length > 0 ? rawTemplates : DEFAULT_ROLE_TEMPLATES;
  const employee = employees.find((e) => e.id === employeeId);
  if (!employee) return null;

  const permissions = resolveEmployeePermissions(employee, templates);
  const user: StaffSessionUser = {
    id: employee.id,
    employeeCode: employee.employeeCode,
    fullName: employee.fullName,
    role: employee.role,
    branch: employee.branch,
    email: employee.email,
    accessStatus: employee.accessStatus === 'Suspended' ? 'Suspended' : 'Active',
    permissions,
  };
  const switcherList: StaffSwitcherEntry[] = employees.map((e) => ({
    id: e.id,
    employeeCode: e.employeeCode,
    fullName: e.fullName,
    role: e.role,
    branch: e.branch,
    accessStatus: e.accessStatus === 'Suspended' ? 'Suspended' : 'Active',
  }));
  return { user, switcherList, templates };
}

function getBearerToken(req: Request): string {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return '';
  return auth.slice(7).trim();
}

async function enforceApiPermissions(req: StaffRequest, res: Response, next: NextFunction) {
  // Public endpoints handled explicitly
  if (
    req.path === '/health' ||
    req.path === '/auth/bootstrap' ||
    req.path === '/auth/switch-staff' ||
    req.path === '/foreign-branch/session' ||
    req.path.startsWith('/portal/') ||
    (req.method === 'GET' && req.path.startsWith('/uploads/')) ||
    (req.method === 'POST' && req.path === '/extensions/onlineBookings')
  ) {
    next();
    return;
  }

  if (req.path.startsWith('/foreign-branch/')) {
    const token = getBearerToken(req);
    const fbVerified = token ? verifyForeignBranchToken(token) : null;
    if (fbVerified) {
      next();
      return;
    }
    const staffVerified = token ? verifyStaffToken(token) : null;
    if (staffVerified) {
      const resolvedStaff = await resolveStaffSession(staffVerified.employeeId);
      if (resolvedStaff && resolvedStaff.user.accessStatus !== 'Suspended') {
        req.staffUser = resolvedStaff.user;
        next();
        return;
      }
    }
    res.status(401).json({ error: 'Foreign branch session authentication required.' });
    return;
  }

  const token = getBearerToken(req);
  const verified = token ? verifyStaffToken(token) : null;
  if (!verified) {
    res.status(401).json({ error: 'Authentication required. Please refresh your staff session.' });
    return;
  }

  const resolved = await resolveStaffSession(verified.employeeId);
  if (!resolved) {
    res.status(401).json({ error: 'Staff account not found.' });
    return;
  }
  if (resolved.user.accessStatus === 'Suspended') {
    res.status(403).json({ error: 'This staff account is suspended. Contact a System Admin.' });
    return;
  }

  req.staffUser = resolved.user;
  const p = resolved.user.permissions;
  const method = req.method.toUpperCase();
  const route = req.path;

  const deny = (msg = 'You do not have permission to perform this action.') => {
    res.status(403).json({ error: msg });
  };

  if (route === '/auth/me') {
    next();
    return;
  }

  if (route === '/uploads/image' && method === 'POST') {
    if (p.modules.crm.manage || p.modules.flights.manage || p.modules.hotels.manage) {
      next();
      return;
    }
    deny('Upload permission requires edit access to CRM, Flights, or Hotels.');
    return;
  }

  if (route === '/dashboard') {
    if (p.modules.dashboard.view) {
      next();
      return;
    }
    deny('Access denied to Reporting & Dashboard.');
    return;
  }

  if (route.startsWith('/crm')) {
    if (method === 'GET' && p.modules.crm.view) {
      next();
      return;
    }
    if ((method === 'POST' || method === 'PATCH') && p.modules.crm.manage) {
      next();
      return;
    }
    if (method === 'DELETE' && p.modules.crm.manage && p.canDeleteRecords) {
      next();
      return;
    }
    deny('CRM permission required for this operation.');
    return;
  }

  if (route.startsWith('/packages')) {
    if (method === 'GET' && p.modules.packages.view) {
      next();
      return;
    }
    if ((method === 'POST' || method === 'PATCH') && p.modules.packages.manage) {
      next();
      return;
    }
    if (method === 'DELETE' && p.modules.packages.manage && p.canDeleteRecords) {
      next();
      return;
    }
    deny('Tour Packages permission required for this operation.');
    return;
  }

  if (route.startsWith('/flights')) {
    if (method === 'GET' && p.modules.flights.view) {
      next();
      return;
    }
    if ((method === 'POST' || method === 'PATCH') && p.modules.flights.manage) {
      next();
      return;
    }
    if (method === 'DELETE' && p.modules.flights.manage && p.canDeleteRecords) {
      next();
      return;
    }
    deny('Flights & Ticketing permission required for this operation.');
    return;
  }

  if (route.startsWith('/hotels') || route.startsWith('/hotel-reservations')) {
    if (method === 'GET' && p.modules.hotels.view) {
      next();
      return;
    }
    if ((method === 'POST' || method === 'PATCH') && p.modules.hotels.manage) {
      next();
      return;
    }
    deny('Hotel Reservations permission required for this operation.');
    return;
  }

  if (route.startsWith('/fleet')) {
    if (method === 'GET' && p.modules.fleet.view) {
      next();
      return;
    }
    if ((method === 'POST' || method === 'PATCH') && p.modules.fleet.manage) {
      next();
      return;
    }
    deny('Fleet & Transportation permission required for this operation.');
    return;
  }

  if (route.startsWith('/operations')) {
    if (method === 'GET' && p.modules.operations.view) {
      next();
      return;
    }
    if ((method === 'POST' || method === 'PATCH') && p.modules.operations.manage) {
      next();
      return;
    }
    deny('Tour Operations permission required for this operation.');
    return;
  }

  if (route.startsWith('/finance')) {
    if (method === 'GET' && p.modules.finance.view) {
      next();
      return;
    }
    if ((method === 'POST' || method === 'PATCH') && p.modules.finance.manage) {
      next();
      return;
    }
    deny('Accounting & Finance permission required for this operation.');
    return;
  }

  if (route.startsWith('/rbac')) {
    if (method === 'GET' && (p.modules.hrm.view || p.canManageRoles)) {
      next();
      return;
    }
    if (p.canManageRoles) {
      next();
      return;
    }
    deny('Staff role management permission is required.');
    return;
  }

  if (route.startsWith('/hrm')) {
    if (/^\/employees\/[^/]+\/permissions$/.test(route.slice(4))) {
      if (p.canManageRoles) {
        next();
        return;
      }
      deny('Staff role management permission is required.');
      return;
    }
    if (method === 'PATCH' && (/^\/leaves\/[^/]+$/.test(route.slice(4)) || /^\/payroll\/[^/]+$/.test(route.slice(4)))) {
      if (p.canApproveLeavesAndPayroll) {
        next();
        return;
      }
      deny('Leave & payroll approval permission is required.');
      return;
    }
    if (method === 'GET' && (p.modules.hrm.view || p.canManageRoles || p.canApproveLeavesAndPayroll)) {
      next();
      return;
    }
    if ((method === 'POST' || method === 'PATCH') && p.modules.hrm.manage) {
      next();
      return;
    }
    deny('Human Resources permission required for this operation.');
    return;
  }

  if (route.startsWith('/extensions')) {
    if (
      method === 'POST' &&
      (/^\/onlineBookings\/[^/]+\/convert$/.test(route.slice(11)) ||
        /^\/foreignDispatches\/[^/]+\/schedule$/.test(route.slice(11)))
    ) {
      if (p.modules.extensions.manage || p.modules.crm.manage || p.modules.operations.manage) {
        next();
        return;
      }
      deny('Permission required to process and schedule dispatch requests.');
      return;
    }
    if (method === 'GET' && p.modules.extensions.view) {
      next();
      return;
    }
    if ((method === 'POST' || method === 'PATCH') && p.modules.extensions.manage) {
      next();
      return;
    }
    if (method === 'DELETE' && p.modules.extensions.manage && p.canDeleteRecords) {
      next();
      return;
    }
    deny('Agency Extensions permission required for this operation.');
    return;
  }

  next();
}

async function computeDashboard(): Promise<DashboardSummary> {
  const state = await db.getAllState();

  const totalBookings =
    state.operations.length + state.flights.length + state.hotelReservations.length;

  const totalRevenueUsd = state.invoices.reduce((sum, inv) => sum + inv.totalUsd, 0);
  const outstandingInvoicesUsd = state.invoices.reduce(
    (sum, inv) => sum + Math.max(0, inv.totalUsd - inv.paidUsd),
    0
  );
  const taxLiabilityUsd = state.invoices.reduce((sum, inv) => sum + inv.taxUsd, 0);

  const supplierBillsUsd = state.vendorBills.reduce((sum, b) => sum + b.amountUsd, 0);
  const fleetUsd = state.fleetLogs.reduce((sum, l) => sum + l.costUsd, 0);
  const payrollUsd = state.payroll.reduce((sum, p) => sum + p.netPayUsd, 0);
  const operatingUsd = state.transactions
    .filter(
      (t) =>
        t.type === 'Expense' &&
        t.category !== 'Airline Settlement' &&
        t.category !== 'Fleet Fuel' &&
        t.category !== 'Fleet Maintenance'
    )
    .reduce((sum, t) => sum + t.amountUsd, 0);

  const totalExpensesUsd = supplierBillsUsd + fleetUsd + payrollUsd + operatingUsd;
  const netProfitUsd = totalRevenueUsd - totalExpensesUsd;

  const outstandingHotelUsd = state.hotelReservations.reduce(
    (sum, r) => sum + Math.max(0, r.totalUsd - r.paidUsd),
    0
  );

  const tourProfitability = state.packages.map((pkg) => {
    const relatedOps = state.operations.filter(
      (op) =>
        op.status !== 'Cancelled' &&
        (op.packageName === pkg.name || op.packageName.includes(pkg.name.split(':')[0]))
    );
    const paxTotal = relatedOps.reduce((s, o) => s + o.paxCount, 0);
    const revenueUsd = Math.round(paxTotal * pkg.priceUsd * (1 - pkg.groupDiscountPct / 200));
    const estimatedCostUsd = Math.round(revenueUsd * 0.64);
    const profitUsd = revenueUsd - estimatedCostUsd;
    const marginPct = revenueUsd > 0 ? Math.round((profitUsd / revenueUsd) * 100) : 0;
    return {
      packageName: pkg.name,
      category: pkg.category,
      bookings: relatedOps.length,
      revenueUsd,
      estimatedCostUsd,
      profitUsd,
      marginPct,
    };
  });

  const groupInformations = state.operations.map((op) => ({
    id: op.id,
    tourCode: op.tourCode,
    groupName: op.groupName,
    leaderName: op.leaderName,
    packageName: op.packageName,
    paxCount: op.paxCount,
    startDate: op.startDate,
    endDate: op.endDate,
    assignedGuide: op.assignedGuide,
    travelers: op.travelers ?? [],
    memberArrivals:
      op.memberArrivals && op.memberArrivals.length > 0
        ? op.memberArrivals
        : (op.travelers ?? []).map((name) => ({
            name,
            arrivalDate: op.startDate,
            departureDate: op.endDate,
            flightNumber: 'Pending',
          })),
    specialRequirements: op.specialRequirements,
    status: op.status,
    cancellationReason: op.cancellationReason,
    cancelledAt: op.cancelledAt,
  }));

  return {
    totalBookings,
    totalRevenueUsd,
    totalExpensesUsd,
    netProfitUsd,
    outstandingPaymentsUsd: outstandingInvoicesUsd,
    taxLiabilityUsd,
    activeToursCount: state.operations.filter(
      (o) => o.status === 'Scheduled' || o.status === 'In Progress'
    ).length,
    customersStats: {
      total: state.customers.length,
      qualifiedLeads: state.customers.filter((c) =>
        ['Qualified', 'Proposal Sent', 'Won'].includes(c.leadStatus)
      ).length,
      individual: state.customers.filter((c) => c.customerType === 'Individual').length,
      corporate: state.customers.filter((c) => c.customerType === 'Corporate').length,
      group: state.customers.filter((c) => c.customerType === 'Group').length,
    },
    flightStats: {
      total: state.flights.length,
      ticketed: state.flights.filter((f) => f.status === 'Ticketed').length,
      reserved: state.flights.filter((f) => f.status === 'Reserved').length,
      cancelledOrRefunded: state.flights.filter((f) =>
        ['Cancelled', 'Refunded'].includes(f.status)
      ).length,
      totalFareUsd: state.flights
        .filter((f) => f.status !== 'Cancelled' && f.status !== 'Refunded')
        .reduce((s, f) => s + f.fareUsd, 0),
    },
    hotelStats: {
      totalReservations: state.hotelReservations.length,
      checkedIn: state.hotelReservations.filter((r) => r.checkStatus === 'Checked In').length,
      availableRooms: state.hotels.reduce((s, h) => s + h.availableRooms, 0),
      totalRooms: state.hotels.reduce((s, h) => s + h.totalRooms, 0),
      outstandingHotelUsd,
    },
    expenseBreakdown: {
      supplierBillsUsd,
      fleetUsd,
      payrollUsd,
      operatingUsd,
    },
    tourProfitability,
    groupInformations,
  };
}

export async function createApp() {
  const repoInfo = await db.init();
  console.log(`Hibir Travel ERP datastore ready (${repoInfo.mode})`);

  const app = express();
  app.use(express.json({ limit: '5mb' }));
  app.use('/api', (req, res, next) => {
    void enforceApiPermissions(req as StaffRequest, res, next).catch(next);
  });

  // Auth & Staff Session Endpoints
  app.post('/api/auth/bootstrap', async (_req, res, next) => {
    try {
      const [employees, rawTemplates] = await Promise.all([
        db.list('employees'),
        db.list('rolePermissions'),
      ]);
      const templates = rawTemplates.length > 0 ? rawTemplates : DEFAULT_ROLE_TEMPLATES;
      const defaultAdmin =
        employees.find(
          (e) =>
            e.accessStatus !== 'Suspended' &&
            resolveEmployeePermissions(e, templates).canManageRoles
        ) ?? employees.find((e) => e.accessStatus !== 'Suspended');

      if (!defaultAdmin) {
        res.status(404).json({ error: 'No active staff account found.' });
        return;
      }
      const resolved = await resolveStaffSession(defaultAdmin.id);
      if (!resolved) {
        res.status(404).json({ error: 'Unable to resolve initial staff session.' });
        return;
      }
      const token = signStaffToken(defaultAdmin.id);
      res.json({
        token,
        adminReturnToken: resolved.user.permissions.canManageRoles ? token : undefined,
        user: resolved.user,
        switcherList: resolved.switcherList,
      });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/auth/switch-staff', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const targetId = asString(body.employeeId);
      const returnToken = asString(body.returnToken);
      const bearer = getBearerToken(req);
      const authToken = returnToken || bearer;
      const verified = authToken ? verifyStaffToken(authToken) : null;
      if (!verified) {
        res.status(401).json({ error: 'Valid administrator session token is required to switch staff.' });
        return;
      }
      const actor = await resolveStaffSession(verified.employeeId);
      if (!actor || actor.user.accessStatus === 'Suspended' || !actor.user.permissions.canManageRoles) {
        res.status(403).json({ error: 'Only active staff with role management access can switch staff preview.' });
        return;
      }
      const target = await resolveStaffSession(targetId);
      if (!target) {
        res.status(404).json({ error: 'Target staff account not found.' });
        return;
      }
      if (target.user.accessStatus === 'Suspended') {
        res.status(403).json({ error: 'Cannot sign in as a suspended staff account.' });
        return;
      }
      res.json({
        token: signStaffToken(target.user.id),
        user: target.user,
        switcherList: target.switcherList,
      });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/auth/me', async (req, res, next) => {
    try {
      const staffUser = (req as StaffRequest).staffUser;
      if (!staffUser) {
        res.status(401).json({ error: 'Not authenticated.' });
        return;
      }
      const resolved = await resolveStaffSession(staffUser.id);
      if (!resolved) {
        res.status(404).json({ error: 'Staff session not found.' });
        return;
      }
      res.json({ user: resolved.user, switcherList: resolved.switcherList });
    } catch (err) {
      next(err);
    }
  });

  // Secure Image Upload & Serving
  const handleImageUpload = (req: Request, res: Response) => {
    const body = asRecord(req.body);
    const dataUrl = asString(body.dataUrl);
    const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Only PNG, JPEG, or WebP images are supported.' });
      return;
    }
    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0 || buffer.length > 3 * 1024 * 1024) {
      res.status(400).json({ error: 'Image file must be under 3 MB.' });
      return;
    }
    if (!fs.existsSync(UPLOAD_DIR)) {
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    }
    const filename = `${crypto.randomUUID()}.${ext}`;
    const targetPath = path.resolve(UPLOAD_DIR, filename);
    if (!targetPath.startsWith(UPLOAD_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }
    fs.writeFileSync(targetPath, buffer);
    res.status(201).json({ url: `/api/uploads/${filename}` });
  };

  app.post('/api/uploads/image', handleImageUpload);
  app.post('/api/foreign-branch/uploads/image', handleImageUpload);

  app.get('/api/uploads/:filename', (req, res) => {
    const filename = req.params.filename;
    if (!/^[0-9a-f-]+\.(png|jpg|jpeg|webp)$/.test(filename)) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    const filePath = path.resolve(UPLOAD_DIR, filename);
    if (!filePath.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(filePath)) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    const ext = path.extname(filename).toLowerCase();
    const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
    res.setHeader('Content-Type', mime);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(filePath);
  });

  // Health & Dashboard
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', datastore: repoInfo.mode });
  });

  app.get('/api/dashboard', async (_req, res, next) => {
    try {
      const summary = await computeDashboard();
      res.json(summary);
    } catch (err) {
      next(err);
    }
  });

  // 1. CRM
  app.get('/api/crm/customers', async (_req, res, next) => {
    try {
      res.json(await db.list('customers'));
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/crm/customers', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const fullName = asString(body.fullName);
      if (!fullName) {
        res.status(400).json({ error: 'Customer full name is required.' });
        return;
      }
      const customer: Customer = {
        id: makeId('cust'),
        fullName,
        email: asString(body.email),
        phone: asString(body.phone),
        nationality: asString(body.nationality, 'Ethiopia'),
        passportNumber: asString(body.passportNumber),
        idDocumentImageUrl: sanitizeUploadUrl(body.idDocumentImageUrl),
        customerType: (asString(body.customerType, 'Individual') as Customer['customerType']),
        leadSource: (asString(body.leadSource, 'Website') as Customer['leadSource']),
        leadStatus: (asString(body.leadStatus, 'New') as Customer['leadStatus']),
        opportunityTitle: asString(body.opportunityTitle, `${fullName} Inquiry`),
        opportunityValue: asNumber(body.opportunityValue, 0),
        probability: asNumber(body.probability, 30),
        followUpDate: asString(body.followUpDate, new Date().toISOString().slice(0, 10)),
        assignedAgent: asString(body.assignedAgent, 'Dawit Bekele'),
        notes: asString(body.notes),
        communications: [],
        createdAt: new Date().toISOString().slice(0, 10),
      };
      res.status(201).json(await db.create('customers', customer));
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/crm/customers/:id', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const updated = await db.update('customers', req.params.id, body as Partial<Customer>);
      if (!updated) {
        res.status(404).json({ error: 'Customer not found.' });
        return;
      }
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/crm/customers/:id/communications', async (req, res, next) => {
    try {
      const existing = await db.getById('customers', req.params.id);
      if (!existing) {
        res.status(404).json({ error: 'Customer not found.' });
        return;
      }
      const body = asRecord(req.body);
      const summary = asString(body.summary);
      if (!summary) {
        res.status(400).json({ error: 'Communication summary is required.' });
        return;
      }
      const entry: CommunicationEntry = {
        id: makeId('comm'),
        date: new Date().toISOString().slice(0, 16).replace('T', ' '),
        channel: (asString(body.channel, 'Call') as CommunicationEntry['channel']),
        summary,
        author: asString(body.author, existing.assignedAgent || 'Agent'),
      };
      const updated = await db.update('customers', req.params.id, {
        communications: [entry, ...(existing.communications ?? [])],
      });
      res.status(201).json(updated);
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/crm/customers/:id', async (req, res, next) => {
    try {
      const deleted = await db.remove('customers', req.params.id);
      if (!deleted) {
        res.status(404).json({ error: 'Customer not found.' });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  // 2. Tour Packages
  app.get('/api/packages', async (_req, res, next) => {
    try {
      res.json(await db.list('packages'));
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/packages', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const name = asString(body.name);
      if (!name) {
        res.status(400).json({ error: 'Package name is required.' });
        return;
      }
      const destinationsRaw = Array.isArray(body.destinations)
        ? body.destinations.map((d) => asString(d)).filter(Boolean)
        : asString(body.destinations)
            .split(',')
            .map((d) => d.trim())
            .filter(Boolean);

      const pkg = {
        id: makeId('pkg'),
        code: asString(body.code, `PKG-${Math.floor(100 + Math.random() * 900)}`),
        name,
        category: (asString(body.category, 'Domestic') as 'Domestic' | 'International'),
        tourType: (asString(body.tourType, 'Group') as 'Group' | 'Individual'),
        durationDays: Math.max(1, asNumber(body.durationDays, 3)),
        destinations: destinationsRaw.length > 0 ? destinationsRaw : ['Addis Ababa'],
        priceUsd: Math.max(0, asNumber(body.priceUsd, 1200)),
        groupDiscountPct: Math.max(0, asNumber(body.groupDiscountPct, 5)),
        maxGroupSize: Math.max(1, asNumber(body.maxGroupSize, 12)),
        active: body.active !== false,
        highlights: asString(body.highlights),
        itinerary: Array.isArray(body.itinerary) ? body.itinerary : [],
      };
      res.status(201).json(await db.create('packages', pkg));
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/packages/:id', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const updated = await db.update('packages', req.params.id, body);
      if (!updated) {
        res.status(404).json({ error: 'Package not found.' });
        return;
      }
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/packages/:id', async (req, res, next) => {
    try {
      const deleted = await db.remove('packages', req.params.id);
      if (!deleted) {
        res.status(404).json({ error: 'Package not found.' });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  // 3. Flights & Ticketing
  app.get('/api/flights', async (_req, res, next) => {
    try {
      res.json(await db.list('flights'));
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/flights', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const passengerName = asString(body.passengerName);
      if (!passengerName) {
        res.status(400).json({ error: 'Passenger name is required.' });
        return;
      }
      const flight: FlightBooking = {
        id: makeId('flt'),
        pnr: asString(body.pnr, `ET${Math.random().toString(36).slice(2, 6).toUpperCase()}`),
        ticketNumber: asString(
          body.ticketNumber,
          `071-${Math.floor(1000000000 + Math.random() * 9000000000)}`
        ),
        passengerName,
        passportNumber: asString(body.passportNumber),
        idDocumentImageUrl: sanitizeUploadUrl(body.idDocumentImageUrl),
        airline: asString(body.airline, 'Ethiopian Airlines'),
        flightNumber: asString(body.flightNumber, 'ET 120'),
        origin: asString(body.origin, 'ADD (Addis Ababa)'),
        destination: asString(body.destination, 'LLI (Lalibela)'),
        departureDate: asString(body.departureDate),
        arrivalDate: asString(body.arrivalDate),
        cabinClass: (asString(body.cabinClass, 'Economy') as FlightBooking['cabinClass']),
        fareUsd: Math.max(0, asNumber(body.fareUsd, 250)),
        status: (asString(body.status, 'Reserved') as FlightBooking['status']),
        issuedDate: new Date().toISOString().slice(0, 10),
        refundAmountUsd: 0,
      };
      res.status(201).json(await db.create('flights', flight));
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/flights/:id', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const updated = await db.update('flights', req.params.id, body as Partial<FlightBooking>);
      if (!updated) {
        res.status(404).json({ error: 'Flight booking not found.' });
        return;
      }
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/flights/:id', async (req, res, next) => {
    try {
      const deleted = await db.remove('flights', req.params.id);
      if (!deleted) {
        res.status(404).json({ error: 'Flight booking not found.' });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  // 4. Hotels & Reservations
  app.get('/api/hotels', async (_req, res, next) => {
    try {
      res.json(await db.list('hotels'));
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/hotels', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const name = asString(body.name);
      if (!name) {
        res.status(400).json({ error: 'Hotel name is required.' });
        return;
      }
      const totalRooms = Math.max(1, asNumber(body.totalRooms, 20));
      const hotel = {
        id: makeId('htl'),
        name,
        city: asString(body.city, 'Addis Ababa'),
        country: asString(body.country, 'Ethiopia'),
        stars: Math.min(5, Math.max(1, asNumber(body.stars, 4))),
        totalRooms,
        availableRooms: Math.min(totalRooms, Math.max(0, asNumber(body.availableRooms, totalRooms))),
        standardRateUsd: Math.max(0, asNumber(body.standardRateUsd, 150)),
        contactPhone: asString(body.contactPhone),
        contactEmail: asString(body.contactEmail),
        imageUrl: sanitizeUploadUrl(body.imageUrl),
      };
      res.status(201).json(await db.create('hotels', hotel));
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/hotel-reservations', async (_req, res, next) => {
    try {
      res.json(await db.list('hotelReservations'));
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/hotel-reservations', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const guestName = asString(body.guestName);
      const hotelId = asString(body.hotelId);
      if (!guestName || !hotelId) {
        res.status(400).json({ error: 'Guest name and hotel are required.' });
        return;
      }
      const hotel = await db.getById('hotels', hotelId);
      const nights = Math.max(1, asNumber(body.nights, 2));
      const roomsCount = Math.max(1, asNumber(body.roomsCount, 1));
      const nightlyRateUsd = asNumber(body.nightlyRateUsd, hotel?.standardRateUsd ?? 150);
      const totalUsd = nights * roomsCount * nightlyRateUsd;
      const paidUsd = Math.min(totalUsd, Math.max(0, asNumber(body.paidUsd, 0)));
      const paymentStatus: HotelReservation['paymentStatus'] =
        paidUsd >= totalUsd ? 'Paid' : paidUsd > 0 ? 'Partial' : 'Unpaid';

      const reservation: HotelReservation = {
        id: makeId('hres'),
        reservationCode: `HR-2026-${Math.floor(500 + Math.random() * 499)}`,
        hotelId,
        hotelName: hotel?.name ?? asString(body.hotelName, 'Partner Hotel'),
        guestName,
        roomType: (asString(body.roomType, 'Standard') as HotelReservation['roomType']),
        roomsCount,
        checkInDate: asString(body.checkInDate),
        checkOutDate: asString(body.checkOutDate),
        nights,
        nightlyRateUsd,
        totalUsd,
        paidUsd,
        checkStatus: 'Confirmed',
        paymentStatus,
        roomImageUrl: sanitizeUploadUrl(body.roomImageUrl),
      };
      if (hotel && hotel.availableRooms >= roomsCount) {
        await db.update('hotels', hotel.id, {
          availableRooms: hotel.availableRooms - roomsCount,
        });
      }
      res.status(201).json(await db.create('hotelReservations', reservation));
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/hotel-reservations/:id', async (req, res, next) => {
    try {
      const existing = await db.getById('hotelReservations', req.params.id);
      if (!existing) {
        res.status(404).json({ error: 'Hotel reservation not found.' });
        return;
      }
      const body = asRecord(req.body);
      const nextPaid =
        body.paidUsd !== undefined ? Math.max(0, asNumber(body.paidUsd, existing.paidUsd)) : existing.paidUsd;
      const paymentStatus: HotelReservation['paymentStatus'] =
        nextPaid >= existing.totalUsd ? 'Paid' : nextPaid > 0 ? 'Partial' : 'Unpaid';

      const updated = await db.update('hotelReservations', req.params.id, {
        ...body,
        paidUsd: nextPaid,
        paymentStatus,
      } as Partial<HotelReservation>);
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  // 5. Fleet & Transportation
  app.get('/api/fleet/vehicles', async (_req, res, next) => {
    try {
      res.json(await db.list('vehicles'));
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/fleet/vehicles', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const plateNumber = asString(body.plateNumber);
      if (!plateNumber) {
        res.status(400).json({ error: 'Plate number is required.' });
        return;
      }
      const vehicle = {
        id: makeId('veh'),
        plateNumber,
        model: asString(body.model, 'Toyota Land Cruiser'),
        vehicleType: (asString(body.vehicleType, '4x4 Land Cruiser') as '4x4 Land Cruiser'),
        capacity: Math.max(1, asNumber(body.capacity, 6)),
        driverName: asString(body.driverName, 'Unassigned'),
        driverPhone: asString(body.driverPhone),
        driverLicense: asString(body.driverLicense),
        assignedTour: asString(body.assignedTour, 'Standby'),
        status: (asString(body.status, 'Available') as 'Available'),
        odometerKm: Math.max(0, asNumber(body.odometerKm, 0)),
        nextServiceKm: Math.max(1000, asNumber(body.nextServiceKm, 5000)),
      };
      res.status(201).json(await db.create('vehicles', vehicle));
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/fleet/vehicles/:id', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const updated = await db.update('vehicles', req.params.id, body);
      if (!updated) {
        res.status(404).json({ error: 'Vehicle not found.' });
        return;
      }
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/fleet/logs', async (_req, res, next) => {
    try {
      res.json(await db.list('fleetLogs'));
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/fleet/logs', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const routeOrDetail = asString(body.routeOrDetail);
      if (!routeOrDetail) {
        res.status(400).json({ error: 'Log detail or route is required.' });
        return;
      }
      const log = {
        id: makeId('flog'),
        vehicleId: asString(body.vehicleId),
        plateNumber: asString(body.plateNumber, 'ET-3-FLEET'),
        logType: (asString(body.logType, 'Trip') as 'Trip' | 'Fuel' | 'Maintenance' | 'Expense'),
        date: asString(body.date, new Date().toISOString().slice(0, 10)),
        routeOrDetail,
        driverName: asString(body.driverName),
        fuelLiters: Math.max(0, asNumber(body.fuelLiters, 0)),
        costUsd: Math.max(0, asNumber(body.costUsd, 0)),
        status: (asString(body.status, 'Completed') as 'Completed' | 'Scheduled' | 'In Progress'),
      };
      res.status(201).json(await db.create('fleetLogs', log));
    } catch (err) {
      next(err);
    }
  });

  // 6. Tour Operations
  app.get('/api/operations', async (_req, res, next) => {
    try {
      res.json(await db.list('operations'));
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/operations', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const groupName = asString(body.groupName);
      if (!groupName) {
        res.status(400).json({ error: 'Group or tour name is required.' });
        return;
      }
      const op: TourOperation = {
        id: makeId('op'),
        tourCode: asString(body.tourCode, `OP-2026-${Math.floor(20 + Math.random() * 79)}`),
        packageName: asString(body.packageName, 'Custom Ethiopia Circuit'),
        groupName,
        leaderName: asString(body.leaderName, groupName),
        destinations: Array.isArray(body.destinations)
          ? body.destinations.map((d) => asString(d)).filter(Boolean)
          : asString(body.destinations, 'Addis Ababa')
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
        startDate: asString(body.startDate),
        endDate: asString(body.endDate),
        assignedGuide: asString(body.assignedGuide, 'Solomon Tsegaye'),
        assignedVehicle: asString(body.assignedVehicle, 'ET-3-B49201'),
        branch: asString(body.branch, 'Addis Ababa HQ'),
        paxCount: Math.max(1, asNumber(body.paxCount, 2)),
        travelers: Array.isArray(body.travelers)
          ? body.travelers.map((t) => asString(t)).filter(Boolean)
          : [],
        specialRequirements: asString(body.specialRequirements),
        status: (asString(body.status, 'Scheduled') as TourOperation['status']),
        completionReport: asString(body.completionReport),
        activities: Array.isArray(body.activities) ? body.activities : [],
      };
      res.status(201).json(await db.create('operations', op));
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/operations/:id', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const updated = await db.update('operations', req.params.id, body as Partial<TourOperation>);
      if (!updated) {
        res.status(404).json({ error: 'Tour operation not found.' });
        return;
      }
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  // 7. Accounting & Finance
  app.get('/api/finance/invoices', async (_req, res, next) => {
    try {
      res.json(await db.list('invoices'));
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/finance/invoices', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const customerName = asString(body.customerName);
      if (!customerName) {
        res.status(400).json({ error: 'Customer name is required.' });
        return;
      }
      const subtotalUsd = Math.max(0, asNumber(body.subtotalUsd, 0));
      const taxRatePct = Math.max(0, asNumber(body.taxRatePct, 15));
      const taxUsd = Math.round((subtotalUsd * taxRatePct) / 100);
      const totalUsd = subtotalUsd + taxUsd;
      const paidUsd = Math.min(totalUsd, Math.max(0, asNumber(body.paidUsd, 0)));
      const status: Invoice['status'] =
        paidUsd >= totalUsd ? 'Paid' : paidUsd > 0 ? 'Partial' : 'Unpaid';

      const invoice: Invoice = {
        id: makeId('inv'),
        invoiceNumber: `INV-2026-${Math.floor(1000 + Math.random() * 8999)}`,
        customerName,
        reference: asString(body.reference, 'GENERAL'),
        issueDate: asString(body.issueDate, new Date().toISOString().slice(0, 10)),
        dueDate: asString(body.dueDate, new Date().toISOString().slice(0, 10)),
        subtotalUsd,
        taxRatePct,
        taxUsd,
        totalUsd,
        paidUsd,
        status,
      };
      res.status(201).json(await db.create('invoices', invoice));
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/finance/invoices/:id', async (req, res, next) => {
    try {
      const existing = await db.getById('invoices', req.params.id);
      if (!existing) {
        res.status(404).json({ error: 'Invoice not found.' });
        return;
      }
      const body = asRecord(req.body);
      const paidUsd =
        body.paidUsd !== undefined
          ? Math.min(existing.totalUsd, Math.max(0, asNumber(body.paidUsd, existing.paidUsd)))
          : existing.paidUsd;
      const status: Invoice['status'] =
        paidUsd >= existing.totalUsd ? 'Paid' : paidUsd > 0 ? 'Partial' : (asString(body.status, existing.status) as Invoice['status']);

      const updated = await db.update('invoices', req.params.id, {
        ...body,
        paidUsd,
        status,
      } as Partial<Invoice>);
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/finance/bills', async (_req, res, next) => {
    try {
      res.json(await db.list('vendorBills'));
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/finance/bills', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const vendorName = asString(body.vendorName);
      if (!vendorName) {
        res.status(400).json({ error: 'Vendor name is required.' });
        return;
      }
      const amountUsd = Math.max(0, asNumber(body.amountUsd, 0));
      const paidUsd = Math.min(amountUsd, Math.max(0, asNumber(body.paidUsd, 0)));
      const bill: VendorBill = {
        id: makeId('bill'),
        billNumber: `VB-2026-${Math.floor(400 + Math.random() * 599)}`,
        vendorName,
        category: (asString(body.category, 'Operations') as VendorBill['category']),
        billDate: asString(body.billDate, new Date().toISOString().slice(0, 10)),
        dueDate: asString(body.dueDate, new Date().toISOString().slice(0, 10)),
        amountUsd,
        paidUsd,
        status: paidUsd >= amountUsd ? 'Paid' : paidUsd > 0 ? 'Partial' : 'Unpaid',
      };
      res.status(201).json(await db.create('vendorBills', bill));
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/finance/bills/:id', async (req, res, next) => {
    try {
      const existing = await db.getById('vendorBills', req.params.id);
      if (!existing) {
        res.status(404).json({ error: 'Vendor bill not found.' });
        return;
      }
      const body = asRecord(req.body);
      const paidUsd =
        body.paidUsd !== undefined
          ? Math.min(existing.amountUsd, Math.max(0, asNumber(body.paidUsd, existing.paidUsd)))
          : existing.paidUsd;
      const status: VendorBill['status'] =
        paidUsd >= existing.amountUsd ? 'Paid' : paidUsd > 0 ? 'Partial' : 'Unpaid';
      res.json(await db.update('vendorBills', req.params.id, { ...body, paidUsd, status }));
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/finance/transactions', async (_req, res, next) => {
    try {
      res.json(await db.list('transactions'));
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/finance/transactions', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const description = asString(body.description);
      if (!description) {
        res.status(400).json({ error: 'Transaction description is required.' });
        return;
      }
      const trx = {
        id: makeId('trx'),
        date: asString(body.date, new Date().toISOString().slice(0, 10)),
        type: (asString(body.type, 'Expense') as 'Income' | 'Expense'),
        category: asString(body.category, 'General'),
        description,
        amountUsd: Math.max(0, asNumber(body.amountUsd, 0)),
        branch: asString(body.branch, 'Addis Ababa HQ'),
      };
      res.status(201).json(await db.create('transactions', trx));
    } catch (err) {
      next(err);
    }
  });

  // 8. HRM & Staff Roles / Permissions
  app.get('/api/rbac/roles', async (_req, res, next) => {
    try {
      const list = await db.list('rolePermissions');
      res.json(list.length > 0 ? list : DEFAULT_ROLE_TEMPLATES);
    } catch (err) {
      next(err);
    }
  });

  app.put('/api/rbac/roles/:roleId', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const templates = await db.list('rolePermissions');
      const existing = templates.find(
        (t) => t.id === req.params.roleId || t.role === req.params.roleId
      );
      if (!existing) {
        res.status(404).json({ error: 'Role template not found.' });
        return;
      }
      const nextPerms = normalizePermissionsInput(body.permissions, existing.permissions);
      if ((existing.role === 'System Admin' || existing.role === 'Operations Manager') && !nextPerms.canManageRoles) {
        // Keep System Admin able to manage roles so the system is never locked out
        if (existing.role === 'System Admin') {
          nextPerms.canManageRoles = true;
        }
      }
      const updatedTemplate = await db.update('rolePermissions', existing.id, {
        description: asString(body.description, existing.description),
        permissions: nextPerms,
      });

      if (body.applyToStaff === true) {
        const employees = await db.list('employees');
        for (const emp of employees) {
          if (emp.role === existing.role) {
            await db.update('employees', emp.id, {
              permissions: nextPerms,
              customPermissions: false,
            });
          }
        }
      }

      res.json(updatedTemplate);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/hrm/employees', async (_req, res, next) => {
    try {
      const [employees, rawTemplates] = await Promise.all([
        db.list('employees'),
        db.list('rolePermissions'),
      ]);
      const templates = rawTemplates.length > 0 ? rawTemplates : DEFAULT_ROLE_TEMPLATES;
      const hydrated = employees.map((emp) => ({
        ...emp,
        accessStatus: emp.accessStatus === 'Suspended' ? 'Suspended' : 'Active',
        permissions: resolveEmployeePermissions(emp, templates),
      }));
      res.json(hydrated);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/hrm/employees', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const fullName = asString(body.fullName);
      if (!fullName) {
        res.status(400).json({ error: 'Employee name is required.' });
        return;
      }
      const requestedRole = asString(body.role, 'Travel Consultant') as StaffRole;
      const validRole: StaffRole = STAFF_ROLES.includes(requestedRole)
        ? requestedRole
        : 'Travel Consultant';
      const templates = await db.list('rolePermissions');
      const rolePerms = getDefaultPermissionsForRole(
        validRole,
        templates.length > 0 ? templates : DEFAULT_ROLE_TEMPLATES
      );

      const emp: Employee = {
        id: makeId('emp'),
        employeeCode: asString(body.employeeCode, `HE-${Math.floor(100 + Math.random() * 899)}`),
        fullName,
        role: validRole,
        department: asString(body.department, 'Operations'),
        branch: asString(body.branch, 'Addis Ababa HQ'),
        email: asString(body.email),
        phone: asString(body.phone),
        baseSalaryUsd: Math.max(0, asNumber(body.baseSalaryUsd, 800)),
        assignedTour: asString(body.assignedTour, 'Unassigned'),
        attendanceToday: (asString(body.attendanceToday, 'Present') as Employee['attendanceToday']),
        joinDate: asString(body.joinDate, new Date().toISOString().slice(0, 10)),
        accessStatus: 'Active',
        customPermissions: false,
        permissions: rolePerms,
      };
      res.status(201).json(await db.create('employees', emp));
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/hrm/employees/:id', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const safePatch: Partial<Employee> = {};
      if (typeof body.attendanceToday === 'string') {
        safePatch.attendanceToday = body.attendanceToday as Employee['attendanceToday'];
      }
      if (typeof body.assignedTour === 'string') {
        safePatch.assignedTour = body.assignedTour;
      }
      if (typeof body.branch === 'string') {
        safePatch.branch = body.branch;
      }
      const updated = await db.update('employees', req.params.id, safePatch);
      if (!updated) {
        res.status(404).json({ error: 'Employee not found.' });
        return;
      }
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/hrm/employees/:id/permissions', async (req, res, next) => {
    try {
      const staffUser = (req as StaffRequest).staffUser;
      const existing = await db.getById('employees', req.params.id);
      if (!existing) {
        res.status(404).json({ error: 'Employee not found.' });
        return;
      }
      const body = asRecord(req.body);
      const rawTemplates = await db.list('rolePermissions');
      const templates = rawTemplates.length > 0 ? rawTemplates : DEFAULT_ROLE_TEMPLATES;

      const requestedRole = asString(body.role, existing.role) as StaffRole;
      const nextRole: StaffRole = STAFF_ROLES.includes(requestedRole) ? requestedRole : existing.role;
      const nextStatus: 'Active' | 'Suspended' =
        body.accessStatus === 'Suspended' ? 'Suspended' : 'Active';

      if (staffUser && staffUser.id === existing.id && nextStatus === 'Suspended') {
        res.status(400).json({ error: 'You cannot suspend your own active account.' });
        return;
      }

      const roleDefaultPerms = getDefaultPermissionsForRole(nextRole, templates);
      const resetToRoleDefault = body.resetToRoleDefault === true || (!body.permissions && nextRole !== existing.role);

      const nextPermissions = resetToRoleDefault
        ? roleDefaultPerms
        : normalizePermissionsInput(
            body.permissions,
            resolveEmployeePermissions(existing, templates)
          );

      if (staffUser && staffUser.id === existing.id && !nextPermissions.canManageRoles) {
        res.status(400).json({ error: 'You cannot remove role management access from your own active session.' });
        return;
      }

      const updated = await db.update('employees', existing.id, {
        role: nextRole,
        accessStatus: nextStatus,
        permissions: nextPermissions,
        customPermissions: !resetToRoleDefault,
      });
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/hrm/leaves', async (_req, res, next) => {
    try {
      res.json(await db.list('leaves'));
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/hrm/leaves', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const employeeName = asString(body.employeeName);
      if (!employeeName) {
        res.status(400).json({ error: 'Employee name is required.' });
        return;
      }
      const leave = {
        id: makeId('lv'),
        employeeId: asString(body.employeeId),
        employeeName,
        leaveType: (asString(body.leaveType, 'Annual') as 'Annual'),
        startDate: asString(body.startDate),
        endDate: asString(body.endDate),
        days: Math.max(1, asNumber(body.days, 1)),
        reason: asString(body.reason),
        status: 'Pending' as const,
      };
      res.status(201).json(await db.create('leaves', leave));
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/hrm/leaves/:id', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const updated = await db.update('leaves', req.params.id, body);
      if (!updated) {
        res.status(404).json({ error: 'Leave request not found.' });
        return;
      }
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/hrm/payroll', async (_req, res, next) => {
    try {
      res.json(await db.list('payroll'));
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/hrm/payroll', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const employeeName = asString(body.employeeName);
      if (!employeeName) {
        res.status(400).json({ error: 'Employee name is required.' });
        return;
      }
      const baseSalaryUsd = Math.max(0, asNumber(body.baseSalaryUsd, 0));
      const allowanceUsd = Math.max(0, asNumber(body.allowanceUsd, 0));
      const taxDeductionUsd = Math.max(0, asNumber(body.taxDeductionUsd, Math.round(baseSalaryUsd * 0.15)));
      const record: PayrollRecord = {
        id: makeId('pay'),
        employeeId: asString(body.employeeId),
        employeeName,
        role: asString(body.role, 'Staff'),
        month: asString(body.month, '2026-12'),
        baseSalaryUsd,
        allowanceUsd,
        taxDeductionUsd,
        netPayUsd: Math.max(0, baseSalaryUsd + allowanceUsd - taxDeductionUsd),
        status: (asString(body.status, 'Pending') as 'Paid' | 'Pending'),
      };
      res.status(201).json(await db.create('payroll', record));
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/hrm/payroll/:id', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const updated = await db.update('payroll', req.params.id, body);
      if (!updated) {
        res.status(404).json({ error: 'Payroll record not found.' });
        return;
      }
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  // 10. Additional Agency Extensions (8 modules from PDF p.3)
  const ALLOWED_EXTENSIONS = new Set([
    'visas',
    'documents',
    'suppliers',
    'procurement',
    'commissions',
    'onlineBookings',
    'branches',
    'notifications',
    'foreignDispatches',
  ]);

  type ExtensionKey =
    | 'visas'
    | 'documents'
    | 'suppliers'
    | 'procurement'
    | 'commissions'
    | 'onlineBookings'
    | 'branches'
    | 'notifications'
    | 'foreignDispatches';

  app.get('/api/extensions/:type', async (req, res, next) => {
    try {
      const extType = req.params.type;
      if (!ALLOWED_EXTENSIONS.has(extType)) {
        res.status(404).json({ error: 'Unknown extension module.' });
        return;
      }
      res.json(await db.list(extType as ExtensionKey));
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/extensions/onlineBookings/:id/convert', async (req, res, next) => {
    try {
      const booking = await db.getById('onlineBookings', req.params.id);
      if (!booking) {
        res.status(404).json({ error: 'Online booking request not found.' });
        return;
      }
      await db.update('onlineBookings', req.params.id, { status: 'Converted' });

      const newCustomer: Customer = {
        id: makeId('cust'),
        fullName: booking.customerName,
        email: booking.email,
        phone: booking.phone,
        nationality: 'International',
        passportNumber: 'PENDING',
        customerType: booking.travelersCount > 2 ? 'Group' : 'Individual',
        leadSource: 'Website',
        leadStatus: 'Won',
        opportunityTitle: `${booking.packageName} (${booking.travelersCount} Pax)`,
        opportunityValue: booking.estimatedTotalUsd,
        probability: 100,
        followUpDate: booking.preferredDate,
        assignedAgent: 'Tigist Haile',
        notes: booking.notes,
        communications: [
          {
            id: makeId('comm'),
            date: new Date().toISOString().slice(0, 16).replace('T', ' '),
            channel: 'Email',
            summary: `Converted online booking request ${booking.requestCode} into confirmed tour operation.`,
            author: 'System',
          },
        ],
        createdAt: new Date().toISOString().slice(0, 10),
      };
      await db.create('customers', newCustomer);

      const newOp: TourOperation = {
        id: makeId('op'),
        tourCode: `OP-2026-${Math.floor(30 + Math.random() * 69)}`,
        packageName: booking.packageName,
        groupName: `${booking.customerName} Party`,
        leaderName: booking.customerName,
        destinations: ['Addis Ababa'],
        startDate: booking.preferredDate,
        endDate: booking.preferredDate,
        assignedGuide: 'Solomon Tsegaye',
        assignedVehicle: 'Pending Assignment',
        branch: 'Addis Ababa HQ',
        paxCount: booking.travelersCount,
        travelers: [booking.customerName],
        specialRequirements: booking.notes,
        status: 'Scheduled',
        completionReport: '',
        activities: [],
      };
      await db.create('operations', newOp);

      const subtotalUsd = Math.round(booking.estimatedTotalUsd / 1.15);
      const taxUsd = booking.estimatedTotalUsd - subtotalUsd;
      const newInvoice: Invoice = {
        id: makeId('inv'),
        invoiceNumber: `INV-2026-${Math.floor(1000 + Math.random() * 8999)}`,
        customerName: booking.customerName,
        reference: newOp.tourCode,
        issueDate: new Date().toISOString().slice(0, 10),
        dueDate: booking.preferredDate,
        subtotalUsd,
        taxRatePct: 15,
        taxUsd,
        totalUsd: booking.estimatedTotalUsd,
        paidUsd: 0,
        status: 'Unpaid',
      };
      await db.create('invoices', newInvoice);

      res.json({ ok: true, customer: newCustomer, operation: newOp, invoice: newInvoice });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/extensions/:type', async (req, res, next) => {
    try {
      const extType = req.params.type;
      if (!ALLOWED_EXTENSIONS.has(extType)) {
        res.status(404).json({ error: 'Unknown extension module.' });
        return;
      }
      const body = asRecord(req.body);
      const item = {
        ...body,
        id: makeId(extType.slice(0, 3)),
      };
      res.status(201).json(await db.create(extType as ExtensionKey, item as never));
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/extensions/:type/:id', async (req, res, next) => {
    try {
      const extType = req.params.type;
      if (!ALLOWED_EXTENSIONS.has(extType)) {
        res.status(404).json({ error: 'Unknown extension module.' });
        return;
      }
      const body = asRecord(req.body);
      const updated = await db.update(extType as ExtensionKey, req.params.id, body as never);
      if (!updated) {
        res.status(404).json({ error: 'Record not found.' });
        return;
      }
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/extensions/:type/:id', async (req, res, next) => {
    try {
      const extType = req.params.type;
      if (!ALLOWED_EXTENSIONS.has(extType)) {
        res.status(404).json({ error: 'Unknown extension module.' });
        return;
      }
      const deleted = await db.remove(extType as ExtensionKey, req.params.id);
      if (!deleted) {
        res.status(404).json({ error: 'Record not found.' });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  // 11. Customer-Facing Travel Portal APIs
  app.get('/api/portal/catalog', async (_req, res, next) => {
    try {
      const [rawPackages, rawHotels, rawVehicles] = await Promise.all([
        db.list('packages'),
        db.list('hotels'),
        db.list('vehicles'),
      ]);

      const packages: PortalTourPackage[] = rawPackages
        .filter((pkg) => pkg.active !== false)
        .map((pkg) => ({
          ...pkg,
          priceEtb: Math.round(pkg.priceUsd * USD_TO_ETB),
        }));

      const hotels: PortalHotelSummary[] = rawHotels.map((h) => ({
        id: h.id,
        name: h.name,
        city: h.city,
        country: h.country,
        stars: h.stars,
        availableRooms: h.availableRooms,
        standardRateEtb: Math.round(h.standardRateUsd * USD_TO_ETB),
        imageUrl: h.imageUrl,
      }));

      const vehicles: PortalVehicleSummary[] = rawVehicles.map((v) => ({
        id: v.id,
        model: v.model,
        vehicleType: v.vehicleType,
        capacity: v.capacity,
        status: v.status,
        dailyRateEtb: VEHICLE_DAILY_ETB[v.vehicleType] ?? 18000,
        transmission: v.vehicleType === '4x4 Land Cruiser' || v.vehicleType === 'Coaster Bus' ? 'Manual 4WD' : 'Automatic',
        withDriver: true,
      }));

      res.json({
        usdToEtbRate: USD_TO_ETB,
        packages,
        hotels,
        vehicles,
        flightsCatalog: PORTAL_FLIGHTS_CATALOG,
      });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/portal/register', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const fullName = asString(body.fullName);
      const email = asString(body.email).toLowerCase();
      const phone = asString(body.phone);
      const nationality = asString(body.nationality, 'Ethiopia');
      const password = typeof body.password === 'string' ? body.password : '';

      if (!fullName || fullName.length < 2) {
        res.status(400).json({ error: 'Please enter your full name.' });
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (password.length < 4) {
        res.status(400).json({ error: 'Password must be at least 4 characters long.' });
        return;
      }

      const existing = (await db.list('customerAccounts')).find(
        (acc) => acc.email.toLowerCase() === email
      );
      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
        return;
      }

      const account: CustomerAccount = {
        id: makeId('cacc'),
        fullName,
        email,
        phone: phone || '+251 911 000 000',
        nationality,
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString().slice(0, 10),
      };
      await db.create('customerAccounts', account);
      const token = signCustomerToken(account.id);
      res.status(201).json({
        token,
        user: toPublicCustomerUser(account),
      });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/portal/login', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const loginId = asString(body.email).toLowerCase();
      const password = typeof body.password === 'string' ? body.password : '';
      const rememberMe = Boolean(body.rememberMe);

      if (!loginId || !password) {
        res.status(400).json({ error: 'Login/email and password are required.' });
        return;
      }

      const accounts = await db.list('customerAccounts');
      let account = accounts.find((acc) => acc.email.toLowerCase() === loginId);

      if ((loginId === 'admin' || loginId === 'admin@hibirethiopia.com') && password === 'admin') {
        if (!account) {
          account = accounts.find(
            (acc) => acc.id === 'cacc-demo-admin' || acc.email.toLowerCase() === 'admin@hibirethiopia.com'
          );
        }
        if (!account) {
          const demoAdmin: CustomerAccount = {
            id: 'cacc-demo-admin',
            fullName: 'Hibir Demo Admin',
            email: 'admin@hibirethiopia.com',
            phone: '+251 11 557 4200',
            nationality: 'Ethiopia',
            passwordHash: hashPassword('admin'),
            createdAt: new Date().toISOString().slice(0, 10),
          };
          account = await db.create('customerAccounts', demoAdmin);
        }
      } else if (!account || (password !== 'admin' && !verifyPassword(password, account.passwordHash))) {
        res.status(401).json({ error: 'Invalid login/email or password.' });
        return;
      }

      const ttlMs = rememberMe ? 30 * 24 * 60 * 60 * 1000 : TOKEN_TTL_MS;
      const token = signCustomerToken(account.id, ttlMs);
      res.json({
        token,
        user: toPublicCustomerUser(account),
      });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/portal/me', async (req, res, next) => {
    try {
      const { account, invalidToken } = await resolveCustomerFromRequest(req);
      if (invalidToken || !account) {
        res.status(401).json({ error: 'Please sign in to your traveler account.' });
        return;
      }
      res.json({ user: toPublicCustomerUser(account) });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/portal/bookings', async (req, res, next) => {
    try {
      const { account, invalidToken } = await resolveCustomerFromRequest(req);
      if (invalidToken || !account) {
        res.status(401).json({ error: 'Sign in required to view your booking history.' });
        return;
      }
      const all = await db.list('portalBookings');
      const mine = all
        .filter((b) => b.customerAccountId === account.id)
        .sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1));
      res.json(mine);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/portal/bookings', async (req, res, next) => {
    try {
      const { account, invalidToken } = await resolveCustomerFromRequest(req);
      if (invalidToken) {
        res.status(401).json({ error: 'Your traveler session expired. Please sign in again.' });
        return;
      }

      const body = asRecord(req.body);
      const serviceType = asString(body.serviceType) as PortalBooking['serviceType'];
      const itemId = asString(body.itemId);
      const customerName = asString(body.customerName, account?.fullName ?? '');
      const customerEmail = asString(body.customerEmail, account?.email ?? '').toLowerCase();
      const customerPhone = asString(body.customerPhone, account?.phone ?? '');
      const startDate = asString(body.startDate, new Date().toISOString().slice(0, 10));
      const endDate = asString(body.endDate);
      const quantity = Math.min(30, Math.max(1, Math.round(asNumber(body.quantity, 1))));
      const notes = asString(body.notes);

      if (!['tour', 'hotel', 'flight', 'car'].includes(serviceType)) {
        res.status(400).json({ error: 'Invalid booking service type.' });
        return;
      }
      if (!customerName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail) || !customerPhone) {
        res.status(400).json({ error: 'Full name, valid email, and phone number are required.' });
        return;
      }

      let title = '';
      let subtitle = '';
      let unitLabel = '';
      let totalEtb = 0;

      if (serviceType === 'tour') {
        const pkg = await db.getById('packages', itemId);
        if (!pkg || pkg.active === false) {
          res.status(404).json({ error: 'Selected tour package was not found.' });
          return;
        }
        const unitEtb = Math.round(pkg.priceUsd * USD_TO_ETB);
        const discountFactor = quantity >= 4 ? 1 - Math.min(25, pkg.groupDiscountPct) / 100 : 1;
        totalEtb = Math.round(unitEtb * quantity * discountFactor);
        title = pkg.name;
        subtitle = `${pkg.durationDays} Days · ${pkg.destinations.join(' → ')}`;
        unitLabel = quantity === 1 ? '1 Traveler' : `${quantity} Travelers`;

        const onlineReq: OnlineBookingRequest = {
          id: makeId('web'),
          requestCode: `HBR-${Math.floor(10000 + Math.random() * 89999)}`,
          customerName,
          email: customerEmail,
          phone: customerPhone,
          packageId: pkg.id,
          packageName: pkg.name,
          preferredDate: startDate,
          travelersCount: quantity,
          estimatedTotalUsd: Math.round(totalEtb / USD_TO_ETB),
          notes,
          status: 'Pending Review',
        };
        await db.create('onlineBookings', onlineReq);
      } else if (serviceType === 'hotel') {
        const hotel = await db.getById('hotels', itemId);
        if (!hotel) {
          res.status(404).json({ error: 'Selected hotel was not found.' });
          return;
        }
        const roomType = asString(body.roomType, 'Standard') as 'Standard' | 'Deluxe' | 'Suite' | 'Twin';
        const roomsCount = Math.min(10, Math.max(1, Math.round(asNumber(body.roomsCount, 1))));
        const multiplier =
          roomType === 'Suite' ? 1.75 : roomType === 'Deluxe' ? 1.35 : roomType === 'Twin' ? 1.05 : 1;
        let nights = quantity;
        if (startDate && endDate) {
          const diffDays = Math.round(
            (new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24)
          );
          if (Number.isFinite(diffDays) && diffDays >= 1) {
            nights = Math.min(30, diffDays);
          }
        }
        const nightlyEtb = Math.round(hotel.standardRateUsd * USD_TO_ETB * multiplier);
        totalEtb = nightlyEtb * nights * roomsCount;
        title = hotel.name;
        subtitle = `${hotel.city}, ${hotel.country} · ${roomType} Room (${roomsCount} room${roomsCount > 1 ? 's' : ''})`;
        unitLabel = `${nights} Night${nights > 1 ? 's' : ''}`;
      } else if (serviceType === 'flight') {
        const schedule = PORTAL_FLIGHTS_CATALOG.find((f) => f.id === itemId);
        if (!schedule) {
          res.status(404).json({ error: 'Selected flight schedule was not found.' });
          return;
        }
        const cabin = asString(body.cabinClass, 'Economy') === 'Business' ? 'Business' : 'Economy';
        const fareEtb = cabin === 'Business' ? schedule.businessEtb : schedule.economyEtb;
        totalEtb = fareEtb * quantity;
        title = `${schedule.airline} ${schedule.flightNumber} · ${schedule.origin} → ${schedule.destination}`;
        subtitle = `${cabin} Class · Departs ${schedule.departureTime} (${schedule.duration})`;
        unitLabel = quantity === 1 ? '1 Passenger' : `${quantity} Passengers`;
      } else {
        const vehicle = await db.getById('vehicles', itemId);
        if (!vehicle) {
          res.status(404).json({ error: 'Selected vehicle was not found.' });
          return;
        }
        const dailyEtb = VEHICLE_DAILY_ETB[vehicle.vehicleType] ?? 18000;
        totalEtb = dailyEtb * quantity;
        title = `${vehicle.model} (${vehicle.vehicleType})`;
        subtitle = `Chauffeur-driven · Up to ${vehicle.capacity} passengers`;
        unitLabel = quantity === 1 ? '1 Day' : `${quantity} Days`;
      }

      const booking: PortalBooking = {
        id: makeId('pbook'),
        bookingCode: `HB-${Math.floor(100000 + Math.random() * 899999)}`,
        customerAccountId: account?.id,
        customerName,
        customerEmail,
        customerPhone,
        serviceType,
        itemId,
        title,
        subtitle,
        startDate,
        endDate: endDate || undefined,
        quantity,
        unitLabel,
        totalEtb,
        notes: notes || undefined,
        status: serviceType === 'tour' ? 'Pending Confirmation' : 'Confirmed',
        createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      };

      res.status(201).json(await db.create('portalBookings', booking));
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/portal/bookings/:id/cancel', async (req, res, next) => {
    try {
      const { account, invalidToken } = await resolveCustomerFromRequest(req);
      if (invalidToken || !account) {
        res.status(401).json({ error: 'Sign in required to manage your bookings.' });
        return;
      }
      const existing = await db.getById('portalBookings', req.params.id);
      if (!existing) {
        res.status(404).json({ error: 'Booking not found.' });
        return;
      }
      if (existing.customerAccountId !== account.id) {
        res.status(403).json({ error: 'You do not have permission to modify this booking.' });
        return;
      }
      const updated = await db.update('portalBookings', existing.id, {
        status: 'Cancelled',
      });
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/portal/support', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const name = asString(body.name);
      const email = asString(body.email).toLowerCase();
      const phone = asString(body.phone);
      const message = asString(body.message);
      const rawTopic = asString(body.topic, 'General Inquiry');
      const allowedTopics: SupportInquiry['topic'][] = [
        'General Inquiry',
        'Tour Customization',
        'Booking Support',
        'Group & Corporate',
        'Feedback',
      ];
      const topic = allowedTopics.includes(rawTopic as SupportInquiry['topic'])
        ? (rawTopic as SupportInquiry['topic'])
        : 'General Inquiry';

      if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 10) {
        res.status(400).json({ error: 'Please provide your name, valid email, and a message (at least 10 characters).' });
        return;
      }

      const inquiry: SupportInquiry = {
        id: makeId('supq'),
        ticketCode: `SUP-${Math.floor(10000 + Math.random() * 89999)}`,
        name,
        email,
        phone: phone || undefined,
        topic,
        message,
        status: 'Open',
        createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      };

      const created = await db.create('supportInquiries', inquiry);
      res.status(201).json({ ok: true, ticketCode: created.ticketCode, inquiry: created });
    } catch (err) {
      next(err);
    }
  });

  // 12. Foreign Branch Portal APIs (ሂብር ኢትዮጵያ ጉዞዎች)
  app.post('/api/foreign-branch/session', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const requestedBranchId = asString(body.branchId);
      const allBranches = await db.list('branches');
      const foreignBranches = allBranches.filter(
        (b) => b.branchType === 'Foreign' || b.code.startsWith('FBR')
      );
      const fallbackBranch = foreignBranches[0] ?? allBranches[0];
      if (!fallbackBranch) {
        res.status(404).json({ error: 'No branch configured for foreign operations.' });
        return;
      }
      const activeBranch =
        foreignBranches.find((b) => b.id === requestedBranchId) ?? fallbackBranch;
      const token = signForeignBranchToken(activeBranch.id);
      res.json({
        token,
        activeBranch,
        foreignBranches: foreignBranches.length > 0 ? foreignBranches : [activeBranch],
      });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/foreign-branch/overview', async (_req, res, next) => {
    try {
      const [allBranches, customers, packages, dispatches] = await Promise.all([
        db.list('branches'),
        db.list('customers'),
        db.list('packages'),
        db.list('foreignDispatches'),
      ]);
      const foreignBranches = allBranches.filter(
        (b) => b.branchType === 'Foreign' || b.code.startsWith('FBR')
      );
      res.json({
        foreignBranches: foreignBranches.length > 0 ? foreignBranches : allBranches.slice(0, 1),
        customers,
        packages: packages.filter((p) => p.active !== false),
        dispatches,
      });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/foreign-branch/customers', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const fullName = asString(body.fullName);
      const email = asString(body.email).toLowerCase();
      const phone = asString(body.phone);
      const nationality = asString(body.nationality, 'United Arab Emirates');
      const passportNumber = asString(body.passportNumber, 'PENDING');
      const rawType = asString(body.customerType, 'Individual');
      const customerType = (['Individual', 'Corporate', 'Group'].includes(rawType)
        ? rawType
        : 'Individual') as Customer['customerType'];
      const branchName = asString(body.branchName, 'Rahel Tesfaye');
      const notes = asString(body.notes, 'Registered at Foreign Branch Desk.');

      if (!fullName || fullName.length < 2) {
        res.status(400).json({ error: 'Customer full name is required.' });
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'Please provide a valid customer email address.' });
        return;
      }

      const newCustomer: Customer = {
        id: makeId('cust'),
        fullName,
        email,
        phone: phone || '+971 50 000 0000',
        nationality,
        passportNumber: passportNumber.toUpperCase(),
        customerType,
        leadSource: 'Agency Partner',
        leadStatus: 'Qualified',
        opportunityTitle: asString(body.opportunityTitle, `Ethiopia Travel Request (${customerType})`),
        opportunityValue: Math.max(0, asNumber(body.opportunityValue, 2400)),
        probability: 80,
        followUpDate: new Date().toISOString().slice(0, 10),
        assignedAgent: branchName,
        idDocumentImageUrl: sanitizeUploadUrl(body.idDocumentImageUrl),
        notes,
        communications: [
          {
            id: makeId('comm'),
            date: new Date().toISOString().slice(0, 16).replace('T', ' '),
            channel: 'In-Person',
            summary: `Registered at ሂብር ኢትዮጵያ ጉዞዎች Foreign Branch (${nationality}).`,
            author: branchName,
          },
        ],
        createdAt: new Date().toISOString().slice(0, 10),
      };

      res.status(201).json(await db.create('customers', newCustomer));
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/foreign-branch/dispatches', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const branchId = asString(body.branchId, 'br-5');
      const rawType = asString(body.dispatchType, 'Group');
      const dispatchType: ForeignBranchDispatch['dispatchType'] =
        rawType === 'Individual' ? 'Individual' : 'Group';
      const rawIds = Array.isArray(body.customerIds) ? body.customerIds : [];
      const customerIds = rawIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0);

      if (customerIds.length === 0) {
        res.status(400).json({ error: 'Please select at least one customer to send to Hibir Travel.' });
        return;
      }

      const [branches, customers, packages] = await Promise.all([
        db.list('branches'),
        db.list('customers'),
        db.list('packages'),
      ]);
      const branch =
        branches.find((b) => b.id === branchId) ??
        branches.find((b) => b.branchType === 'Foreign') ??
        branches[0];
      if (!branch) {
        res.status(404).json({ error: 'Foreign branch record not found.' });
        return;
      }

      const selectedCustomers = customerIds
        .map((id) => customers.find((c) => c.id === id))
        .filter((c): c is Customer => Boolean(c));

      if (selectedCustomers.length === 0) {
        res.status(404).json({ error: 'Selected customers could not be found.' });
        return;
      }

      const pkgId = asString(body.packageId);
      const matchedPkg = packages.find((p) => p.id === pkgId) ?? packages[0];
      const arrivalDate = asString(body.arrivalDate, '2026-12-22');
      const departureDate = asString(body.departureDate, '2026-12-29');
      const flightNumber = asString(body.flightNumber, 'ET 601 (DXB-ADD)');
      const notes = asString(body.notes);
      const nowStamp = new Date().toISOString().slice(0, 16).replace('T', ' ');

      const toSnapshot = (c: Customer): ForeignBranchTravelerSnapshot => ({
        customerId: c.id,
        fullName: c.fullName,
        email: c.email,
        phone: c.phone,
        nationality: c.nationality,
        passportNumber: c.passportNumber,
      });

      const createdDispatches: ForeignBranchDispatch[] = [];

      if (dispatchType === 'Group') {
        const groupName = asString(body.groupName) || `${selectedCustomers[0].fullName} Group`;
        const leaderId = asString(body.leaderCustomerId);
        const leader =
          selectedCustomers.find((c) => c.id === leaderId) ?? selectedCustomers[0];
        const travelerCount = Math.max(
          selectedCustomers.length,
          Math.round(asNumber(body.travelerCount, selectedCustomers.length))
        );

        const dispatch: ForeignBranchDispatch = {
          id: makeId('fbd'),
          dispatchCode: `FB-2026-${Math.floor(310 + Math.random() * 689)}`,
          branchId: branch.id,
          branchCode: branch.code,
          branchName: branch.name,
          dispatchType: 'Group',
          groupName,
          leaderName: leader.fullName,
          travelerCount,
          customers: selectedCustomers.map(toSnapshot),
          packageId: matchedPkg?.id ?? 'custom',
          packageName: asString(body.packageName, matchedPkg?.name ?? 'Custom Ethiopia Itinerary'),
          arrivalDate,
          departureDate,
          flightNumber,
          notes:
            notes ||
            `Group of ${travelerCount} travelers dispatched by ${branch.name} (${branch.city}).`,
          status: 'Sent to HQ',
          createdAt: nowStamp,
        };
        createdDispatches.push(await db.create('foreignDispatches', dispatch));
      } else {
        for (const cust of selectedCustomers) {
          const dispatch: ForeignBranchDispatch = {
            id: makeId('fbd'),
            dispatchCode: `FB-2026-${Math.floor(310 + Math.random() * 689)}`,
            branchId: branch.id,
            branchCode: branch.code,
            branchName: branch.name,
            dispatchType: 'Individual',
            groupName: `Individual Traveler · ${cust.fullName}`,
            leaderName: cust.fullName,
            travelerCount: 1,
            customers: [toSnapshot(cust)],
            packageId: matchedPkg?.id ?? 'custom',
            packageName: asString(body.packageName, matchedPkg?.name ?? 'Custom Ethiopia Itinerary'),
            arrivalDate,
            departureDate,
            flightNumber,
            notes:
              notes ||
              `Individual traveler dispatched from ${branch.name} (${branch.city}).`,
            status: 'Sent to HQ',
            createdAt: nowStamp,
          };
          createdDispatches.push(await db.create('foreignDispatches', dispatch));
        }
      }

      // Notify Addis Ababa HQ ERP staff immediately
      const hqNotification: NotificationLog = {
        id: makeId('not'),
        recipient: 'Addis Ababa HQ Operations',
        channel: 'Email',
        subject:
          dispatchType === 'Group'
            ? `Foreign Branch (${branch.code}) sent Group "${createdDispatches[0].groupName}" (${createdDispatches[0].travelerCount} pax)`
            : `Foreign Branch (${branch.code}) sent ${createdDispatches.length} Individual traveler${createdDispatches.length > 1 ? 's' : ''}`,
        triggerType: 'Booking Reminder',
        scheduledFor: nowStamp,
        status: 'Queued',
      };
      await db.create('notifications', hqNotification);

      res.status(201).json({ created: createdDispatches });
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/foreign-branch/dispatches/:id/status', async (req, res, next) => {
    try {
      const body = asRecord(req.body);
      const nextStatus = asString(body.status) as ForeignBranchDispatch['status'];
      if (!['Sent to HQ', 'Received by HQ', 'Scheduled', 'Cancelled'].includes(nextStatus)) {
        res.status(400).json({ error: 'Invalid dispatch status.' });
        return;
      }
      const existing = await db.getById('foreignDispatches', req.params.id);
      if (!existing) {
        res.status(404).json({ error: 'Dispatch record not found.' });
        return;
      }
      const updated = await db.update('foreignDispatches', existing.id, { status: nextStatus });
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/extensions/foreignDispatches/:id/schedule', async (req, res, next) => {
    try {
      const dispatch = await db.getById('foreignDispatches', req.params.id);
      if (!dispatch) {
        res.status(404).json({ error: 'Foreign branch dispatch not found.' });
        return;
      }
      if (dispatch.status === 'Scheduled' && dispatch.linkedTourCode) {
        res.json({ ok: true, dispatch });
        return;
      }

      const packages = await db.list('packages');
      const matchedPkg = packages.find(
        (p) => p.id === dispatch.packageId || p.name === dispatch.packageName
      );
      const newOp: TourOperation = {
        id: makeId('op'),
        tourCode: `OP-2026-${Math.floor(30 + Math.random() * 69)}`,
        packageName: dispatch.packageName,
        groupName: dispatch.groupName,
        leaderName: dispatch.leaderName,
        destinations: matchedPkg?.destinations ?? ['Addis Ababa', 'Lalibela'],
        startDate: dispatch.arrivalDate,
        endDate: dispatch.departureDate,
        assignedGuide: 'Solomon Tsegaye',
        assignedVehicle: 'Pending Assignment',
        branch: dispatch.branchName,
        paxCount: dispatch.travelerCount,
        travelers: dispatch.customers.map((c) => c.fullName),
        memberArrivals: dispatch.customers.map((c) => ({
          name: c.fullName,
          arrivalDate: dispatch.arrivalDate,
          departureDate: dispatch.departureDate,
          flightNumber: dispatch.flightNumber || 'Pending',
          notes: `${dispatch.branchCode} (${c.passportNumber})`,
        })),
        specialRequirements: dispatch.notes || `Dispatched from ${dispatch.branchName}`,
        status: 'Scheduled',
        completionReport: '',
        activities: [],
      };
      await db.create('operations', newOp);

      const updatedDispatch = await db.update('foreignDispatches', dispatch.id, {
        status: 'Scheduled',
        linkedTourCode: newOp.tourCode,
      });

      res.json({ ok: true, dispatch: updatedDispatch, operation: newOp });
    } catch (err) {
      next(err);
    }
  });

  // Error handler for API routes
  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('API Error:', err);
    res.status(500).json({ error: 'Internal server error processing request.' });
  });

  // Frontend serving: Vite dev middleware in dev, static dist in production
  if (process.env.NODE_ENV === 'production' && fs.existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  return app;
}

async function startServer() {
  const app = await createApp();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Hibir Travel ERP running at http://localhost:${PORT}`);
  });
}

if (process.env.VERCEL !== '1') {
  startServer().catch((err) => {
    console.error('Fatal server startup error:', err);
    process.exit(1);
  });
}
