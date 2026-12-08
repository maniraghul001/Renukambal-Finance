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
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1F1718]/50 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-drawer-up flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-[#E8DFD5] bg-[#FAF7F2] shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E8DFD5] bg-[#5B1424] px-5 py-4 text-white">
          <div>
            <h2 className="text-base font-extrabold">விரைவு வசூல் பதிவு</h2>
            <p className="text-[11px] text-[#E5C77D]">
              வாடிக்கையாளரைத் தட்டி அடுத்த கட்டத்தில் வரவு பதியவும்
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="மூடு"
            className="rounded-lg p-1.5 text-white/80 transition hover:bg-[#430E1A] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-[#E8DFD5] bg-white p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#655859]" />
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="பெயர், கடன் எண், ஊர் (தமிழ் / Tanglish)..."
              className="w-full rounded-lg border border-[#E8DFD5] bg-[#FAF7F2] py-2 pr-3 pl-9 text-sm text-[#1F1718] focus:border-[#5B1424] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {candidates.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D8CBBF] bg-white p-6 text-center text-xs font-semibold text-[#655859]">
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
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#E8DFD5] bg-white p-3 text-left shadow-2xs transition hover:border-[#C9972C] hover:bg-[#FFF9EB]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[#C9972C] px-2 py-0.5 text-[11px] font-extrabold text-[#1F1718] tabular-nums">
                        {loan.loanNumber}
                      </span>
                      <span className="truncate text-sm font-bold text-[#1F1718]">
                        {loan.borrowerName}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-[#655859]">
                      {loan.areaStreet} • அடுத்தது: கட்டம் {nextSlot}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <div className="text-right tabular-nums">
                      <div className="text-[10px] font-semibold text-[#655859]">
                        பாக்கி
                      </div>
                      <div className="text-sm font-extrabold text-[#5B1424]">
                        {formatINR(summary.remainingBalance)}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-[#C9972C]" />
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
