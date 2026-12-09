import {
  ArrowRightCircle,
  CheckCircle2,
  FileJson,
  LogOut,
  RotateCcw,
  Smartphone,
  Upload,
} from 'lucide-react';
import { BRAND_NAME_TAMIL, BRAND_SUBTITLE_TAMIL } from '../utils/calculations';

interface SettingsViewProps {
  totalLoans: number;
  totalCycles: number;
  canInstallPwa: boolean;
  isStandalone: boolean;
  isCloudSynced?: boolean;
  adminUsername?: string;
  onInstallPwa: () => void;
  onExportJSON: () => void;
  onTriggerImportJSON: () => void;
  onOpenCarryForward: () => void;
  onResetSampleData: () => void;
  onLogout?: () => void;
}

export function SettingsView({
  totalLoans,
  totalCycles,
  canInstallPwa,
  isStandalone,
  isCloudSynced,
  adminUsername,
  onInstallPwa,
  onExportJSON,
  onTriggerImportJSON,
  onOpenCarryForward,
  onResetSampleData,
  onLogout,
}: SettingsViewProps) {
  return (
    <section aria-label="அமைப்புகள் மற்றும் காப்புப் பிரதி" className="space-y-4">
      {/* Brand & PWA Status Card */}
      <div className="rounded-xl border border-[#E8DFD5] bg-white p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <img
            src="/logo.png"
            alt={BRAND_NAME_TAMIL}
            className="h-14 w-14 rounded-xl border-2 border-[#C9972C] bg-[#5B1424] object-contain"
          />
          <div>
            <h2 className="text-base font-extrabold text-[#5B1424]">
              {BRAND_NAME_TAMIL}
            </h2>
            <p className="text-xs text-[#655859]">{BRAND_SUBTITLE_TAMIL}</p>
            <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-[#E5C77D] bg-[#FFF9EB] px-2.5 py-0.5 text-[11px] font-bold text-[#7D580C]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#C9972C]" />
              <span>
                {isCloudSynced
                  ? 'Supabase மேகக்கணி ஒத்திசைவு செயலில் உள்ளது'
                  : isStandalone
                  ? 'செயலி முறையில் இயங்குகிறது (Standalone)'
                  : 'ஆஃப்லைன் சேமிப்பு செயலில் உள்ளது'}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] p-3 text-center text-xs tabular-nums">
          <div>
            <div className="text-[#655859]">மொத்த கடன் கணக்குகள்</div>
            <div className="mt-0.5 text-lg font-extrabold text-[#5B1424]">
              {totalLoans}
            </div>
          </div>
          <div className="border-l border-[#E8DFD5]">
            <div className="text-[#655859]">பதிவு செய்த சுழற்சிகள்</div>
            <div className="mt-0.5 text-lg font-extrabold text-[#7D580C]">
              {totalCycles}
            </div>
          </div>
        </div>

        {canInstallPwa && !isStandalone && (
          <button
            type="button"
            onClick={onInstallPwa}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#C9972C] px-4 py-2.5 text-xs font-extrabold text-[#1F1718] shadow-xs transition hover:bg-[#DFAD3D]"
          >
            <Smartphone className="h-4 w-4" />
            <span>மொபைல் / கணினியில் செயலியாக நிறுவு</span>
          </button>
        )}
      </div>

      {/* Cycle & Data Management Actions */}
      <div className="rounded-xl border border-[#E8DFD5] bg-white p-4 shadow-xs space-y-2.5">
        <h3 className="text-sm font-extrabold text-[#1F1718]">
          தரவு மேலாண்மை &amp; காப்புப் பிரதி
        </h3>

        <button
          type="button"
          onClick={onOpenCarryForward}
          className="flex w-full items-center justify-between rounded-xl border border-[#E5C77D] bg-[#FFF9EB] px-4 py-3 text-left text-xs font-bold text-[#5B1424] transition hover:bg-[#FCEFC7]"
        >
          <span className="flex items-center gap-2">
            <ArrowRightCircle className="h-4 w-4 text-[#C9972C]" />
            <span>பாக்கியை அடுத்த சுழற்சிக்கு கொண்டு செல்</span>
          </span>
        </button>

        <button
          type="button"
          onClick={onExportJSON}
          className="flex w-full items-center justify-between rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-4 py-3 text-left text-xs font-bold text-[#1F1718] transition hover:border-[#C9972C]"
        >
          <span className="flex items-center gap-2">
            <FileJson className="h-4 w-4 text-[#5B1424]" />
            <span>JSON முழு காப்புப் பிரதி பதிவிறக்கம்</span>
          </span>
        </button>

        <button
          type="button"
          onClick={onTriggerImportJSON}
          className="flex w-full items-center justify-between rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-4 py-3 text-left text-xs font-bold text-[#1F1718] transition hover:border-[#C9972C]"
        >
          <span className="flex items-center gap-2">
            <Upload className="h-4 w-4 text-[#5B1424]" />
            <span>JSON காப்புப் பிரதி இறக்குமதி செய்</span>
          </span>
        </button>

        <button
          type="button"
          onClick={onResetSampleData}
          className="flex w-full items-center justify-between rounded-xl border border-[#DFAAB6] bg-[#FDF4F6] px-4 py-3 text-left text-xs font-bold text-[#5B1424] transition hover:bg-[#FAE6EA]"
        >
          <span className="flex items-center gap-2">
            <RotateCcw className="h-4 w-4" />
            <span>மாதிரி தமிழ் கடன் தரவை மீட்டமை</span>
          </span>
        </button>

        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center justify-between rounded-xl border border-[#C9972C] bg-[#5B1424] px-4 py-3 text-left text-xs font-extrabold text-white transition hover:bg-[#430E1A]"
          >
            <span className="flex items-center gap-2">
              <LogOut className="h-4 w-4 text-[#E5C77D]" />
              <span>
                வெளியேறு{adminUsername ? ` (${adminUsername})` : ''}
              </span>
            </span>
          </button>
        )}
      </div>
    </section>
  );
}
