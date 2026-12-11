import { ArrowRightCircle, CheckCircle2, Clock, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CollectionCycle, CollectionType } from '../types/ledger';
import {
  formatDisplayDate,
  formatINR,
  getCollectionTypeLabel,
  getSlotCount,
} from '../utils/calculations';
import { matchesLoanQuery } from '../utils/tamilSearch';
import { LedgerRowData } from './LedgerTableDesktop';

interface TransactionsViewProps {
  rows: LedgerRowData[];
  cycle: CollectionCycle;
  collectionType: CollectionType;
  onSelectBorrower: (loanId: string) => void;
  onOpenCarryForward: () => void;
}

export function TransactionsView({
  rows,
  cycle,
  collectionType,
  onSelectBorrower,
  onOpenCarryForward,
}: TransactionsViewProps) {
  const [query, setQuery] = useState('');
  const slotCount = getSlotCount(collectionType);

  const items = useMemo(() => {
    const out: Array<{
      id: string;
      loanId: string;
      loanNumber: string;
      borrowerName: string;
      areaStreet: string;
      slotNumber: number;
      amount: number;
      dateIso: string;
      isPaid: boolean;
      note?: string;
    }> = [];

    for (const row of rows) {
      if (query.trim() && !matchesLoanQuery(row.loan, query)) continue;
      for (const slot of row.entry.slots.slice(0, slotCount)) {
        const hasAmount = slot.amount !== null && slot.amount > 0;
        const isMissed = slot.status === 'missed';
        if (!hasAmount && !isMissed) continue;

        out.push({
          id: `${row.loan.id}-${slot.slotNumber}`,
          loanId: row.loan.id,
          loanNumber: row.loan.loanNumber,
          borrowerName: row.loan.borrowerName,
          areaStreet: row.loan.areaStreet,
          slotNumber: slot.slotNumber,
          amount: hasAmount ? (slot.amount ?? 0) : 0,
          dateIso: slot.date ?? row.loan.startDate,
          isPaid: hasAmount,
          note: slot.note,
        });
      }
    }

    return out.sort(
      (a, b) => b.dateIso.localeCompare(a.dateIso) || b.slotNumber - a.slotNumber
    );
  }, [rows, query, slotCount]);

  return (
    <section aria-label="பரிவர்த்தனைகள் மற்றும் சுழற்சி மாற்றம்" className="space-y-4">
      <div className="royal-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-extrabold text-[#F3D59B]">
              பரிவர்த்தனைகள் — {getCollectionTypeLabel(collectionType)} ({cycle.maatham} {cycle.varudam})
            </h2>
            <p className="mt-0.5 text-xs text-[#D8C3B0] tabular-nums">
              மொத்த பதிவுகள்: {items.length}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenCarryForward}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D4A359]/50 bg-gradient-to-r from-[#D4A359] to-[#F3D59B] px-4 py-2 text-xs font-extrabold text-[#2B0C0E] shadow-md transition hover:brightness-105"
          >
            <ArrowRightCircle className="h-4 w-4" />
            <span>பாக்கியை அடுத்த சுழற்சிக்கு கொண்டு செல்</span>
          </button>
        </div>

        <div className="relative mt-4">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#D4A359]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="பெயர், கடன் எண், ஊர் வழியாகப் பரிவர்த்தனை தேட..."
            className="w-full rounded-xl border border-[#D4A359]/30 bg-[#2B0C0E]/80 py-2.5 pr-4 pl-10 text-sm text-[#FAF3E8] placeholder:text-[#A98B7A] focus:border-[#F3D59B] focus:outline-none"
          />
        </div>
      </div>

      <div className="royal-card rounded-2xl p-4 sm:p-5">
        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D4A359]/30 bg-[#2B0C0E]/55 px-4 py-10 text-center text-xs text-[#D8C3B0]">
            இந்தச் சுழற்சியில் பரிவர்த்தனை பதிவுகள் எதுவும் இல்லை
          </div>
        ) : (
          <div className="space-y-2.5">
            {items.map((tx) => (
              <button
                key={tx.id}
                type="button"
                onClick={() => onSelectBorrower(tx.loanId)}
                className="flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D4A359]/25 bg-[#2B0C0E]/65 px-3.5 py-3 text-left transition hover:border-[#D4A359]/60 hover:bg-[#361013]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D4A359]/60 bg-[#421518] text-xs font-extrabold text-[#F3D59B]">
                    {tx.borrowerName.trim().slice(0, 1) || 'க'}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-[#D4A359] px-1.5 py-0.5 text-[10px] font-extrabold text-[#2B0C0E] tabular-nums">
                        {tx.loanNumber}
                      </span>
                      <span className="truncate text-sm font-bold text-[#FAF3E8]">
                        {tx.borrowerName}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#CBB299] tabular-nums">
                      {tx.areaStreet} • {formatDisplayDate(tx.dateIso)} • கட்டம் #{tx.slotNumber}
                      {tx.note ? ` • ${tx.note}` : ''}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3 tabular-nums">
                  <span className="text-sm font-extrabold text-[#FAF3E8]">
                    {tx.isPaid ? formatINR(tx.amount) : '₹0'}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                      tx.isPaid
                        ? 'border-[#22C55E]/35 bg-[#22C55E]/15 text-[#4ADE80]'
                        : 'border-[#D4A359]/40 bg-[#D4A359]/15 text-[#F3D59B]'
                    }`}
                  >
                    {tx.isPaid ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <Clock className="h-3 w-3" />
                    )}
                    <span>{tx.isPaid ? 'செலுத்தியது' : 'நிலுவை'}</span>
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
