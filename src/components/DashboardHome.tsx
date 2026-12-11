import { useMemo } from 'react';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  IndianRupee,
  Plus,
  Settings,
  TrendingUp,
} from 'lucide-react';
import { CollectionCycle, CollectionType } from '../types/ledger';
import {
  AggregateTotals,
  calculateCollectionPercent,
  formatDisplayDate,
  formatINR,
  getCollectionTypeLabel,
  getSlotCount,
} from '../utils/calculations';
import { LedgerRowData } from './LedgerTableDesktop';

interface DashboardHomeProps {
  rows: LedgerRowData[];
  cycle: CollectionCycle;
  collectionType: CollectionType;
  totals: AggregateTotals;
  onNewLoan: () => void;
  onQuickCollection: () => void;
  onOpenReports: () => void;
  onExportBackup: () => void;
  onOpenSettings: () => void;
  onOpenLedger: () => void;
  onOpenTransactions: () => void;
  onSelectBorrower: (loanId: string) => void;
}

export interface RecentTransactionItem {
  id: string;
  loanId: string;
  loanNumber: string;
  borrowerName: string;
  areaStreet: string;
  amount: number;
  dateIso: string;
  slotNumber: number;
  isPaid: boolean;
}

export function DashboardHome({
  rows,
  cycle,
  collectionType,
  totals,
  onNewLoan,
  onQuickCollection,
  onOpenReports,
  onExportBackup,
  onOpenSettings,
  onOpenLedger,
  onOpenTransactions,
  onSelectBorrower,
}: DashboardHomeProps) {
  const slotCount = getSlotCount(collectionType);
  const collectionPercent = calculateCollectionPercent(
    totals.totalCollected,
    totals.totalPrincipal,
    totals.totalOpening
  );

  const todayIso = new Date().toISOString().slice(0, 10);

  const todayCollected = useMemo(() => {
    let sum = 0;
    for (const row of rows) {
      for (const slot of row.entry.slots.slice(0, slotCount)) {
        if (slot.date === todayIso && slot.amount && slot.amount > 0) {
          sum += slot.amount;
        }
      }
    }
    return sum;
  }, [rows, slotCount, todayIso]);

  const recentTransactions = useMemo<RecentTransactionItem[]>(() => {
    const list: RecentTransactionItem[] = [];
    for (const row of rows) {
      for (const slot of row.entry.slots.slice(0, slotCount)) {
        const hasAmount = slot.amount !== null && slot.amount > 0;
        const isMissed = slot.status === 'missed';
        if (!hasAmount && !isMissed) continue;

        list.push({
          id: `${row.loan.id}-${slot.slotNumber}`,
          loanId: row.loan.id,
          loanNumber: row.loan.loanNumber,
          borrowerName: row.loan.borrowerName,
          areaStreet: row.loan.areaStreet,
          amount: hasAmount ? (slot.amount ?? 0) : 0,
          dateIso: slot.date ?? row.loan.startDate,
          slotNumber: slot.slotNumber,
          isPaid: hasAmount,
        });
      }
    }
    return list
      .sort((a, b) => b.dateIso.localeCompare(a.dateIso) || b.slotNumber - a.slotNumber)
      .slice(0, 6);
  }, [rows, slotCount]);

  // Build SVG Collection Growth Chart points across slot phases (1..slotCount)
  const chartSeries = useMemo(() => {
    const values = totals.slotTotals.slice(0, slotCount);
    const maxVal = Math.max(1000, ...values);
    const width = 560;
    const height = 165;
    const padX = 18;
    const padY = 18;
    const innerW = width - padX * 2;
    const innerH = height - padY * 2;

    const coords = values.map((val, idx) => {
      const x =
        values.length <= 1
          ? padX + innerW / 2
          : padX + (idx / (values.length - 1)) * innerW;
      const y =
        padY + innerH - (Math.max(0, val) / maxVal) * innerH;
      return { x, y, val, label: `${idx + 1}` };
    });

    const linePath = coords
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');

    const areaPath =
      coords.length > 0
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(height - padY).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(height - padY).toFixed(1)} Z`
        : '';

    return { width, height, padY, coords, linePath, areaPath, hasData: values.some((v) => v > 0) };
  }, [totals.slotTotals, slotCount]);

  // Donut Ring Geometry
  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (collectionPercent / 100) * ringCircumference;

  const quickActions = [
    {
      label: '+ புதிய கடன்',
      icon: Plus,
      onClick: onNewLoan,
    },
    {
      label: 'வசூல் பதிவு',
      icon: IndianRupee,
      onClick: onQuickCollection,
    },
    {
      label: 'அறிக்கை',
      icon: BarChart3,
      onClick: onOpenReports,
    },
    {
      label: 'CSV / காப்பு',
      icon: Download,
      onClick: onExportBackup,
    },
    {
      label: 'அமைப்புகள்',
      icon: Settings,
      onClick: onOpenSettings,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left / Center Main Column */}
        <div className="space-y-5 xl:col-span-8">
          {/* Hero Balance Card */}
          <section
            aria-label="மொத்த இருப்பு சுருக்கம்"
            className="royal-hero-card relative overflow-hidden rounded-2xl p-5 sm:p-6"
          >
            {/* Subtle Flowing Golden Wave Lines */}
            <svg
              aria-hidden="true"
              viewBox="0 0 600 220"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-30"
            >
              <defs>
                <linearGradient id="heroWaveGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#F3D59B" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#D4A359" stopOpacity="0.05" />
                </linearGradient>
              </defs>
              <path
                d="M0 165 C140 110, 260 215, 410 135 C500 88, 555 110, 600 72"
                fill="none"
                stroke="url(#heroWaveGrad)"
                strokeWidth="2"
              />
              <path
                d="M0 190 C160 130, 285 225, 450 155 C520 126, 568 138, 600 106"
                fill="none"
                stroke="url(#heroWaveGrad)"
                strokeWidth="1.4"
              />
              <path
                d="M120 220 C240 165, 360 195, 600 135"
                fill="none"
                stroke="url(#heroWaveGrad)"
                strokeWidth="1"
              />
            </svg>

            <div className="relative z-10 flex flex-col gap-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4A359]/45 bg-[#2B0C0E]/60 px-3 py-0.5 text-[11px] font-bold text-[#F3D59B]">
                    {getCollectionTypeLabel(collectionType)} • {cycle.maatham}{' '}
                    {cycle.varudam}
                  </span>
                  <h2 className="mt-2.5 text-xs font-bold tracking-wide text-[#D8C3B0]">
                    மொத்த இருப்பு / பாக்கி (Total Balance)
                  </h2>
                  <div className="mt-1 text-3xl font-extrabold tracking-tight text-[#F3D59B] tabular-nums sm:text-4xl">
                    {formatINR(totals.totalRemaining)}
                  </div>
                  <p className="mt-1 text-xs text-[#D8C3B0] tabular-nums">
                    மொத்த கடன் தொகை: {formatINR(totals.totalPrincipal)} • கணக்குகள்:{' '}
                    {totals.counts.total}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4A359]/45 bg-[#D4A359]/20 px-3 py-1 text-xs font-extrabold text-[#F3D59B] tabular-nums">
                    <TrendingUp className="h-3.5 w-3.5 text-[#F3D59B]" />
                    <span>{collectionPercent}% வசூல்</span>
                  </span>
                  <button
                    type="button"
                    onClick={onOpenLedger}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F3D59B] underline decoration-[#D4A359]/60 underline-offset-4 transition hover:text-white"
                  >
                    <span>முழுப் பதிவேடு காண்க</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Bottom Split Stats */}
              <div className="grid grid-cols-2 gap-3 border-t border-[#D4A359]/25 pt-4">
                <div className="rounded-xl border border-[#D4A359]/25 bg-[#2B0C0E]/55 px-3.5 py-2.5">
                  <div className="text-[11px] font-semibold text-[#D8C3B0]">
                    நடப்பு வசூல் (Collected)
                  </div>
                  <div className="mt-0.5 text-lg font-extrabold text-[#4ADE80] tabular-nums sm:text-xl">
                    {formatINR(totals.totalCollected)}
                  </div>
                </div>
                <div className="rounded-xl border border-[#D4A359]/25 bg-[#2B0C0E]/55 px-3.5 py-2.5">
                  <div className="text-[11px] font-semibold text-[#D8C3B0]">
                    நிலுவைத் தொகை (Pending)
                  </div>
                  <div className="mt-0.5 text-lg font-extrabold text-[#F3D59B] tabular-nums sm:text-xl">
                    {formatINR(totals.totalRemaining)}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Circular Quick-Action Row */}
          <section
            aria-label="விரைவு செயல்கள்"
            className="royal-card rounded-2xl p-4"
          >
            <div className="grid grid-cols-5 gap-2">
              {quickActions.map((act) => {
                const Icon = act.icon;
                return (
                  <button
                    key={act.label}
                    type="button"
                    onClick={act.onClick}
                    className="group flex flex-col items-center gap-2 rounded-xl py-1.5 text-center transition hover:bg-[#2B0C0E]/45"
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#D4A359]/60 bg-[#2B0C0E] text-[#F3D59B] shadow-md transition group-hover:scale-105 group-hover:border-[#F3D59B] group-hover:bg-gradient-to-br group-hover:from-[#D4A359] group-hover:to-[#F3D59B] group-hover:text-[#2B0C0E] sm:h-12 sm:w-12">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="text-[10px] font-bold leading-tight text-[#FAF3E8] sm:text-xs">
                      {act.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Collection Growth Chart (நிதி வளர்ச்சி) */}
          <section
            aria-label="நிதி வளர்ச்சி வரைபடம்"
            className="royal-card rounded-2xl p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-[#F3D59B]">
                  நிதி வளர்ச்சி (தவணை வாரியான வசூல்)
                </h3>
                <p className="mt-0.5 text-[11px] text-[#D8C3B0]">
                  {collectionType === 'monthly'
                    ? '5 மாத தவணைக் கட்டங்களின் வசூல் போக்கு'
                    : '15 வார தவணைக் கட்டங்களின் வசூல் போக்கு'}
                </p>
              </div>
              <span className="rounded-lg border border-[#D4A359]/30 bg-[#2B0C0E]/70 px-2.5 py-1 text-[11px] font-bold text-[#F3D59B] tabular-nums">
                மொத்தம்: {formatINR(totals.totalCollected)}
              </span>
            </div>

            <div className="mt-4">
              <svg
                viewBox={`0 0 ${chartSeries.width} ${chartSeries.height}`}
                className="h-44 w-full overflow-visible"
                role="img"
                aria-label="வசூல் வளர்ச்சி வரைபடம்"
              >
                <defs>
                  <linearGradient id="goldAreaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#D4A359" stopOpacity="0.48" />
                    <stop offset="100%" stopColor="#D4A359" stopOpacity="0.02" />
                  </linearGradient>
                  <linearGradient id="goldLineStroke" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#D4A359" />
                    <stop offset="50%" stopColor="#F3D59B" />
                    <stop offset="100%" stopColor="#D4A359" />
                  </linearGradient>
                </defs>

                {/* Subtle Horizontal Guide Lines */}
                {[0.25, 0.5, 0.75, 1].map((frac) => {
                  const y =
                    chartSeries.padY +
                    (chartSeries.height - chartSeries.padY * 2) * frac;
                  return (
                    <line
                      key={frac}
                      x1="12"
                      y1={y}
                      x2={chartSeries.width - 12}
                      y2={y}
                      stroke="rgba(212, 163, 89, 0.16)"
                      strokeDasharray="4 4"
                    />
                  );
                })}

                {chartSeries.areaPath && (
                  <path d={chartSeries.areaPath} fill="url(#goldAreaFill)" />
                )}

                {chartSeries.linePath && (
                  <path
                    d={chartSeries.linePath}
                    fill="none"
                    stroke="url(#goldLineStroke)"
                    strokeWidth="2.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {chartSeries.coords.map((pt) => (
                  <g key={pt.label}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={pt.val > 0 ? 4.2 : 2.5}
                      fill={pt.val > 0 ? '#F3D59B' : '#D4A359'}
                      stroke="#2B0C0E"
                      strokeWidth="1.5"
                    >
                      <title>{`கட்டம் ${pt.label}: ${formatINR(pt.val)}`}</title>
                    </circle>
                    <text
                      x={pt.x}
                      y={chartSeries.height - 2}
                      textAnchor="middle"
                      fill="#CBB299"
                      fontSize="10"
                      fontWeight="700"
                    >
                      #{pt.label}
                    </text>
                  </g>
                ))}
              </svg>

              {!chartSeries.hasData && (
                <p className="mt-1 text-center text-[11px] text-[#CBB299]">
                  தவணை வசூல் பதிவுகள் சேர்க்கப்பட்டதும் வளர்ச்சி வளைவு தானாகப் புதுப்பிக்கப்படும் (₹0 ஆரம்ப நிலை)
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Right Side Panel */}
        <div className="space-y-5 xl:col-span-4">
          {/* Collection Completion Donut Ring (வசூல் நிறைவு) */}
          <section
            aria-label="வசூல் நிறைவு விகிதம்"
            className="royal-card rounded-2xl p-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#F3D59B]">
                வசூல் நிறைவு
              </h3>
              <span className="text-[11px] font-bold text-[#D8C3B0]">
                {countsLabel(totals)}
              </span>
            </div>

            <div className="mt-4 flex items-center gap-4">
              <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
                <svg className="h-28 w-28 -rotate-90" viewBox="0 0 112 112">
                  <defs>
                    <linearGradient id="ringGoldGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#D4A359" />
                      <stop offset="100%" stopColor="#F3D59B" />
                    </linearGradient>
                  </defs>
                  <circle
                    cx="56"
                    cy="56"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(212, 163, 89, 0.18)"
                    strokeWidth="10"
                  />
                  <circle
                    cx="56"
                    cy="56"
                    r={ringRadius}
                    fill="none"
                    stroke="url(#ringGoldGrad)"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-500"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-xl font-extrabold text-[#F3D59B] tabular-nums">
                    {collectionPercent}%
                  </span>
                  <span className="text-[10px] font-bold text-[#D8C3B0]">
                    நிறைவு
                  </span>
                </div>
              </div>

              <div className="min-w-0 flex-1 space-y-2 text-xs tabular-nums">
                <div className="flex items-center justify-between border-b border-[#D4A359]/15 pb-1.5">
                  <span className="text-[#D8C3B0]">முடிந்தது</span>
                  <span className="font-extrabold text-[#4ADE80]">
                    {totals.counts.settled}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-[#D4A359]/15 pb-1.5">
                  <span className="text-[#D8C3B0]">நடப்பில்</span>
                  <span className="font-extrabold text-[#F3D59B]">
                    {totals.counts.active}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#D8C3B0]">தவணை கடந்தது</span>
                  <span className="font-extrabold text-[#FCA5A5]">
                    {totals.counts.overdue}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Today's Summary (இன்றைய சுருக்கம்) */}
          <section
            aria-label="இன்றைய சுருக்கம்"
            className="royal-card rounded-2xl p-5"
          >
            <h3 className="text-sm font-extrabold text-[#F3D59B]">
              இன்றைய சுருக்கம்
            </h3>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#22C55E]/30 bg-[#2B0C0E]/70 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#D8C3B0]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#4ADE80]" />
                  <span>நடப்பு வசூல்</span>
                </div>
                <div className="mt-1.5 text-lg font-extrabold text-[#4ADE80] tabular-nums">
                  {formatINR(todayCollected)}
                </div>
                <div className="mt-0.5 text-[10px] text-[#CBB299] tabular-nums">
                  இன்று ({formatDisplayDate(todayIso)})
                </div>
              </div>

              <div className="rounded-xl border border-[#D4A359]/35 bg-[#2B0C0E]/70 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#D8C3B0]">
                  <Clock className="h-3.5 w-3.5 text-[#F3D59B]" />
                  <span>நிலுவைத் தொகை</span>
                </div>
                <div className="mt-1.5 text-lg font-extrabold text-[#F3D59B] tabular-nums">
                  {formatINR(totals.totalRemaining)}
                </div>
                <div className="mt-0.5 text-[10px] text-[#CBB299] tabular-nums">
                  {totals.counts.active + totals.counts.dueSoon + totals.counts.overdue}{' '}
                  கணக்குகள்
                </div>
              </div>
            </div>
          </section>

          {/* Recent Transactions (சமீபத்திய பரிவர்த்தனைகள்) */}
          <section
            aria-label="சமீபத்திய பரிவர்த்தனைகள்"
            className="royal-card rounded-2xl p-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#F3D59B]">
                சமீபத்திய பரிவர்த்தனைகள்
              </h3>
              <button
                type="button"
                onClick={onOpenTransactions}
                className="text-[11px] font-bold text-[#D4A359] hover:text-[#F3D59B]"
              >
                அனைத்தும் காண்க
              </button>
            </div>

            {recentTransactions.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-[#D4A359]/30 bg-[#2B0C0E]/55 px-4 py-6 text-center text-xs text-[#D8C3B0]">
                இன்னும் வசூல் பரிவர்த்தனைகள் எதுவும் பதிவு செய்யப்படவில்லை
              </div>
            ) : (
              <div className="mt-3 space-y-2.5">
                {recentTransactions.map((tx) => (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => onSelectBorrower(tx.loanId)}
                    className="flex w-full items-center justify-between gap-2.5 rounded-xl border border-[#D4A359]/20 bg-[#2B0C0E]/65 px-3 py-2.5 text-left transition hover:border-[#D4A359]/55 hover:bg-[#361013]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D4A359]/60 bg-[#421518] text-xs font-extrabold text-[#F3D59B]">
                        {tx.borrowerName.trim().slice(0, 1) || 'க'}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-[#FAF3E8]">
                          {tx.borrowerName}
                        </div>
                        <div className="mt-0.5 text-[10px] text-[#CBB299] tabular-nums">
                          {formatDisplayDate(tx.dateIso)} • கட்டம் #{tx.slotNumber}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-right tabular-nums">
                      <div className="text-xs font-extrabold text-[#FAF3E8]">
                        {tx.isPaid ? formatINR(tx.amount) : '₹0'}
                      </div>
                      <span
                        className={`mt-0.5 inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                          tx.isPaid
                            ? 'border-[#22C55E]/35 bg-[#22C55E]/15 text-[#4ADE80]'
                            : 'border-[#D4A359]/40 bg-[#D4A359]/15 text-[#F3D59B]'
                        }`}
                      >
                        {tx.isPaid ? 'செலுத்தியது' : 'நிலுவை'}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function countsLabel(totals: AggregateTotals): string {
  return `${totals.counts.total} கணக்குகள்`;
}
