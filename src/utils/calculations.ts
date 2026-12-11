import {
  CollectionCycle,
  CollectionSlot,
  CollectionType,
  CycleLedgerEntry,
  EntrySummary,
  LedgerDatabase,
  LoanRecord,
  LoanStatusKey,
} from '../types/ledger';

export const BRAND_NAME_TAMIL = 'ரேணுகாம்பாள் பைனான்ஸ்';
export const BRAND_SUBTITLE_TAMIL = 'பாரம்பரிய கடன் & வசூல் பதிவேடு';

export const SLOT_COUNT = 15;
export const MONTHLY_SLOT_COUNT = 5;
export const WEEKLY_DURATION_MONTHS = 3;
export const MONTHLY_DURATION_MONTHS = 5;

export function getSlotCount(collectionType: CollectionType = 'weekly'): number {
  return collectionType === 'monthly' ? MONTHLY_SLOT_COUNT : SLOT_COUNT;
}

export function getCollectionTypeLabel(collectionType: CollectionType): string {
  return collectionType === 'monthly' ? 'மாதாந்திர வசூல்' : 'வாராந்திர வசூல்';
}

export function getLoanDurationMonths(collectionType: CollectionType = 'weekly'): number {
  return collectionType === 'monthly' ? MONTHLY_DURATION_MONTHS : WEEKLY_DURATION_MONTHS;
}

export function getLoanDurationLabel(collectionType: CollectionType = 'weekly'): string {
  return collectionType === 'monthly'
    ? 'கால அளவு: 5 மாதங்கள்'
    : 'கால அளவு: 3 மாதங்கள் (15 வாரங்கள்)';
}

export function getExpectedInstallmentAmount(
  principalAmount: number,
  collectionType: CollectionType = 'weekly'
): number {
  const safePrincipal = Math.max(0, Number(principalAmount) || 0);
  const slotCount = getSlotCount(collectionType);
  return slotCount > 0 ? Math.round(safePrincipal / slotCount) : 0;
}

export function calculateLoanEndDate(
  startDateIso: string,
  collectionType: CollectionType = 'weekly'
): string {
  const monthsToAdd = getLoanDurationMonths(collectionType);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startDateIso);
  const base = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date();
  base.setMonth(base.getMonth() + monthsToAdd);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const d = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const TAMIL_DAYS = [
  'ஞாயிறு',
  'திங்கள்',
  'செவ்வாய்',
  'புதன்',
  'வியாழன்',
  'வெள்ளி',
  'சனி',
] as const;

export const TAMIL_MONTHS = [
  'ஜனவரி',
  'பிப்ரவரி',
  'மார்ச்',
  'ஏப்ரல்',
  'மே',
  'ஜூன்',
  'ஜூலை',
  'ஆகஸ்ட்',
  'செப்டம்பர்',
  'அக்டோபர்',
  'நவம்பர்',
  'டிசம்பர்',
] as const;

export const STATUS_META: Record<
  LoanStatusKey,
  {
    label: string;
    bgClass: string;
    textClass: string;
    borderClass: string;
    dotClass: string;
  }
> = {
  active: {
    label: 'நடப்பில்',
    bgClass: 'bg-[#D4A359]/15',
    textClass: 'text-[#F3D59B]',
    borderClass: 'border-[#D4A359]/40',
    dotClass: 'bg-[#D4A359]',
  },
  due_soon: {
    label: 'விரைவில் முடிவு',
    bgClass: 'bg-[#F59E0B]/15',
    textClass: 'text-[#FDE68A]',
    borderClass: 'border-[#F59E0B]/40',
    dotClass: 'bg-[#F59E0B]',
  },
  overdue: {
    label: 'தவணை கடந்தது',
    bgClass: 'bg-[#EF4444]/15',
    textClass: 'text-[#FCA5A5]',
    borderClass: 'border-[#EF4444]/40',
    dotClass: 'bg-[#EF4444]',
  },
  settled: {
    label: 'முடிந்தது',
    bgClass: 'bg-[#22C55E]/15',
    textClass: 'text-[#4ADE80]',
    borderClass: 'border-[#22C55E]/40',
    dotClass: 'bg-[#22C55E]',
  },
  overpaid: {
    label: 'அதிக வரவு',
    bgClass: 'bg-[#22C55E]/15',
    textClass: 'text-[#86EFAC]',
    borderClass: 'border-[#22C55E]/40',
    dotClass: 'bg-[#22C55E]',
  },
};

export function createEmptySlots(slotCount: number = SLOT_COUNT): CollectionSlot[] {
  return Array.from({ length: slotCount }, (_, idx) => ({
    slotNumber: idx + 1,
    amount: null,
    status: 'pending',
  }));
}

