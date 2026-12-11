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
      <div className="royal-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-extrabold text-[#F3D59B]">
              சுழற்சி வசூல் அறிக்கை — {getCycleDisplayTitle(cycle)}
            </h2>
            <p className="mt-0.5 text-xs text-[#D8C3B0] tabular-nums">
              மொத்த கணக்குகள்: {totals.counts.total} • வசூல் விகிதம்: {collectionPercent}%
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onExportCSV}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4A359]/45 bg-[#2B0C0E]/80 px-3.5 py-2 text-xs font-bold text-[#F3D59B] transition hover:bg-[#361013]"
            >
              <Download className="h-4 w-4 text-[#D4A359]" />
              <span>CSV பதிவிறக்கம்</span>
            </button>
            <button
              type="button"
              onClick={onPrint}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#D4A359] to-[#F3D59B] px-3.5 py-2 text-xs font-extrabold text-[#2B0C0E] shadow-md transition hover:brightness-105"
            >
              <Printer className="h-4 w-4" />
              <span>அச்சுப் படிவம்</span>
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-[#D4A359]/25 bg-[#2B0C0E]/75 p-3 text-center">
          <div>
            <div className="text-[11px] font-semibold text-[#D8C3B0]">முன்பாக்கி</div>
            <div className="mt-0.5 text-base font-extrabold text-[#FAF3E8] tabular-nums">
              {formatINR(totals.totalOpening)}
            </div>
          </div>
          <div className="border-x border-[#D4A359]/20">
            <div className="text-[11px] font-semibold text-[#4ADE80]">வரவு</div>
            <div className="mt-0.5 text-base font-extrabold text-[#4ADE80] tabular-nums">
              {formatINR(totals.totalCollected)}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold text-[#F3D59B]">பாக்கி</div>
            <div className="mt-0.5 text-base font-extrabold text-[#F3D59B] tabular-nums">
              {formatINR(totals.totalRemaining)}
            </div>
          </div>
        </div>
      </div>

      {/* Area-wise Summary */}
      <div className="royal-card rounded-2xl p-4 sm:p-5">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[#F3D59B]">
          <MapPin className="h-4 w-4 text-[#D4A359]" />
          <span>ஊர் வாரியான வசூல் சுருக்கம்</span>
        </h3>
        {areaSummaries.length === 0 ? (
          <p className="text-xs text-[#CBB299]">
            ஊர் வாரியான விவரங்கள் இன்னும் இல்லை.
          </p>
        ) : (
          <div className="space-y-3">
            {areaSummaries.map((item) => {
              const pct =
                item.opening > 0
                  ? Math.min(100, Math.round((item.collected / item.opening) * 100))
                  : 0;
              return (
                <div
                  key={item.area}
                  className="rounded-xl border border-[#D4A359]/25 bg-[#2B0C0E]/70 p-3"
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#FAF3E8]">
                      {item.area} ({item.count})
                    </span>
                    <span className="text-[#F3D59B] tabular-nums">{pct}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#421518]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#D4A359] to-[#F3D59B]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-[#D8C3B0] tabular-nums">
                    <span>முன்பாக்கி: {formatINR(item.opening)}</span>
                    <span className="font-bold text-[#4ADE80]">
                      வரவு: {formatINR(item.collected)}
                    </span>
                    <span className="font-bold text-[#F3D59B]">
                      பாக்கி: {formatINR(item.remaining)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Overdue & Due Soon Accounts */}
      <div className="royal-card rounded-2xl p-4 sm:p-5">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[#F3D59B]">
          <AlertTriangle className="h-4 w-4 text-[#D4A359]" />
          <span>தவணை கடந்த / விரைவில் முடியும் கணக்குகள் ({priorityRows.length})</span>
        </h3>
        {priorityRows.length === 0 ? (
          <p className="text-xs text-[#CBB299]">
            தற்போது தவணை கடந்த கணக்குகள் எதுவும் இல்லை.
          </p>
        ) : (
          <div className="space-y-2">
            {priorityRows.map(({ loan, summary, status }) => (
              <div
                key={loan.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D4A359]/25 bg-[#2B0C0E]/70 p-3"
              >
                <button
                  type="button"
                  onClick={() => onSelectBorrower(loan.id)}
                  className="text-left"
                >
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[#D4A359] px-1.5 py-0.5 text-[10px] font-extrabold text-[#2B0C0E] tabular-nums">
                      {loan.loanNumber}
                    </span>
                    <span className="text-xs font-bold text-[#FAF3E8] hover:text-[#F3D59B] hover:underline">
                      {loan.borrowerName}
                    </span>
                    <StatusBadge status={status} compact />
                  </div>
                  <div className="mt-1 text-[11px] text-[#CBB299] tabular-nums">
                    {loan.areaStreet} • முடிவு: {formatDisplayDate(loan.endDate)}
                  </div>
                </button>

                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-[#F3D59B] tabular-nums">
                    {formatINR(summary.remainingBalance)}
                  </span>
                  {loan.phone && (
                    <a
                      href={`tel:${loan.phone.replace(/\s+/g, '')}`}
                      className="rounded-lg border border-[#D4A359]/35 bg-[#421518] p-2 text-[#F3D59B] hover:border-[#F3D59B]"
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
