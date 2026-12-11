import { describe, expect, it } from 'vitest';
import { AUTH_CONFIG } from '../config/authConfig';
import {
  isEmailAllowedByConfig,
  loginWithEmailPassword,
  normalizeEmailInput,
} from '../services/authService';
import { createEmptyDatabase, sanitizeDatabase } from '../storage/ledgerStorage';
import { LedgerDatabase, LoanRecord } from '../types/ledger';
import {
  BRAND_NAME_TAMIL,
  buildWhatsAppReminderUrl,
  calculateAggregateTotals,
  calculateCollectionPercent,
  calculateEntrySummary,
  calculateLoanEndDate,
  carryForwardCycle,
  createEmptySlots,
  deriveLoanStatus,
  extractAreaTown,
  formatShortIndianDate,
  getExpectedInstallmentAmount,
  getLoanDurationLabel,
  getSlotCount,
  MONTHLY_SLOT_COUNT,
  sortLedgerRows,
  syncSubsequentCycles,
} from './calculations';
import {
  buildJsonBackupPayload,
  generateCycleCSV,
  parseImportedDatabase,
} from './exportUtils';
import { matchesLoanQuery, transliterateTamilToLatin } from './tamilSearch';

function buildFixtureDatabase(): LedgerDatabase {
  const prevCycleId = 'cycle-2026-11';
  const currentCycleId = 'cycle-2026-12';

  const loans: LoanRecord[] = [
    {
      id: 'w-1',
      collectionType: 'weekly',
      loanNumber: 'W-01',
      areaStreet: 'மதுரை - தெற்கு மாசி வீதி',
      borrowerName: 'முருகன் செல்லப்பா',
      phone: '98421 45120',
      occupation: 'பழ வியாபாரம்',
      startDate: '2026-09-15',
      endDate: '2027-01-15',
      principalAmount: 30000,
      initialBalance: 30000,
      searchTags: 'murugan madurai south masi',
      createdAt: '2026-09-15T09:00:00.000Z',
    },
    {
      id: 'w-2',
      collectionType: 'weekly',
      loanNumber: 'W-02',
      areaStreet: 'திருச்சி - தில்லை நகர்',
      borrowerName: 'கார்த்திகேயன் சுந்தரம்',
      phone: '97890 11234',
      occupation: 'காய்கறி மண்டி',
      startDate: '2026-08-10',
      endDate: '2026-11-30',
      principalAmount: 50000,
      initialBalance: 50000,
      searchTags: 'karthikeyan trichy',
      createdAt: '2026-08-10T09:00:00.000Z',
    },
    {
      id: 'w-3',
      collectionType: 'weekly',
      loanNumber: 'W-03',
      areaStreet: 'சேலம் - அம்மாபேட்டை',
      borrowerName: 'மீனாட்சி சுப்பிரமணியன்',
      phone: '96005 33412',
      occupation: 'பூக்கடை',
      startDate: '2026-08-25',
      endDate: '2026-12-05',
      principalAmount: 15000,
      initialBalance: 15000,
      searchTags: 'meenakshi salem',
      createdAt: '2026-08-25T09:00:00.000Z',
    },
    {
      id: 'm-1',
      collectionType: 'monthly',
      loanNumber: 'M-01',
      areaStreet: 'மதுரை - அண்ணா நகர்',
      borrowerName: 'சுரேஷ் குமார்',
      phone: '98421 90123',
      occupation: 'ஜவுளிக்கடை',
      startDate: '2026-07-01',
      endDate: '2027-07-01',
      principalAmount: 100000,
      initialBalance: 100000,
      searchTags: 'suresh madurai anna nagar',
      createdAt: '2026-07-01T09:00:00.000Z',
    },
  ];

  const makeSlots = (count: number, paid: Array<[number, number, string]>) => {
    const slots = createEmptySlots(count);
    for (const [slotNumber, amount, date] of paid) {
      const idx = slots.findIndex((s) => s.slotNumber === slotNumber);
      if (idx >= 0) {
        slots[idx] = { slotNumber, amount, status: 'paid', date };
      }
    }
    return slots;
  };

  return {
    version: 2,
    loans,
    cycles: [
      {
        id: prevCycleId,
        kizhamai: 'திங்கள்',
        maatham: 'நவம்பர்',
        varudam: 2026,
        orderIndex: 1,
        createdAt: '2026-11-01T08:00:00.000Z',
      },
      {
        id: currentCycleId,
        kizhamai: 'திங்கள்',
        maatham: 'டிசம்பர்',
        varudam: 2026,
        orderIndex: 2,
        createdAt: '2026-12-01T08:00:00.000Z',
      },
    ],
    entriesByCycle: {
      [prevCycleId]: {
        'w-1': {
          loanId: 'w-1',
          openingBalance: 30000,
          slots: makeSlots(15, [
            [1, 5000, '2026-11-02'],
            [2, 5000, '2026-11-09'],
          ]),
        },
        'w-2': {
          loanId: 'w-2',
          openingBalance: 50000,
          slots: makeSlots(15, [[1, 10000, '2026-11-03']]),
        },
        'w-3': {
          loanId: 'w-3',
          openingBalance: 15000,
          slots: makeSlots(15, [[1, 12000, '2026-11-04']]),
        },
        'm-1': {
          loanId: 'm-1',
          openingBalance: 100000,
          slots: makeSlots(5, [[1, 20000, '2026-11-05']]),
        },
      },
      [currentCycleId]: {
        'w-1': {
          loanId: 'w-1',
          openingBalance: 20000,
          slots: makeSlots(15, [
            [1, 2000, '2026-12-01'],
            [2, 2000, '2026-12-03'],
            [3, 1500, '2026-12-05'],
            [4, 2500, '2026-12-07'],
          ]),
        },
        'w-2': {
          loanId: 'w-2',
          openingBalance: 40000,
          slots: makeSlots(15, [[1, 4000, '2026-12-02']]),
        },
        'w-3': {
          loanId: 'w-3',
          openingBalance: 3000,
          slots: makeSlots(15, [
            [1, 1500, '2026-12-01'],
            [2, 1500, '2026-12-06'],
          ]),
        },
        'm-1': {
          loanId: 'm-1',
          openingBalance: 80000,
          slots: makeSlots(5, [[1, 10000, '2026-12-04']]),
        },
      },
    },
    activeCycleId: currentCycleId,
    updatedAt: '2026-12-08T10:00:00.000Z',
  };
}

