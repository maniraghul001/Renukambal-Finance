import { BRAND_NAME_TAMIL } from '../utils/calculations';

interface SplashScreenProps {
  isFadingOut: boolean;
}

const AMBIENT_PARTICLES = [
  { top: '24%', left: '18%', size: 'h-1.5 w-1.5', delay: '0ms' },
  { top: '34%', left: '78%', size: 'h-1 w-1', delay: '320ms' },
  { top: '58%', left: '15%', size: 'h-1 w-1', delay: '640ms' },
  { top: '66%', left: '82%', size: 'h-1.5 w-1.5', delay: '220ms' },
  { top: '20%', left: '56%', size: 'h-1 w-1', delay: '500ms' },
  { top: '72%', left: '42%', size: 'h-1 w-1', delay: '800ms' },
];

export function SplashScreen({ isFadingOut }: SplashScreenProps) {
  return (
    <div
      role="status"
      aria-label="ரேணுகாம்பாள் பைனான்ஸ் ஏற்றப்படுகிறது"
      style={{
        background:
          'radial-gradient(circle at center, #421518 0%, #2B0C0E 70%, #1C0708 100%)',
      }}
      className={`fixed inset-0 z-50 flex h-dvh w-screen flex-col items-center justify-center overflow-hidden px-6 transition-opacity duration-300 ${
        isFadingOut ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Subtle Slow-Drifting Golden Ambient Particles */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {AMBIENT_PARTICLES.map((p, idx) => (
          <span
            key={idx}
            style={{ top: p.top, left: p.left, animationDelay: p.delay }}
            className={`animate-splash-particle absolute rounded-full bg-[#F3D59B]/70 shadow-[0_0_8px_rgba(243,213,155,0.65)] ${p.size}`}
          />
        ))}
      </div>

      {/* Stage 1 + 2: Emblem Reveal, Radial Halo Pulse & Diagonal Gold Shimmer */}
      <div className="animate-splash-logo relative flex flex-col items-center">
        {/* Soft Radial Halo Glow & Pulsing Gold Ring Behind Emblem */}
        <div
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(circle, rgba(212, 163, 89, 0.28) 0%, rgba(212, 163, 89, 0) 70%)',
          }}
          className="animate-splash-halo pointer-events-none absolute -inset-8 rounded-full"
        />
        <div
          aria-hidden="true"
          className="animate-splash-halo pointer-events-none absolute -inset-3 rounded-full border border-[#F3D59B]/35"
        />

        <div className="relative h-48 w-48 overflow-hidden rounded-3xl border border-[#D4A359]/45 bg-[#2B0C0E] shadow-[0_0_54px_rgba(212,163,89,0.28)] sm:h-56 sm:w-56">
          <img
            src="/logo.png"
            alt={BRAND_NAME_TAMIL}
            className="h-full w-full object-cover"
          />
          {/* Diagonal Champagne-Gold Light Glint (#F3D59B) */}
          <div
            aria-hidden="true"
            className="animate-splash-shimmer pointer-events-none absolute inset-0"
          />
        </div>
      </div>

      {/* Stage 3: Sleek Metallic Gold Progress Line & Tamil Loading Text */}
      <div className="mt-10 flex w-56 flex-col items-center gap-2.5 sm:w-64">
        <div className="h-1 w-full overflow-hidden rounded-full border border-[#D4A359]/30 bg-[#361013]">
          <div className="animate-splash-progress h-full rounded-full bg-gradient-to-r from-[#D4A359] to-[#F3D59B]" />
        </div>
        <span className="text-[11px] font-bold tracking-wider text-[#F3D59B]/85">
          ஏற்றப்படுகிறது...
        </span>
      </div>
    </div>
  );
}
