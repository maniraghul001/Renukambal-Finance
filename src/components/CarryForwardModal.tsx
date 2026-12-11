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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-[#D4A359]/45 bg-[#421518] text-[#FAF3E8] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#D4A359]/25 bg-[#361013] px-5 py-4">
          <h2 className="text-base font-bold text-[#F3D59B]">
            அடுத்த சுழற்சிக்கு பாக்கி கொண்டு செல்
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="மூடு"
            className="rounded-lg p-1.5 text-[#D8C3B0] transition hover:bg-[#4E191D] hover:text-[#F3D59B]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-xl border border-[#D4A359]/35 bg-[#2B0C0E]/75 p-3.5 text-xs text-[#FAF3E8] space-y-1">
            <div className="font-bold text-[#F3D59B]">
              நடப்பு சுழற்சி: {currentCycle.kizhamai} — {currentCycle.maatham}{' '}
              {currentCycle.varudam}
            </div>
            <p className="text-[#D8C3B0]">
              தற்போதைய <span className="font-bold text-[#FAF3E8]">பாக்கி</span> தொகை புதிய சுழற்சியின்{' '}
              <span className="font-bold text-[#FAF3E8]">முன்பாக்கி</span>-யாகத் தானாக மாற்றப்படும். தவணைக் கட்டங்கள் புதிதாகத் தொடங்கும்.
            </p>
            <div className="mt-2 flex items-center justify-between border-t border-[#D4A359]/25 pt-2 font-bold text-[#F3D59B]">
              <span>கொண்டு செல்லப்படும் மொத்த பாக்கி:</span>
              <span className="text-sm tabular-nums">{formatINR(totalRemainingToCarry)}</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#F3D59B]">கிழமை</label>
              <select
                value={kizhamai}
                onChange={(e) => setKizhamai(e.target.value)}
                className="w-full rounded-lg border border-[#D4A359]/35 bg-[#2B0C0E] px-2.5 py-2 text-xs font-bold text-[#FAF3E8] focus:border-[#F3D59B] focus:outline-none"
              >
                {TAMIL_DAYS.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#F3D59B]">மாதம்</label>
              <select
                value={maatham}
                onChange={(e) => setMaatham(e.target.value)}
                className="w-full rounded-lg border border-[#D4A359]/35 bg-[#2B0C0E] px-2.5 py-2 text-xs font-bold text-[#FAF3E8] focus:border-[#F3D59B] focus:outline-none"
              >
                {TAMIL_MONTHS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#F3D59B]">வருடம்</label>
              <select
                value={varudam}
                onChange={(e) => setVarudam(Number(e.target.value))}
                className="w-full rounded-lg border border-[#D4A359]/35 bg-[#2B0C0E] px-2.5 py-2 text-xs font-bold text-[#FAF3E8] tabular-nums focus:border-[#F3D59B] focus:outline-none"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex items-start gap-2.5 rounded-xl border border-[#D4A359]/30 bg-[#2B0C0E]/75 p-3 text-xs">
            <input
              type="checkbox"
              checked={!includeSettled}
              onChange={(e) => setIncludeSettled(!e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[#D4A359]/45 accent-[#D4A359]"
            />
            <div>
              <div className="font-bold text-[#FAF3E8]">
                முடிந்த கடன்களைத் தவிர்க்க (பாக்கி = ₹0)
              </div>
              <div className="mt-0.5 text-[#CBB299] tabular-nums">
                நிலுவை உள்ள கணக்குகள்: {activeCount} • முடிந்த கணக்குகள்: {settledCount}
              </div>
            </div>
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#D4A359]/25 bg-[#361013] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#D4A359]/30 bg-[#2B0C0E] px-4 py-2 text-xs font-bold text-[#FAF3E8] transition hover:bg-[#421518]"
          >
            ரத்து செய்
          </button>
          <button
            type="button"
            onClick={() => onConfirm({ kizhamai, maatham, varudam }, includeSettled)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#D4A359] to-[#F3D59B] px-4 py-2 text-xs font-extrabold text-[#2B0C0E] shadow-xs transition hover:brightness-105"
          >
            <ArrowRightCircle className="h-4 w-4" />
            <span>புதிய சுழற்சி உருவாக்கு</span>
          </button>
        </div>
      </div>
    </div>
  );
}