describe('Clean Empty Database & Zero-Fallback State', () => {
  it('initializes empty database with 0 loans and ₹0 totals', () => {
    const empty = createEmptyDatabase(new Date(2026, 11, 10));
    expect(empty.loans).toHaveLength(0);
    expect(empty.cycles).toHaveLength(1);
    expect(empty.cycles[0].maatham).toBe('டிசம்பர்');
    expect(empty.cycles[0].varudam).toBe(2026);
    expect(empty.entriesByCycle[empty.activeCycleId]).toEqual({});

    const totals = calculateAggregateTotals([], 15);
    expect(totals.totalPrincipal).toBe(0);
    expect(totals.totalOpening).toBe(0);
    expect(totals.totalCollected).toBe(0);
    expect(totals.totalRemaining).toBe(0);

    // Sanitizing an empty payload never injects fallback sample rows
    const sanitized = sanitizeDatabase(empty);
    expect(sanitized?.loans).toHaveLength(0);
  });
});

describe('15-Slot & 12-Slot Tamil Ledger Calculations', () => {
  it('computes முன்பாக்கி, வரவு, and பாக்கி accurately across 15 slots', () => {
    const slots = createEmptySlots();
    slots[0] = { slotNumber: 1, amount: 2500, status: 'paid' };
    slots[4] = { slotNumber: 5, amount: 1500, status: 'partial' };
    slots[14] = { slotNumber: 15, amount: 1000, status: 'paid' };

    const summary = calculateEntrySummary({
      openingBalance: 12000,
      slots,
    });

    expect(summary.openingBalance).toBe(12000);
    expect(summary.totalCollected).toBe(5000);
    expect(summary.remainingBalance).toBe(7000);
    expect(summary.isSettled).toBe(false);
    expect(summary.isOverpaid).toBe(false);
    expect(summary.paidSlotCount).toBe(3);
  });

  it('clamps பாக்கி to 0 and flags அதிக வரவு when overpaid', () => {
    const slots = createEmptySlots();
    slots[0] = { slotNumber: 1, amount: 6000, status: 'paid' };
    slots[1] = { slotNumber: 2, amount: 5500, status: 'paid' };

    const summary = calculateEntrySummary({
      openingBalance: 10000,
      slots,
    });

    expect(summary.totalCollected).toBe(11500);
    expect(summary.remainingBalance).toBe(0);
    expect(summary.overpaidAmount).toBe(1500);
    expect(summary.isOverpaid).toBe(true);
    expect(summary.isSettled).toBe(true);
  });

  it('derives Active, Due Soon, Overdue, Settled, and Overpaid statuses accurately', () => {
    const db = buildFixtureDatabase();
    const refDate = new Date(2026, 11, 8); // 2026-12-08
    const baseLoan = db.loans[0];

    expect(
      deriveLoanStatus(
        { ...baseLoan, endDate: '2027-01-15' },
        calculateEntrySummary({ openingBalance: 10000, slots: createEmptySlots() }),
        refDate
      )
    ).toBe('active');

    expect(
      deriveLoanStatus(
        { ...baseLoan, endDate: '2026-12-18' },
        calculateEntrySummary({ openingBalance: 10000, slots: createEmptySlots() }),
        refDate
      )
    ).toBe('due_soon');

    expect(
      deriveLoanStatus(
        { ...baseLoan, endDate: '2026-11-30' },
        calculateEntrySummary({ openingBalance: 10000, slots: createEmptySlots() }),
        refDate
      )
    ).toBe('overdue');

    expect(
      deriveLoanStatus(
        { ...baseLoan, endDate: '2026-11-30' },
        calculateEntrySummary({ openingBalance: 0, slots: createEmptySlots() }),
        refDate
      )
    ).toBe('settled');

    const overSlots = createEmptySlots();
    overSlots[0] = { slotNumber: 1, amount: 5000, status: 'paid' };
    expect(
      deriveLoanStatus(
        baseLoan,
        calculateEntrySummary({ openingBalance: 3000, slots: overSlots }),
        refDate
      )
    ).toBe('overpaid');
  });

  it('carries forward பாக்கி into next cycle முன்பாக்கி and resets slots', () => {
    const db = buildFixtureDatabase();
    const { nextDb, newCycle } = carryForwardCycle(
      db,
      'cycle-2026-12',
      { kizhamai: 'செவ்வாய்', maatham: 'ஜனவரி', varudam: 2027 },
      { includeSettled: false }
    );

    expect(nextDb.activeCycleId).toBe(newCycle.id);
    const nextEntries = nextDb.entriesByCycle[newCycle.id];

    // w-1 had opening 20,000 and collected 8,000 => remaining 12,000
    expect(nextEntries['w-1'].openingBalance).toBe(12000);
    expect(nextEntries['w-1'].slots).toHaveLength(15);
    expect(nextEntries['w-1'].slots.every((s) => s.amount === null)).toBe(true);

    // m-1 had opening 80,000 and collected 10,000 => remaining 70,000 across 5 monthly slots
    expect(nextEntries['m-1'].openingBalance).toBe(70000);
    expect(nextEntries['m-1'].slots).toHaveLength(5);

    // w-3 had opening 3,000 and collected 3,000 => settled, excluded when includeSettled=false
    expect(nextEntries['w-3']).toBeUndefined();
  });

  it('cascades edited cycle collections into subsequent cycle முன்பாக்கி via syncSubsequentCycles', () => {
    const db = buildFixtureDatabase();
    const novMap = { ...db.entriesByCycle['cycle-2026-11'] };
    const novW1 = {
      ...novMap['w-1'],
      slots: novMap['w-1'].slots.map((s) =>
        s.slotNumber === 6 ? { ...s, amount: 2000, status: 'paid' as const } : s
      ),
    };
    novMap['w-1'] = novW1;

    const synced = syncSubsequentCycles(
      {
        ...db,
        entriesByCycle: { ...db.entriesByCycle, 'cycle-2026-11': novMap },
      },
      'cycle-2026-11',
      'w-1'
    );

    const decEntry = synced.entriesByCycle['cycle-2026-12']['w-1'];
    expect(decEntry.openingBalance).toBe(18000);
    const decSummary = calculateEntrySummary(decEntry);
    expect(decSummary.totalCollected).toBe(8000);
    expect(decSummary.remainingBalance).toBe(10000);
  });

  it('computes aggregate weekly and monthly totals consistently across cycles', () => {
    const db = buildFixtureDatabase();
    const refDate = new Date(2026, 11, 8);
    const decEntries = db.entriesByCycle['cycle-2026-12'];

    const weeklyRows = db.loans
      .filter((l) => l.collectionType === 'weekly')
      .map((loan) => {
        const entry = decEntries[loan.id];
        const summary = calculateEntrySummary(entry);
        return { loan, entry, summary, status: deriveLoanStatus(loan, summary, refDate) };
      });
    const weeklyTotals = calculateAggregateTotals(weeklyRows, 15);
    expect(weeklyTotals.slotTotals).toHaveLength(15);
    expect(weeklyTotals.totalPrincipal).toBe(95000);
    expect(weeklyTotals.totalOpening).toBe(63000);
    expect(weeklyTotals.totalCollected).toBe(15000);
    expect(weeklyTotals.totalRemaining).toBe(48000);
    expect(weeklyTotals.totalOverpaid).toBe(0);

    const monthlyRows = db.loans
      .filter((l) => l.collectionType === 'monthly')
      .map((loan) => {
        const entry = decEntries[loan.id];
        const summary = calculateEntrySummary(entry);
        return { loan, entry, summary, status: deriveLoanStatus(loan, summary, refDate) };
      });
    const monthlyTotals = calculateAggregateTotals(monthlyRows, 5);
    expect(monthlyTotals.slotTotals).toHaveLength(5);
    expect(monthlyTotals.totalPrincipal).toBe(100000);
    expect(monthlyTotals.totalOpening).toBe(80000);
    expect(monthlyTotals.totalCollected).toBe(10000);
    expect(monthlyTotals.totalRemaining).toBe(70000);
    expect(MONTHLY_SLOT_COUNT).toBe(5);
    expect(getSlotCount('monthly')).toBe(5);
    expect(getSlotCount('weekly')).toBe(15);
    expect(getExpectedInstallmentAmount(100000, 'monthly')).toBe(20000);
    expect(getExpectedInstallmentAmount(30000, 'weekly')).toBe(2000);
    expect(getLoanDurationLabel('weekly')).toBe('கால அளவு: 3 மாதங்கள் (15 வாரங்கள்)');
    expect(getLoanDurationLabel('monthly')).toBe('கால அளவு: 5 மாதங்கள்');
    expect(calculateLoanEndDate('2026-01-15', 'weekly')).toBe('2026-04-15');
    expect(calculateLoanEndDate('2026-01-15', 'monthly')).toBe('2026-06-15');
  });
});

