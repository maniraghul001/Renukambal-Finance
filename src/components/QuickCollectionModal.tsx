import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { formatINR } from '../utils/calculations';
import { matchesLoanQuery } from '../utils/tamilSearch';
import { LedgerRowData } from './LedgerTableDesktop';

interface QuickCollectionModalProps {
  rows: LedgerRowData[];
  onPickSlot: (loanId: string, slotNumber: number) => void;
  onClose: () => void;
}

export function QuickCollectionModal({
  rows,
  onPickSlot,
  onClose,
}: QuickCollectionModalProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const candidates = useMemo(() => {
    return rows
      .filter((r) => matchesLoanQuery(r.loan, query))
      .sort((a, b) => b.summary.remainingBalance - a.summary.remainingBalance);
  }, [rows, query]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="விரைவு வசூல் பதிவு"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-drawer-up flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-[#D4A359]/40 bg-[#421518] text-[#FAF3E8] shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#D4A359]/25 bg-[#361013] px-5 py-4">
          <div>
            <h2 className="text-base font-extrabold text-[#F3D59B]">
              விரைவு வசூல் பதிவு
            </h2>
            <p className="text-[11px] text-[#D8C3B0]">
              வாடிக்கையாளரைத் தட்டி அடுத்த கட்டத்தில் வரவு பதியவும்
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="மூடு"
            className="rounded-lg p-1.5 text-[#D8C3B0] transition hover:bg-[#4E191D] hover:text-[#F3D59B]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-[#D4A359]/20 bg-[#361013]/60 p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#D4A359]" />
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="பெயர், கடன் எண், ஊர் (தமிழ் / Tanglish)..."
              className="w-full rounded-xl border border-[#D4A359]/30 bg-[#2B0C0E] py-2 pr-3 pl-9 text-sm text-[#FAF3E8] placeholder:text-[#A98B7A] focus:border-[#F3D59B] focus:outline-none"
            />
          </div>
        </div>

        <div className="ledger-scroll flex-1 overflow-y-auto p-3 space-y-2">
          {candidates.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D4A359]/30 bg-[#2B0C0E]/60 p-6 text-center text-xs font-semibold text-[#D8C3B0]">
              தேடிய விவரத்திற்குக் கணக்குகள் இல்லை
            </div>
          ) : (
            candidates.map(({ loan, entry, summary }) => {
              const nextSlot =
                entry.slots.find(
                  (s) => s.amount === null && s.status === 'pending'
                )?.slotNumber ?? 1;

              return (
                <button
                  key={loan.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onPickSlot(loan.id, nextSlot);
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#D4A359]/25 bg-[#2B0C0E]/75 p-3 text-left transition hover:border-[#F3D59B] hover:bg-[#361013]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[#D4A359] px-2 py-0.5 text-[11px] font-extrabold text-[#2B0C0E] tabular-nums">
                        {loan.loanNumber}
                      </span>
                      <span className="truncate text-sm font-bold text-[#FAF3E8]">
                        {loan.borrowerName}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-[#CBB299]">
                      {loan.areaStreet} • அடுத்தது: கட்டம் {nextSlot}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <div className="text-right tabular-nums">
                      <div className="text-[10px] font-semibold text-[#CBB299]">
                        பாக்கி
                      </div>
                      <div className="text-sm font-extrabold text-[#F3D59B]">
                        {formatINR(summary.remainingBalance)}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-[#D4A359]" />
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