export function normalizeSlots(
  slots?: CollectionSlot[],
  slotCount: number = SLOT_COUNT
): CollectionSlot[] {
  const byNumber = new Map<number, CollectionSlot>();
  if (slots) {
    for (const slot of slots) {
      if (slot.slotNumber >= 1 && slot.slotNumber <= slotCount) {
        byNumber.set(slot.slotNumber, {
          slotNumber: slot.slotNumber,
          amount:
            typeof slot.amount === 'number' && Number.isFinite(slot.amount) && slot.amount >= 0
              ? Math.round(slot.amount * 100) / 100
              : null,
          date: slot.date,
          note: slot.note,
          status: slot.status ?? (slot.amount && slot.amount > 0 ? 'paid' : 'pending'),
        });
      }
    }
  }
  return Array.from({ length: slotCount }, (_, idx) => {
    const slotNumber = idx + 1;
    return (
      byNumber.get(slotNumber) ?? {
        slotNumber,
        amount: null,
        status: 'pending',
      }
    );
  });
}

export function createDefaultEntry(loan: LoanRecord): CycleLedgerEntry {
  return {
    loanId: loan.id,
    openingBalance: Math.max(0, loan.initialBalance),
    slots: createEmptySlots(getSlotCount(loan.collectionType)),
  };
}

export function calculateEntrySummary(entry: Pick<CycleLedgerEntry, 'openingBalance' | 'slots'>): EntrySummary {
  const openingBalance = Math.max(0, Number(entry.openingBalance) || 0);
  let totalCollected = 0;
  let paidSlotCount = 0;

  for (const slot of entry.slots) {
    const amt = typeof slot.amount === 'number' && Number.isFinite(slot.amount) ? Math.max(0, slot.amount) : 0;
    totalCollected += amt;
    if (amt > 0) {
      paidSlotCount += 1;
    }
  }

  const rawBalance = openingBalance - totalCollected;
  const remainingBalance = Math.max(0, rawBalance);
  const overpaidAmount = rawBalance < 0 ? Math.abs(rawBalance) : 0;
  const isOverpaid = rawBalance < 0;
  const isSettled = rawBalance <= 0;

  return {
    openingBalance,
    totalCollected,
    rawBalance,
    remainingBalance,
    overpaidAmount,
    isSettled,
    isOverpaid,
    paidSlotCount,
  };
}