describe('Tamil & Tanglish Search Matching', () => {
  const db = buildFixtureDatabase();
  const murugan = db.loans.find((l) => l.id === 'w-1')!;
  const karthik = db.loans.find((l) => l.id === 'w-2')!;
  const meenakshi = db.loans.find((l) => l.id === 'w-3')!;

  it('transliterates Tamil words into phonetic Latin', () => {
    expect(transliterateTamilToLatin('முருகன்')).toContain('muruk');
    expect(transliterateTamilToLatin('மதுரை')).toContain('mathur');
  });

  it('matches Tamil name, loan number, phone number, area, and Tanglish', () => {
    expect(matchesLoanQuery(murugan, 'முருகன்')).toBe(true);
    expect(matchesLoanQuery(murugan, 'தெற்கு மாசி')).toBe(true);
    expect(matchesLoanQuery(murugan, 'W-01')).toBe(true);
    expect(matchesLoanQuery(murugan, '9842145120')).toBe(true);
    expect(matchesLoanQuery(murugan, 'murugan')).toBe(true);
    expect(matchesLoanQuery(karthik, 'karthikeyan')).toBe(true);
    expect(matchesLoanQuery(meenakshi, 'salem')).toBe(true);
    expect(matchesLoanQuery(murugan, 'chennai')).toBe(false);
  });
});

