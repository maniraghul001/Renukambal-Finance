import { BRAND_NAME_TAMIL, BRAND_SUBTITLE_TAMIL } from '../utils/calculations';

interface SplashScreenProps {
  isFadingOut: boolean;
}

export function SplashScreen({ isFadingOut }: SplashScreenProps) {
  return (
    <div
      role="status"
      aria-label="ரேணுகாம்பாள் பைனான்ஸ் ஏற்றப்படுகிறது"
      style={{
        background:
          'radial-gradient(circle at center, #421518 0%, #2B0C0E 70%, #1C0708 100%)',
      }}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center px-6 transition-opacity duration-300 ${
        isFadingOut ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Crest Card with Gentle Scale-Up (0.92 -> 1.0) & Champagne Shimmer Pass */}
      <div className="animate-splash-logo relative flex flex-col items-center">
        <div className="relative h-44 w-44 overflow-hidden rounded-3xl border border-[#D4A359]/45 bg-[#2B0C0E] shadow-[0_0_52px_rgba(212,163,89,0.28)] sm:h-52 sm:w-52">
          <img
            src="/logo.png"
            alt={BRAND_NAME_TAMIL}
            className="h-full w-full object-cover"
          />
          {/* Diagonal Champagne-Gold Shimmer Overlay (#F3D59B) */}
          <div
            aria-hidden="true"
            className="animate-splash-shimmer pointer-events-none absolute inset-0"
          />
        </div>

        <p className="mt-5 text-center text-xs font-bold tracking-wider text-[#F3D59B]/90">
          {BRAND_NAME_TAMIL} • {BRAND_SUBTITLE_TAMIL}
        </p>
      </div>

      {/* Thin Metallic Gold Progress Bar (#D4A359) at Bottom */}
      <div className="mt-10 w-56 sm:w-64">
        <div className="h-1 w-full overflow-hidden rounded-full border border-[#D4A359]/25 bg-[#361013]">
          <div className="animate-splash-progress h-full rounded-full bg-gradient-to-r from-[#D4A359] via-[#F3D59B] to-[#D4A359]" />
        </div>
      </div>
    </div>
  );
}
