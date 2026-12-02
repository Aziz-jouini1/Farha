import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { AllocationMap, CauseId, ImpactState, MilestoneStatus } from '../src/types.ts';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash?: string;
  provider?: 'local' | 'google' | 'facebook';
  providerId?: string;
  createdAt: string;
}

export interface PersistedStore {
  users: StoredUser[];
  usedTicketHashes: string[];
  demoTotalsByCause: AllocationMap;
  demoCollectiveGoalDt: number;
  demoBusGoalDt: number;
  demoDonorCount: number;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

const MILESTONE_THRESHOLDS: { id: CauseId; thresholdDt: number }[] = [
  { id: 'pens', thresholdDt: 500 },
  { id: 'books', thresholdDt: 1200 },
  { id: 'backpacks', thresholdDt: 2200 },
  { id: 'clothes_tablets', thresholdDt: 3200 },
  { id: 'school_bus', thresholdDt: 4500 },
];

const DEFAULT_STORE: PersistedStore = {
  users: [],
  usedTicketHashes: [],
  demoTotalsByCause: {
    pens: 420,
    books: 680,
    backpacks: 540,
    clothes_tablets: 390,
    school_bus: 1450,
  },
  demoCollectiveGoalDt: 5000,
  demoBusGoalDt: 4000,
  demoDonorCount: 1284,
};

// Track issued one-time scan tokens in memory so an analyzed ticket can submit its exact allocation once
const pendingAllocationTokens = new Map<
  string,
  { hashes: string[]; amountDt: number; expiresAt: number }
>();

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function readStore(): PersistedStore {
  ensureDataDir();
  if (!fs.existsSync(STORE_PATH)) {
    writeStore(DEFAULT_STORE);
    return structuredClone(DEFAULT_STORE);
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedStore>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      usedTicketHashes: Array.isArray(parsed.usedTicketHashes) ? parsed.usedTicketHashes : [],
      demoTotalsByCause: {
        ...DEFAULT_STORE.demoTotalsByCause,
        ...(parsed.demoTotalsByCause ?? {}),
      },
      demoCollectiveGoalDt:
        typeof parsed.demoCollectiveGoalDt === 'number'
          ? parsed.demoCollectiveGoalDt
          : DEFAULT_STORE.demoCollectiveGoalDt,
      demoBusGoalDt:
        typeof parsed.demoBusGoalDt === 'number'
          ? parsed.demoBusGoalDt
          : DEFAULT_STORE.demoBusGoalDt,
      demoDonorCount:
        typeof parsed.demoDonorCount === 'number'
          ? parsed.demoDonorCount
          : DEFAULT_STORE.demoDonorCount,
    };
  } catch {
    return structuredClone(DEFAULT_STORE);
  }
}

export function writeStore(store: PersistedStore): void {
  ensureDataDir();
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

export function findUserByEmail(store: PersistedStore, email: string): StoredUser | undefined {
  const normalized = email.trim().toLowerCase();
  return store.users.find((u) => u.email === normalized);
}

export function createUser(
  store: PersistedStore,
  name: string,
  email: string,
  passwordHash: string
): StoredUser {
  const user: StoredUser = {
    id: crypto.randomUUID(),
    name: name.trim(),
    email: email.trim().toLowerCase(),
    passwordHash,
    provider: 'local',
    createdAt: new Date().toISOString(),
  };
  store.users.push(user);
  return user;
}

export function upsertOAuthUser(
  store: PersistedStore,
  provider: 'google' | 'facebook',
  providerId: string,
  name: string,
  email?: string
): StoredUser {
  const normalizedEmail = email ? email.trim().toLowerCase() : `${provider}_${providerId}@oauth.local`;

  const existingByProvider = store.users.find(
    (u) => u.provider === provider && u.providerId === providerId
  );
  if (existingByProvider) {
    if (name.trim()) existingByProvider.name = name.trim();
    return existingByProvider;
  }

  const existingByEmail = email ? findUserByEmail(store, normalizedEmail) : undefined;
  if (existingByEmail) {
    return existingByEmail;
  }

  const created: StoredUser = {
    id: crypto.randomUUID(),
    name: name.trim() || normalizedEmail,
    email: normalizedEmail,
    provider,
    providerId,
    createdAt: new Date().toISOString(),
  };
  store.users.push(created);
  return created;
}

export function hashIdentifier(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function hashBuffer(buffer: Buffer): string {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

export function normalizeTicketNumber(raw: string): string {
  return raw.trim().replace(/\s+/g, '').toUpperCase();
}

export function isAnyHashUsed(store: PersistedStore, hashes: (string | null | undefined)[]): boolean {
  const valid = hashes.filter((h): h is string => Boolean(h));
  return valid.some((h) => store.usedTicketHashes.includes(h));
}

export function recordHashesUsed(store: PersistedStore, hashes: (string | null | undefined)[]): void {
  for (const h of hashes) {
    if (h && !store.usedTicketHashes.includes(h)) {
      store.usedTicketHashes.push(h);
    }
  }
}

export function createAllocationToken(hashes: string[], amountDt: number): string {
  const token = crypto.randomBytes(24).toString('hex');
  pendingAllocationTokens.set(token, {
    hashes,
    amountDt,
    expiresAt: Date.now() + 60 * 60 * 1000,
  });
  return token;
}

export function consumeAllocationToken(
  token: string | undefined
): { valid: boolean; amountDt?: number } {
  if (!token) return { valid: false };
  const entry = pendingAllocationTokens.get(token);
  if (!entry) return { valid: false };
  pendingAllocationTokens.delete(token);
  if (Date.now() > entry.expiresAt) return { valid: false };
  return { valid: true, amountDt: entry.amountDt };
}

export function buildImpactState(store: PersistedStore): ImpactState {
  const totals = store.demoTotalsByCause;
  const demoTotalCollectiveDt =
    totals.pens +
    totals.books +
    totals.backpacks +
    totals.clothes_tablets +
    totals.school_bus;

  const milestones: MilestoneStatus[] = MILESTONE_THRESHOLDS.map((m) => ({
    id: m.id,
    thresholdDt: m.thresholdDt,
    unlocked: demoTotalCollectiveDt >= m.thresholdDt,
  }));

  return {
    demoTotalsByCause: totals,
    demoTotalCollectiveDt,
    demoCollectiveGoalDt: store.demoCollectiveGoalDt,
    demoBusGoalDt: store.demoBusGoalDt,
    demoDonorCount: store.demoDonorCount,
    milestones,
  };
}
