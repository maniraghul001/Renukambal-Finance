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
      className={`inline-flex items-center gap-1 font-bold text-[#1F1718] transition hover:text-[#5B1424] ${
        alignRight ? 'ml-auto justify-end text-right' : 'text-left'
      }`}
    >
      <span>{label}</span>
      {isActive ? (
        direction === 'asc' ? (
          <ArrowUp className="h-3 w-3 shrink-0 text-[#5B1424]" />
        ) : (
          <ArrowDown className="h-3 w-3 shrink-0 text-[#5B1424]" />
        )
      ) : (
        <ArrowUpDown className="h-3 w-3 shrink-0 opacity-35" />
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
      ? 'bg-[#FDF4F6]'
      : rowIdx % 2 === 0
      ? 'bg-[#FFFFFF]'
      : 'bg-[#FCFBF8]';

    return (
      <tr
        key={loan.id}
        className={`${rowBg} group transition-colors hover:bg-[#FDF4F6]/65`}
      >
        {/* Loan Number + Quick Actions */}
        <td
          className={`sticky left-0 z-10 border-r border-[#E8DFD5] ${rowBg} px-2.5 py-2.5 align-top group-hover:bg-[#FDF4F6]`}
        >
          <button
            type="button"
            onClick={() => onSelectBorrower(loan.id)}
            title="வாடிக்கையாளர் முழு விவரம் காண"
            className="inline-block rounded border border-[#E5C77D] bg-[#FFF9EB] px-1.5 py-0.5 font-extrabold text-[#5B1424] transition hover:border-[#C9972C] hover:bg-[#FCEFC7] tabular-nums"
          >
            {loan.loanNumber}
          </button>
          <div className="no-print mt-1.5 flex items-center gap-1 opacity-75 transition-opacity group-hover:opacity-100">
            <button
              type="button"
              onClick={() => onEditLoan(loan)}
              title="திருத்து"
              className="rounded border border-[#E8DFD5] bg-white p-1 text-[#655859] hover:border-[#C9972C] hover:text-[#5B1424]"
            >
              <Edit2 className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => onDeleteLoan(loan)}
              title="நீக்கு"
              className="rounded border border-[#E8DFD5] bg-white p-1 text-[#655859] hover:border-[#5B1424] hover:text-[#5B1424]"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </td>

        {/* Borrower Name & Area-Street */}
        <td
          className={`sticky left-[86px] z-10 border-r border-[#E8DFD5] ${rowBg} px-2.5 py-2.5 align-top group-hover:bg-[#FDF4F6]`}
        >
          <button
            type="button"
            onClick={() => onSelectBorrower(loan.id)}
            className="text-left font-bold text-[#1F1718] leading-snug hover:text-[#5B1424] hover:underline"
          >
            {loan.borrowerName}
          </button>
          <div className="mt-0.5 text-[11px] font-medium text-[#655859] leading-snug">
            {loan.areaStreet}
          </div>
          <div className="mt-1">
            <StatusBadge status={status} compact />
          </div>
        </td>

        {/* Phone & Occupation */}
        <td className="border-r border-[#E8DFD5] px-2.5 py-2.5 align-top">
          <div className="flex items-center gap-1 font-semibold text-[#1F1718] tabular-nums">
            <Phone className="h-3 w-3 shrink-0 text-[#C9972C]" />
            <span>{loan.phone || '—'}</span>
          </div>
          <div className="mt-1 text-[11px] text-[#655859]">
            {loan.occupation}
          </div>
        </td>

        {/* Start & End Dates */}
        <td className="border-r border-[#E8DFD5] px-2.5 py-2.5 align-top tabular-nums">
          <div className="text-[11px] text-[#655859]">
            <span className="font-semibold text-[#655859]/80">பெ: </span>
            {formatDisplayDate(loan.startDate)}
          </div>
          <div className="mt-0.5 text-[11px] font-semibold text-[#1F1718]">
            <span className="font-semibold text-[#655859]/80">மு: </span>
            {formatDisplayDate(loan.endDate)}
          </div>
        </td>

        {/* Principal Amount */}
        <td className="border-r border-[#E8DFD5] px-2.5 py-2.5 text-right align-top font-semibold text-[#1F1718] tabular-nums">
          {formatINR(loan.principalAmount)}
        </td>

        {/* ந.புள்ளி / நடப்பு பாக்கி */}
        <td className="border-r-2 border-[#E5C77D] px-2.5 py-2.5 text-right align-top font-bold text-[#5B1424] tabular-nums">
          {formatINR(loan.initialBalance)}
        </td>

        {/* 12 or 15 Collection Slots */}
        {entry.slots.slice(0, slotCount).map((slot) => {
          const hasAmount = slot.amount !== null && slot.amount > 0;
          const isMissed = slot.status === 'missed';
          const isPartial = slot.status === 'partial';

          let cellStyle =
            'text-[#655859] hover:border-[#C9972C] hover:bg-[#FFF9EB] hover:text-[#5B1424]';
          if (isMissed) {
            cellStyle = 'border border-[#DFAAB6] bg-[#FDF4F6] text-[#5B1424] hover:bg-[#FAE6EA]';
          } else if (isPartial && hasAmount) {
            cellStyle = 'border border-dashed border-[#C9972C] bg-[#FAF7F2] text-[#7D580C] hover:bg-[#FFF9EB]';
          } else if (hasAmount) {
            cellStyle = 'border border-[#E5C77D] bg-[#FFF9EB] text-[#1F1718] hover:border-[#C9972C] hover:bg-[#FCEFC7]';
          }

          return (
            <td
              key={slot.slotNumber}
              className="border-r border-[#E8DFD5] p-0.5 align-middle"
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
                      <span className="mt-0.5 text-[9px] font-medium text-[#7D580C]">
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
                    className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-[#5B1424]"
                    aria-hidden="true"
                  />
                )}
              </button>
            </td>
          );
        })}

        {/* முன்பாக்கி */}
        <td className="border-l-2 border-[#E5C77D] border-r border-[#E8DFD5] bg-[#FAF7F2]/80 px-2.5 py-2.5 text-right align-top font-bold text-[#1F1718] tabular-nums">
          {formatINR(summary.openingBalance)}
        </td>

        {/* வரவு */}
        <td className="border-r border-[#E8DFD5] bg-[#FFF9EB]/70 px-2.5 py-2.5 text-right align-top font-bold text-[#7D580C] tabular-nums">
          {formatINR(summary.totalCollected)}
          <div className="mt-0.5 text-[10px] font-medium text-[#655859]">
            {summary.paidSlotCount}/{slotCount} தவணை
          </div>
        </td>

        {/* பாக்கி */}
        <td
          className={`sticky right-0 z-10 border-l border-[#E8DFD5] ${rowBg} px-2.5 py-2.5 text-right align-top tabular-nums group-hover:bg-[#FDF4F6]`}
        >
          {summary.isOverpaid ? (
            <div>
              <div className="font-extrabold text-[#5B1424]">₹0</div>
              <div className="mt-0.5 rounded border border-[#E5C77D] bg-[#FFF9EB] px-1 py-0.5 text-[10px] font-bold text-[#5B1424]">
                +{formatINR(summary.overpaidAmount)} அதிகம்
              </div>
            </div>
          ) : summary.remainingBalance === 0 ? (
            <div>
              <div className="font-extrabold text-[#7D580C]">₹0</div>
              <div className="mt-0.5 text-[10px] font-bold text-[#7D580C]">
                முடிந்தது
              </div>
            </div>
          ) : (
            <div className="font-extrabold text-[#5B1424]">
              {formatINR(summary.remainingBalance)}
            </div>
          )}
        </td>
      </tr>
    );
  };

  return (
    <div className="print-ledger-wrapper overflow-hidden rounded-xl border border-[#E8DFD5] bg-[#FFFFFF] shadow-sm">
      {/* Two-part Traditional Register Top Banner */}
      <div className="register-header-bg flex flex-wrap items-center justify-between gap-2 border-b border-[#E8DFD5] px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2 font-bold text-[#5B1424]">
          <span className="inline-block h-2.5 w-2.5 rounded-xs bg-[#5B1424]" />
          <span>
            {collectionType === 'monthly'
              ? 'இடது பக்கம்: மாதாந்திர கடன் & வாடிக்கையாளர் பதிவேடு'
              : 'இடது பக்கம்: கடன் & வாடிக்கையாளர் பதிவேடு'}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3 font-bold text-[#1F1718]">
          {collectionType === 'weekly' && (
            <span className="rounded-md border border-[#E8DFD5] bg-white/95 px-2.5 py-0.5">
              கிழமை: <span className="text-[#5B1424]">{cycle.kizhamai}</span>
            </span>
          )}
          <span className="rounded-md border border-[#E8DFD5] bg-white/95 px-2.5 py-0.5">
            மாதம்: <span className="text-[#5B1424]">{cycle.maatham}</span>
          </span>
          <span className="rounded-md border border-[#E8DFD5] bg-white/95 px-2.5 py-0.5 tabular-nums">
            வருடம்: <span className="text-[#5B1424]">{cycle.varudam}</span>
          </span>
          {collectionType === 'monthly' && (
            <span className="rounded-md border border-[#E5C77D] bg-[#FFF9EB] px-2.5 py-0.5 text-[#5B1424]">
              வசூல் முறை: மாதாந்திரம்
            </span>
          )}
          <span className="hidden text-[#655859] lg:inline">
            • பெயரைத் தட்டி விவரம் &amp; கட்டத்தைத் தட்டி வரவு பதியவும்
          </span>
        </div>
      </div>

      <div className="ledger-scroll max-h-[72vh] overflow-auto">
        <table
          className={`print-ledger-table w-full ${
            collectionType === 'monthly' ? 'min-w-[1440px]' : 'min-w-[1620px]'
          } border-collapse text-left text-xs`}
        >
          <thead className="sticky top-0 z-25">
            <tr className="border-b-2 border-[#D8CBBF] bg-[#F7F1E7] text-[11px] font-bold text-[#1F1718] shadow-2xs">
              {/* Left Sticky Register Columns */}
              <th className="sticky left-0 z-30 w-[86px] min-w-[86px] border-r border-[#E8DFD5] bg-[#F7F1E7] px-2.5 py-2.5">
                <SortHeaderButton
                  label="கடன் எண்"
                  columnKey="loanNumber"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onToggle={onToggleSort}
                />
              </th>
              <th className="sticky left-[86px] z-30 w-[210px] min-w-[210px] border-r border-[#E8DFD5] bg-[#F7F1E7] px-2.5 py-2.5">
                <SortHeaderButton
                  label="கடன் பெற்றவர் / ஊர் - தெரு"
                  columnKey="borrowerName"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onToggle={onToggleSort}
                />
              </th>
              <th className="w-[155px] min-w-[155px] border-r border-[#E8DFD5] bg-[#F7F1E7] px-2.5 py-2.5">
                செல் நம்பர் / தொழில் - வேலை
              </th>
              <th className="w-[122px] min-w-[122px] border-r border-[#E8DFD5] bg-[#F7F1E7] px-2.5 py-2.5">
                <SortHeaderButton
                  label="பெற்ற / முடிவு தேதி"
                  columnKey="endDate"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onToggle={onToggleSort}
                />
              </th>
              <th className="w-[100px] min-w-[100px] border-r border-[#E8DFD5] bg-[#F7F1E7] px-2.5 py-2.5 text-right">
                <SortHeaderButton
                  label="கடன் தொகை"
                  columnKey="principalAmount"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onToggle={onToggleSort}
                  alignRight
                />
              </th>
              <th className="w-[100px] min-w-[100px] border-r-2 border-[#E5C77D] bg-[#F7F1E7] px-2.5 py-2.5 text-right">
                <SortHeaderButton
                  label="ந.புள்ளி / நடப்பு பாக்கி"
                  columnKey="initialBalance"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onToggle={onToggleSort}
                  alignRight
                />
              </th>

              {/* 12 or 15 Installment Slots */}
              {Array.from({ length: slotCount }, (_, idx) => (
                <th
                  key={idx + 1}
                  className="w-[62px] min-w-[62px] border-r border-[#E8DFD5] bg-[#FAF7F2] px-1 py-2.5 text-center font-extrabold text-[#5B1424] tabular-nums"
                >
                  {idx + 1}
                </th>
              ))}

              {/* Right Summary Columns */}
              <th className="w-[98px] min-w-[98px] border-l-2 border-[#E5C77D] border-r border-[#E8DFD5] bg-[#F7F1E7] px-2.5 py-2.5 text-right">
                <SortHeaderButton
                  label="முன்பாக்கி"
                  columnKey="openingBalance"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onToggle={onToggleSort}
                  alignRight
                />
              </th>
              <th className="w-[96px] min-w-[96px] border-r border-[#E8DFD5] bg-[#FFF9EB] px-2.5 py-2.5 text-right text-[#7D580C]">
                <SortHeaderButton
                  label="வரவு"
                  columnKey="totalCollected"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onToggle={onToggleSort}
                  alignRight
                />
              </th>
              <th className="sticky right-0 z-30 w-[124px] min-w-[124px] border-l border-[#E8DFD5] bg-[#F7F1E7] px-2.5 py-2.5 text-right">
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

          <tbody className="divide-y divide-[#E8DFD5]">
            {groupedSections.map((section) => {
              const sectionTotals = groupByArea
                ? calculateAggregateTotals(section.items)
                : null;
              return (
                <Fragment key={section.area || 'all'}>
                  {groupByArea && sectionTotals && (
                    <tr className="bg-[#FFF9EB] text-xs font-bold text-[#5B1424]">
                      <td
                        colSpan={2}
                        className="sticky left-0 z-10 border-r border-[#E5C77D] bg-[#FFF9EB] px-2.5 py-2"
                      >
                        <div className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-[#C9972C]" />
                          <span>{section.area}</span>
                          <span className="rounded-full border border-[#E5C77D] bg-white px-2 py-0.5 text-[10px] text-[#1F1718] tabular-nums">
                            {section.items.length} கணக்குகள்
                          </span>
                        </div>
                      </td>
                      <td colSpan={slotCount + 4} className="px-3 py-2 text-[11px] text-[#655859]">
                        ஊர் கூட்டுத்தொகை
                      </td>
                      <td className="border-l-2 border-[#E5C77D] border-r border-[#E8DFD5] px-2.5 py-2 text-right text-[#1F1718] tabular-nums">
                        {formatINR(sectionTotals.totalOpening)}
                      </td>
                      <td className="border-r border-[#E8DFD5] px-2.5 py-2 text-right text-[#7D580C] tabular-nums">
                        {formatINR(sectionTotals.totalCollected)}
                      </td>
                      <td className="sticky right-0 z-10 border-l border-[#E5C77D] bg-[#FFF9EB] px-2.5 py-2 text-right text-[#5B1424] tabular-nums">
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
            <tr className="border-t-2 border-[#D8CBBF] bg-[#F4ECE0] font-bold text-[#1F1718] tabular-nums">
              <td className="sticky left-0 z-20 border-r border-[#E8DFD5] bg-[#F4ECE0] px-2.5 py-2.5 text-[#5B1424]">
                மொத்தம்
              </td>
              <td className="sticky left-[86px] z-20 border-r border-[#E8DFD5] bg-[#F4ECE0] px-2.5 py-2.5 text-[#655859]">
                {rows.length} கணக்குகள்
              </td>
              <td className="border-r border-[#E8DFD5] px-2.5 py-2.5" colSpan={2} />
              <td className="border-r border-[#E8DFD5] px-2.5 py-2.5 text-right">
                {formatINR(totals.totalPrincipal)}
              </td>
              <td className="border-r-2 border-[#E5C77D] px-2.5 py-2.5 text-right text-[#5B1424]">
                {formatINR(totals.totalInitialBalance)}
              </td>

              {totals.slotTotals.map((slotTotal, idx) => (
                <td
                  key={idx}
                  className="border-r border-[#E8DFD5] px-1 py-2.5 text-center text-[11px] font-bold text-[#1F1718]"
                >
                  {slotTotal > 0 ? formatNumberIN(slotTotal) : '—'}
                </td>
              ))}

              <td className="border-l-2 border-[#E5C77D] border-r border-[#E8DFD5] px-2.5 py-2.5 text-right">
                {formatINR(totals.totalOpening)}
              </td>
              <td className="border-r border-[#E8DFD5] px-2.5 py-2.5 text-right text-[#7D580C]">
                {formatINR(totals.totalCollected)}
              </td>
              <td className="sticky right-0 z-20 border-l border-[#E8DFD5] bg-[#F4ECE0] px-2.5 py-2.5 text-right text-[#5B1424]">
                <div>{formatINR(totals.totalRemaining)}</div>
                {totals.totalOverpaid > 0 && (
                  <div className="mt-0.5 text-[10px] font-bold text-[#7D580C]">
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
