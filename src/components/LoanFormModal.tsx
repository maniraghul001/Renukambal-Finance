import { useEffect, useState } from 'react';
import { Save, X } from 'lucide-react';
import { CollectionType, LoanRecord } from '../types/ledger';
import {
  calculateLoanEndDate,
  formatINR,
  getCollectionTypeLabel,
  getExpectedInstallmentAmount,
  getLoanDurationLabel,
  getLoanDurationMonths,
  getSlotCount,
} from '../utils/calculations';

interface LoanFormModalProps {
  existingLoan?: LoanRecord;
  collectionType: CollectionType;
  currentCycleOpeningBalance?: number;
  suggestedLoanNumber: string;
  onSave: (
    payload: Omit<LoanRecord, 'id' | 'createdAt'>,
    cycleOpeningBalance: number
  ) => void;
  onClose: () => void;
}

export function LoanFormModal({
  existingLoan,
  collectionType,
  currentCycleOpeningBalance,
  suggestedLoanNumber,
  onSave,
  onClose,
}: LoanFormModalProps) {
  const effectiveType: CollectionType = existingLoan?.collectionType ?? collectionType;
  const durationMonths = getLoanDurationMonths(effectiveType);
  const durationLabel = getLoanDurationLabel(effectiveType);
  const todayIso = new Date().toISOString().slice(0, 10);

  const [loanNumber, setLoanNumber] = useState(
    existingLoan?.loanNumber ?? suggestedLoanNumber
  );
  const [areaStreet, setAreaStreet] = useState(existingLoan?.areaStreet ?? '');
  const [borrowerName, setBorrowerName] = useState(existingLoan?.borrowerName ?? '');
  const [phone, setPhone] = useState(existingLoan?.phone ?? '');
  const [occupation, setOccupation] = useState(existingLoan?.occupation ?? '');
  const [startDate, setStartDate] = useState(existingLoan?.startDate ?? todayIso);
  const [endDate, setEndDate] = useState(
    existingLoan?.endDate ?? calculateLoanEndDate(todayIso, effectiveType)
  );
  const [endDateManuallyEdited, setEndDateManuallyEdited] = useState(false);
  const [principalAmount, setPrincipalAmount] = useState(
    existingLoan ? String(existingLoan.principalAmount) : ''
  );
  const [initialBalance, setInitialBalance] = useState(
    existingLoan ? String(existingLoan.initialBalance) : ''
  );
  const [cycleOpening, setCycleOpening] = useState(
    existingLoan
      ? String(currentCycleOpeningBalance ?? existingLoan.initialBalance)
      : ''
  );
  const [balanceManuallyEdited, setBalanceManuallyEdited] = useState(Boolean(existingLoan));
  const [searchTags, setSearchTags] = useState(existingLoan?.searchTags ?? '');
  const [error, setError] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleStartDateChange = (val: string) => {
    setStartDate(val);
    if (!endDateManuallyEdited && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
      setEndDate(calculateLoanEndDate(val, effectiveType));
    }
  };

  const expectedInstallment = getExpectedInstallmentAmount(
    Number(principalAmount) || 0,
    effectiveType
  );

  const handlePrincipalChange = (val: string) => {
    setPrincipalAmount(val);
    if (!balanceManuallyEdited) {
      setInitialBalance(val);
      setCycleOpening(val);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loanNumber.trim()) {
      setError('கடன் எண் அவசியம்.');
      return;
    }
    if (!borrowerName.trim()) {
      setError('கடன் பெற்றவர் பெயர் அவசியம்.');
      return;
    }
    if (!areaStreet.trim()) {
      setError('ஊர் - தெரு விவரம் அவசியம்.');
      return;
    }
    const principal = Math.max(0, Number(principalAmount) || 0);
    if (principal <= 0) {
      setError('சரியான கடன் தொகையை உள்ளிடவும்.');
      return;
    }
    const nabulli =
      initialBalance.trim() === '' ? principal : Math.max(0, Number(initialBalance) || 0);
    const munpakki =
      cycleOpening.trim() === '' ? nabulli : Math.max(0, Number(cycleOpening) || 0);

    onSave(
      {
        collectionType: effectiveType,
        loanNumber: loanNumber.trim(),
        areaStreet: areaStreet.trim(),
        borrowerName: borrowerName.trim(),
        phone: phone.trim(),
        occupation: occupation.trim() || 'வியாபாரம்',
        startDate,
        endDate,
        principalAmount: principal,
        initialBalance: nabulli,
        searchTags: searchTags.trim() || undefined,
      },
      munpakki
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={existingLoan ? 'கடன் விவரம் திருத்து' : 'புதிய கடன் சேர்'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1718]/50 p-3 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#E8DFD5] bg-[#FAF7F2] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E8DFD5] bg-[#F4ECE0] px-5 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-[#1F1718]">
              {existingLoan ? 'கடன் & வாடிக்கையாளர் விவரம் திருத்து' : 'புதிய கடன் பதிவு சேர்'}
            </h2>
            <span className="rounded-full border border-[#E5C77D] bg-[#FFF9EB] px-2.5 py-0.5 text-[11px] font-bold text-[#5B1424]">
              {getCollectionTypeLabel(effectiveType)} ({getSlotCount(effectiveType)} கட்டம்)
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="மூடு"
            className="rounded-lg p-1.5 text-[#655859] transition hover:bg-white hover:text-[#5B1424]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="max-h-[82vh] overflow-y-auto p-5 space-y-4">
          {error && (
            <div className="rounded-lg border border-[#DFAAB6] bg-[#FDF4F6] px-3.5 py-2 text-xs font-bold text-[#5B1424]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#1F1718]">
                கடன் எண் *
              </label>
              <input
                type="text"
                value={loanNumber}
                onChange={(e) => setLoanNumber(e.target.value)}
                placeholder={effectiveType === 'monthly' ? 'ML-101' : 'KL-101'}
                className="w-full rounded-lg border border-[#E8DFD5] bg-white px-3 py-2 text-sm font-bold text-[#5B1424] tabular-nums focus:border-[#5B1424] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#1F1718]">
                கடன் பெற்றவர் பெயர் *
              </label>
              <input
                type="text"
                value={borrowerName}
                onChange={(e) => setBorrowerName(e.target.value)}
                placeholder="எ.கா: வேல்முருகன் பழனி"
                className="w-full rounded-lg border border-[#E8DFD5] bg-white px-3 py-2 text-sm font-medium text-[#1F1718] focus:border-[#5B1424] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-[#1F1718]">
                ஊர் - தெரு *
              </label>
              <input
                type="text"
                value={areaStreet}
                onChange={(e) => setAreaStreet(e.target.value)}
                placeholder="எ.கா: மதுரை - மேல மாசி வீதி"
                className="w-full rounded-lg border border-[#E8DFD5] bg-white px-3 py-2 text-sm font-medium text-[#1F1718] focus:border-[#5B1424] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#1F1718]">
                செல் நம்பர்
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="98421 00000"
                className="w-full rounded-lg border border-[#E8DFD5] bg-white px-3 py-2 text-sm font-medium text-[#1F1718] tabular-nums focus:border-[#5B1424] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#1F1718]">
                தொழில் - வேலை
              </label>
              <input
                type="text"
                value={occupation}
                onChange={(e) => setOccupation(e.target.value)}
                placeholder="எ.கா: மளிகைக் கடை / தையல்"
                className="w-full rounded-lg border border-[#E8DFD5] bg-white px-3 py-2 text-sm font-medium text-[#1F1718] focus:border-[#5B1424] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#1F1718]">
                கடன் பெற்ற தேதி
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => handleStartDateChange(e.target.value)}
                className="w-full rounded-lg border border-[#E8DFD5] bg-white px-3 py-2 text-sm text-[#1F1718] tabular-nums focus:border-[#5B1424] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#1F1718]">
                கடன் முடிவு தேதி (+{durationMonths} மாதம்)
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDateManuallyEdited(true);
                  setEndDate(e.target.value);
                }}
                className="w-full rounded-lg border border-[#E8DFD5] bg-white px-3 py-2 text-sm text-[#1F1718] tabular-nums focus:border-[#5B1424] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5C77D] bg-[#FFF9EB] px-3.5 py-2 text-xs font-bold text-[#5B1424]">
              <span>{durationLabel}</span>
              {expectedInstallment > 0 && (
                <span className="tabular-nums text-[#7D580C]">
                  ஒரு தவணை: {formatINR(expectedInstallment)} (÷ {getSlotCount(effectiveType)})
                </span>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#1F1718]">
                கடன் தொகை (₹) *
              </label>
              <input
                type="number"
                min="0"
                value={principalAmount}
                onChange={(e) => handlePrincipalChange(e.target.value)}
                placeholder={effectiveType === 'monthly' ? '100000' : '30000'}
                className="w-full rounded-lg border border-[#E8DFD5] bg-white px-3 py-2 text-sm font-bold text-[#1F1718] tabular-nums focus:border-[#5B1424] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#1F1718]">
                ந.புள்ளி / நடப்பு பாக்கி (₹)
              </label>
              <input
                type="number"
                min="0"
                value={initialBalance}
                onChange={(e) => {
                  setBalanceManuallyEdited(true);
                  setInitialBalance(e.target.value);
                  if (!existingLoan) {
                    setCycleOpening(e.target.value);
                  }
                }}
                placeholder={effectiveType === 'monthly' ? '100000' : '30000'}
                className="w-full rounded-lg border border-[#E8DFD5] bg-white px-3 py-2 text-sm font-bold text-[#1F1718] tabular-nums focus:border-[#5B1424] focus:outline-none"
              />
            </div>

            {existingLoan && (
              <div>
                <label className="mb-1 block text-xs font-bold text-[#5B1424]">
                  நடப்பு சுழற்சி முன்பாக்கி (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={cycleOpening}
                  onChange={(e) => setCycleOpening(e.target.value)}
                  className="w-full rounded-lg border border-[#E5C77D] bg-[#FFF9EB] px-3 py-2 text-sm font-bold text-[#5B1424] tabular-nums focus:border-[#5B1424] focus:outline-none"
                />
              </div>
            )}

            <div className={existingLoan ? '' : 'sm:col-span-2'}>
              <label className="mb-1 block text-xs font-bold text-[#1F1718]">
                கூடுதல் தேடல் குறிப்பு (Tanglish - விருப்பம்)
              </label>
              <input
                type="text"
                value={searchTags}
                onChange={(e) => setSearchTags(e.target.value)}
                placeholder="எ.கா: velmurugan madurai mela masi"
                className="w-full rounded-lg border border-[#E8DFD5] bg-white px-3 py-2 text-sm text-[#1F1718] focus:border-[#5B1424] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[#E8DFD5] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#E8DFD5] bg-white px-4 py-2 text-xs font-bold text-[#1F1718] transition hover:bg-[#FAF7F2]"
            >
              ரத்து செய்
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#5B1424] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#430E1A]"
            >
              <Save className="h-3.5 w-3.5 text-[#E5C77D]" />
              <span>{existingLoan ? 'மாற்றங்களைச் சேமி' : 'கடனைச் சேர்'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