describe('CSV & Branded Backup Export', () => {
  it('generates UTF-8 BOM CSV with Renukambal Finance metadata for weekly and monthly tabs', () => {
    const db = buildFixtureDatabase();
    const cycle = db.cycles.find((c) => c.id === db.activeCycleId)!;
    const weeklyLoans = db.loans.filter((l) => l.collectionType === 'weekly');
    const weeklyCsv = generateCycleCSV(weeklyLoans, db.entriesByCycle[cycle.id], cycle, 'weekly');

    expect(weeklyCsv.startsWith('\uFEFF')).toBe(true);
    const lines = weeklyCsv.replace(/^\uFEFF/, '').split('\r\n');
    expect(lines[0]).toContain(BRAND_NAME_TAMIL);
    expect(lines[1]).toContain('வாராந்திர வசூல்');
    expect(weeklyCsv).toContain('கட்டம் 15');
    expect(weeklyCsv).toContain('முருகன் செல்லப்பா');

    const monthlyLoans = db.loans.filter((l) => l.collectionType === 'monthly');
    const monthlyCsv = generateCycleCSV(monthlyLoans, db.entriesByCycle[cycle.id], cycle, 'monthly');
    expect(monthlyCsv).toContain('மாதாந்திர வசூல்');
    expect(monthlyCsv).toContain('கட்டம் 5');
    expect(monthlyCsv).not.toContain('கட்டம் 6');
    expect(monthlyCsv).toContain('M-01');
    expect(monthlyCsv).toContain('சுரேஷ் குமார்');
  });

  it('includes organization and collectionType in JSON backup and round-trips safely', () => {
    const db = buildFixtureDatabase();
    const monthlyPayload = buildJsonBackupPayload(db, 'monthly');
    expect(monthlyPayload.organization).toBe(BRAND_NAME_TAMIL);
    expect(monthlyPayload.collectionType).toBe('monthly');
    expect(monthlyPayload.loans).toHaveLength(1);
    expect(monthlyPayload.loans.every((l) => l.collectionType === 'monthly')).toBe(true);

    const fullPayload = buildJsonBackupPayload(db);
    const restored = parseImportedDatabase(JSON.stringify(fullPayload));

    expect(restored).not.toBeNull();
    expect(restored!.loans).toHaveLength(db.loans.length);
    expect(restored!.activeCycleId).toBe(db.activeCycleId);
    expect(restored!.entriesByCycle[db.activeCycleId]['w-1'].slots).toHaveLength(15);
    expect(restored!.entriesByCycle[db.activeCycleId]['m-1'].slots).toHaveLength(5);
    expect(parseImportedDatabase('{invalid-json')).toBeNull();
  });

  it('sorts ledger rows, extracts area town, and builds branded Tamil WhatsApp reminder links', () => {
    const db = buildFixtureDatabase();
    const decEntries = db.entriesByCycle['cycle-2026-12'];
    const refDate = new Date(2026, 11, 8);
    const rows = db.loans
      .filter((l) => l.collectionType === 'weekly')
      .map((loan) => {
        const entry = decEntries[loan.id];
        const summary = calculateEntrySummary(entry);
        return { loan, entry, summary, status: deriveLoanStatus(loan, summary, refDate) };
      });

    const sortedDesc = sortLedgerRows(rows, 'remainingBalance', 'desc');
    expect(sortedDesc[0].loan.loanNumber).toBe('W-02'); // 36,000 remaining
    expect(sortedDesc[sortedDesc.length - 1].loan.loanNumber).toBe('W-03'); // 0 remaining

    expect(extractAreaTown('மதுரை - தெற்கு மாசி வீதி')).toBe('மதுரை');

    const muruganRow = rows.find((r) => r.loan.loanNumber === 'W-01')!;
    const waUrl = buildWhatsAppReminderUrl(
      muruganRow.loan,
      muruganRow.summary,
      'திங்கள் • டிசம்பர் 2026'
    );
    expect(waUrl).toContain('https://wa.me/919842145120?text=');
    const decoded = decodeURIComponent(waUrl!);
    expect(decoded).toContain(BRAND_NAME_TAMIL);
    expect(decoded).toContain('W-01');
  });

  it('formats slot dates in Indian DD/MM format and computes collection % against total loan amount', () => {
    expect(formatShortIndianDate('2026-12-02')).toBe('02/12');
    expect(formatShortIndianDate('2026-01-09')).toBe('09/01');
    expect(formatShortIndianDate(undefined)).toBe('');

    expect(calculateCollectionPercent(56500, 260000, 184000)).toBe(22);
    expect(calculateCollectionPercent(0, 260000, 184000)).toBe(0);
    expect(calculateCollectionPercent(300000, 260000, 184000)).toBe(100);

    const db = buildFixtureDatabase();
    const baseLoan = db.loans[0];
    const partialSlots = createEmptySlots();
    partialSlots[0] = { slotNumber: 1, amount: 29999, status: 'paid' };
    const partialSummary = calculateEntrySummary({
      openingBalance: 30000,
      slots: partialSlots,
    });
    expect(partialSummary.remainingBalance).toBe(1);
    expect(partialSummary.isSettled).toBe(false);
    expect(deriveLoanStatus(baseLoan, partialSummary, new Date(2026, 11, 8))).not.toBe('settled');
  });
});

