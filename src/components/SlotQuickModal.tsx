import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Trash2, X } from 'lucide-react';
import { CollectionSlot, CycleLedgerEntry, LoanRecord, SlotStatus } from '../types/ledger';
import {
  calculateEntrySummary,
  formatINR,
  formatNumberIN,
  getExpectedInstallmentAmount,
  getSlotCount,
} from '../utils/calculations';

interface SlotQuickModalProps {
  loan: LoanRecord;
  entry: CycleLedgerEntry;
  initialSlotNumber: number;
  onSaveSlot: (loanId: string, updatedSlot: CollectionSlot) => void;
  onClose: () => void;
}

const PRESET_AMOUNTS = [500, 1000, 1500, 2000, 2500, 5000];

const SLOT_STATUS_OPTIONS: Array<{ value: SlotStatus; label: string; activeClass: string }> = [
  {
    value: 'paid',
    label: 'வசூல்',
    activeClass: 'border-[#22C55E]/55 bg-[#22C55E]/20 text-[#4ADE80]',
  },
  {
    value: 'partial',
    label: 'பகுதி வரவு',
    activeClass: 'border-dashed border-[#D4A359] bg-[#D4A359]/20 text-[#F3D59B]',
  },
  {
    value: 'missed',
    label: 'தவறியது',
    activeClass: 'border-[#EF4444]/55 bg-[#EF4444]/20 text-[#FCA5A5]',
  },
  {
    value: 'pending',
    label: 'நிலுவை',
    activeClass: 'border-[#D4A359]/45 bg-[#2B0C0E] text-[#FAF3E8]',
  },
];

