import { AlertTriangle, Download, MapPin, Phone, Printer } from 'lucide-react';
import { CollectionCycle } from '../types/ledger';
import {
  AggregateTotals,
  calculateCollectionPercent,
  extractAreaTown,
  formatDisplayDate,
  formatINR,
  getCycleDisplayTitle,
} from '../utils/calculations';
import { LedgerRowData } from './LedgerTableDesktop';
import { StatusBadge } from './StatusBadge';

interface ReportsViewProps {
  rows: LedgerRowData[];
  cycle: CollectionCycle;
  totals: AggregateTotals;
  onExportCSV: () => void;
  onPrint: () => void;
  onSelectBorrower: (loanId: string) => void;
}

export function ReportsView({
  rows,
  cycle,
  totals,
  onExportCSV,
  onPrint,
  onSelectBorrower,
}: ReportsViewProps) {
  const collectionPercent = calculateCollectionPercent(
    totals.totalCollected,
    totals.totalPrincipal,
    totals.totalOpening
  );

  const areaSummaries = (() => {
    const map = new Map<
      string,
      { count: number; opening: number; collected: number; remaining: number }
    >();
    for (const r of rows) {
      const area = extractAreaTown(r.loan.areaStreet);
      const cur = map.get(area) ?? { count: 0, opening: 0, collected: 0, remaining: 0 };
      cur.count += 1;
      cur.opening += r.summary.openingBalance;
      cur.collected += r.summary.totalCollected;
      cur.remaining += r.summary.remainingBalance;
      map.set(area, cur);
    }
    return Array.from(map.entries())
      .map(([area, data]) => ({ area, ...data }))
      .sort((a, b) => b.remaining - a.remaining);
  })();

  const priorityRows = rows.filter(
    (r) => r.status === 'overdue' || r.status === 'due_soon'
  );

  return (
    <section aria-label="அறிக்கைகள் மற்றும் ஏற்றுமதி" className="space-y-4">
      {/* Report Header & Export Actions */}
      <div className="rounded-xl border border-[#E8DFD5] bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-extrabold text-[#5B1424]">
              சுழற்சி வசூல் அறிக்கை — {getCycleDisplayTitle(cycle)}
            </h2>
            <p className="mt-0.5 text-xs text-[#655859] tabular-nums">
              மொத்த கணக்குகள்: {totals.counts.total} • வசூல் விகிதம்: {collectionPercent}%
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onExportCSV}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5C77D] bg-[#FFF9EB] px-3.5 py-2 text-xs font-bold text-[#5B1424] transition hover:bg-[#FCEFC7]"
            >
              <Download className="h-4 w-4 text-[#C9972C]" />
              <span>CSV பதிவிறக்கம்</span>
            </button>
            <button
              type="button"
              onClick={onPrint}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#5B1424] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#430E1A]"
            >
              <Printer className="h-4 w-4 text-[#E5C77D]" />
              <span>அச்சுப் படிவம்</span>
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] p-3 text-center">
          <div>
            <div className="text-[11px] font-semibold text-[#655859]">முன்பாக்கி</div>
            <div className="mt-0.5 text-base font-extrabold text-[#1F1718] tabular-nums">
              {formatINR(totals.totalOpening)}
            </div>
          </div>
          <div className="border-x border-[#E8DFD5]">
            <div className="text-[11px] font-semibold text-[#7D580C]">வரவு</div>
            <div className="mt-0.5 text-base font-extrabold text-[#7D580C] tabular-nums">
              {formatINR(totals.totalCollected)}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold text-[#5B1424]">பாக்கி</div>
            <div className="mt-0.5 text-base font-extrabold text-[#5B1424] tabular-nums">
              {formatINR(totals.totalRemaining)}
            </div>
          </div>
        </div>
      </div>

      {/* Area-wise Summary */}
      <div className="rounded-xl border border-[#E8DFD5] bg-white p-4 shadow-xs">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[#1F1718]">
          <MapPin className="h-4 w-4 text-[#C9972C]" />
          <span>ஊர் வாரியான வசூல் சுருக்கம்</span>
        </h3>
        <div className="space-y-3">
          {areaSummaries.map((item) => {
            const pct =
              item.opening > 0
                ? Math.min(100, Math.round((item.collected / item.opening) * 100))
                : 0;
            return (
              <div
                key={item.area}
                className="rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] p-3"
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[#5B1424]">
                    {item.area} ({item.count})
                  </span>
                  <span className="text-[#7D580C] tabular-nums">{pct}%</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EFE5D5]">
                  <div
                    className="h-full rounded-full bg-[#C9972C]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-[#655859] tabular-nums">
                  <span>முன்பாக்கி: {formatINR(item.opening)}</span>
                  <span className="font-bold text-[#7D580C]">
                    வரவு: {formatINR(item.collected)}
                  </span>
                  <span className="font-bold text-[#5B1424]">
                    பாக்கி: {formatINR(item.remaining)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Overdue & Due Soon Accounts */}
      <div className="rounded-xl border border-[#E8DFD5] bg-white p-4 shadow-xs">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[#5B1424]">
          <AlertTriangle className="h-4 w-4 text-[#C9972C]" />
          <span>தவணை கடந்த / விரைவில் முடியும் கணக்குகள் ({priorityRows.length})</span>
        </h3>
        {priorityRows.length === 0 ? (
          <p className="text-xs text-[#655859]">
            தற்போது தவணை கடந்த கணக்குகள் எதுவும் இல்லை.
          </p>
        ) : (
          <div className="space-y-2">
            {priorityRows.map(({ loan, summary, status }) => (
              <div
                key={loan.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] p-3"
              >
                <button
                  type="button"
                  onClick={() => onSelectBorrower(loan.id)}
                  className="text-left"
                >
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[#C9972C] px-1.5 py-0.5 text-[10px] font-extrabold text-[#1F1718] tabular-nums">
                      {loan.loanNumber}
                    </span>
                    <span className="text-xs font-bold text-[#1F1718] hover:text-[#5B1424] hover:underline">
                      {loan.borrowerName}
                    </span>
                    <StatusBadge status={status} compact />
                  </div>
                  <div className="mt-1 text-[11px] text-[#655859] tabular-nums">
                    {loan.areaStreet} • முடிவு: {formatDisplayDate(loan.endDate)}
                  </div>
                </button>

                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-[#5B1424] tabular-nums">
                    {formatINR(summary.remainingBalance)}
                  </span>
                  {loan.phone && (
                    <a
                      href={`tel:${loan.phone.replace(/\s+/g, '')}`}
                      className="rounded-lg border border-[#E8DFD5] bg-white p-2 text-[#5B1424] hover:border-[#C9972C]"
                      title="அழைக்க"
                    >
                      <Phone className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