describe('Supabase Email & Password Auth Logic', () => {
  it('validates email format and enforces VITE_ADMIN_EMAIL allowlist when configured', () => {
    expect(normalizeEmailInput('  Admin@Renukambal.Com  ')).toBe('admin@renukambal.com');

    expect(isEmailAllowedByConfig('anyone@example.com', '')).toBe(true);
    expect(isEmailAllowedByConfig('bad-email', '')).toBe(false);

    expect(isEmailAllowedByConfig('owner@renukambal.com', 'owner@renukambal.com')).toBe(true);
    expect(
      isEmailAllowedByConfig(
        'manager@renukambal.com',
        'owner@renukambal.com, manager@renukambal.com'
      )
    ).toBe(true);
    expect(
      isEmailAllowedByConfig('stranger@gmail.com', 'owner@renukambal.com')
    ).toBe(false);
  });

  it('rejects invalid email and empty password with Tamil error messages', async () => {
    const badEmailRes = await loginWithEmailPassword('not-an-email', 'secret123');
    expect(badEmailRes.ok).toBe(false);
    expect(badEmailRes.error).toBe(AUTH_CONFIG.messages.invalidEmail);

    const emptyPassRes = await loginWithEmailPassword('owner@renukambal.com', '');
    expect(emptyPassRes.ok).toBe(false);
    expect(emptyPassRes.error).toBe(AUTH_CONFIG.messages.invalidCredentials);
  });
});
