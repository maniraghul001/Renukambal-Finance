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
          ? calculateAggregateTotals(section.items, slotCount)
          : null;

        return (
          <div key={section.area || 'all'} className="space-y-3.5">
            {groupByArea && sectionTotals && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D4A359]/45 bg-[#361013] px-3.5 py-2.5 text-xs font-bold text-[#F3D59B]">
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#D4A359]" />
                  <span>{section.area}</span>
                  <span className="rounded-full border border-[#D4A359]/40 bg-[#2B0C0E] px-2 py-0.5 text-[10px] text-[#FAF3E8] tabular-nums">
                    {section.items.length}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[11px] tabular-nums">
                  <span className="text-[#4ADE80]">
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
                  className={`royal-card overflow-hidden rounded-2xl transition ${
                    isSelected ? 'ring-2 ring-[#F3D59B]/60' : ''
                  }`}
                >
                  {/* Card Header */}
                  <div className="border-b border-[#D4A359]/25 bg-[#361013]/85 px-3.5 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSelectBorrower(loan.id)}
                            className="rounded-md bg-[#D4A359] px-2 py-0.5 text-[11px] font-extrabold text-[#2B0C0E] hover:bg-[#F3D59B] tabular-nums"
                          >
                            {loan.loanNumber}
                          </button>
                          <StatusBadge status={status} compact />
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectBorrower(loan.id)}
                          className="mt-1.5 block text-left text-base font-bold text-[#FAF3E8] hover:text-[#F3D59B] hover:underline"
                        >
                          {loan.borrowerName}
                        </button>
                        <p className="text-xs font-medium text-[#CBB299]">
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
                            className="rounded-lg border border-[#D4A359]/40 bg-[#2B0C0E] p-2 text-[#F3D59B] hover:border-[#F3D59B]"
                          >
                            <MessageCircle className="h-3.5 w-3.5 text-[#D4A359]" />
                          </a>
                        )}
                        {loan.phone && (
                          <a
                            href={`tel:${loan.phone.replace(/\s+/g, '')}`}
                            title="அழைக்க"
                            className="rounded-lg border border-[#D4A359]/30 bg-[#2B0C0E] p-2 text-[#FAF3E8] hover:border-[#D4A359]"
                          >
                            <Phone className="h-3.5 w-3.5 text-[#D4A359]" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => onEditLoan(loan)}
                          title="திருத்து"
                          className="rounded-lg border border-[#D4A359]/30 bg-[#2B0C0E] p-2 text-[#D8C3B0] hover:border-[#D4A359] hover:text-[#F3D59B]"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteLoan(loan)}
                          title="நீக்கு"
                          className="rounded-lg border border-[#D4A359]/30 bg-[#2B0C0E] p-2 text-[#FCA5A5] hover:border-[#EF4444]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#D8C3B0] tabular-nums">
                      <span>செல்: {loan.phone || '—'}</span>
                      <span>கடன்: {formatINR(loan.principalAmount)}</span>
                      <span>ந.புள்ளி: {formatINR(loan.initialBalance)}</span>
                      <span>
                        பெ: {formatDisplayDate(loan.startDate)} • முடிவு: {formatDisplayDate(loan.endDate)}
                      </span>
                    </div>
                  </div>

                  {/* Summary Strip: முன்பாக்கி | வரவு | பாக்கி */}
                  <div className="grid grid-cols-3 border-b border-[#D4A359]/20 bg-[#2B0C0E]/60 text-center">
                    <div className="px-2 py-2">
                      <div className="text-[11px] font-semibold text-[#D8C3B0]">
                        முன்பாக்கி
                      </div>
                      <div className="text-sm font-bold text-[#FAF3E8] tabular-nums">
                        {formatINR(summary.openingBalance)}
                      </div>
                    </div>
                    <div className="border-x border-[#D4A359]/20 px-2 py-2">
                      <div className="text-[11px] font-semibold text-[#4ADE80]">
                        வரவு
                      </div>
                      <div className="text-sm font-bold text-[#4ADE80] tabular-nums">
                        {formatINR(summary.totalCollected)}
                      </div>
                    </div>
                    <div className="px-2 py-2">
                      <div className="text-[11px] font-semibold text-[#F3D59B]">
                        {summary.isOverpaid ? 'அதிக வரவு' : 'பாக்கி'}
                      </div>
                      <div
                        className={`text-sm font-extrabold tabular-nums ${
                          summary.remainingBalance === 0
                            ? 'text-[#4ADE80]'
                            : 'text-[#F3D59B]'
                        }`}
                      >
                        {summary.isOverpaid
                          ? `+${formatINR(summary.overpaidAmount)}`
                          : formatINR(summary.remainingBalance)}
                      </div>
                    </div>
                  </div>

                  {/* Quick-Tap Installment Matrix (15 Weekly / 5 Monthly) */}
                  <div className="p-3">
                    <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-[#D8C3B0]">
                      <span>{slotCount} தவணைக் கட்டங்கள் (தட்டிப் பதியவும்)</span>
                      <span className="tabular-nums text-[#F3D59B]">
                        {summary.paidSlotCount} / {slotCount}
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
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
                                ? 'border-[#EF4444]/40 bg-[#EF4444]/15 text-[#FCA5A5]'
                                : isPartial && hasAmount
                                ? 'border-dashed border-[#D4A359]/60 bg-[#D4A359]/10 text-[#F3D59B]'
                                : hasAmount
                                ? 'border-[#22C55E]/35 bg-[#22C55E]/12 text-[#86EFAC]'
                                : 'border-[#D4A359]/25 bg-[#2B0C0E]/75 text-[#CBB299] hover:border-[#D4A359] hover:text-[#F3D59B]'
                            }`}
                          >
                            <span className="text-[10px] font-bold opacity-80">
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
