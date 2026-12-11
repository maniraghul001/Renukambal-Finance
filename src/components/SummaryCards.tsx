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
      baseClass:
        'border border-[#D4A359]/30 bg-[#2B0C0E]/70 text-[#FAF3E8] hover:border-[#D4A359]',
      activeRing: 'border border-[#F3D59B] bg-[#D4A359] text-[#2B0C0E]',
    },
    {
      key: 'due_soon',
      label: 'விரைவில்',
      count: cycleTotals.counts.dueSoon,
      baseClass:
        'border border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#FDE68A] hover:border-[#F59E0B]',
      activeRing: 'border border-[#FDE68A] bg-[#F59E0B] text-[#2B0C0E]',
    },
    {
      key: 'overdue',
      label: 'கடந்தது',
      count: cycleTotals.counts.overdue,
      baseClass:
        'border border-[#EF4444]/35 bg-[#EF4444]/10 text-[#FCA5A5] hover:border-[#EF4444]',
      activeRing: 'border border-[#FCA5A5] bg-[#EF4444] text-white',
    },
    {
      key: 'settled',
      label: 'முடிந்தது',
      count: cycleTotals.counts.settled,
      baseClass:
        'border border-[#22C55E]/35 bg-[#22C55E]/10 text-[#4ADE80] hover:border-[#22C55E]',
      activeRing: 'border border-[#4ADE80] bg-[#22C55E] text-[#052e16]',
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
        className={`royal-card group relative overflow-hidden rounded-2xl p-4 text-left transition hover:-translate-y-0.5 ${
          activeSortKey === 'openingBalance'
            ? 'ring-2 ring-[#F3D59B]/55'
            : ''
        }`}
      >
        <span
          className="absolute top-0 right-0 left-0 h-0.5 bg-gradient-to-r from-[#D4A359]/40 via-[#F3D59B] to-[#D4A359]/40"
          aria-hidden="true"
        />
        <div className="flex items-center justify-between pt-0.5">
          <span className="text-xs font-semibold tracking-wide text-[#D8C3B0] group-hover:text-[#F3D59B]">
            மொத்த முன்பாக்கி
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#D4A359]/35 bg-[#2B0C0E] text-[#F3D59B]">
            <Wallet className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2 text-2xl font-extrabold text-[#FAF3E8] tabular-nums">
          {formatINR(totalOpening)}
        </div>
        <p className="mt-1 text-xs text-[#CBB299] tabular-nums">
          {isFiltered
            ? `முழு சுழற்சி: ${formatINR(cycleTotals.totalOpening)}`
            : 'தட்டினால் முன்பாக்கி வரிசை'}
        </p>
      </button>

      {/* Card 2: Total Collected */}
      <button
        type="button"
        onClick={() => onQuickCardAction('collected')}
        title="வரவு அடிப்படையில் வரிசைப்படுத்தத் தட்டவும்"
        className={`royal-card group relative overflow-hidden rounded-2xl p-4 text-left transition hover:-translate-y-0.5 ${
          activeSortKey === 'totalCollected'
            ? 'ring-2 ring-[#F3D59B]/55'
            : ''
        }`}
      >
        <span
          className="absolute top-0 right-0 left-0 h-0.5 bg-gradient-to-r from-[#D4A359] via-[#F3D59B] to-[#D4A359]"
          aria-hidden="true"
        />
        <div className="flex items-center justify-between pt-0.5">
          <span className="text-xs font-semibold tracking-wide text-[#F3D59B]">
            மொத்த வரவு (வசூல்)
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#D4A359]/45 bg-[#2B0C0E] text-[#D4A359]">
            <IndianRupee className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-extrabold text-[#4ADE80] tabular-nums">
            {formatINR(totalCollected)}
          </span>
          <span className="rounded-full border border-[#D4A359]/45 bg-[#D4A359]/15 px-2 py-0.5 text-xs font-bold text-[#F3D59B] tabular-nums">
            {collectionPercent}%
          </span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#2B0C0E]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#D4A359] to-[#F3D59B] transition-all duration-500"
            style={{ width: `${collectionPercent}%` }}
          />
        </div>
        <p className="mt-1 text-[11px] text-[#CBB299] tabular-nums">
          {isFiltered
            ? `முழு சுழற்சி: ${formatINR(cycleTotals.totalCollected)}`
            : `மொத்த கடன் ${formatINR(totalPrincipal)}-இல் ${collectionPercent}%`}
        </p>
      </button>

      {/* Card 3: Total Remaining Balance */}
      <button
        type="button"
        onClick={() => onQuickCardAction('remaining')}
        title="பாக்கி அடிப்படையில் வரிசைப்படுத்தத் தட்டவும்"
        className={`royal-card group relative overflow-hidden rounded-2xl p-4 text-left transition hover:-translate-y-0.5 ${
          activeSortKey === 'remainingBalance'
            ? 'ring-2 ring-[#F3D59B]/55'
            : ''
        }`}
      >
        <span
          className="absolute top-0 right-0 left-0 h-0.5 bg-gradient-to-r from-[#EF4444]/60 via-[#D4A359] to-[#EF4444]/60"
          aria-hidden="true"
        />
        <div className="flex items-center justify-between pt-0.5">
          <span className="text-xs font-semibold tracking-wide text-[#F3D59B]">
            மொத்த பாக்கி (நிலுவை)
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#D4A359]/35 bg-[#2B0C0E] text-[#F3D59B]">
            <AlertCircle className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2 text-2xl font-extrabold text-[#F3D59B] tabular-nums">
          {formatINR(totalRemaining)}
        </div>
        <p className="mt-1 text-xs text-[#CBB299] tabular-nums">
          {totalOverpaid > 0
            ? `கூடுதல் அதிக வரவு: +${formatINR(totalOverpaid)}`
            : isFiltered
            ? `முழு சுழற்சி: ${formatINR(cycleTotals.totalRemaining)}`
            : 'தட்டினால் பாக்கி வரிசை'}
        </p>
      </button>

      {/* Card 4: Loan Status Breakdown */}
      <div className="royal-card relative overflow-hidden rounded-2xl p-4">
        <span
          className="absolute top-0 right-0 left-0 h-0.5 bg-gradient-to-r from-[#D4A359] to-[#F3D59B]"
          aria-hidden="true"
        />
        <div className="flex items-center justify-between pt-0.5">
          <button
            type="button"
            onClick={() => onSelectStatusFilter('all')}
            className="text-xs font-semibold tracking-wide text-[#D8C3B0] hover:text-[#F3D59B]"
          >
            கடன் கணக்கு நிலை
          </button>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#D4A359]/35 bg-[#2B0C0E] text-[#D4A359]">
            <CheckCircle2 className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-extrabold text-[#FAF3E8] tabular-nums">
            {counts.total}
          </span>
          <span className="text-xs font-medium text-[#CBB299] tabular-nums">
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
                className={`rounded-md px-1.5 py-0.5 tabular-nums transition ${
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
