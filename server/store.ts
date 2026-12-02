import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  AllocationMap,
  AuthUser,
  CauseId,
  ContributorSummary,
  ImpactState,
  MilestoneStatus,
  UserDonationSummary,
} from '../src/types.ts';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash?: string;
  provider?: 'local' | 'google' | 'facebook';
  providerId?: string;
  createdAt: string;
}

export interface StoredContribution {
  id: string;
  userId: string;
  name: string;
  amountDt: number;
  allocations: AllocationMap;
  createdAt: string;
  isDemo?: boolean;
}

export interface PersistedStore {
  users: StoredUser[];
  usedTicketHashes: string[];
  contributions: StoredContribution[];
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

const DEFAULT_DEMO_CONTRIBUTIONS: StoredContribution[] = [
  {
    id: 'demo-1',
    userId: 'demo-user-1',
    name: 'Amira B.',
    amountDt: 5,
    allocations: { pens: 1, books: 1, backpacks: 1, clothes_tablets: 0, school_bus: 2 },
    createdAt: '2026-12-01T10:15:00.000Z',
    isDemo: true,
  },
  {
    id: 'demo-2',
    userId: 'demo-user-2',
    name: 'Youssef K.',
    amountDt: 3,
    allocations: { pens: 0, books: 1, backpacks: 1, clothes_tablets: 0, school_bus: 1 },
    createdAt: '2026-12-01T12:30:00.000Z',
    isDemo: true,
  },
  {
    id: 'demo-3',
    userId: 'demo-user-3',
    name: 'Sarra M.',
    amountDt: 10,
    allocations: { pens: 1, books: 2, backpacks: 2, clothes_tablets: 2, school_bus: 3 },
    createdAt: '2026-12-01T14:45:00.000Z',
    isDemo: true,
  },
  {
    id: 'demo-4',
    userId: 'demo-user-4',
    name: 'Mehdi T.',
    amountDt: 2,
    allocations: { pens: 1, books: 1, backpacks: 0, clothes_tablets: 0, school_bus: 0 },
    createdAt: '2026-12-01T16:20:00.000Z',
    isDemo: true,
  },
  {
    id: 'demo-5',
    userId: 'demo-user-5',
    name: 'Ines H.',
    amountDt: 1,
    allocations: { pens: 0, books: 0, backpacks: 0, clothes_tablets: 0, school_bus: 1 },
    createdAt: '2026-12-01T18:05:00.000Z',
    isDemo: true,
  },
];

const DEFAULT_STORE: PersistedStore = {
  users: [],
  usedTicketHashes: [],
  contributions: DEFAULT_DEMO_CONTRIBUTIONS,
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
      contributions: Array.isArray(parsed.contributions)
        ? parsed.contributions
        : structuredClone(DEFAULT_DEMO_CONTRIBUTIONS),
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

export function recordContribution(
  store: PersistedStore,
  user: AuthUser,
  amountDt: number,
  allocations: AllocationMap
): void {
  store.contributions.push({
    id: crypto.randomUUID(),
    userId: user.id,
    name: user.name,
    amountDt,
    allocations,
    createdAt: new Date().toISOString(),
    isDemo: false,
  });
}

export function buildImpactState(store: PersistedStore, currentUserId?: string): ImpactState {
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

  const grouped = new Map<string, ContributorSummary>();
  let myTotalDt = 0;
  let myDonationsCount = 0;

  for (const item of store.contributions) {
    if (!item.isDemo && currentUserId && item.userId === currentUserId) {
      myTotalDt = Math.round((myTotalDt + item.amountDt) * 100) / 100;
      myDonationsCount += 1;
    }

    const existing = grouped.get(item.userId);
    if (existing) {
      existing.totalDt = Math.round((existing.totalDt + item.amountDt) * 100) / 100;
      existing.donationsCount += 1;
      if (item.createdAt > existing.lastDonatedAt) {
        existing.lastDonatedAt = item.createdAt;
        existing.name = item.name;
      }
    } else {
      grouped.set(item.userId, {
        id: item.userId,
        name: item.name,
        totalDt: Math.round(item.amountDt * 100) / 100,
        donationsCount: 1,
        lastDonatedAt: item.createdAt,
        isDemo: Boolean(item.isDemo),
        isCurrentUser: Boolean(currentUserId && item.userId === currentUserId),
      });
    }
  }

  const contributors = [...grouped.values()]
    .sort((a, b) => {
      if (b.totalDt !== a.totalDt) {
        return b.totalDt - a.totalDt;
      }
      if (b.donationsCount !== a.donationsCount) {
        return b.donationsCount - a.donationsCount;
      }
      return b.lastDonatedAt.localeCompare(a.lastDonatedAt);
    })
    .slice(0, 20);

  const myDonations: UserDonationSummary | undefined = currentUserId
    ? { totalDt: myTotalDt, donationsCount: myDonationsCount }
    : undefined;

  return {
    demoTotalsByCause: totals,
    demoTotalCollectiveDt,
    demoCollectiveGoalDt: store.demoCollectiveGoalDt,
    demoBusGoalDt: store.demoBusGoalDt,
    demoDonorCount: store.demoDonorCount,
    milestones,
    contributors,
    ...(myDonations ? { myDonations } : {}),
  };
}