function parseLocalDate(isoDate: string): Date | null {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function deriveLoanStatus(
  loan: LoanRecord,
  summary: EntrySummary,
  referenceDate: Date = new Date()
): LoanStatusKey {
  if (summary.isOverpaid) return 'overpaid';
  if (summary.remainingBalance === 0) return 'settled';

  const end = parseLocalDate(loan.endDate);
  if (!end) return 'active';

  const today = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const diffMs = end.getTime() - today.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return 'overdue';
  if (diffDays <= 14) return 'due_soon';
  return 'active';
}

export function carryForwardCycle(
  db: LedgerDatabase,
  sourceCycleId: string,
  nextCycleMeta: { kizhamai: string; maatham: string; varudam: number },
  options: { includeSettled?: boolean } = {}
): { nextDb: LedgerDatabase; newCycle: CollectionCycle } {
  const includeSettled = options.includeSettled ?? false;
  const sourceEntries = db.entriesByCycle[sourceCycleId] ?? {};
  const maxOrder = db.cycles.reduce((max, c) => Math.max(max, c.orderIndex), 0);

  const newCycle: CollectionCycle = {
    id: `cycle-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    kizhamai: nextCycleMeta.kizhamai,
    maatham: nextCycleMeta.maatham,
    varudam: nextCycleMeta.varudam,
    orderIndex: maxOrder + 1,
    createdAt: new Date().toISOString(),
  };

  const nextEntries: Record<string, CycleLedgerEntry> = {};

  for (const loan of db.loans) {
    const existing = sourceEntries[loan.id] ?? createDefaultEntry(loan);
    const summary = calculateEntrySummary(existing);
    if (!includeSettled && summary.remainingBalance === 0) {
      continue;
    }
    nextEntries[loan.id] = {
      loanId: loan.id,
      openingBalance: summary.remainingBalance,
      slots: createEmptySlots(getSlotCount(loan.collectionType)),
    };
  }

  const nextDb: LedgerDatabase = {
    ...db,
    cycles: [...db.cycles, newCycle],
    entriesByCycle: {
      ...db.entriesByCycle,
      [newCycle.id]: nextEntries,
    },
    activeCycleId: newCycle.id,
    updatedAt: new Date().toISOString(),
  };

  return { nextDb, newCycle };
}

export interface AggregateTotals {
  totalPrincipal: number;
  totalInitialBalance: number;
  totalOpening: number;
  totalCollected: number;
  totalRemaining: number;
  totalOverpaid: number;
  slotTotals: number[];
  counts: {
    total: number;
    active: number;
    dueSoon: number;
    overdue: number;
    settled: number;
  };
}

export function calculateAggregateTotals(
  rows: Array<{
    loan: LoanRecord;
    entry: CycleLedgerEntry;
    summary: EntrySummary;
    status: LoanStatusKey;
  }>,
  slotCount: number = SLOT_COUNT
): AggregateTotals {
  const slotTotals = Array.from({ length: slotCount }, () => 0);
  let totalPrincipal = 0;
  let totalInitialBalance = 0;
  let totalOpening = 0;
  let totalCollected = 0;
  let totalRemaining = 0;
  let totalOverpaid = 0;
  const counts = {
    total: rows.length,
    active: 0,
    dueSoon: 0,
    overdue: 0,
    settled: 0,
  };

  for (const r of rows) {
    totalPrincipal += Math.max(0, Number(r.loan.principalAmount) || 0);
    totalInitialBalance += Math.max(0, Number(r.loan.initialBalance) || 0);
    totalOpening += r.summary.openingBalance;
    totalCollected += r.summary.totalCollected;
    totalRemaining += r.summary.remainingBalance;
    totalOverpaid += r.summary.overpaidAmount;

    for (let i = 0; i < slotCount; i++) {
      const amt = r.entry.slots[i]?.amount;
      if (typeof amt === 'number' && Number.isFinite(amt) && amt > 0) {
        slotTotals[i] += amt;
      }
    }

    if (r.status === 'active') counts.active += 1;
    else if (r.status === 'due_soon') counts.dueSoon += 1;
    else if (r.status === 'overdue') counts.overdue += 1;
    else if (r.status === 'settled' || r.status === 'overpaid') counts.settled += 1;
  }

  return {
    totalPrincipal,
    totalInitialBalance,
    totalOpening,
    totalCollected,
    totalRemaining,
    totalOverpaid,
    slotTotals,
    counts,
  };
}

/**
 * Propagates a loan's remaining பாக்கி from an edited cycle forward into
 * subsequent cycles' முன்பாக்கி so historical edits never leave downstream cycles stale.
 */
export function syncSubsequentCycles(
  db: LedgerDatabase,
  sourceCycleId: string,
  loanId?: string
): LedgerDatabase {
  const sortedCycles = [...db.cycles].sort((a, b) => a.orderIndex - b.orderIndex);
  const startIdx = sortedCycles.findIndex((c) => c.id === sourceCycleId);
  if (startIdx === -1 || startIdx >= sortedCycles.length - 1) {
    return db;
  }

  const nextEntriesByCycle: LedgerDatabase['entriesByCycle'] = {
    ...db.entriesByCycle,
  };
  const targetLoanIds = loanId ? [loanId] : db.loans.map((l) => l.id);

  for (let i = startIdx; i < sortedCycles.length - 1; i++) {
    const currCycle = sortedCycles[i];
    const nextCycle = sortedCycles[i + 1];
    const currMap = nextEntriesByCycle[currCycle.id] ?? {};
    const nextMap = { ...(nextEntriesByCycle[nextCycle.id] ?? {}) };
    let changed = false;

    for (const id of targetLoanIds) {
      const currEntry = currMap[id];
      const nextEntry = nextMap[id];
      if (!currEntry || !nextEntry) continue;

      const currSummary = calculateEntrySummary(currEntry);
      if (nextEntry.openingBalance !== currSummary.remainingBalance) {
        nextMap[id] = {
          ...nextEntry,
          openingBalance: currSummary.remainingBalance,
        };
        changed = true;
      }
    }

    if (changed) {
      nextEntriesByCycle[nextCycle.id] = nextMap;
    }
  }

  return {
    ...db,
    entriesByCycle: nextEntriesByCycle,
  };
}

export type SortKey =
  | 'default'
  | 'loanNumber'
  | 'borrowerName'
  | 'endDate'
  | 'principalAmount'
  | 'initialBalance'
  | 'openingBalance'
  | 'totalCollected'
  | 'remainingBalance';

export type SortDirection = 'asc' | 'desc';

export interface SortableLedgerRow {
  loan: LoanRecord;
  entry: CycleLedgerEntry;
  summary: EntrySummary;
  status: LoanStatusKey;
}

export function sortLedgerRows<T extends SortableLedgerRow>(
  rows: T[],
  sortKey: SortKey,
  direction: SortDirection
): T[] {
  if (sortKey === 'default') return rows;
  const factor = direction === 'asc' ? 1 : -1;

  return [...rows].sort((a, b) => {
    let cmp = 0;
    switch (sortKey) {
      case 'loanNumber':
        cmp = a.loan.loanNumber.localeCompare(b.loan.loanNumber, 'en', {
          numeric: true,
        });
        break;
      case 'borrowerName':
        cmp = a.loan.borrowerName.localeCompare(b.loan.borrowerName, 'ta');
        break;
      case 'endDate':
        cmp = (a.loan.endDate || '').localeCompare(b.loan.endDate || '');
        break;
      case 'principalAmount':
        cmp = a.loan.principalAmount - b.loan.principalAmount;
        break;
      case 'initialBalance':
        cmp = a.loan.initialBalance - b.loan.initialBalance;
        break;
      case 'openingBalance':
        cmp = a.summary.openingBalance - b.summary.openingBalance;
        break;
      case 'totalCollected':
        cmp = a.summary.totalCollected - b.summary.totalCollected;
        break;
      case 'remainingBalance':
        cmp = a.summary.remainingBalance - b.summary.remainingBalance;
        break;
    }
    return cmp * factor;
  });
}

export function extractAreaTown(areaStreet: string): string {
  const trimmed = areaStreet.trim();
  if (!trimmed) return 'பிற பகுதிகள்';
  const parts = trimmed.split(/\s*[-–—]\s*/);
  return parts[0]?.trim() || trimmed;
}

export function buildReminderMessageText(
  loan: LoanRecord,
  summary: EntrySummary,
  cycleTitle: string
): string {
  const balanceText = summary.isOverpaid
    ? `₹0 (அதிக வரவு +${formatINR(summary.overpaidAmount)})`
    : formatINR(summary.remainingBalance);

  return (
    `வணக்கம் ${loan.borrowerName}, ` +
    `${BRAND_NAME_TAMIL} — உங்கள் கடன் எண் ${loan.loanNumber} (${cycleTitle}) கணக்கின் ` +
    `முன்பாக்கி ${formatINR(summary.openingBalance)}, வரவு ${formatINR(summary.totalCollected)}, ` +
    `நடப்பு பாக்கி ${balanceText}. நன்றி.`
  );
}

export function buildWhatsAppReminderUrl(
  loan: LoanRecord,
  summary: EntrySummary,
  cycleTitle: string
): string | null {
  const digits = loan.phone.replace(/\D/g, '');
  if (digits.length < 10) return null;
  const normalizedPhone = digits.length === 10 ? `91${digits}` : digits;

  const message = buildReminderMessageText(loan, summary, cycleTitle);
  return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`;
}

export function formatINR(amount: number): string {
  const rounded = Math.round(amount);
  return `₹${rounded.toLocaleString('en-IN')}`;
}

export function formatNumberIN(amount: number): string {
  const rounded = Math.round(amount);
  return rounded.toLocaleString('en-IN');
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function formatShortIndianDate(isoDate?: string): string {
  if (!isoDate) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}`;
}

export function calculateCollectionPercent(
  totalCollected: number,
  totalLoanAmount: number,
  fallbackOpening: number = 0
): number {
  const denom = totalLoanAmount > 0 ? totalLoanAmount : fallbackOpening;
  if (denom <= 0) return 0;
  return Math.min(100, Math.round((Math.max(0, totalCollected) / denom) * 100));
}

export function getCycleDisplayTitle(cycle: CollectionCycle): string {
  return `${cycle.kizhamai} • ${cycle.maatham} ${cycle.varudam}`;
}

export function suggestNextCycleMeta(currentCycle?: CollectionCycle): {
  kizhamai: string;
  maatham: string;
  varudam: number;
} {
  if (!currentCycle) {
    const now = new Date();
    return {
      kizhamai: TAMIL_DAYS[now.getDay()],
      maatham: TAMIL_MONTHS[now.getMonth()],
      varudam: now.getFullYear(),
    };
  }
  const idx = TAMIL_MONTHS.indexOf(currentCycle.maatham as (typeof TAMIL_MONTHS)[number]);
  if (idx === -1) {
    return {
      kizhamai: currentCycle.kizhamai,
      maatham: currentCycle.maatham,
      varudam: currentCycle.varudam,
    };
  }
  const nextMonthIdx = (idx + 1) % TAMIL_MONTHS.length;
  const nextYear = idx === TAMIL_MONTHS.length - 1 ? currentCycle.varudam + 1 : currentCycle.varudam;
  return {
    kizhamai: currentCycle.kizhamai,
    maatham: TAMIL_MONTHS[nextMonthIdx],
    varudam: nextYear,
  };
}
