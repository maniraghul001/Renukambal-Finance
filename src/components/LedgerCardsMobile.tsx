import { Edit2, MapPin, MessageCircle, Phone, Plus, Trash2 } from 'lucide-react';
import { CollectionCycle, CollectionType, LoanRecord } from '../types/ledger';
import {
  buildWhatsAppReminderUrl,
  calculateAggregateTotals,
  extractAreaTown,
  formatDisplayDate,
  formatINR,
  formatNumberIN,
  getCycleDisplayTitle,
  getSlotCount,
} from '../utils/calculations';
import { LedgerRowData } from './LedgerTableDesktop';
import { StatusBadge } from './StatusBadge';

interface LedgerCardsMobileProps {
  rows: LedgerRowData[];
  cycle: CollectionCycle;
  collectionType: CollectionType;
  selectedLoanId?: string | null;
  groupByArea: boolean;
  onSelectBorrower: (loanId: string) => void;
  onClickSlot: (loanId: string, slotNumber: number) => void;
  onEditLoan: (loan: LoanRecord) => void;
  onDeleteLoan: (loan: LoanRecord) => void;
}

export function LedgerCardsMobile({
  rows,
  cycle,
  collectionType,
  selectedLoanId,
  groupByArea,
  onSelectBorrower,
  onClickSlot,
  onEditLoan,
  onDeleteLoan,
}: LedgerCardsMobileProps) {
  const slotCount = getSlotCount(collectionType);
  const cycleTitle =
    collectionType === 'monthly'
      ? `${cycle.maatham} ${cycle.varudam} (மாதாந்திரம்)`
      : getCycleDisplayTitle(cycle);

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

  return (
    <div className="space-y-4">
      {groupedSections.map((section) => {
        const sectionTotals = groupByArea
          ? calculateAggregateTotals(section.items)
          : null;

        return (
          <div key={section.area || 'all'} className="space-y-3.5">
            {groupByArea && sectionTotals && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5C77D] bg-[#FFF9EB] px-3.5 py-2.5 text-xs font-bold text-[#5B1424]">
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#C9972C]" />
                  <span>{section.area}</span>
                  <span className="rounded-full border border-[#E5C77D] bg-white px-2 py-0.5 text-[10px] text-[#1F1718] tabular-nums">
                    {section.items.length}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[11px] tabular-nums">
                  <span className="text-[#7D580C]">
                    வரவு: {formatINR(sectionTotals.totalCollected)}
                  </span>
                  <span>பாக்கி: {formatINR(sectionTotals.totalRemaining)}</span>
                </div>
              </div>
            )}

            {section.items.map(({ loan, entry, summary, status }) => {
              const whatsappUrl = buildWhatsAppReminderUrl(loan, summary, cycleTitle);
              const isSelected = selectedLoanId === loan.id;

              return (
                <article
                  key={loan.id}
                  className={`overflow-hidden rounded-xl border bg-[#FFFFFF] shadow-xs transition ${
                    isSelected
                      ? 'border-[#5B1424] ring-2 ring-[#5B1424]/20'
                      : 'border-[#E8DFD5]'
                  }`}
                >
                  {/* Card Header */}
                  <div className="border-b border-[#E8DFD5] bg-[#F7F1E7] px-3.5 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSelectBorrower(loan.id)}
                            className="rounded-md bg-[#C9972C] px-2 py-0.5 text-[11px] font-extrabold text-[#1F1718] hover:bg-[#DFAD3D] tabular-nums"
                          >
                            {loan.loanNumber}
                          </button>
                          <StatusBadge status={status} compact />
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectBorrower(loan.id)}
                          className="mt-1.5 block text-left text-base font-bold text-[#1F1718] hover:text-[#5B1424] hover:underline"
                        >
                          {loan.borrowerName}
                        </button>
                        <p className="text-xs font-medium text-[#655859]">
                          {loan.areaStreet} • {loan.occupation}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        {whatsappUrl && (
                          <a
                            href={whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="WhatsApp நினைவூட்டல்"
                            className="rounded-lg border border-[#E5C77D] bg-[#FFF9EB] p-2 text-[#5B1424] hover:bg-[#FCEFC7]"
                          >
                            <MessageCircle className="h-3.5 w-3.5 text-[#C9972C]" />
                          </a>
                        )}
                        {loan.phone && (
                          <a
                            href={`tel:${loan.phone.replace(/\s+/g, '')}`}
                            title="அழைக்க"
                            className="rounded-lg border border-[#E8DFD5] bg-white p-2 text-[#5B1424] hover:bg-[#FDF4F6]"
                          >
                            <Phone className="h-3.5 w-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => onEditLoan(loan)}
                          title="திருத்து"
                          className="rounded-lg border border-[#E8DFD5] bg-white p-2 text-[#655859] hover:border-[#C9972C] hover:text-[#5B1424]"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteLoan(loan)}
                          title="நீக்கு"
                          className="rounded-lg border border-[#E8DFD5] bg-white p-2 text-[#5B1424] hover:bg-[#FDF4F6]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#655859] tabular-nums">
                      <span>செல்: {loan.phone || '—'}</span>
                      <span>கடன்: {formatINR(loan.principalAmount)}</span>
                      <span>ந.புள்ளி: {formatINR(loan.initialBalance)}</span>
                      <span>
                        பெ: {formatDisplayDate(loan.startDate)} • முடிவு: {formatDisplayDate(loan.endDate)}
                      </span>
                    </div>
                  </div>

                  {/* Summary Strip: முன்பாக்கி | வரவு | பாக்கி */}
                  <div className="grid grid-cols-3 border-b border-[#E8DFD5] bg-[#FAF7F2]/75 text-center">
                    <div className="px-2 py-2">
                      <div className="text-[11px] font-semibold text-[#655859]">
                        முன்பாக்கி
                      </div>
                      <div className="text-sm font-bold text-[#1F1718] tabular-nums">
                        {formatINR(summary.openingBalance)}
                      </div>
                    </div>
                    <div className="border-x border-[#E8DFD5] px-2 py-2">
                      <div className="text-[11px] font-semibold text-[#7D580C]">
                        வரவு
                      </div>
                      <div className="text-sm font-bold text-[#7D580C] tabular-nums">
                        {formatINR(summary.totalCollected)}
                      </div>
                    </div>
                    <div className="px-2 py-2">
                      <div className="text-[11px] font-semibold text-[#5B1424]">
                        {summary.isOverpaid ? 'அதிக வரவு' : 'பாக்கி'}
                      </div>
                      <div
                        className={`text-sm font-extrabold tabular-nums ${
                          summary.remainingBalance === 0
                            ? 'text-[#7D580C]'
                            : 'text-[#5B1424]'
                        }`}
                      >
                        {summary.isOverpaid
                          ? `+${formatINR(summary.overpaidAmount)}`
                          : formatINR(summary.remainingBalance)}
                      </div>
                    </div>
                  </div>

                  {/* Quick-Tap Installment Matrix (15 Weekly / 12 Monthly) */}
                  <div className="p-3">
                    <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-[#655859]">
                      <span>{slotCount} தவணைக் கட்டங்கள் (தட்டிப் பதியவும்)</span>
                      <span className="tabular-nums">{summary.paidSlotCount} / {slotCount}</span>
                    </div>
                    <div className={`grid gap-1.5 ${slotCount === 12 ? 'grid-cols-4' : 'grid-cols-5'}`}>
                      {entry.slots.slice(0, slotCount).map((slot) => {
                        const hasAmount = slot.amount !== null && slot.amount > 0;
                        const isMissed = slot.status === 'missed';
                        const isPartial = slot.status === 'partial';

                        return (
                          <button
                            key={slot.slotNumber}
                            type="button"
                            onClick={() => onClickSlot(loan.id, slot.slotNumber)}
                            className={`flex flex-col items-center justify-center rounded-lg border px-1 py-2 text-center transition tabular-nums ${
                              isMissed
                                ? 'border-[#DFAAB6] bg-[#FDF4F6] text-[#5B1424]'
                                : isPartial && hasAmount
                                ? 'border-dashed border-[#C9972C] bg-[#FAF7F2] text-[#7D580C]'
                                : hasAmount
                                ? 'border-[#E5C77D] bg-[#FFF9EB] text-[#1F1718]'
                                : 'border-[#E8DFD5] bg-[#FAF7F2] text-[#655859] hover:border-[#C9972C] hover:bg-[#FFF9EB]'
                            }`}
                          >
                            <span className="text-[10px] font-bold opacity-75">
                              #{slot.slotNumber}
                            </span>
                            <span className="mt-0.5 text-xs font-extrabold">
                              {hasAmount ? (
                                formatNumberIN(slot.amount ?? 0)
                              ) : isMissed ? (
                                'தவறி'
                              ) : (
                                <Plus className="h-3.5 w-3.5" />
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
