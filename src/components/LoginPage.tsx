import React, { useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Landmark,
  Lock,
  LogIn,
  ShieldCheck,
  User,
} from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { AuthSession, loginWithCredentials } from '../services/authService';
import { BRAND_NAME_TAMIL, BRAND_SUBTITLE_TAMIL } from '../utils/calculations';

interface LoginPageProps {
  onLoginSuccess: (session: AuthSession) => void;
}

export function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const result = await loginWithCredentials(username, password);
      if (!result.ok || !result.session) {
        setErrorMessage(
          result.error ?? 'தவறான பயனர் பெயர் அல்லது கடவுச்சொல்'
        );
        return;
      }
      onLoginSuccess(result.session);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#FAF7F2] px-4 py-8 text-[#1F1718]">
      {/* Subtle Top Maroon & Gold Ledger Accent Bar */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-[#5B1424] via-[#C9972C] to-[#5B1424]"
      />

      <div className="w-full max-w-md">
        <div className="overflow-hidden rounded-2xl border border-[#E5C77D] bg-white shadow-xl shadow-[#5B1424]/10">
          {/* Maroon Brand Header */}
          <div className="border-b border-[#C9972C]/40 bg-[#5B1424] px-6 py-6 text-center text-white">
            <div className="mx-auto flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#C9972C] bg-[#430E1A] shadow-md">
              <img
                src="/logo.png"
                alt={BRAND_NAME_TAMIL}
                className="h-full w-full object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  const fallback = e.currentTarget
                    .nextElementSibling as HTMLElement | null;
                  if (fallback) fallback.style.display = 'flex';
                }}
              />
              <span
                className="hidden h-full w-full items-center justify-center text-[#E5C77D]"
                aria-hidden="true"
              >
                <Landmark className="h-7 w-7" />
              </span>
            </div>

            <h1 className="mt-3.5 text-2xl font-extrabold tracking-tight text-white">
              {BRAND_NAME_TAMIL}
            </h1>
            <p className="mt-0.5 text-[11px] font-medium text-[#F2DFB5]">
              {BRAND_SUBTITLE_TAMIL}
            </p>

            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#E5C77D]/45 bg-[#430E1A] px-3.5 py-1 text-xs font-extrabold text-[#F5D88E]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#C9972C]" />
              <span>நிர்வாகி உள்நுழைவு</span>
            </div>
          </div>

          {/* Login Form Body */}
          <form onSubmit={handleSubmit} className="space-y-4 px-6 py-6">
            {errorMessage && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-[#DFAAB6] bg-[#FDF4F6] px-3.5 py-2.5 text-xs font-bold text-[#5B1424]"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-[#5B1424]" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="login-username"
                className="mb-1.5 block text-xs font-extrabold text-[#1F1718]"
              >
                பயனர் பெயர்
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#655859]" />
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  autoFocus
                  required
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="admin"
                  className="w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2]/60 py-2.5 pr-3.5 pl-10 text-sm font-semibold text-[#1F1718] placeholder:text-[#9A8C8D] focus:border-[#5B1424] focus:bg-white focus:ring-2 focus:ring-[#C9972C]/35 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-xs font-extrabold text-[#1F1718]"
              >
                கடவுச்சொல்
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#655859]" />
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
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2]/60 py-2.5 pr-11 pl-10 text-sm font-semibold text-[#1F1718] placeholder:text-[#9A8C8D] focus:border-[#5B1424] focus:bg-white focus:ring-2 focus:ring-[#C9972C]/35 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? 'கடவுச்சொல்லை மறை'
                      : 'கடவுச்சொல்லை காட்டு'
                  }
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1.5 text-[#655859] transition hover:bg-[#FFF9EB] hover:text-[#5B1424]"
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
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#C9972C] bg-[#5B1424] px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#430E1A] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LogIn className="h-4 w-4 text-[#E5C77D]" />
              <span>{isSubmitting ? 'சரிபார்க்கப்படுகிறது...' : 'உள்நுழை'}</span>
            </button>

            <div className="rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-3.5 py-2.5 text-center text-[11px] text-[#655859]">
              {isSupabaseConfigured ? (
                <span>
                  Supabase பாதுகாப்பு இணைப்பு செயலில் உள்ளது
                </span>
              ) : (
                <span>
                  உள்ளூர் சோதனை முறை (இயல்புநிலை:{' '}
                  <span className="font-bold text-[#5B1424]">admin</span> /{' '}
                  <span className="font-bold text-[#5B1424]">admin123</span>)
                </span>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
