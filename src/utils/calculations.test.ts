import { describe, expect, it } from 'vitest';
import { createSampleDatabase } from '../data/sampleData';
import {
  BRAND_NAME_TAMIL,
  buildWhatsAppReminderUrl,
  calculateAggregateTotals,
  calculateCollectionPercent,
  calculateEntrySummary,
  carryForwardCycle,
  createEmptySlots,
  deriveLoanStatus,
  extractAreaTown,
  formatShortIndianDate,
  getSlotCount,
  sortLedgerRows,
  syncSubsequentCycles,
} from './calculations';
import {
  buildJsonBackupPayload,
  generateCycleCSV,
  parseImportedDatabase,
} from './exportUtils';
import {
  isEmailAllowedByConfig,
  normalizeEmailInput,
  sanitizeOtpDigits,
  sendEmailOtp,
  verifyEmailOtp,
} from '../services/authService';
import { AUTH_CONFIG } from '../config/authConfig';
import { matchesLoanQuery, transliterateTamilToLatin } from './tamilSearch';

describe('15-Slot Tamil Ledger Calculations', () => {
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
    const db = createSampleDatabase();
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

  it('carries forward பாக்கி into next cycle முன்பாக்கி and resets 15 slots', () => {
    const db = createSampleDatabase();
    const { nextDb, newCycle } = carryForwardCycle(
      db,
      'cycle-2026-12',
      { kizhamai: 'செவ்வாய்', maatham: 'ஜனவரி', varudam: 2027 },
      { includeSettled: false }
    );

    expect(nextDb.activeCycleId).toBe(newCycle.id);
    const nextEntries = nextDb.entriesByCycle[newCycle.id];

    // loan-101 had opening 20,000 and collected 2000+2000+1500+2500 = 8,000 => remaining 12,000
    expect(nextEntries['loan-101'].openingBalance).toBe(12000);
    expect(nextEntries['loan-101'].slots).toHaveLength(15);
    expect(nextEntries['loan-101'].slots.every((s) => s.amount === null)).toBe(true);

    // loan-105 had opening 3,000 and collected 1500+1500 = 3,000 => settled, excluded when includeSettled=false
    expect(nextEntries['loan-105']).toBeUndefined();
  });

  it('cascades edited cycle collections into subsequent cycle முன்பாக்கி via syncSubsequentCycles', () => {
    const db = createSampleDatabase();
    // Add ₹2,000 to loan-101 slot 6 in Nov 2026 (was ₹20,000 remaining -> should become ₹18,000)
    const novMap = { ...db.entriesByCycle['cycle-2026-11'] };
    const novLoan101 = {
      ...novMap['loan-101'],
      slots: novMap['loan-101'].slots.map((s) =>
        s.slotNumber === 6 ? { ...s, amount: 2000, status: 'paid' as const } : s
      ),
    };
    novMap['loan-101'] = novLoan101;

    const synced = syncSubsequentCycles(
      {
        ...db,
        entriesByCycle: { ...db.entriesByCycle, 'cycle-2026-11': novMap },
      },
      'cycle-2026-11',
      'loan-101'
    );

    const decEntry = synced.entriesByCycle['cycle-2026-12']['loan-101'];
    expect(decEntry.openingBalance).toBe(18000);
    const decSummary = calculateEntrySummary(decEntry);
    expect(decSummary.totalCollected).toBe(8000);
    expect(decSummary.remainingBalance).toBe(10000);
  });

  it('keeps sample weekly and monthly database arithmetic and totals 100% consistent across cycles', () => {
    const db = createSampleDatabase();
    const refDate = new Date(2026, 11, 8);
    const novEntries = db.entriesByCycle['cycle-2026-11'];
    const decEntries = db.entriesByCycle['cycle-2026-12'];

    for (const loan of db.loans) {
      const novSummary = calculateEntrySummary(novEntries[loan.id]);
      const decEntry = decEntries[loan.id];
      expect(novSummary.openingBalance).toBe(loan.initialBalance);
      expect(decEntry.openingBalance).toBe(novSummary.remainingBalance);
      expect(decEntry.slots).toHaveLength(getSlotCount(loan.collectionType));
    }

    const weeklyLoans = db.loans.filter((l) => l.collectionType === 'weekly');
    const novWeeklyRows = weeklyLoans.map((loan) => {
      const entry = novEntries[loan.id];
      const summary = calculateEntrySummary(entry);
      return { loan, entry, summary, status: deriveLoanStatus(loan, summary, refDate) };
    });
    const novWeeklyTotals = calculateAggregateTotals(novWeeklyRows, 15);
    expect(novWeeklyTotals.totalPrincipal).toBe(260000);
    expect(novWeeklyTotals.totalOpening).toBe(260000);
    expect(novWeeklyTotals.totalCollected).toBe(76000);
    expect(novWeeklyTotals.totalRemaining).toBe(184000);

    const decWeeklyRows = weeklyLoans.map((loan) => {
      const entry = decEntries[loan.id];
      const summary = calculateEntrySummary(entry);
      return { loan, entry, summary, status: deriveLoanStatus(loan, summary, refDate) };
    });
    const decWeeklyTotals = calculateAggregateTotals(decWeeklyRows, 15);
    expect(decWeeklyTotals.totalOpening).toBe(184000);
    expect(decWeeklyTotals.totalCollected).toBe(56500);
    expect(decWeeklyTotals.totalRemaining).toBe(127500);
    expect(decWeeklyTotals.totalOverpaid).toBe(0);
    expect(decWeeklyTotals.counts).toEqual({
      total: 8,
      active: 4,
      dueSoon: 2,
      overdue: 1,
      settled: 1,
    });

    // Monthly ledger (ML-101..ML-104, 12 slots)
    const monthlyLoans = db.loans.filter((l) => l.collectionType === 'monthly');
    expect(monthlyLoans).toHaveLength(4);
    const decMonthlyRows = monthlyLoans.map((loan) => {
      const entry = decEntries[loan.id];
      const summary = calculateEntrySummary(entry);
      return { loan, entry, summary, status: deriveLoanStatus(loan, summary, refDate) };
    });
    const decMonthlyTotals = calculateAggregateTotals(decMonthlyRows, 12);
    expect(decMonthlyTotals.slotTotals).toHaveLength(12);
    expect(decMonthlyTotals.totalPrincipal).toBe(330000);
    expect(decMonthlyTotals.totalOpening).toBe(225000);
    expect(decMonthlyTotals.totalCollected).toBe(70000);
    expect(decMonthlyTotals.totalRemaining).toBe(155000);
    expect(decMonthlyTotals.counts).toEqual({
      total: 4,
      active: 1,
      dueSoon: 1,
      overdue: 1,
      settled: 1,
    });
  });
});

