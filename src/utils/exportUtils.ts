import {
  CollectionCycle,
  CollectionType,
  CycleLedgerEntry,
  LedgerDatabase,
  LoanRecord,
} from '../types/ledger';
import {
  BRAND_NAME_TAMIL,
  BRAND_SUBTITLE_TAMIL,
  calculateEntrySummary,
  createDefaultEntry,
  deriveLoanStatus,
  formatDisplayDate,
  getCollectionTypeLabel,
  getSlotCount,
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
  cycle: CollectionCycle,
  collectionType: CollectionType = 'weekly'
): string {
  const slotCount = getSlotCount(collectionType);
  const typeLabel = getCollectionTypeLabel(collectionType);
  const todayIso = new Date().toISOString().slice(0, 10);
  const cycleStamp =
    collectionType === 'monthly'
      ? `மாதம்: ${cycle.maatham} ${cycle.varudam} • ${typeLabel}`
      : `சுழற்சி: ${cycle.kizhamai} — ${cycle.maatham} ${cycle.varudam} • ${typeLabel}`;

  const metadataRows = [
    [BRAND_NAME_TAMIL, BRAND_SUBTITLE_TAMIL].map(escapeCsvCell).join(','),
    [cycleStamp, `ஏற்றுமதி தேதி: ${formatDisplayDate(todayIso)}`]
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
    ...Array.from({ length: slotCount }, (_, i) => `கட்டம் ${i + 1}`),
    'முன்பாக்கி',
    'வரவு',
    'பாக்கி',
    'அதிக வரவு',
    'நிலை',
  ];

  const cycleLabel =
    collectionType === 'monthly'
      ? `${cycle.maatham} ${cycle.varudam}`
      : `${cycle.kizhamai} - ${cycle.maatham} ${cycle.varudam}`;

  const rows = loans.map((loan) => {
    const entry = entriesMap[loan.id] ?? createDefaultEntry(loan);
    const summary = calculateEntrySummary(entry);
    const status = deriveLoanStatus(loan, summary);
    const slotCells = Array.from({ length: slotCount }, (_, idx) => {
      const s = entry.slots[idx];
      return s && s.amount !== null ? s.amount : '';
    });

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
  collectionType?: CollectionType;
  exportedAt: string;
}

export function buildJsonBackupPayload(
  db: LedgerDatabase,
  collectionType?: CollectionType
): BrandedBackupPayload {
  if (!collectionType) {
    return {
      organization: BRAND_NAME_TAMIL,
      exportedAt: new Date().toISOString(),
      ...db,
    };
  }

  const scopedLoans = db.loans.filter((l) => l.collectionType === collectionType);
  const scopedIds = new Set(scopedLoans.map((l) => l.id));
  const scopedEntriesByCycle: LedgerDatabase['entriesByCycle'] = {};
  for (const [cid, map] of Object.entries(db.entriesByCycle)) {
    scopedEntriesByCycle[cid] = {};
    for (const [lid, entry] of Object.entries(map)) {
      if (scopedIds.has(lid)) {
        scopedEntriesByCycle[cid][lid] = entry;
      }
    }
  }

  return {
    organization: BRAND_NAME_TAMIL,
    collectionType,
    exportedAt: new Date().toISOString(),
    ...db,
    loans: scopedLoans,
    entriesByCycle: scopedEntriesByCycle,
  };
}

export function exportDatabaseToJSON(
  db: LedgerDatabase,
  collectionType?: CollectionType
): void {
  const dateStr = new Date().toISOString().slice(0, 10);
  const suffix = collectionType ? `_${collectionType}` : '';
  const filename = `renukambal_finance${suffix}_backup_${dateStr}.json`;
  const payload = buildJsonBackupPayload(db, collectionType);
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
