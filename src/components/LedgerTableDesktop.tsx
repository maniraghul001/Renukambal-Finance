import { ArrowDown, ArrowUp, ArrowUpDown, Edit2, MapPin, Phone, Plus, Trash2 } from 'lucide-react';
import { Fragment } from 'react';
import {
  CollectionCycle,
  CollectionType,
  CycleLedgerEntry,
  EntrySummary,
  LoanRecord,
  LoanStatusKey,
} from '../types/ledger';
import {
  calculateAggregateTotals,
  extractAreaTown,
  formatDisplayDate,
  formatINR,
  formatNumberIN,
  formatShortIndianDate,
  getSlotCount,
  SortDirection,
  SortKey,
} from '../utils/calculations';
import { StatusBadge } from './StatusBadge';

export interface LedgerRowData {
  loan: LoanRecord;
  entry: CycleLedgerEntry;
  summary: EntrySummary;
  status: LoanStatusKey;
}

interface LedgerTableDesktopProps {
  rows: LedgerRowData[];
  cycle: CollectionCycle;
  collectionType: CollectionType;
  selectedLoanId?: string | null;
  sortKey: SortKey;
  sortDirection: SortDirection;
  groupByArea: boolean;
  onToggleSort: (key: SortKey) => void;
  onSelectBorrower: (loanId: string) => void;
  onClickSlot: (loanId: string, slotNumber: number) => void;
  onEditLoan: (loan: LoanRecord) => void;
  onDeleteLoan: (loan: LoanRecord) => void;
}

interface SortHeaderProps {
  label: string;
  columnKey: SortKey;
  activeKey: SortKey;
  direction: SortDirection;
  onToggle: (key: SortKey) => void;
  alignRight?: boolean;
}

function SortHeaderButton({
  label,
  columnKey,
  activeKey,
  direction,
  onToggle,
  alignRight = false,
}: SortHeaderProps) {
  const isActive = activeKey === columnKey;
  return (
    <button
      type="button"
      onClick={() => onToggle(columnKey)}
      className={`inline-flex items-center gap-1 font-bold text-[#F3D59B] transition hover:text-white ${
        alignRight ? 'ml-auto justify-end text-right' : 'text-left'
      }`}
    >
      <span>{label}</span>
      {isActive ? (
        direction === 'asc' ? (
          <ArrowUp className="h-3 w-3 shrink-0 text-[#D4A359]" />
        ) : (
          <ArrowDown className="h-3 w-3 shrink-0 text-[#D4A359]" />
        )
      ) : (
        <ArrowUpDown className="h-3 w-3 shrink-0 opacity-45" />
      )}
    </button>
  );
}

