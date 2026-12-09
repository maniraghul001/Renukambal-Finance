import { AlertCircle, CheckCircle2, IndianRupee, Wallet } from 'lucide-react';
import { LoanStatusKey } from '../types/ledger';
import {
  AggregateTotals,
  calculateCollectionPercent,
  formatINR,
} from '../utils/calculations';

interface SummaryCardsProps {
  totals: AggregateTotals;
  cycleTotals: AggregateTotals;
  isFiltered: boolean;
  activeStatusFilter: 'all' | LoanStatusKey;
  activeSortKey: string;
  onSelectStatusFilter: (status: 'all' | LoanStatusKey) => void;
  onQuickCardAction: (action: 'opening' | 'collected' | 'remaining') => void;
}

export function SummaryCards({
  totals,
  cycleTotals,
  isFiltered,
  activeStatusFilter,
  activeSortKey,
  onSelectStatusFilter,
  onQuickCardAction,
}: SummaryCardsProps) {
  const {
    totalPrincipal,
    totalOpening,
    totalCollected,
    totalRemaining,
    totalOverpaid,
    counts,
  } = totals;
  const collectionPercent = calculateCollectionPercent(
    totalCollected,
    totalPrincipal,
    totalOpening
  );

  const statusButtons: Array<{
    key: LoanStatusKey;
    label: string;
    count: number;
    baseClass: string;
    activeRing: string;
  }> = [
    {
      key: 'active',
      label: 'நடப்பில்',
      count: cycleTotals.counts.active,
      baseClass: 'border border-[#E8DFD5] bg-[#FAF7F2] text-[#1F1718] hover:border-[#C9972C]',
      activeRing: 'border border-[#5B1424] bg-[#5B1424] text-white',
    },
    {
      key: 'due_soon',
      label: 'விரைவில்',
      count: cycleTotals.counts.dueSoon,
      baseClass: 'border border-[#E5C77D] bg-[#FFF9EB] text-[#7D580C] hover:border-[#C9972C]',
      activeRing: 'border border-[#C9972C] bg-[#C9972C] text-[#1F1718]',
    },
    {
      key: 'overdue',
      label: 'கடந்தது',
      count: cycleTotals.counts.overdue,
      baseClass: 'border border-[#DFAAB6] bg-[#FDF4F6] text-[#5B1424] hover:border-[#5B1424]',
      activeRing: 'border border-[#5B1424] bg-[#5B1424] text-white',
    },
    {
      key: 'settled',
      label: 'முடிந்தது',
      count: cycleTotals.counts.settled,
      baseClass: 'border border-[#E5C77D] bg-[#FFF9EB] text-[#6E4B08] hover:border-[#C9972C]',
      activeRing: 'border border-[#C9972C] bg-[#C9972C] text-[#1F1718]',
    },
  ];

  return (
    <section
      aria-label="சுழற்சி சுருக்க விவரம்"
      className="no-print grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
    >
      {/* Card 1: Total Opening Balance */}
      <button
        type="button"
        onClick={() => onQuickCardAction('opening')}
        title="முன்பாக்கி அடிப்படையில் வரிசைப்படுத்தத் தட்டவும்"
        className={`group relative overflow-hidden rounded-xl border bg-[#FFFFFF] p-4 text-left shadow-xs transition hover:-translate-y-0.5 hover:shadow-sm ${
          activeSortKey === 'openingBalance'
            ? 'border-[#5B1424] ring-2 ring-[#5B1424]/15'
            : 'border-[#E8DFD5]'
        }`}
      >
        <span className="absolute top-0 right-0 left-0 h-1 bg-[#5B1424]" aria-hidden="true" />
        <div className="flex items-center justify-between pt-0.5">
          <span className="text-xs font-semibold tracking-wide text-[#655859] group-hover:text-[#5B1424]">
            மொத்த முன்பாக்கி
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8DFD5] bg-[#FAF7F2] text-[#5B1424] transition group-hover:bg-[#FDF4F6]">
            <Wallet className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2 text-2xl font-extrabold text-[#1F1718] tabular-nums">
          {formatINR(totalOpening)}
        </div>
        <p className="mt-1 text-xs text-[#655859] tabular-nums">
          {isFiltered
            ? `முழு சுழற்சி: ${formatINR(cycleTotals.totalOpening)}`
            : 'தட்டினால் முன்பாக்கி வரிசை'}
        </p>
      </button>

      {/* Card 2: Total Collected (Warm Gold Progress Accent) */}
      <button
        type="button"
        onClick={() => onQuickCardAction('collected')}
        title="வரவு அடிப்படையில் வரிசைப்படுத்தத் தட்டவும்"
        className={`group relative overflow-hidden rounded-xl border bg-[#FFFFFF] p-4 text-left shadow-xs transition hover:-translate-y-0.5 hover:shadow-sm ${
          activeSortKey === 'totalCollected'
            ? 'border-[#C9972C] ring-2 ring-[#C9972C]/25'
            : 'border-[#E5C77D]'
        }`}
      >
        <span className="absolute top-0 right-0 left-0 h-1 bg-[#C9972C]" aria-hidden="true" />
        <div className="flex items-center justify-between pt-0.5">
          <span className="text-xs font-semibold tracking-wide text-[#7D580C]">
            மொத்த வரவு (வசூல்)
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5C77D] bg-[#FFF9EB] text-[#8C6411] transition group-hover:bg-[#FCEFC7]">
            <IndianRupee className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-extrabold text-[#1F1718] tabular-nums">
            {formatINR(totalCollected)}
          </span>
          <span className="rounded-full border border-[#E5C77D] bg-[#FFF9EB] px-2 py-0.5 text-xs font-bold text-[#7D580C] tabular-nums">
            {collectionPercent}%
          </span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#F4EBD3]">
          <div
            className="h-full rounded-full bg-[#C9972C] transition-all duration-500"
            style={{ width: `${collectionPercent}%` }}
          />
        </div>
        <p className="mt-1 text-[11px] text-[#655859] tabular-nums">
          {isFiltered
            ? `முழு சுழற்சி: ${formatINR(cycleTotals.totalCollected)}`
            : `மொத்த கடன் ${formatINR(totalPrincipal)}-இல் ${collectionPercent}%`}
        </p>
      </button>

      {/* Card 3: Total Remaining Balance (Deep Maroon Focus) */}
      <button
        type="button"
        onClick={() => onQuickCardAction('remaining')}
        title="பாக்கி அடிப்படையில் வரிசைப்படுத்தத் தட்டவும்"
        className={`group relative overflow-hidden rounded-xl border bg-[#FFFFFF] p-4 text-left shadow-xs transition hover:-translate-y-0.5 hover:shadow-sm ${
          activeSortKey === 'remainingBalance'
            ? 'border-[#5B1424] ring-2 ring-[#5B1424]/15'
            : 'border-[#E8DFD5]'
        }`}
      >
        <span className="absolute top-0 right-0 left-0 h-1 bg-[#5B1424]" aria-hidden="true" />
        <div className="flex items-center justify-between pt-0.5">
          <span className="text-xs font-semibold tracking-wide text-[#5B1424]">
            மொத்த பாக்கி (நிலுவை)
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#DFAAB6] bg-[#FDF4F6] text-[#5B1424] transition group-hover:bg-[#FAE6EA]">
            <AlertCircle className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2 text-2xl font-extrabold text-[#5B1424] tabular-nums">
          {formatINR(totalRemaining)}
        </div>
        <p className="mt-1 text-xs text-[#655859] tabular-nums">
          {totalOverpaid > 0
            ? `கூடுதல் அதிக வரவு: +${formatINR(totalOverpaid)}`
            : isFiltered
            ? `முழு சுழற்சி: ${formatINR(cycleTotals.totalRemaining)}`
            : 'தட்டினால் பாக்கி வரிசை'}
        </p>
      </button>

      {/* Card 4: Loan Status Breakdown */}
      <div className="relative overflow-hidden rounded-xl border border-[#E8DFD5] bg-[#FFFFFF] p-4 shadow-xs">
        <span className="absolute top-0 right-0 left-0 h-1 bg-gradient-to-r from-[#5B1424] to-[#C9972C]" aria-hidden="true" />
        <div className="flex items-center justify-between pt-0.5">
          <button
            type="button"
            onClick={() => onSelectStatusFilter('all')}
            className="text-xs font-semibold tracking-wide text-[#655859] hover:text-[#5B1424]"
          >
            கடன் கணக்கு நிலை
          </button>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5C77D] bg-[#FFF9EB] text-[#8C6411]">
            <CheckCircle2 className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-extrabold text-[#1F1718] tabular-nums">
            {counts.total}
          </span>
          <span className="text-xs font-medium text-[#655859] tabular-nums">
            {isFiltered ? `/ ${cycleTotals.counts.total} வடிகட்டப்பட்டது` : 'கணக்குகள்'}
          </span>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-semibold">
          {statusButtons.map((btn) => {
            const isActive = activeStatusFilter === btn.key;
            return (
              <button
                key={btn.key}
                type="button"
                onClick={() =>
                  onSelectStatusFilter(isActive ? 'all' : btn.key)
                }
                title={`${btn.label} வடிகட்டு`}
                className={`rounded px-1.5 py-0.5 tabular-nums transition ${
                  isActive ? btn.activeRing : btn.baseClass
                }`}
              >
                {btn.label}: {btn.count}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
