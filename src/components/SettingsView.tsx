import {
  ArrowRightCircle,
  CheckCircle2,
  Download,
  FileJson,
  LogOut,
  Printer,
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
  onExportCSV?: () => void;
  onExportJSON: () => void;
  onTriggerImportJSON: () => void;
  onOpenCarryForward: () => void;
  onPrint?: () => void;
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
  onExportCSV,
  onExportJSON,
  onTriggerImportJSON,
  onOpenCarryForward,
  onPrint,
  onResetSampleData,
  onLogout,
}: SettingsViewProps) {
  return (
    <section aria-label="அமைப்புகள் மற்றும் காப்புப் பிரதி" className="space-y-4">
      {/* Brand & PWA Status Card */}
      <div className="royal-card rounded-2xl p-5">
        <div className="flex items-center gap-3.5">
          <img
            src="/crest-icon.png"
            alt={BRAND_NAME_TAMIL}
            className="h-14 w-14 rounded-xl border border-[#D4A359]/65 bg-[#2B0C0E] object-cover shadow-[0_0_18px_rgba(212,163,89,0.25)]"
          />
          <div>
            <h2 className="text-base font-extrabold text-[#F3D59B]">
              {BRAND_NAME_TAMIL}
            </h2>
            <p className="text-xs text-[#D8C3B0]">{BRAND_SUBTITLE_TAMIL}</p>
            <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-[#D4A359]/45 bg-[#2B0C0E]/75 px-2.5 py-0.5 text-[11px] font-bold text-[#F3D59B]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#4ADE80]" />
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

        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-[#D4A359]/25 bg-[#2B0C0E]/75 p-3 text-center text-xs tabular-nums">
          <div>
            <div className="text-[#D8C3B0]">மொத்த கடன் கணக்குகள்</div>
            <div className="mt-0.5 text-lg font-extrabold text-[#FAF3E8]">
              {totalLoans}
            </div>
          </div>
          <div className="border-l border-[#D4A359]/20">
            <div className="text-[#D8C3B0]">பதிவு செய்த சுழற்சிகள்</div>
            <div className="mt-0.5 text-lg font-extrabold text-[#F3D59B]">
              {totalCycles}
            </div>
          </div>
        </div>

        {canInstallPwa && !isStandalone && (
          <button
            type="button"
            onClick={onInstallPwa}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D4A359] to-[#F3D59B] px-4 py-2.5 text-xs font-extrabold text-[#2B0C0E] shadow-md transition hover:brightness-105"
          >
            <Smartphone className="h-4 w-4" />
            <span>மொபைல் / கணினியில் செயலியாக நிறுவு</span>
          </button>
        )}
      </div>

      {/* Cycle & Data Management Actions */}
      <div className="royal-card rounded-2xl p-5 space-y-2.5">
        <h3 className="text-sm font-extrabold text-[#F3D59B]">
          தரவு மேலாண்மை, ஏற்றுமதி &amp; காப்புப் பிரதி
        </h3>

        <button
          type="button"
          onClick={onOpenCarryForward}
          className="flex w-full items-center justify-between rounded-xl border border-[#D4A359]/45 bg-[#D4A359]/15 px-4 py-3 text-left text-xs font-bold text-[#F3D59B] transition hover:bg-[#D4A359]/25"
        >
          <span className="flex items-center gap-2">
            <ArrowRightCircle className="h-4 w-4 text-[#F3D59B]" />
            <span>பாக்கியை அடுத்த சுழற்சிக்கு கொண்டு செல்</span>
          </span>
        </button>

        {onExportCSV && (
          <button
            type="button"
            onClick={onExportCSV}
            className="flex w-full items-center justify-between rounded-xl border border-[#D4A359]/25 bg-[#2B0C0E]/75 px-4 py-3 text-left text-xs font-bold text-[#FAF3E8] transition hover:border-[#D4A359]"
          >
            <span className="flex items-center gap-2">
              <Download className="h-4 w-4 text-[#D4A359]" />
              <span>CSV கோப்பு பதிவிறக்கம்</span>
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onExportJSON}
          className="flex w-full items-center justify-between rounded-xl border border-[#D4A359]/25 bg-[#2B0C0E]/75 px-4 py-3 text-left text-xs font-bold text-[#FAF3E8] transition hover:border-[#D4A359]"
        >
          <span className="flex items-center gap-2">
            <FileJson className="h-4 w-4 text-[#D4A359]" />
            <span>JSON முழு காப்புப் பிரதி பதிவிறக்கம்</span>
          </span>
        </button>

        <button
          type="button"
          onClick={onTriggerImportJSON}
          className="flex w-full items-center justify-between rounded-xl border border-[#D4A359]/25 bg-[#2B0C0E]/75 px-4 py-3 text-left text-xs font-bold text-[#FAF3E8] transition hover:border-[#D4A359]"
        >
          <span className="flex items-center gap-2">
            <Upload className="h-4 w-4 text-[#D4A359]" />
            <span>JSON காப்புப் பிரதி இறக்குமதி செய்</span>
          </span>
        </button>

        {onPrint && (
          <button
            type="button"
            onClick={onPrint}
            className="flex w-full items-center justify-between rounded-xl border border-[#D4A359]/25 bg-[#2B0C0E]/75 px-4 py-3 text-left text-xs font-bold text-[#FAF3E8] transition hover:border-[#D4A359]"
          >
            <span className="flex items-center gap-2">
              <Printer className="h-4 w-4 text-[#D4A359]" />
              <span>அச்சுப் படிவம் (Print Ledger)</span>
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onResetSampleData}
          className="flex w-full items-center justify-between rounded-xl border border-[#EF4444]/35 bg-[#EF4444]/10 px-4 py-3 text-left text-xs font-bold text-[#FCA5A5] transition hover:bg-[#EF4444]/20"
        >
          <span className="flex items-center gap-2">
            <RotateCcw className="h-4 w-4" />
            <span>அனைத்து கடன் பதிவுகளையும் அழி</span>
          </span>
        </button>

        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center justify-between rounded-xl bg-gradient-to-r from-[#D4A359] to-[#F3D59B] px-4 py-3 text-left text-xs font-extrabold text-[#2B0C0E] shadow-md transition hover:brightness-105"
          >
            <span className="flex items-center gap-2">
              <LogOut className="h-4 w-4" />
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
