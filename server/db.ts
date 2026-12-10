import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { INITIAL_ERP_SEED, type ErpDatabaseState } from './seed.ts';
import { Models } from './models.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'hibir-erp.json');

type CollectionKey = keyof ErpDatabaseState;

const EXTENSION_KEYS: ReadonlySet<CollectionKey> = new Set([
  'visas',
  'documents',
  'suppliers',
  'procurement',
  'commissions',
  'onlineBookings',
  'branches',
  'notifications',
  'rolePermissions',
  'customerAccounts',
  'portalBookings',
  'supportInquiries',
  'foreignDispatches',
]);

class ErpRepository {
  private useMongo = false;
  private cache: ErpDatabaseState | null = null;

 async init(): Promise<{ mode: 'mongodb' | 'local-file' }> {
  const mongoUri = process.env.MONGODB_URI?.trim();
  const isVercel = process.env.VERCEL === '1';

  if (isVercel && !mongoUri) {
    throw new Error('MONGODB_URI is required on Vercel. Configure it in Vercel Environment Variables.');
  }

  if (mongoUri) {
    try {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 });
      this.useMongo = true;
      await this.seedMongoIfEmpty();
      console.log('Hibir Travel connected to MongoDB successfully.');
      return { mode: 'mongodb' };
    } catch (err) {
      this.useMongo = false;

      if (isVercel) {
        throw new Error(
          `MongoDB connection failed on Vercel: ${err instanceof Error ? err.message : String(err)}`
        );
      }

      console.warn(
        'MongoDB connection unavailable, switching to local-file:',
        err instanceof Error ? err.message : err
      );
    }
  }

  this.useMongo = false;
  this.ensureLocalStore();
  return { mode: 'local-file' };
}

  private ensureLocalStore(): ErpDatabaseState {
    if (this.cache) return this.cache;
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DATA_FILE)) {
      this.cache = structuredClone(INITIAL_ERP_SEED);
      this.writeLocalStore(this.cache);
      return this.cache;
    }
    try {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<ErpDatabaseState>;
      const mergedOps = [...(parsed.operations ?? INITIAL_ERP_SEED.operations)];
      for (const seedOp of INITIAL_ERP_SEED.operations) {
        const existingIdx = mergedOps.findIndex((o) => o.id === seedOp.id);
        if (existingIdx === -1) {
          mergedOps.push(seedOp);
        } else if (!mergedOps[existingIdx].memberArrivals && seedOp.memberArrivals) {
          mergedOps[existingIdx] = {
            ...mergedOps[existingIdx],
            memberArrivals: seedOp.memberArrivals,
          };
        }
      }
      const rolePerms =
        parsed.rolePermissions && parsed.rolePermissions.length > 0
          ? parsed.rolePermissions
          : structuredClone(INITIAL_ERP_SEED.rolePermissions);
      const existingEmployees = [...(parsed.employees ?? INITIAL_ERP_SEED.employees)].map((emp) => ({
        ...emp,
        accessStatus: emp.accessStatus ?? ('Active' as const),
      }));
      const mergedPackages = [...(parsed.packages ?? INITIAL_ERP_SEED.packages)];
      for (const seedPkg of INITIAL_ERP_SEED.packages) {
        if (!mergedPackages.some((p) => p.id === seedPkg.id)) {
          mergedPackages.push(seedPkg);
        }
      }
      const mergedHotels = [...(parsed.hotels ?? INITIAL_ERP_SEED.hotels)];
      for (const seedHtl of INITIAL_ERP_SEED.hotels) {
        if (!mergedHotels.some((h) => h.id === seedHtl.id)) {
          mergedHotels.push(seedHtl);
        }
      }
      const mergedBranches = [...(parsed.branches ?? INITIAL_ERP_SEED.branches)];
      for (const seedBr of INITIAL_ERP_SEED.branches) {
        const idx = mergedBranches.findIndex((b) => b.id === seedBr.id);
        if (idx === -1) {
          mergedBranches.push(seedBr);
        } else if (!mergedBranches[idx].branchType && seedBr.branchType) {
          mergedBranches[idx] = {
            ...mergedBranches[idx],
            country: mergedBranches[idx].country ?? seedBr.country,
            branchType: seedBr.branchType,
          };
        }
      }
      const mergedDispatches = [...(parsed.foreignDispatches ?? INITIAL_ERP_SEED.foreignDispatches)];
      this.cache = {
        ...structuredClone(INITIAL_ERP_SEED),
        ...parsed,
        packages: mergedPackages,
        hotels: mergedHotels,
        branches: mergedBranches,
        operations: mergedOps,
        employees: existingEmployees,
        rolePermissions: rolePerms,
        foreignDispatches: mergedDispatches,
      };
    } catch {
      this.cache = structuredClone(INITIAL_ERP_SEED);
      this.writeLocalStore(this.cache);
    }
    return this.cache;
  }

  private writeLocalStore(state: ErpDatabaseState): void {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf-8');
    fs.renameSync(tmpFile, DATA_FILE);
  }

  private async seedMongoIfEmpty(): Promise<void> {
    const count = await Models.customers.countDocuments();
    if (count > 0) return;

    const coreKeys: Array<Exclude<CollectionKey, 'visas' | 'documents' | 'suppliers' | 'procurement' | 'commissions' | 'onlineBookings' | 'branches' | 'notifications' | 'rolePermissions' | 'customerAccounts' | 'portalBookings' | 'supportInquiries' | 'foreignDispatches'>> = [
      'customers',
      'packages',
      'flights',
      'hotels',
      'hotelReservations',
      'vehicles',
      'fleetLogs',
      'operations',
      'invoices',
      'vendorBills',
      'transactions',
      'employees',
      'leaves',
      'payroll',
    ];

    for (const key of coreKeys) {
      const items = INITIAL_ERP_SEED[key];
      if (items.length > 0) {
        await Models[key].insertMany(items);
      }
    }

    for (const extKey of EXTENSION_KEYS) {
      const items = INITIAL_ERP_SEED[extKey];
      if (items.length > 0) {
        await Models.extensions.insertMany(
          items.map((item) => ({
            id: item.id,
            extensionType: extKey,
            payload: item,
          }))
        );
      }
    }
  }

  async list<K extends CollectionKey>(key: K): Promise<ErpDatabaseState[K]> {
    if (this.useMongo) {
      if (EXTENSION_KEYS.has(key)) {
        const docs = await Models.extensions.find({ extensionType: key }).lean();
        return docs.map((d) => d.payload) as ErpDatabaseState[K];
      }
      const modelKey = key as keyof Omit<typeof Models, 'extensions'>;
      const docs = await Models[modelKey].find({}, { _id: 0, __v: 0 }).lean();
      return docs as unknown as ErpDatabaseState[K];
    }

    const state = this.ensureLocalStore();
    return structuredClone(state[key]);
  }

  async getById<K extends CollectionKey>(
    key: K,
    id: string
  ): Promise<ErpDatabaseState[K][number] | null> {
    if (this.useMongo) {
      if (EXTENSION_KEYS.has(key)) {
        const doc = await Models.extensions.findOne({ extensionType: key, id }).lean();
        return (doc?.payload as ErpDatabaseState[K][number]) ?? null;
      }
      const modelKey = key as keyof Omit<typeof Models, 'extensions'>;
      const doc = await Models[modelKey].findOne({ id }, { _id: 0, __v: 0 }).lean();
      return (doc as unknown as ErpDatabaseState[K][number]) ?? null;
    }

    const state = this.ensureLocalStore();
    const found = (state[key] as Array<{ id: string }>).find((item) => item.id === id);
    return found ? structuredClone(found as ErpDatabaseState[K][number]) : null;
  }

  async create<K extends CollectionKey>(
    key: K,
    item: ErpDatabaseState[K][number]
  ): Promise<ErpDatabaseState[K][number]> {
    if (this.useMongo) {
      if (EXTENSION_KEYS.has(key)) {
        await Models.extensions.create({
          id: (item as { id: string }).id,
          extensionType: key,
          payload: item,
        });
        return item;
      }
      const modelKey = key as keyof Omit<typeof Models, 'extensions'>;
      await Models[modelKey].create(item);
      return item;
    }

    const state = this.ensureLocalStore();
    (state[key] as Array<ErpDatabaseState[K][number]>).unshift(item);
    this.writeLocalStore(state);
    return structuredClone(item);
  }

  async update<K extends CollectionKey>(
    key: K,
    id: string,
    patch: Partial<ErpDatabaseState[K][number]>
  ): Promise<ErpDatabaseState[K][number] | null> {
    if (this.useMongo) {
      if (EXTENSION_KEYS.has(key)) {
        const existing = await Models.extensions.findOne({ extensionType: key, id }).lean();
        if (!existing) return null;
        const merged = { ...(existing.payload as Record<string, unknown>), ...patch, id };
        await Models.extensions.updateOne({ extensionType: key, id }, { $set: { payload: merged } });
        return merged as unknown as ErpDatabaseState[K][number];
      }
      const modelKey = key as keyof Omit<typeof Models, 'extensions'>;
      const updated = await Models[modelKey]
        .findOneAndUpdate({ id }, { $set: patch }, { new: true, projection: { _id: 0, __v: 0 } })
        .lean();
      return (updated as unknown as ErpDatabaseState[K][number]) ?? null;
    }

    const state = this.ensureLocalStore();
    const list = state[key] as Array<{ id: string }>;
    const idx = list.findIndex((entry) => entry.id === id);
    if (idx === -1) return null;
    const updated = { ...list[idx], ...patch, id };
    list[idx] = updated;
    this.writeLocalStore(state);
    return structuredClone(updated as ErpDatabaseState[K][number]);
  }

  async remove<K extends CollectionKey>(key: K, id: string): Promise<boolean> {
    if (this.useMongo) {
      if (EXTENSION_KEYS.has(key)) {
        const res = await Models.extensions.deleteOne({ extensionType: key, id });
        return res.deletedCount > 0;
      }
      const modelKey = key as keyof Omit<typeof Models, 'extensions'>;
      const res = await Models[modelKey].deleteOne({ id });
      return res.deletedCount > 0;
    }

    const state = this.ensureLocalStore();
    const list = state[key] as Array<{ id: string }>;
    const before = list.length;
    const filtered = list.filter((entry) => entry.id !== id);
    if (filtered.length === before) return false;
    (state as unknown as Record<string, unknown>)[key] = filtered;
    this.writeLocalStore(state);
    return true;
  }

  async getAllState(): Promise<ErpDatabaseState> {
    if (this.useMongo) {
      const [
        customers,
        packages,
        flights,
        hotels,
        hotelReservations,
        vehicles,
        fleetLogs,
        operations,
        invoices,
        vendorBills,
        transactions,
        employees,
        leaves,
        payroll,
        visas,
        documents,
        suppliers,
        procurement,
        commissions,
        onlineBookings,
        branches,
        notifications,
        rolePermissions,
        customerAccounts,
        portalBookings,
        supportInquiries,
        foreignDispatches,
      ] = await Promise.all([
        this.list('customers'),
        this.list('packages'),
        this.list('flights'),
        this.list('hotels'),
        this.list('hotelReservations'),
        this.list('vehicles'),
        this.list('fleetLogs'),
        this.list('operations'),
        this.list('invoices'),
        this.list('vendorBills'),
        this.list('transactions'),
        this.list('employees'),
        this.list('leaves'),
        this.list('payroll'),
        this.list('visas'),
        this.list('documents'),
        this.list('suppliers'),
        this.list('procurement'),
        this.list('commissions'),
        this.list('onlineBookings'),
        this.list('branches'),
        this.list('notifications'),
        this.list('rolePermissions'),
        this.list('customerAccounts'),
        this.list('portalBookings'),
        this.list('supportInquiries'),
        this.list('foreignDispatches'),
      ]);

      return {
        customers,
        packages,
        flights,
        hotels,
        hotelReservations,
        vehicles,
        fleetLogs,
        operations,
        invoices,
        vendorBills,
        transactions,
        employees,
        leaves,
        payroll,
        visas,
        documents,
        suppliers,
        procurement,
        commissions,
        onlineBookings,
        branches,
        notifications,
        rolePermissions,
        customerAccounts,
        portalBookings,
        supportInquiries,
        foreignDispatches,
      };
    }

    return structuredClone(this.ensureLocalStore());
  }
}

export const db = new ErpRepository();
