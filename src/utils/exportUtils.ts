import { CollectionCycle, CycleLedgerEntry, LedgerDatabase, LoanRecord } from '../types/ledger';
import {
  BRAND_NAME_TAMIL,
  BRAND_SUBTITLE_TAMIL,
  calculateEntrySummary,
  createDefaultEntry,
  deriveLoanStatus,
  formatDisplayDate,
  STATUS_META,
} from './calculations';
import { sanitizeDatabase } from '../storage/ledgerStorage';

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateCycleCSV(
  loans: LoanRecord[],
  entriesMap: Record<string, CycleLedgerEntry>,
  cycle: CollectionCycle
): string {
  const todayIso = new Date().toISOString().slice(0, 10);
  const metadataRows = [
    [BRAND_NAME_TAMIL, BRAND_SUBTITLE_TAMIL].map(escapeCsvCell).join(','),
    [
      `சுழற்சி: ${cycle.kizhamai} — ${cycle.maatham} ${cycle.varudam}`,
      `ஏற்றுமதி தேதி: ${formatDisplayDate(todayIso)}`,
    ]
      .map(escapeCsvCell)
      .join(','),
    '',
  ];

  const headers = [
    'கடன் எண்',
    'ஊர் - தெரு',
    'கடன் பெற்றவர் பெயர்',
    'செல் நம்பர்',
    'தொழில் - வேலை',
    'கடன் பெற்ற தேதி',
    'கடன் முடிவு தேதி',
    'கடன் தொகை',
    'ந.புள்ளி / நடப்பு பாக்கி',
    'சுழற்சி',
    ...Array.from({ length: 15 }, (_, i) => `கட்டம் ${i + 1}`),
    'முன்பாக்கி',
    'வரவு',
    'பாக்கி',
    'அதிக வரவு',
    'நிலை',
  ];

  const cycleLabel = `${cycle.kizhamai} - ${cycle.maatham} ${cycle.varudam}`;

  const rows = loans.map((loan) => {
    const entry = entriesMap[loan.id] ?? createDefaultEntry(loan);
    const summary = calculateEntrySummary(entry);
    const status = deriveLoanStatus(loan, summary);
    const slotCells = entry.slots.map((s) => (s.amount !== null ? s.amount : ''));

    return [
      loan.loanNumber,
      loan.areaStreet,
      loan.borrowerName,
      loan.phone,
      loan.occupation,
      formatDisplayDate(loan.startDate),
      formatDisplayDate(loan.endDate),
      loan.principalAmount,
      loan.initialBalance,
      cycleLabel,
      ...slotCells,
      summary.openingBalance,
      summary.totalCollected,
      summary.remainingBalance,
      summary.overpaidAmount,
      STATUS_META[status].label,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  // UTF-8 BOM ensures Excel renders Tamil script cleanly
  return (
    '\uFEFF' +
    [...metadataRows, headers.map(escapeCsvCell).join(','), ...rows].join('\r\n')
  );
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export interface BrandedBackupPayload extends LedgerDatabase {
  organization: string;
  exportedAt: string;
}

export function buildJsonBackupPayload(db: LedgerDatabase): BrandedBackupPayload {
  return {
    organization: BRAND_NAME_TAMIL,
    exportedAt: new Date().toISOString(),
    ...db,
  };
}

export function exportDatabaseToJSON(db: LedgerDatabase): void {
  const dateStr = new Date().toISOString().slice(0, 10);
  const filename = `renukambal_finance_backup_${dateStr}.json`;
  const payload = buildJsonBackupPayload(db);
  downloadTextFile(filename, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
}

export function parseImportedDatabase(jsonText: string): LedgerDatabase | null {
  try {
    const parsed = JSON.parse(jsonText);
    return sanitizeDatabase(parsed);
  } catch {
    return null;
  }
}
