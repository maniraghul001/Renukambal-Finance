import {
  Briefcase,
  Calendar,
  Check,
  Copy,
  Edit2,
  MapPin,
  MessageCircle,
  Phone,
  PlusCircle,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  CollectionCycle,
  CycleLedgerEntry,
  EntrySummary,
  LoanRecord,
  LoanStatusKey,
} from '../types/ledger';
import {
  buildReminderMessageText,
  buildWhatsAppReminderUrl,
  calculateEntrySummary,
  formatDisplayDate,
  formatINR,
  getCollectionTypeLabel,
  getCycleDisplayTitle,
  getExpectedInstallmentAmount,
  getLoanDurationLabel,
  getSlotCount,
} from '../utils/calculations';
import { StatusBadge } from './StatusBadge';

interface BorrowerDetailDrawerProps {
  loan: LoanRecord;
  activeCycle: CollectionCycle;
  activeEntry: CycleLedgerEntry;
  activeSummary: EntrySummary;
  status: LoanStatusKey;
  cycles: CollectionCycle[];
  entriesByCycle: Record<string, Record<string, CycleLedgerEntry>>;
  onSelectCycle: (cycleId: string) => void;
  onOpenSlot: (loanId: string, slotNumber: number) => void;
  onEditLoan: (loan: LoanRecord) => void;
  onDeleteLoan: (loan: LoanRecord) => void;
  onClose: () => void;
}