export function SlotQuickModal({
  loan,
  entry,
  initialSlotNumber,
  onSaveSlot,
  onClose,
}: SlotQuickModalProps) {
  const slotCount = getSlotCount(loan.collectionType);
  const expectedInstallment = getExpectedInstallmentAmount(
    loan.principalAmount,
    loan.collectionType
  );
  const [slotNumber, setSlotNumber] = useState(
    Math.min(slotCount, Math.max(1, initialSlotNumber))
  );
  const currentSlot = entry.slots.find((s) => s.slotNumber === slotNumber) ?? {
    slotNumber,
    amount: null,
    status: 'pending' as SlotStatus,
  };

  const [amountInput, setAmountInput] = useState<string>(
    currentSlot.amount !== null ? String(currentSlot.amount) : ''
  );
  const [status, setStatus] = useState<SlotStatus>(currentSlot.status);
  const [date, setDate] = useState<string>(
    currentSlot.date ?? new Date().toISOString().slice(0, 10)
  );
  const [note, setNote] = useState<string>(currentSlot.note ?? '');
  const amountInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setSlotNumber(Math.min(slotCount, Math.max(1, initialSlotNumber)));
  }, [initialSlotNumber, slotCount]);

  useEffect(() => {
    const slot = entry.slots.find((s) => s.slotNumber === slotNumber);
    setAmountInput(slot && slot.amount !== null ? String(slot.amount) : '');
    setStatus(slot?.status ?? 'pending');
    setDate(slot?.date ?? new Date().toISOString().slice(0, 10));
    setNote(slot?.note ?? '');
  }, [slotNumber, entry]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      const target = e.target as HTMLElement | null;
      const isTextLike =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';

      if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        setSlotNumber((prev) => Math.max(1, prev - 1));
      } else if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        setSlotNumber((prev) => Math.min(slotCount, prev + 1));
      } else if (!isTextLike && e.key === 'ArrowLeft') {
        e.preventDefault();
        setSlotNumber((prev) => Math.max(1, prev - 1));
      } else if (!isTextLike && e.key === 'ArrowRight') {
        e.preventDefault();
        setSlotNumber((prev) => Math.min(slotCount, prev + 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, slotCount]);

  const parsedAmount = amountInput.trim() === '' ? null : Math.max(0, Number(amountInput) || 0);

  const previewSlots = entry.slots.map((s) =>
    s.slotNumber === slotNumber
      ? { ...s, amount: parsedAmount, status }
      : s
  );
  const previewSummary = calculateEntrySummary({
    openingBalance: entry.openingBalance,
    slots: previewSlots,
  });

  const otherSlotsCollected = entry.slots
    .filter((s) => s.slotNumber !== slotNumber)
    .reduce((sum, s) => sum + (s.amount ?? 0), 0);
  const balanceBeforeThisSlot = Math.max(0, entry.openingBalance - otherSlotsCollected);

  const buildSlotPayload = (): CollectionSlot => {
    let effectiveStatus = status;
    if (parsedAmount !== null && parsedAmount > 0 && status === 'pending') {
      effectiveStatus = 'paid';
    } else if ((parsedAmount === null || parsedAmount === 0) && status === 'paid') {
      effectiveStatus = 'pending';
    }
    return {
      slotNumber,
      amount: parsedAmount,
      date: parsedAmount !== null || effectiveStatus === 'missed' ? date : undefined,
      note: note.trim() || undefined,
      status: effectiveStatus,
    };
  };

  const handleSave = (advanceNext: boolean) => {
    onSaveSlot(loan.id, buildSlotPayload());
    if (advanceNext && slotNumber < slotCount) {
      setSlotNumber((prev) => prev + 1);
      setTimeout(() => amountInputRef.current?.focus(), 20);
    } else {
      onClose();
    }
  };

  const handleClear = () => {
    onSaveSlot(loan.id, {
      slotNumber,
      amount: null,
      status: 'pending',
    });
    setAmountInput('');
    setStatus('pending');
    setNote('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="கட்ட வசூல் பதிவு"
      className="fixed inset-0 z-50 flex items-end justify-end bg-black/65 backdrop-blur-xs sm:items-stretch"
      onClick={onClose}
    >
      <div
        className="animate-drawer-up sm:animate-drawer-right flex h-[90vh] w-full flex-col overflow-hidden rounded-t-2xl border-t border-[#D4A359]/40 bg-[#421518] text-[#FAF3E8] shadow-2xl sm:h-full sm:max-w-md sm:rounded-none sm:border-t-0 sm:border-l"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#D4A359]/25 bg-[#361013] px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-[#D4A359] px-2 py-0.5 text-xs font-extrabold text-[#2B0C0E] tabular-nums">
                {loan.loanNumber}
              </span>
              <span className="truncate text-xs font-semibold text-[#D8C3B0]">
                {loan.areaStreet}
              </span>
            </div>
            <h2 className="mt-1 truncate text-lg font-bold text-[#FAF3E8]">
              {loan.borrowerName}
            </h2>
            <p className="text-[11px] font-medium text-[#CBB299]">
              கட்டம் {slotNumber} / {slotCount} •{' '}
              <span className="hidden sm:inline">Alt + ←/→ அல்லது Tab மூலம் நகரலாம்</span>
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

        <div className="ledger-scroll flex-1 overflow-y-auto p-5 space-y-4">
          {/* Quick Slot Selector Strip */}
          <div>
            <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#D8C3B0]">
              <span>கட்டத்தைத் தேர்ந்தெடுக்கவும் (1–{slotCount})</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={slotNumber <= 1}
                  onClick={() => setSlotNumber((p) => Math.max(1, p - 1))}
                  title="முந்தைய கட்டம்"
                  className="rounded border border-[#D4A359]/30 bg-[#2B0C0E] p-1 text-[#FAF3E8] hover:border-[#D4A359] disabled:opacity-35"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                </button>
                <span className="px-1.5 font-bold text-[#F3D59B] tabular-nums">
                  {slotNumber} / {slotCount}
                </span>
                <button
                  type="button"
                  disabled={slotNumber >= slotCount}
                  onClick={() => setSlotNumber((p) => Math.min(slotCount, p + 1))}
                  title="அடுத்த கட்டம்"
                  className="rounded border border-[#D4A359]/30 bg-[#2B0C0E] p-1 text-[#FAF3E8] hover:border-[#D4A359] disabled:opacity-35"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {entry.slots.slice(0, slotCount).map((s) => {
                const isSelected = s.slotNumber === slotNumber;
                const hasAmount = s.amount !== null && s.amount > 0;
                const isMissed = s.status === 'missed';
                return (
                  <button
                    key={s.slotNumber}
                    type="button"
                    onClick={() => setSlotNumber(s.slotNumber)}
                    className={`rounded-lg border px-1.5 py-1.5 text-center transition tabular-nums ${
                      isSelected
                        ? 'border-[#F3D59B] bg-gradient-to-br from-[#D4A359] to-[#F3D59B] text-[#2B0C0E] shadow-xs'
                        : hasAmount
                        ? 'border-[#22C55E]/40 bg-[#22C55E]/15 text-[#86EFAC] hover:border-[#22C55E]'
                        : isMissed
                        ? 'border-[#EF4444]/40 bg-[#EF4444]/15 text-[#FCA5A5] hover:border-[#EF4444]'
                        : 'border-[#D4A359]/25 bg-[#2B0C0E] text-[#D8C3B0] hover:border-[#D4A359] hover:text-[#FAF3E8]'
                    }`}
                  >
                    <div className="text-[10px] font-bold opacity-80">#{s.slotNumber}</div>
                    <div className="text-[11px] font-extrabold leading-tight">
                      {hasAmount
                        ? formatNumberIN(s.amount ?? 0)
                        : isMissed
                        ? 'தவறி'
                        : '—'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Balance Strip */}
          <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#D4A359]/30 bg-[#2B0C0E]/80 p-3 text-center">
            <div>
              <div className="text-[11px] font-semibold text-[#D8C3B0]">முன்பாக்கி</div>
              <div className="mt-0.5 text-sm font-bold text-[#FAF3E8] tabular-nums">
                {formatINR(previewSummary.openingBalance)}
              </div>
            </div>
            <div className="border-x border-[#D4A359]/20">
              <div className="text-[11px] font-semibold text-[#4ADE80]">மொத்த வரவு</div>
              <div className="mt-0.5 text-sm font-bold text-[#4ADE80] tabular-nums">
                {formatINR(previewSummary.totalCollected)}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#F3D59B]">
                {previewSummary.isOverpaid ? 'அதிக வரவு' : 'புதிய பாக்கி'}
              </div>
              <div
                className={`mt-0.5 text-sm font-extrabold tabular-nums ${
                  previewSummary.remainingBalance === 0
                    ? 'text-[#4ADE80]'
                    : 'text-[#F3D59B]'
                }`}
              >
                {previewSummary.isOverpaid
                  ? `+${formatINR(previewSummary.overpaidAmount)}`
                  : formatINR(previewSummary.remainingBalance)}
              </div>
            </div>
          </div>

          {/* Amount Input & Preset Chips */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="slot-amount-input"
                className="text-xs font-bold text-[#F3D59B]"
              >
                வரவுத் தொகை (₹)
              </label>
              {balanceBeforeThisSlot > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setAmountInput(String(balanceBeforeThisSlot));
                    setStatus('paid');
                  }}
                  className="text-xs font-bold text-[#F3D59B] underline decoration-[#D4A359] underline-offset-2 hover:text-white"
                >
                  முழு பாக்கி ({formatINR(balanceBeforeThisSlot)}) நிரப்பு
                </button>
              )}
            </div>
            <input
              ref={amountInputRef}
              id="slot-amount-input"
              type="number"
              min="0"
              step="50"
              autoFocus
              value={amountInput}
              onChange={(e) => {
                const val = e.target.value;
                setAmountInput(val);
                if (Number(val) > 0 && (status === 'pending' || status === 'missed')) {
                  setStatus('paid');
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSave(false);
                }
              }}
              placeholder="0"
              className="w-full rounded-xl border border-[#D4A359]/35 bg-[#2B0C0E] px-4 py-2.5 text-xl font-bold text-[#FAF3E8] tabular-nums focus:border-[#F3D59B] focus:ring-2 focus:ring-[#D4A359]/30 focus:outline-none"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {expectedInstallment > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setAmountInput(String(expectedInstallment));
                    setStatus('paid');
                  }}
                  className="rounded-lg border border-[#F3D59B]/55 bg-[#D4A359]/20 px-2.5 py-1 text-xs font-extrabold text-[#F3D59B] tabular-nums transition hover:bg-[#D4A359]/30"
                >
                  1 தவணை ({formatINR(expectedInstallment)})
                </button>
              )}
              {PRESET_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => {
                    setAmountInput(String(amt));
                    setStatus('paid');
                  }}
                  className="rounded-lg border border-[#D4A359]/30 bg-[#2B0C0E] px-2.5 py-1 text-xs font-bold text-[#FAF3E8] tabular-nums transition hover:border-[#D4A359] hover:text-[#F3D59B]"
                >
                  + {formatINR(amt)}
                </button>
              ))}
            </div>
          </div>

          {/* Status & Date */}
          <div className="grid grid-cols-1 gap-3">
            <div>
              <span className="mb-1.5 block text-xs font-bold text-[#F3D59B]">
                கட்ட நிலை
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {SLOT_STATUS_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setStatus(opt.value);
                      if (opt.value === 'missed') {
                        setAmountInput('0');
                      }
                    }}
                    className={`rounded-lg border px-2 py-2 text-xs font-bold transition ${
                      status === opt.value
                        ? opt.activeClass
                        : 'border-[#D4A359]/25 bg-[#2B0C0E] text-[#CBB299] hover:border-[#D4A359]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="slot-date-input"
                className="mb-1.5 block text-xs font-bold text-[#F3D59B]"
              >
                வசூல் தேதி
              </label>
              <input
                id="slot-date-input"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-[#D4A359]/35 bg-[#2B0C0E] px-3 py-2 text-sm font-medium text-[#FAF3E8] tabular-nums focus:border-[#F3D59B] focus:outline-none"
              />
            </div>
          </div>

          {/* Note */}
          <div>
            <label
              htmlFor="slot-note-input"
              className="mb-1.5 block text-xs font-bold text-[#F3D59B]"
            >
              குறிப்பு (விருப்பம்)
            </label>
            <input
              id="slot-note-input"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="எ.கா: GPay மூலம் வரவு / அடுத்த வாரம் தருவதாகக் கூறினார்"
              className="w-full rounded-lg border border-[#D4A359]/35 bg-[#2B0C0E] px-3 py-2 text-sm text-[#FAF3E8] placeholder:text-[#A98B7A] focus:border-[#F3D59B] focus:outline-none"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D4A359]/25 bg-[#361013] px-5 py-3.5">
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/15 px-3 py-2 text-xs font-bold text-[#FCA5A5] transition hover:bg-[#EF4444]/25"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>அழி</span>
          </button>

          <div className="flex items-center gap-2">
            {slotNumber < slotCount && (
              <button
                type="button"
                onClick={() => handleSave(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4A359]/45 bg-[#2B0C0E] px-3.5 py-2 text-xs font-bold text-[#F3D59B] transition hover:border-[#F3D59B]"
              >
                <span>சேமி &amp; கட்டம் {slotNumber + 1}</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#D4A359]" />
              </button>
            )}
            <button
              type="button"
              onClick={() => handleSave(false)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#D4A359] to-[#F3D59B] px-4 py-2 text-xs font-extrabold text-[#2B0C0E] shadow-xs transition hover:brightness-105"
            >
              <Check className="h-3.5 w-3.5" />
              <span>சேமி</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
