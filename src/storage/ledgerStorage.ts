import { CollectionType, LedgerDatabase, LoanRecord } from '../types/ledger';
import { createSampleDatabase } from '../data/sampleData';
import { getSlotCount, normalizeSlots } from '../utils/calculations';

const DB_NAME = 'kadan-vasool-db';
const DB_VERSION = 1;
const STORE_NAME = 'ledgerState';
const DB_KEY = 'primary';
const LS_FALLBACK_KEY = 'kadan-vasool-ledger-v1';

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

  const sample = createSampleDatabase();
  const isV1Upgrade = (candidate.version ?? 1) < 2 && migratedLoans.every((l) => l.collectionType === 'weekly');
  let finalLoans = migratedLoans;
  if (isV1Upgrade) {
    const monthlySampleLoans = sample.loans.filter((l) => l.collectionType === 'monthly');
    finalLoans = [...migratedLoans, ...monthlySampleLoans];
    for (const cycleId of Object.keys(normalizedEntries)) {
      const sampleCycleMap = sample.entriesByCycle[cycleId];
      if (sampleCycleMap) {
        for (const mLoan of monthlySampleLoans) {
          if (sampleCycleMap[mLoan.id]) {
            normalizedEntries[cycleId][mLoan.id] = sampleCycleMap[mLoan.id];
          }
        }
      }
    }
  }

  const cycles = candidate.cycles.length > 0 ? candidate.cycles : sample.cycles;
  const activeCycleId =
    candidate.activeCycleId && cycles.some((c) => c.id === candidate.activeCycleId)
      ? candidate.activeCycleId
      : cycles[cycles.length - 1].id;

  return {
    version: 2,
    loans: finalLoans,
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
  return createSampleDatabase();
}

export async function loadLedgerDatabase(): Promise<LedgerDatabase> {
  // 1. Try IndexedDB first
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

  // 2. Fallback to localStorage
  try {
    const lsRaw = localStorage.getItem(LS_FALLBACK_KEY);
    if (lsRaw) {
      const parsed = sanitizeDatabase(JSON.parse(lsRaw));
      if (parsed) return parsed;
    }
  } catch {
    // Ignore parse errors
  }

  // 3. Seed sample Tamil ledger data on first load
  const seeded = createSampleDatabase();
  await saveLedgerDatabase(seeded);
  return seeded;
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