export function LedgerTableDesktop({
  rows,
  cycle,
  collectionType,
  selectedLoanId,
  sortKey,
  sortDirection,
  groupByArea,
  onToggleSort,
  onSelectBorrower,
  onClickSlot,
  onEditLoan,
  onDeleteLoan,
}: LedgerTableDesktopProps) {
  const slotCount = getSlotCount(collectionType);
  const totals = calculateAggregateTotals(rows, slotCount);

  const groupedSections: Array<{ area: string; items: LedgerRowData[] }> = (() => {
    if (!groupByArea) {
      return [{ area: '', items: rows }];
    }
    const map = new Map<string, LedgerRowData[]>();
    for (const r of rows) {
      const town = extractAreaTown(r.loan.areaStreet);
      const bucket = map.get(town) ?? [];
      bucket.push(r);
      map.set(town, bucket);
    }
    return Array.from(map.entries()).map(([area, items]) => ({ area, items }));
  })();

  const renderRow = (rowData: LedgerRowData, rowIdx: number) => {
    const { loan, entry, summary, status } = rowData;
    const isSelected = selectedLoanId === loan.id;
    const rowBg = isSelected
      ? 'bg-[#5A181D]'
      : rowIdx % 2 === 0
      ? 'bg-[#3D1216]'
      : 'bg-[#361013]';

    return (
      <tr
        key={loan.id}
        className={`${rowBg} group transition-colors hover:bg-[#4E191D]`}
      >
        {/* Loan Number + Quick Actions */}
        <td
          className={`sticky left-0 z-10 border-r border-[#D4A359]/20 ${rowBg} px-2.5 py-2.5 align-top group-hover:bg-[#4E191D]`}
        >
          <button
            type="button"
            onClick={() => onSelectBorrower(loan.id)}
            title="வாடிக்கையாளர் முழு விவரம் காண"
            className="inline-block rounded-md border border-[#D4A359]/50 bg-[#2B0C0E] px-1.5 py-0.5 font-extrabold text-[#F3D59B] transition hover:border-[#F3D59B] hover:bg-[#421518] tabular-nums"
          >
            {loan.loanNumber}
          </button>
          <div className="no-print mt-1.5 flex items-center gap-1 opacity-80 transition-opacity group-hover:opacity-100">
            <button
              type="button"
              onClick={() => onEditLoan(loan)}
              title="திருத்து"
              className="rounded border border-[#D4A359]/25 bg-[#2B0C0E] p-1 text-[#D8C3B0] hover:border-[#D4A359] hover:text-[#F3D59B]"
            >
              <Edit2 className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => onDeleteLoan(loan)}
              title="நீக்கு"
              className="rounded border border-[#D4A359]/25 bg-[#2B0C0E] p-1 text-[#D8C3B0] hover:border-[#EF4444] hover:text-[#FCA5A5]"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </td>

        {/* Borrower Name & Area-Street */}
        <td
          className={`sticky left-[86px] z-10 border-r border-[#D4A359]/20 ${rowBg} px-2.5 py-2.5 align-top group-hover:bg-[#4E191D]`}
        >
          <button
            type="button"
            onClick={() => onSelectBorrower(loan.id)}
            className="text-left font-bold text-[#FAF3E8] leading-snug hover:text-[#F3D59B] hover:underline"
          >
            {loan.borrowerName}
          </button>
          <div className="mt-0.5 text-[11px] font-medium text-[#CBB299] leading-snug">
            {loan.areaStreet}
          </div>
          <div className="mt-1">
            <StatusBadge status={status} compact />
          </div>
        </td>

        {/* Phone & Occupation */}
        <td className="border-r border-[#D4A359]/20 px-2.5 py-2.5 align-top">
          <div className="flex items-center gap-1 font-semibold text-[#FAF3E8] tabular-nums">
            <Phone className="h-3 w-3 shrink-0 text-[#D4A359]" />
            <span>{loan.phone || '—'}</span>
          </div>
          <div className="mt-1 text-[11px] text-[#CBB299]">
            {loan.occupation}
          </div>
        </td>

        {/* Start & End Dates */}
        <td className="border-r border-[#D4A359]/20 px-2.5 py-2.5 align-top tabular-nums">
          <div className="text-[11px] text-[#CBB299]">
            <span className="font-semibold text-[#D4A359]/80">பெ: </span>
            {formatDisplayDate(loan.startDate)}
          </div>
          <div className="mt-0.5 text-[11px] font-semibold text-[#FAF3E8]">
            <span className="font-semibold text-[#D4A359]/80">மு: </span>
            {formatDisplayDate(loan.endDate)}
          </div>
        </td>

        {/* Principal Amount */}
        <td className="border-r border-[#D4A359]/20 px-2.5 py-2.5 text-right align-top font-semibold text-[#FAF3E8] tabular-nums">
          {formatINR(loan.principalAmount)}
        </td>

        {/* ந.புள்ளி / நடப்பு பாக்கி */}
        <td className="border-r-2 border-[#D4A359]/45 px-2.5 py-2.5 text-right align-top font-bold text-[#F3D59B] tabular-nums">
          {formatINR(loan.initialBalance)}
        </td>

        {/* 5 or 15 Collection Slots */}
        {entry.slots.slice(0, slotCount).map((slot) => {
          const hasAmount = slot.amount !== null && slot.amount > 0;
          const isMissed = slot.status === 'missed';
          const isPartial = slot.status === 'partial';

          let cellStyle =
            'text-[#CBB299] hover:border-[#D4A359]/60 hover:bg-[#D4A359]/15 hover:text-[#F3D59B]';
          if (isMissed) {
            cellStyle =
              'border border-[#EF4444]/40 bg-[#EF4444]/15 text-[#FCA5A5] hover:bg-[#EF4444]/25';
          } else if (isPartial && hasAmount) {
            cellStyle =
              'border border-dashed border-[#D4A359]/60 bg-[#D4A359]/10 text-[#F3D59B] hover:bg-[#D4A359]/20';
          } else if (hasAmount) {
            cellStyle =
              'border border-[#22C55E]/35 bg-[#22C55E]/12 text-[#86EFAC] hover:border-[#22C55E]/60 hover:bg-[#22C55E]/20';
          }

          return (
            <td
              key={slot.slotNumber}
              className="border-r border-[#D4A359]/20 p-0.5 align-middle"
            >
              <button
                type="button"
                onClick={() => onClickSlot(loan.id, slot.slotNumber)}
                title={
                  slot.note
                    ? `கட்டம் ${slot.slotNumber}: ${slot.note}`
                    : `கட்டம் ${slot.slotNumber} — பதிவு செய்யத் தட்டவும்`
                }
                className={`group/cell relative flex h-12 w-full flex-col items-center justify-center rounded-md px-1 text-center transition tabular-nums ${cellStyle}`}
              >
                {hasAmount ? (
                  <>
                    <span className="text-[11px] font-bold leading-none">
                      {formatNumberIN(slot.amount ?? 0)}
                    </span>
                    {slot.date && (
                      <span className="mt-0.5 text-[9px] font-medium text-[#D8C3B0]">
                        {formatShortIndianDate(slot.date)}
                      </span>
                    )}
                  </>
                ) : isMissed ? (
                  <span className="text-[10px] font-bold">தவறி</span>
                ) : (
                  <Plus className="no-print h-3.5 w-3.5 opacity-0 transition group-hover/cell:opacity-80" />
                )}
                {slot.note && (
                  <span
                    className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-[#F3D59B]"
                    aria-hidden="true"
                  />
                )}
              </button>
            </td>
          );
        })}

        {/* முன்பாக்கி */}
        <td className="border-l-2 border-[#D4A359]/45 border-r border-[#D4A359]/20 bg-[#2B0C0E]/40 px-2.5 py-2.5 text-right align-top font-bold text-[#FAF3E8] tabular-nums">
          {formatINR(summary.openingBalance)}
        </td>

        {/* வரவு */}
        <td className="border-r border-[#D4A359]/20 bg-[#22C55E]/5 px-2.5 py-2.5 text-right align-top font-bold text-[#4ADE80] tabular-nums">
          {formatINR(summary.totalCollected)}
          <div className="mt-0.5 text-[10px] font-medium text-[#CBB299]">
            {summary.paidSlotCount}/{slotCount} தவணை
          </div>
        </td>

        {/* பாக்கி */}
        <td
          className={`sticky right-0 z-10 border-l border-[#D4A359]/25 ${rowBg} px-2.5 py-2.5 text-right align-top tabular-nums group-hover:bg-[#4E191D]`}
        >
          {summary.isOverpaid ? (
            <div>
              <div className="font-extrabold text-[#4ADE80]">₹0</div>
              <div className="mt-0.5 rounded border border-[#22C55E]/40 bg-[#22C55E]/15 px-1 py-0.5 text-[10px] font-bold text-[#4ADE80]">
                +{formatINR(summary.overpaidAmount)} அதிகம்
              </div>
            </div>
          ) : summary.remainingBalance === 0 ? (
            <div>
              <div className="font-extrabold text-[#4ADE80]">₹0</div>
              <div className="mt-0.5 text-[10px] font-bold text-[#4ADE80]">
                முடிந்தது
              </div>
            </div>
          ) : (
            <div className="font-extrabold text-[#F3D59B]">
              {formatINR(summary.remainingBalance)}
            </div>
          )}
        </td>
      </tr>
    );
  };

  return (
    <div className="print-ledger-wrapper royal-card overflow-hidden rounded-2xl">
      {/* Traditional Two-Side Register Top Banner */}
      <div className="register-header-bg flex flex-wrap items-center justify-between gap-2 border-b border-[#D4A359]/30 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2 font-bold text-[#F3D59B]">
          <span className="inline-block h-2.5 w-2.5 rounded-xs bg-[#D4A359]" />
          <span>
            {collectionType === 'monthly'
              ? 'இடது பக்கம்: மாதாந்திர கடன் & வாடிக்கையாளர் பதிவேடு'
              : 'இடது பக்கம்: கடன் & வாடிக்கையாளர் பதிவேடு'}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 font-bold text-[#FAF3E8]">
          {collectionType === 'weekly' && (
            <span className="rounded-lg border border-[#D4A359]/30 bg-[#2B0C0E]/80 px-2.5 py-0.5">
              கிழமை: <span className="text-[#F3D59B]">{cycle.kizhamai}</span>
            </span>
          )}
          <span className="rounded-lg border border-[#D4A359]/30 bg-[#2B0C0E]/80 px-2.5 py-0.5">
            மாதம்: <span className="text-[#F3D59B]">{cycle.maatham}</span>
          </span>
          <span className="rounded-lg border border-[#D4A359]/30 bg-[#2B0C0E]/80 px-2.5 py-0.5 tabular-nums">
            வருடம்: <span className="text-[#F3D59B]">{cycle.varudam}</span>
          </span>
          {collectionType === 'monthly' && (
            <span className="rounded-lg border border-[#D4A359]/45 bg-[#D4A359]/15 px-2.5 py-0.5 text-[#F3D59B]">
              வசூல் முறை: மாதாந்திரம்
            </span>
          )}
          <span className="hidden text-[#CBB299] lg:inline">
            • பெயரைத் தட்டி விவரம் &amp; கட்டத்தைத் தட்டி வரவு பதியவும்
          </span>
        </div>
      </div>

      <div className="ledger-scroll max-h-[72vh] overflow-auto">
        <table
          className={`print-ledger-table w-full ${
            collectionType === 'monthly' ? 'min-w-[1160px]' : 'min-w-[1620px]'
          } border-collapse text-left text-xs`}
        >
          <thead className="sticky top-0 z-25">
            <tr className="border-b-2 border-[#D4A359]/40 bg-[#2E0E11] text-[11px] font-bold text-[#F3D59B]">
              {/* Left Sticky Register Columns */}
              <th className="sticky left-0 z-30 w-[86px] min-w-[86px] border-r border-[#D4A359]/25 bg-[#2E0E11] px-2.5 py-2.5">
                <SortHeaderButton
                  label="கடன் எண்"
                  columnKey="loanNumber"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onToggle={onToggleSort}
                />
              </th>
              <th className="sticky left-[86px] z-30 w-[210px] min-w-[210px] border-r border-[#D4A359]/25 bg-[#2E0E11] px-2.5 py-2.5">
                <SortHeaderButton
                  label="கடன் பெற்றவர் / ஊர் - தெரு"
                  columnKey="borrowerName"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onToggle={onToggleSort}
                />
              </th>
              <th className="w-[155px] min-w-[155px] border-r border-[#D4A359]/25 bg-[#2E0E11] px-2.5 py-2.5">
                செல் நம்பர் / தொழில் - வேலை
              </th>
              <th className="w-[122px] min-w-[122px] border-r border-[#D4A359]/25 bg-[#2E0E11] px-2.5 py-2.5">
                <SortHeaderButton
                  label="பெற்ற / முடிவு தேதி"
                  columnKey="endDate"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onToggle={onToggleSort}
                />
              </th>
              <th className="w-[100px] min-w-[100px] border-r border-[#D4A359]/25 bg-[#2E0E11] px-2.5 py-2.5 text-right">
                <SortHeaderButton
                  label="கடன் தொகை"
                  columnKey="principalAmount"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onToggle={onToggleSort}
                  alignRight
                />
              </th>
              <th className="w-[100px] min-w-[100px] border-r-2 border-[#D4A359]/45 bg-[#2E0E11] px-2.5 py-2.5 text-right">
                <SortHeaderButton
                  label="ந.புள்ளி / நடப்பு பாக்கி"
                  columnKey="initialBalance"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onToggle={onToggleSort}
                  alignRight
                />
              </th>

              {/* 5 or 15 Installment Slots */}
              {Array.from({ length: slotCount }, (_, idx) => (
                <th
                  key={idx + 1}
                  className="w-[62px] min-w-[62px] border-r border-[#D4A359]/25 bg-[#361013] px-1 py-2.5 text-center font-extrabold text-[#F3D59B] tabular-nums"
                >
                  {idx + 1}
                </th>
              ))}

              {/* Right Summary Columns */}
              <th className="w-[98px] min-w-[98px] border-l-2 border-[#D4A359]/45 border-r border-[#D4A359]/25 bg-[#2E0E11] px-2.5 py-2.5 text-right">
                <SortHeaderButton
                  label="முன்பாக்கி"
                  columnKey="openingBalance"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onToggle={onToggleSort}
                  alignRight
                />
              </th>
              <th className="w-[96px] min-w-[96px] border-r border-[#D4A359]/25 bg-[#2E0E11] px-2.5 py-2.5 text-right text-[#4ADE80]">
                <SortHeaderButton
                  label="வரவு"
                  columnKey="totalCollected"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onToggle={onToggleSort}
                  alignRight
                />
              </th>
              <th className="sticky right-0 z-30 w-[124px] min-w-[124px] border-l border-[#D4A359]/25 bg-[#2E0E11] px-2.5 py-2.5 text-right">
                <SortHeaderButton
                  label="பாக்கி / நிலை"
                  columnKey="remainingBalance"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onToggle={onToggleSort}
                  alignRight
                />
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#D4A359]/15">
            {groupedSections.map((section) => {
              const sectionTotals = groupByArea
                ? calculateAggregateTotals(section.items, slotCount)
                : null;
              return (
                <Fragment key={section.area || 'all'}>
                  {groupByArea && sectionTotals && (
                    <tr className="bg-[#4B181C] text-xs font-bold text-[#F3D59B]">
                      <td
                        colSpan={2}
                        className="sticky left-0 z-10 border-r border-[#D4A359]/30 bg-[#4B181C] px-2.5 py-2"
                      >
                        <div className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-[#D4A359]" />
                          <span>{section.area}</span>
                          <span className="rounded-full border border-[#D4A359]/45 bg-[#2B0C0E] px-2 py-0.5 text-[10px] text-[#FAF3E8] tabular-nums">
                            {section.items.length} கணக்குகள்
                          </span>
                        </div>
                      </td>
                      <td colSpan={slotCount + 4} className="px-3 py-2 text-[11px] text-[#D8C3B0]">
                        ஊர் கூட்டுத்தொகை
                      </td>
                      <td className="border-l-2 border-[#D4A359]/45 border-r border-[#D4A359]/20 px-2.5 py-2 text-right text-[#FAF3E8] tabular-nums">
                        {formatINR(sectionTotals.totalOpening)}
                      </td>
                      <td className="border-r border-[#D4A359]/20 px-2.5 py-2 text-right text-[#4ADE80] tabular-nums">
                        {formatINR(sectionTotals.totalCollected)}
                      </td>
                      <td className="sticky right-0 z-10 border-l border-[#D4A359]/30 bg-[#4B181C] px-2.5 py-2 text-right text-[#F3D59B] tabular-nums">
                        {formatINR(sectionTotals.totalRemaining)}
                      </td>
                    </tr>
                  )}
                  {section.items.map((item, idx) => renderRow(item, idx))}
                </Fragment>
              );
            })}
          </tbody>

          {/* Ledger Totals Footer */}
          <tfoot>
            <tr className="border-t-2 border-[#D4A359]/45 bg-[#2B0C0E] font-bold text-[#FAF3E8] tabular-nums">
              <td className="sticky left-0 z-20 border-r border-[#D4A359]/25 bg-[#2B0C0E] px-2.5 py-2.5 text-[#F3D59B]">
                மொத்தம்
              </td>
              <td className="sticky left-[86px] z-20 border-r border-[#D4A359]/25 bg-[#2B0C0E] px-2.5 py-2.5 text-[#D8C3B0]">
                {rows.length} கணக்குகள்
              </td>
              <td className="border-r border-[#D4A359]/25 px-2.5 py-2.5" colSpan={2} />
              <td className="border-r border-[#D4A359]/25 px-2.5 py-2.5 text-right">
                {formatINR(totals.totalPrincipal)}
              </td>
              <td className="border-r-2 border-[#D4A359]/45 px-2.5 py-2.5 text-right text-[#F3D59B]">
                {formatINR(totals.totalInitialBalance)}
              </td>

              {totals.slotTotals.map((slotTotal, idx) => (
                <td
                  key={idx}
                  className="border-r border-[#D4A359]/20 px-1 py-2.5 text-center text-[11px] font-bold text-[#D8C3B0]"
                >
                  {slotTotal > 0 ? formatNumberIN(slotTotal) : '—'}
                </td>
              ))}

              <td className="border-l-2 border-[#D4A359]/45 border-r border-[#D4A359]/25 px-2.5 py-2.5 text-right">
                {formatINR(totals.totalOpening)}
              </td>
              <td className="border-r border-[#D4A359]/25 px-2.5 py-2.5 text-right text-[#4ADE80]">
                {formatINR(totals.totalCollected)}
              </td>
              <td className="sticky right-0 z-20 border-l border-[#D4A359]/25 bg-[#2B0C0E] px-2.5 py-2.5 text-right text-[#F3D59B]">
                <div>{formatINR(totals.totalRemaining)}</div>
                {totals.totalOverpaid > 0 && (
                  <div className="mt-0.5 text-[10px] font-bold text-[#4ADE80]">
                    +{formatINR(totals.totalOverpaid)} அதிகம்
                  </div>
                )}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