describe('Tamil & Tanglish Search Matching', () => {
  const db = createSampleDatabase();
  const murugan = db.loans.find((l) => l.id === 'loan-101')!;
  const karthik = db.loans.find((l) => l.id === 'loan-103')!;
  const meenakshi = db.loans.find((l) => l.id === 'loan-105')!;

  it('transliterates Tamil words into phonetic Latin', () => {
    expect(transliterateTamilToLatin('முருகன்')).toContain('muruk');
    expect(transliterateTamilToLatin('மதுரை')).toContain('mathur');
  });

  it('matches Tamil name, loan number, phone number, area, and Tanglish', () => {
    expect(matchesLoanQuery(murugan, 'முருகன்')).toBe(true);
    expect(matchesLoanQuery(murugan, 'தெற்கு மாசி')).toBe(true);
    expect(matchesLoanQuery(murugan, 'KL-101')).toBe(true);
    expect(matchesLoanQuery(murugan, '9842145120')).toBe(true);
    expect(matchesLoanQuery(murugan, 'murugan')).toBe(true);
    expect(matchesLoanQuery(karthik, 'karthikeyan')).toBe(true);
    expect(matchesLoanQuery(meenakshi, 'salem')).toBe(true);
    expect(matchesLoanQuery(murugan, 'chennai')).toBe(false);
  });
});

