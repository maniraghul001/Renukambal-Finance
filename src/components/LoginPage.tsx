import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Landmark,
  Mail,
  RefreshCw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { AUTH_CONFIG } from '../config/authConfig';
import {
  AuthSession,
  sanitizeOtpDigits,
  sendEmailOtp,
  verifyEmailOtp,
} from '../services/authService';
import { BRAND_NAME_TAMIL, BRAND_SUBTITLE_TAMIL } from '../utils/calculations';

interface LoginPageProps {
  onLoginSuccess: (session: AuthSession) => void;
}

type LoginStep = 'email' | 'otp';

export function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const [step, setStep] = useState<LoginStep>('email');
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setIsSending(true);

    try {
      const result = await sendEmailOtp(email);
      if (!result.ok || !result.normalizedEmail) {
        setErrorMessage(result.error ?? AUTH_CONFIG.messages.otpSendFailed);
        return;
      }
      setEmail(result.normalizedEmail);
      setOtpCode('');
      setStep('otp');
      setStatusMessage(AUTH_CONFIG.messages.otpSentSuccess);
      setCooldownSeconds(AUTH_CONFIG.otpResendCooldownSeconds);
    } finally {
      setIsSending(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldownSeconds > 0 || isSending) return;
    setErrorMessage(null);
    setStatusMessage(null);
    setIsSending(true);

    try {
      const result = await sendEmailOtp(email);
      if (!result.ok) {
        setErrorMessage(result.error ?? AUTH_CONFIG.messages.otpSendFailed);
        return;
      }
      setStatusMessage(AUTH_CONFIG.messages.otpSentSuccess);
      setCooldownSeconds(AUTH_CONFIG.otpResendCooldownSeconds);
    } finally {
      setIsSending(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsVerifying(true);

    try {
      const result = await verifyEmailOtp(email, otpCode);
      if (!result.ok || !result.session) {
        setErrorMessage(result.error ?? AUTH_CONFIG.messages.otpVerifyFailed);
        return;
      }
      onLoginSuccess(result.session);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleChangeEmail = () => {
    setStep('email');
    setOtpCode('');
    setErrorMessage(null);
    setStatusMessage(null);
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
              <span>மின்னஞ்சல் OTP உள்நுழைவு</span>
            </div>
          </div>

          {step === 'email' ? (
            /* Step 1: Email Input Form */
            <form onSubmit={handleSendOtp} className="space-y-4 px-6 py-6">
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
                  htmlFor="login-email"
                  className="mb-1.5 block text-xs font-extrabold text-[#1F1718]"
                >
                  மின்னஞ்சல் முகவரி
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#655859]" />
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
                    placeholder="admin@example.com"
                    className="w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2]/60 py-2.5 pr-3.5 pl-10 text-sm font-semibold text-[#1F1718] placeholder:text-[#9A8C8D] focus:border-[#5B1424] focus:bg-white focus:ring-2 focus:ring-[#C9972C]/35 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSending}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#C9972C] bg-[#5B1424] px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#430E1A] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Send className="h-4 w-4 text-[#E5C77D]" />
                <span>{isSending ? 'அனுப்பப்படுகிறது...' : 'OTP அனுப்பு'}</span>
              </button>

              <div className="rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] px-3.5 py-2.5 text-center text-[11px] leading-relaxed text-[#655859]">
                அனுமதிக்கப்பட்ட நிர்வாகி மின்னஞ்சலுக்கு மட்டும் 6 இலக்க OTP அனுப்பப்படும்
              </div>
            </form>
          ) : (
            /* Step 2: 6-Digit OTP Verification Form */
            <form onSubmit={handleVerifyOtp} className="space-y-4 px-6 py-6">
              {statusMessage && (
                <div className="flex items-start gap-2 rounded-xl border border-[#E5C77D] bg-[#FFF9EB] px-3.5 py-2.5 text-xs font-bold text-[#5B1424]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C9972C]" />
                  <div>
                    <p>{statusMessage}</p>
                    <p className="mt-0.5 font-semibold text-[#655859]">{email}</p>
                  </div>
                </div>
              )}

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
                  htmlFor="login-otp"
                  className="mb-1.5 block text-xs font-extrabold text-[#1F1718]"
                >
                  6 இலக்க OTP குறியீடு
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#655859]" />
                  <input
                    id="login-otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="\d{6}"
                    maxLength={6}
                    autoFocus
                    required
                    value={otpCode}
                    onChange={(e) => {
                      setOtpCode(sanitizeOtpDigits(e.target.value));
                      if (errorMessage) setErrorMessage(null);
                    }}
                    placeholder="••••••"
                    className="w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2]/60 py-2.5 pr-4 pl-10 text-center text-lg font-extrabold tracking-[0.4em] text-[#1F1718] tabular-nums placeholder:tracking-[0.35em] placeholder:text-[#9A8C8D] focus:border-[#5B1424] focus:bg-white focus:ring-2 focus:ring-[#C9972C]/35 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isVerifying || otpCode.length !== 6}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#C9972C] bg-[#5B1424] px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#430E1A] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <ShieldCheck className="h-4 w-4 text-[#E5C77D]" />
                <span>
                  {isVerifying ? 'சரிபார்க்கப்படுகிறது...' : 'சரிபார்த்து உள்நுழை'}
                </span>
              </button>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                <button
                  type="button"
                  onClick={handleChangeEmail}
                  className="inline-flex items-center gap-1 font-bold text-[#655859] transition hover:text-[#5B1424]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>மின்னஞ்சலை மாற்று</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    void handleResendOtp();
                  }}
                  disabled={cooldownSeconds > 0 || isSending}
                  className="inline-flex items-center gap-1.5 font-extrabold text-[#5B1424] transition hover:text-[#7D580C] disabled:cursor-not-allowed disabled:text-[#9A8C8D]"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${isSending ? 'animate-spin' : ''}`}
                  />
                  <span>
                    மறுபடியும் OTP அனுப்பு
                    {cooldownSeconds > 0 ? ` (${cooldownSeconds}வி)` : ''}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
