import { useState } from 'react';
import { ArrowRightCircle, X } from 'lucide-react';
import { CollectionCycle } from '../types/ledger';
import {
  formatINR,
  suggestNextCycleMeta,
  TAMIL_DAYS,
  TAMIL_MONTHS,
} from '../utils/calculations';

interface CarryForwardModalProps {
  currentCycle: CollectionCycle;
  activeCount: number;
  settledCount: number;
  totalRemainingToCarry: number;
  onConfirm: (
    nextMeta: { kizhamai: string; maatham: string; varudam: number },
    includeSettled: boolean
  ) => void;
  onClose: () => void;
}

export function CarryForwardModal({
  currentCycle,
  activeCount,
  settledCount,
  totalRemainingToCarry,
  onConfirm,
  onClose,
}: CarryForwardModalProps) {
  const suggested = suggestNextCycleMeta(currentCycle);
  const [kizhamai, setKizhamai] = useState(suggested.kizhamai);
  const [maatham, setMaatham] = useState(suggested.maatham);
  const [varudam, setVarudam] = useState(suggested.varudam);
  const [includeSettled, setIncludeSettled] = useState(false);

  const yearOptions = Array.from({ length: 11 }, (_, i) => 2022 + i);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="அடுத்த சுழற்சிக்கு பாக்கி கொண்டு செல்"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1718]/50 p-3 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E8DFD5] bg-[#FAF7F2] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E8DFD5] bg-[#F4ECE0] px-5 py-4">
          <h2 className="text-base font-bold text-[#1F1718]">
            அடுத்த சுழற்சிக்கு பாக்கி கொண்டு செல்
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="மூடு"
            className="rounded-lg p-1.5 text-[#655859] transition hover:bg-white hover:text-[#5B1424]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-xl border border-[#E5C77D] bg-[#FFF9EB] p-3.5 text-xs text-[#1F1718] space-y-1">
            <div className="font-bold text-[#5B1424]">
              நடப்பு சுழற்சி: {currentCycle.kizhamai} — {currentCycle.maatham} {currentCycle.varudam}
            </div>
            <p className="text-[#655859]">
              தற்போதைய <span className="font-bold text-[#1F1718]">பாக்கி</span> தொகை புதிய சுழற்சியின்{' '}
              <span className="font-bold text-[#1F1718]">முன்பாக்கி</span>-யாகத் தானாக மாற்றப்படும். தவணைக் கட்டங்கள் புதிதாகத் தொடங்கும்.
            </p>
            <div className="mt-2 flex items-center justify-between border-t border-[#E5C77D] pt-2 font-bold text-[#5B1424]">
              <span>கொண்டு செல்லப்படும் மொத்த பாக்கி:</span>
              <span className="text-sm tabular-nums">{formatINR(totalRemainingToCarry)}</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#1F1718]">கிழமை</label>
              <select
                value={kizhamai}
                onChange={(e) => setKizhamai(e.target.value)}
                className="w-full rounded-lg border border-[#E8DFD5] bg-white px-2.5 py-2 text-xs font-bold text-[#1F1718] focus:border-[#5B1424] focus:outline-none"
              >
                {TAMIL_DAYS.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#1F1718]">மாதம்</label>
              <select
                value={maatham}
                onChange={(e) => setMaatham(e.target.value)}
                className="w-full rounded-lg border border-[#E8DFD5] bg-white px-2.5 py-2 text-xs font-bold text-[#1F1718] focus:border-[#5B1424] focus:outline-none"
              >
                {TAMIL_MONTHS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#1F1718]">வருடம்</label>
              <select
                value={varudam}
                onChange={(e) => setVarudam(Number(e.target.value))}
                className="w-full rounded-lg border border-[#E8DFD5] bg-white px-2.5 py-2 text-xs font-bold text-[#1F1718] tabular-nums focus:border-[#5B1424] focus:outline-none"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex items-start gap-2.5 rounded-xl border border-[#E8DFD5] bg-white p-3 text-xs">
            <input
              type="checkbox"
              checked={!includeSettled}
              onChange={(e) => setIncludeSettled(!e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[#E8DFD5] accent-[#5B1424]"
            />
            <div>
              <div className="font-bold text-[#1F1718]">
                முடிந்த கடன்களைத் தவிர்க்க (பாக்கி = ₹0)
              </div>
              <div className="mt-0.5 text-[#655859] tabular-nums">
                நிலுவை உள்ள கணக்குகள்: {activeCount} • முடிந்த கணக்குகள்: {settledCount}
              </div>
            </div>
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#E8DFD5] bg-white px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E8DFD5] bg-white px-4 py-2 text-xs font-bold text-[#1F1718] transition hover:bg-[#FAF7F2]"
          >
            ரத்து செய்
          </button>
          <button
            type="button"
            onClick={() => onConfirm({ kizhamai, maatham, varudam }, includeSettled)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#5B1424] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#430E1A]"
          >
            <ArrowRightCircle className="h-4 w-4 text-[#E5C77D]" />
            <span>புதிய சுழற்சி உருவாக்கு</span>
          </button>
        </div>
      </div>
    </div>
  );
}