describe('CSV & Branded Backup Export', () => {
  it('generates UTF-8 BOM CSV with Renukambal Finance metadata for weekly and monthly tabs', () => {
    const db = createSampleDatabase();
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
    expect(monthlyCsv).toContain('கட்டம் 12');
    expect(monthlyCsv).not.toContain('கட்டம் 13');
    expect(monthlyCsv).toContain('ML-101');
    expect(monthlyCsv).toContain('சுரேஷ் குமார்');
  });

  it('includes organization and collectionType in JSON backup and round-trips safely', () => {
    const db = createSampleDatabase();
    const monthlyPayload = buildJsonBackupPayload(db, 'monthly');
    expect(monthlyPayload.organization).toBe(BRAND_NAME_TAMIL);
    expect(monthlyPayload.collectionType).toBe('monthly');
    expect(monthlyPayload.loans).toHaveLength(4);
    expect(monthlyPayload.loans.every((l) => l.collectionType === 'monthly')).toBe(true);

    const fullPayload = buildJsonBackupPayload(db);
    const restored = parseImportedDatabase(JSON.stringify(fullPayload));

    expect(restored).not.toBeNull();
    expect(restored!.loans).toHaveLength(db.loans.length);
    expect(restored!.activeCycleId).toBe(db.activeCycleId);
    expect(restored!.entriesByCycle[db.activeCycleId]['loan-101'].slots).toHaveLength(15);
    expect(restored!.entriesByCycle[db.activeCycleId]['mloan-101'].slots).toHaveLength(12);
    expect(parseImportedDatabase('{invalid-json')).toBeNull();
  });

  it('sorts ledger rows, extracts area town, and builds branded Tamil WhatsApp reminder links', () => {
    const db = createSampleDatabase();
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
    expect(sortedDesc[0].loan.loanNumber).toBe('KL-103'); // 36,000 remaining
    expect(sortedDesc[sortedDesc.length - 1].loan.loanNumber).toBe('KL-105'); // 0 remaining

    expect(extractAreaTown('மதுரை - தெற்கு மாசி வீதி')).toBe('மதுரை');

    const muruganRow = rows.find((r) => r.loan.loanNumber === 'KL-101')!;
    const waUrl = buildWhatsAppReminderUrl(
      muruganRow.loan,
      muruganRow.summary,
      'திங்கள் • டிசம்பர் 2026'
    );
    expect(waUrl).toContain('https://wa.me/919842145120?text=');
    const decoded = decodeURIComponent(waUrl!);
    expect(decoded).toContain(BRAND_NAME_TAMIL);
    expect(decoded).toContain('KL-101');
  });

  it('formats slot dates in Indian DD/MM format and computes collection % against total loan amount', () => {
    expect(formatShortIndianDate('2026-12-02')).toBe('02/12');
    expect(formatShortIndianDate('2026-01-09')).toBe('09/01');
    expect(formatShortIndianDate(undefined)).toBe('');

    // Total Collected ₹56,500 / Total Loan Amount ₹2,60,000 = 21.73% => 22%
    expect(calculateCollectionPercent(56500, 260000, 184000)).toBe(22);
    expect(calculateCollectionPercent(0, 260000, 184000)).toBe(0);
    expect(calculateCollectionPercent(300000, 260000, 184000)).toBe(100);

    // Ensure accounts with remainingBalance > 0 are NEVER marked settled ('Done')
    const db = createSampleDatabase();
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

describe('Supabase Email OTP Auth Logic', () => {
  it('validates email format and enforces VITE_ADMIN_EMAIL allowlist when configured', () => {
    expect(normalizeEmailInput('  Admin@Renukambal.Com  ')).toBe('admin@renukambal.com');
    expect(sanitizeOtpDigits('12a34-5678')).toBe('123456');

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

  it('rejects invalid email and incomplete 6-digit OTP codes with Tamil error messages', async () => {
    const badEmailRes = await sendEmailOtp('not-an-email');
    expect(badEmailRes.ok).toBe(false);
    expect(badEmailRes.error).toBe(AUTH_CONFIG.messages.invalidEmail);

    const shortOtpRes = await verifyEmailOtp('owner@renukambal.com', '123');
    expect(shortOtpRes.ok).toBe(false);
    expect(shortOtpRes.error).toBe(AUTH_CONFIG.messages.invalidOtpLength);
  });
});
