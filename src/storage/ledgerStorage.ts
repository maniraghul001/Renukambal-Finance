import { CollectionCycle, CollectionType, LedgerDatabase, LoanRecord } from '../types/ledger';
import { getSlotCount, normalizeSlots, TAMIL_MONTHS } from '../utils/calculations';

const DB_NAME = 'kadan-vasool-db';
const DB_VERSION = 1;
const STORE_NAME = 'ledgerState';
const DB_KEY = 'primary';
const LS_FALLBACK_KEY = 'kadan-vasool-ledger-v1';

export function createEmptyDatabase(now: Date = new Date()): LedgerDatabase {
  const nowIso = now.toISOString();
  const currentMonth = TAMIL_MONTHS[now.getMonth()] ?? 'ஜனவரி';
  const currentYear = now.getFullYear();
  const monthNumber = String(now.getMonth() + 1).padStart(2, '0');
  const initialCycleId = `cycle-${currentYear}-${monthNumber}`;

  const initialCycle: CollectionCycle = {
    id: initialCycleId,
    kizhamai: 'திங்கள்',
    maatham: currentMonth,
    varudam: currentYear,
    orderIndex: 1,
    createdAt: nowIso,
  };

  return {
    version: 2,
    loans: [],
    cycles: [initialCycle],
    entriesByCycle: {
      [initialCycleId]: {},
    },
    activeCycleId: initialCycleId,
    updatedAt: nowIso,
  };
}

function openLedgerDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB open error'));
  });
}

export function sanitizeDatabase(raw: unknown): LedgerDatabase | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<LedgerDatabase>;
  if (!Array.isArray(candidate.loans) || !Array.isArray(candidate.cycles)) {
    return null;
  }
  if (!candidate.entriesByCycle || typeof candidate.entriesByCycle !== 'object') {
    return null;
  }

  const migratedLoans: LoanRecord[] = candidate.loans.map((loan) => ({
    ...loan,
    collectionType: (loan.collectionType === 'monthly' ? 'monthly' : 'weekly') as CollectionType,
  }));

  const loanTypeById = new Map<string, CollectionType>();
  for (const loan of migratedLoans) {
    loanTypeById.set(loan.id, loan.collectionType);
  }

  const normalizedEntries: LedgerDatabase['entriesByCycle'] = {};
  for (const [cycleId, cycleMap] of Object.entries(candidate.entriesByCycle)) {
    if (!cycleMap || typeof cycleMap !== 'object') continue;
    normalizedEntries[cycleId] = {};
    for (const [loanId, entry] of Object.entries(cycleMap)) {
      if (!entry || typeof entry !== 'object') continue;
      const slotCount = getSlotCount(loanTypeById.get(loanId) ?? 'weekly');
      normalizedEntries[cycleId][loanId] = {
        loanId,
        openingBalance: Math.max(0, Number(entry.openingBalance) || 0),
        slots: normalizeSlots(entry.slots, slotCount),
      };
    }
  }

  const emptyFallback = createEmptyDatabase();
  const cycles = candidate.cycles.length > 0 ? candidate.cycles : emptyFallback.cycles;
  const activeCycleId =
    candidate.activeCycleId && cycles.some((c) => c.id === candidate.activeCycleId)
      ? candidate.activeCycleId
      : cycles[cycles.length - 1].id;

  return {
    version: 2,
    loans: migratedLoans,
    cycles,
    entriesByCycle: normalizedEntries,
    activeCycleId,
    updatedAt: candidate.updatedAt ?? new Date().toISOString(),
  };
}

export function loadInitialDatabaseSync(): LedgerDatabase {
  try {
    const lsRaw = localStorage.getItem(LS_FALLBACK_KEY);
    if (lsRaw) {
      const parsed = sanitizeDatabase(JSON.parse(lsRaw));
      if (parsed) return parsed;
    }
  } catch {
    // Ignore localStorage errors
  }
  return createEmptyDatabase();
}

export async function loadLedgerDatabase(): Promise<LedgerDatabase> {
  // 1. Try IndexedDB cache first
  try {
    const db = await openLedgerDB();
    const result = await new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(DB_KEY);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();
    const sanitized = sanitizeDatabase(result);
    if (sanitized) return sanitized;
  } catch {
    // Fall back to localStorage below
  }

  // 2. Fallback to localStorage cache
  try {
    const lsRaw = localStorage.getItem(LS_FALLBACK_KEY);
    if (lsRaw) {
      const parsed = sanitizeDatabase(JSON.parse(lsRaw));
      if (parsed) return parsed;
    }
  } catch {
    // Ignore parse errors
  }

  // 3. Return clean empty ledger (0 rows, ₹0 totals) when no cached data exists
  const empty = createEmptyDatabase();
  await saveLedgerDatabase(empty);
  return empty;
}

export async function saveLedgerDatabase(data: LedgerDatabase): Promise<void> {
  const payload: LedgerDatabase = {
    ...data,
    updatedAt: new Date().toISOString(),
  };

  try {
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(payload));
  } catch {
    // Ignore quota errors on mirror
  }

  try {
    const db = await openLedgerDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(payload, DB_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // localStorage mirror already saved
  }
}
