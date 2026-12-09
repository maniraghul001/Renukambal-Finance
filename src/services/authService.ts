import { AUTH_CONFIG } from '../config/authConfig';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

export interface AuthSession {
  userId: string;
  username: string;
  email: string;
  mode: 'supabase';
  loggedInAt: string;
}

export interface SendOtpResult {
  ok: boolean;
  normalizedEmail?: string;
  error?: string;
}

export interface LoginResult {
  ok: boolean;
  session?: AuthSession;
  error?: string;
}

const BASIC_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmailInput(emailInput: string): string {
  return emailInput.trim().toLowerCase();
}

export function sanitizeOtpDigits(otpInput: string): string {
  return otpInput.replace(/\D/g, '').slice(0, 6);
}

/**
 * Checks whether an email address is permitted when `VITE_ADMIN_EMAIL`
 * (single email or comma-separated list) is configured.
 * If no allowlist is configured, any valid Supabase Auth user email can attempt OTP.
 */
export function isEmailAllowedByConfig(
  emailInput: string,
  allowedEmailsRaw: string = AUTH_CONFIG.allowedAdminEmailsRaw
): boolean {
  const email = normalizeEmailInput(emailInput);
  if (!email || !BASIC_EMAIL_REGEX.test(email)) return false;

  const trimmedAllowlist = allowedEmailsRaw.trim();
  if (!trimmedAllowlist) return true;

  const allowedList = trimmedAllowlist
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  if (allowedList.length === 0) return true;
  return allowedList.includes(email);
}

function extractDisplayUsername(email: string): string {
  const clean = normalizeEmailInput(email);
  const atIdx = clean.indexOf('@');
  if (atIdx > 0) {
    return clean.slice(0, atIdx);
  }
  return clean;
}

function readCachedSupabaseSession(): AuthSession | null {
  if (!isSupabaseConfigured || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(AUTH_CONFIG.sessionStorageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (
      !parsed ||
      parsed.mode !== 'supabase' ||
      typeof parsed.userId !== 'string' ||
      !parsed.userId ||
      typeof parsed.email !== 'string' ||
      !parsed.email
    ) {
      window.localStorage.removeItem(AUTH_CONFIG.sessionStorageKey);
      return null;
    }
    return {
      userId: parsed.userId,
      username: parsed.username ?? extractDisplayUsername(parsed.email),
      email: parsed.email,
      mode: 'supabase',
      loggedInAt: parsed.loggedInAt ?? new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function writeCachedSupabaseSession(session: AuthSession): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      AUTH_CONFIG.sessionStorageKey,
      JSON.stringify(session)
    );
  } catch {
    // Ignore quota or storage restriction errors
  }
}

function clearCachedSupabaseSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(AUTH_CONFIG.sessionStorageKey);
  } catch {
    // Ignore storage restriction errors
  }
}

export function loadInitialAuthSessionSync(): AuthSession | null {
  return readCachedSupabaseSession();
}

export async function restoreAuthSession(): Promise<AuthSession | null> {
  if (!isSupabaseConfigured || !supabase) {
    clearCachedSupabaseSession();
    return null;
  }

  try {
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session?.user) {
      clearCachedSupabaseSession();
      return null;
    }

    const email = data.session.user.email ?? '';
    if (!isEmailAllowedByConfig(email)) {
      await supabase.auth.signOut();
      clearCachedSupabaseSession();
      return null;
    }

    const session: AuthSession = {
      userId: data.session.user.id,
      username: extractDisplayUsername(email),
      email,
      mode: 'supabase',
      loggedInAt: new Date().toISOString(),
    };
    writeCachedSupabaseSession(session);
    return session;
  } catch {
    return readCachedSupabaseSession();
  }
}

export async function sendEmailOtp(emailInput: string): Promise<SendOtpResult> {
  const email = normalizeEmailInput(emailInput);
  if (!email || !BASIC_EMAIL_REGEX.test(email)) {
    return {
      ok: false,
      error: AUTH_CONFIG.messages.invalidEmail,
    };
  }

  if (!isEmailAllowedByConfig(email)) {
    return {
      ok: false,
      error: AUTH_CONFIG.messages.unauthorizedEmail,
    };
  }

  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error: AUTH_CONFIG.messages.supabaseNotConfigured,
    };
  }

  try {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: false,
      },
    });

    if (error) {
      const msgLower = error.message.toLowerCase();
      if (msgLower.includes('signups not allowed')) {
        return {
          ok: false,
          error: AUTH_CONFIG.messages.unauthorizedEmail,
        };
      }
      if (
        msgLower.includes('rate limit') ||
        msgLower.includes('security purposes') ||
        error.status === 429
      ) {
        return {
          ok: false,
          error: AUTH_CONFIG.messages.otpRateLimited,
        };
      }
      return {
        ok: false,
        error: AUTH_CONFIG.messages.otpSendFailed,
      };
    }

    return { ok: true, normalizedEmail: email };
  } catch {
    return {
      ok: false,
      error: AUTH_CONFIG.messages.otpSendFailed,
    };
  }
}

export async function verifyEmailOtp(
  emailInput: string,
  otpCodeInput: string
): Promise<LoginResult> {
  const email = normalizeEmailInput(emailInput);
  if (!email || !BASIC_EMAIL_REGEX.test(email)) {
    return {
      ok: false,
      error: AUTH_CONFIG.messages.invalidEmail,
    };
  }

  if (!isEmailAllowedByConfig(email)) {
    return {
      ok: false,
      error: AUTH_CONFIG.messages.unauthorizedEmail,
    };
  }

  const token = sanitizeOtpDigits(otpCodeInput);
  if (token.length !== 6) {
    return {
      ok: false,
      error: AUTH_CONFIG.messages.invalidOtpLength,
    };
  }

  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error: AUTH_CONFIG.messages.supabaseNotConfigured,
    };
  }

  try {
    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: 'email',
    });

    if (error || !data.session || !data.user) {
      return {
        ok: false,
        error: AUTH_CONFIG.messages.otpVerifyFailed,
      };
    }

    const resolvedEmail = data.user.email ?? email;
    const session: AuthSession = {
      userId: data.user.id,
      username: extractDisplayUsername(resolvedEmail),
      email: resolvedEmail,
      mode: 'supabase',
      loggedInAt: new Date().toISOString(),
    };
    writeCachedSupabaseSession(session);
    return { ok: true, session };
  } catch {
    return {
      ok: false,
      error: AUTH_CONFIG.messages.otpVerifyFailed,
    };
  }
}

export async function logoutAuthSession(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.auth.signOut();
    } catch {
      // Clear local cache even if offline
    }
  }
  clearCachedSupabaseSession();
}
