import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Eye,
  EyeOff,
  Landmark,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { AUTH_CONFIG } from '../config/authConfig';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { AuthSession, loginWithEmailPassword } from '../services/authService';
import { BRAND_NAME_TAMIL, BRAND_SUBTITLE_TAMIL } from '../utils/calculations';

interface LoginPageProps {
  onLoginSuccess: (session: AuthSession) => void;
}

export function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const result = await loginWithEmailPassword(email, password);
      if (!result.ok || !result.session) {
        setErrorMessage(
          result.error ?? AUTH_CONFIG.messages.invalidCredentials
        );
        return;
      }
      onLoginSuccess(result.session);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="royal-canvas relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-8 text-[#FAF3E8]">
      {/* Subtle Top Metallic Gold Accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#421518] via-[#D4A359] to-[#421518]"
      />

      <div className="w-full max-w-md">
        <div className="royal-card overflow-hidden rounded-2xl">
          {/* Royal Maroon & Gold Emblem Header */}
          <div className="border-b border-[#D4A359]/25 bg-[#361013]/90 px-6 py-7 text-center">
            <div className="mx-auto flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border border-[#D4A359]/65 bg-[#2B0C0E] shadow-[0_0_28px_rgba(212,163,89,0.28)]">
              <img
                src="/crest-icon.png"
                alt={BRAND_NAME_TAMIL}
                className="h-full w-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  const fallback = e.currentTarget
                    .nextElementSibling as HTMLElement | null;
                  if (fallback) fallback.style.display = 'flex';
                }}
              />
              <span
                className="hidden h-full w-full items-center justify-center text-[#F3D59B]"
                aria-hidden="true"
              >
                <Landmark className="h-8 w-8" />
              </span>
            </div>

            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#FAF3E8]">
              {BRAND_NAME_TAMIL}
            </h1>
            <p className="mt-1 text-xs font-medium text-[#D8C3B0]">
              {BRAND_SUBTITLE_TAMIL}
            </p>

            <div className="mt-3.5 inline-flex items-center gap-1.5 rounded-full border border-[#D4A359]/45 bg-[#2B0C0E] px-3.5 py-1 text-xs font-extrabold text-[#F3D59B]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#D4A359]" />
              <span>நிர்வாகி உள்நுழைவு</span>
            </div>
          </div>

          {/* Email & Password Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4 px-6 py-6">
            {!isSupabaseConfigured && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-[#D4A359]/60 bg-[#D4A359]/10 px-3.5 py-3 text-xs text-[#FAF3E8]"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F3D59B]" />
                <div className="space-y-1">
                  <p className="font-extrabold text-[#F3D59B]">
                    Supabase இணைப்பு அமைப்புகள் இல்லை
                  </p>
                  <p className="text-[11px] leading-relaxed text-[#D8C3B0]">
                    தொடர{' '}
                    <code className="rounded bg-[#2B0C0E] px-1 py-0.5 font-mono text-[10px] font-bold text-[#F3D59B]">
                      .env.local
                    </code>{' '}
                    கோப்பில்{' '}
                    <code className="rounded bg-[#2B0C0E] px-1 py-0.5 font-mono text-[10px] font-bold text-[#F3D59B]">
                      VITE_SUPABASE_URL
                    </code>{' '}
                    மற்றும்{' '}
                    <code className="rounded bg-[#2B0C0E] px-1 py-0.5 font-mono text-[10px] font-bold text-[#F3D59B]">
                      VITE_SUPABASE_ANON_KEY
                    </code>{' '}
                    ஆகியவற்றை அமைக்கவும் (
                    <code className="rounded bg-[#2B0C0E] px-1 py-0.5 font-mono text-[10px] font-bold text-[#F3D59B]">
                      .env.example
                    </code>{' '}
                    ஐப் பார்க்கவும்).
                  </p>
                </div>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/15 px-3.5 py-2.5 text-xs font-bold text-[#FCA5A5]"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-[#FCA5A5]" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-xs font-extrabold text-[#F3D59B]"
              >
                மின்னஞ்சல் முகவரி
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#D4A359]" />
                <input
                  id="login-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoFocus
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="மின்னஞ்சல் முகவரியை உள்ளிடவும்"
                  className="w-full rounded-xl border border-[#D4A359]/35 bg-[#2B0C0E]/85 py-2.5 pr-3.5 pl-10 text-sm font-semibold text-[#FAF3E8] placeholder:text-[#A98B7A] focus:border-[#F3D59B] focus:ring-2 focus:ring-[#D4A359]/30 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-xs font-extrabold text-[#F3D59B]"
              >
                கடவுச்சொல்
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#D4A359]" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="கடவுச்சொல்லை உள்ளிடவும்"
                  className="w-full rounded-xl border border-[#D4A359]/35 bg-[#2B0C0E]/85 py-2.5 pr-11 pl-10 text-sm font-semibold text-[#FAF3E8] placeholder:text-[#A98B7A] focus:border-[#F3D59B] focus:ring-2 focus:ring-[#D4A359]/30 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? 'கடவுச்சொல்லை மறை'
                      : 'கடவுச்சொல்லை காட்டு'
                  }
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1.5 text-[#D4A359] transition hover:bg-[#421518] hover:text-[#F3D59B]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !isSupabaseConfigured}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D4A359] to-[#F3D59B] px-4 py-3 text-sm font-extrabold text-[#2B0C0E] shadow-lg shadow-black/30 transition hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-55"
            >
              <LogIn className="h-4 w-4" />
              <span>{isSubmitting ? 'சரிபார்க்கப்படுகிறது...' : 'உள்நுழை'}</span>
            </button>

            <div className="rounded-xl border border-[#D4A359]/25 bg-[#2B0C0E]/70 px-3.5 py-2.5 text-center text-[11px] leading-relaxed text-[#D8C3B0]">
              Supabase பாதுகாப்பு கணக்கு மூலம் உள்நுழையவும்
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