export function BorrowerDetailDrawer({
  loan,
  activeCycle,
  activeEntry,
  activeSummary,
  status,
  cycles,
  entriesByCycle,
  onSelectCycle,
  onOpenSlot,
  onEditLoan,
  onDeleteLoan,
  onClose,
}: BorrowerDetailDrawerProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const [copiedReminder, setCopiedReminder] = useState(false);

  const slotCount = getSlotCount(loan.collectionType);
  const cycleTitle =
    loan.collectionType === 'monthly'
      ? `${activeCycle.maatham} ${activeCycle.varudam} (மாதாந்திரம்)`
      : getCycleDisplayTitle(activeCycle);
  const reminderMessage = buildReminderMessageText(loan, activeSummary, cycleTitle);
  const whatsappUrl = buildWhatsAppReminderUrl(loan, activeSummary, cycleTitle);

  const handleCopyReminder = async () => {
    try {
      await navigator.clipboard.writeText(reminderMessage);
      setCopiedReminder(true);
      setTimeout(() => setCopiedReminder(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const nextPendingSlot =
    activeEntry.slots.find((s) => s.amount === null && s.status === 'pending')
      ?.slotNumber ?? 1;

  const progressPercent =
    activeSummary.openingBalance > 0
      ? Math.min(
          100,
          Math.round(
            (activeSummary.totalCollected / activeSummary.openingBalance) * 100
          )
        )
      : 100;

  const sortedCycles = [...cycles].sort((a, b) => b.orderIndex - a.orderIndex);
  const historyRows = sortedCycles
    .map((c) => {
      const entry = entriesByCycle[c.id]?.[loan.id];
      if (!entry) return null;
      return {
        cycle: c,
        entry,
        summary: calculateEntrySummary(entry),
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${loan.borrowerName} விவரம்`}
      className="fixed inset-0 z-50 flex items-end justify-end bg-black/65 backdrop-blur-xs sm:items-stretch"
      onClick={onClose}
    >
      <div
        className="animate-drawer-up sm:animate-drawer-right flex h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border-t border-[#D4A359]/40 bg-[#421518] text-[#FAF3E8] shadow-2xl sm:h-full sm:max-w-lg sm:rounded-none sm:border-t-0 sm:border-l"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#D4A359]/25 bg-[#361013] px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-[#D4A359] px-2 py-0.5 text-xs font-extrabold text-[#2B0C0E] tabular-nums">
                {loan.loanNumber}
              </span>
              <span className="rounded border border-[#D4A359]/40 bg-[#2B0C0E] px-2 py-0.5 text-[11px] font-bold text-[#F3D59B]">
                {getCollectionTypeLabel(loan.collectionType)}
              </span>
              <StatusBadge status={status} compact />
            </div>
            <h2 className="mt-1.5 text-xl font-extrabold text-[#FAF3E8]">
              {loan.borrowerName}
            </h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-[#D8C3B0]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#D4A359]" />
              <span>{loan.areaStreet}</span>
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

        {/* Body */}
        <div className="ledger-scroll flex-1 overflow-y-auto p-5 space-y-4">
          {/* Quick Contact Actions */}
          <div className="flex flex-wrap gap-2">
            {loan.phone ? (
              <a
                href={`tel:${loan.phone.replace(/\s+/g, '')}`}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#D4A359]/30 bg-[#2B0C0E]/80 px-3.5 py-2.5 text-xs font-bold text-[#FAF3E8] transition hover:border-[#D4A359] tabular-nums"
              >
                <Phone className="h-4 w-4 text-[#D4A359]" />
                <span>{loan.phone}</span>
              </a>
            ) : (
              <div className="inline-flex flex-1 items-center justify-center rounded-xl border border-[#D4A359]/20 bg-[#2B0C0E]/50 px-3.5 py-2.5 text-xs text-[#CBB299]">
                செல் எண் இல்லை
              </div>
            )}

            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#D4A359]/45 bg-[#D4A359]/15 px-3.5 py-2.5 text-xs font-bold text-[#F3D59B] transition hover:bg-[#D4A359]/25"
              >
                <MessageCircle className="h-4 w-4 text-[#F3D59B]" />
                <span>WhatsApp நினைவூட்டல்</span>
              </a>
            )}

            <button
              type="button"
              onClick={handleCopyReminder}
              title="தமிழ் நினைவூட்டல் செய்தியை நகலெடு"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D4A359]/30 bg-[#2B0C0E]/80 px-3 py-2.5 text-xs font-bold text-[#FAF3E8] transition hover:border-[#D4A359]"
            >
              {copiedReminder ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#4ADE80]" />
                  <span className="text-[#4ADE80]">நகலெடுக்கப்பட்டது</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#D4A359]" />
                  <span>செய்தி நகலெடு</span>
                </>
              )}
            </button>
          </div>

          {/* Active Cycle Balance Card */}
          <div className="rounded-xl border border-[#D4A359]/30 bg-[#2B0C0E]/75 p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#F3D59B]">
                நடப்பு சுழற்சி: {cycleTitle}
              </span>
              <span className="font-bold text-[#4ADE80] tabular-nums">
                {progressPercent}% வசூல்
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-3 gap-2 rounded-lg border border-[#D4A359]/20 bg-[#361013] p-2.5 text-center">
              <div>
                <div className="text-[11px] font-semibold text-[#D8C3B0]">முன்பாக்கி</div>
                <div className="text-sm font-bold text-[#FAF3E8] tabular-nums">
                  {formatINR(activeSummary.openingBalance)}
                </div>
              </div>
              <div className="border-x border-[#D4A359]/20">
                <div className="text-[11px] font-semibold text-[#4ADE80]">வரவு</div>
                <div className="text-sm font-bold text-[#4ADE80] tabular-nums">
                  {formatINR(activeSummary.totalCollected)}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-[#F3D59B]">
                  {activeSummary.isOverpaid ? 'அதிக வரவு' : 'பாக்கி'}
                </div>
                <div
                  className={`text-sm font-extrabold tabular-nums ${
                    activeSummary.remainingBalance === 0
                      ? 'text-[#4ADE80]'
                      : 'text-[#F3D59B]'
                  }`}
                >
                  {activeSummary.isOverpaid
                    ? `+${formatINR(activeSummary.overpaidAmount)}`
                    : formatINR(activeSummary.remainingBalance)}
                </div>
              </div>
            </div>

            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#421518]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#D4A359] to-[#F3D59B] transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSlot(loan.id, nextPendingSlot);
              }}
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-[#D4A359] to-[#F3D59B] px-3.5 py-2 text-xs font-extrabold text-[#2B0C0E] transition hover:brightness-105"
            >
              <PlusCircle className="h-4 w-4" />
              <span>கட்டம் {nextPendingSlot}-இல் வரவு பதியவும்</span>
            </button>
          </div>

          {/* Loan Metadata Grid */}
          <div className="rounded-xl border border-[#D4A359]/25 bg-[#2B0C0E]/75 p-4">
            <h3 className="mb-3 text-xs font-bold tracking-wide text-[#F3D59B]">
              கடன் &amp; வாடிக்கையாளர் விவரங்கள்
            </h3>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-[#CBB299]">தொழில் - வேலை</dt>
                <dd className="mt-0.5 flex items-center gap-1.5 font-bold text-[#FAF3E8]">
                  <Briefcase className="h-3.5 w-3.5 text-[#D4A359]" />
                  <span>{loan.occupation || '—'}</span>
                </dd>
              </div>
              <div>
                <dt className="text-[#CBB299]">கடன் தொகை</dt>
                <dd className="mt-0.5 font-bold text-[#FAF3E8] tabular-nums">
                  {formatINR(loan.principalAmount)}
                </dd>
              </div>
              <div>
                <dt className="text-[#CBB299]">கடன் பெற்ற தேதி</dt>
                <dd className="mt-0.5 flex items-center gap-1.5 font-semibold text-[#FAF3E8] tabular-nums">
                  <Calendar className="h-3.5 w-3.5 text-[#D4A359]" />
                  <span>{formatDisplayDate(loan.startDate)}</span>
                </dd>
              </div>
              <div>
                <dt className="text-[#CBB299]">கடன் முடிவு தேதி</dt>
                <dd className="mt-0.5 flex items-center gap-1.5 font-semibold text-[#FAF3E8] tabular-nums">
                  <Calendar className="h-3.5 w-3.5 text-[#F3D59B]" />
                  <span>{formatDisplayDate(loan.endDate)}</span>
                </dd>
              </div>
              <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#D4A359]/20 pt-2">
                <div>
                  <dt className="text-[#CBB299]">ந.புள்ளி / நடப்பு பாக்கி (ஆரம்ப நிலை)</dt>
                  <dd className="mt-0.5 font-bold text-[#F3D59B] tabular-nums">
                    {formatINR(loan.initialBalance)}
                  </dd>
                </div>
                <div className="text-right">
                  <dt className="text-[#D8C3B0]">{getLoanDurationLabel(loan.collectionType)}</dt>
                  <dd className="mt-0.5 font-bold text-[#4ADE80] tabular-nums">
                    தவணை: {formatINR(getExpectedInstallmentAmount(loan.principalAmount, loan.collectionType))} ({slotCount} கட்டம்)
                  </dd>
                </div>
              </div>
            </dl>
          </div>

          {/* Cycle History */}
          <div className="rounded-xl border border-[#D4A359]/25 bg-[#2B0C0E]/75 p-4">
            <h3 className="mb-3 text-xs font-bold tracking-wide text-[#F3D59B]">
              சுழற்சி வாரியான வசூல் வரலாறு ({historyRows.length})
            </h3>
            <div className="space-y-2">
              {historyRows.map(({ cycle, summary }) => {
                const isCurrent = cycle.id === activeCycle.id;
                return (
                  <button
                    key={cycle.id}
                    type="button"
                    onClick={() => {
                      onSelectCycle(cycle.id);
                      onClose();
                    }}
                    className={`w-full rounded-lg border p-3 text-left transition ${
                      isCurrent
                        ? 'border-[#F3D59B] bg-[#4E191D]'
                        : 'border-[#D4A359]/25 bg-[#361013] hover:border-[#D4A359]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-[#FAF3E8]">
                        {loan.collectionType === 'monthly'
                          ? `${cycle.maatham} ${cycle.varudam}`
                          : getCycleDisplayTitle(cycle)}
                      </span>
                      <span className="text-[11px] text-[#F3D59B] tabular-nums">
                        {summary.paidSlotCount}/{slotCount} தவணைகள்
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] tabular-nums">
                      <span className="text-[#D8C3B0]">
                        முன்பாக்கி: {formatINR(summary.openingBalance)}
                      </span>
                      <span className="font-bold text-[#4ADE80]">
                        வரவு: {formatINR(summary.totalCollected)}
                      </span>
                      <span className="font-bold text-[#F3D59B]">
                        பாக்கி: {formatINR(summary.remainingBalance)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-2 border-t border-[#D4A359]/25 bg-[#361013] px-5 py-3.5">
          <button
            type="button"
            onClick={() => {
              onClose();
              onDeleteLoan(loan);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/15 px-3 py-2 text-xs font-bold text-[#FCA5A5] transition hover:bg-[#EF4444]/25"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>கடன் நீக்கு</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onEditLoan(loan);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4A359]/50 bg-[#2B0C0E] px-4 py-2 text-xs font-bold text-[#F3D59B] transition hover:border-[#F3D59B]"
          >
            <Edit2 className="h-3.5 w-3.5 text-[#D4A359]" />
            <span>விவரம் திருத்து</span>
          </button>
        </div>
      </div>
    </div>
  );
}
