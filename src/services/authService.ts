import { AUTH_CONFIG } from '../config/authConfig';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

export interface AuthSession {
  userId?: string;
  username: string;
  email: string;
  mode: 'supabase' | 'local';
  loggedInAt: string;
}

export interface LoginResult {
  ok: boolean;
  session?: AuthSession;
  error?: string;
}

/**
 * Converts a plain username (e.g. `admin`) into `<username>@renukambal.local`
 * while preserving inputs that already contain `@`.
 */
export function normalizeUsernameToEmail(usernameInput: string): string {
  const trimmed = usernameInput.trim().toLowerCase();
  if (!trimmed) return '';
  if (trimmed.includes('@')) {
    return trimmed;
  }
  return `${trimmed}${AUTH_CONFIG.usernameDomainSuffix}`;
}

function extractDisplayUsername(emailOrUsername: string): string {
  const clean = emailOrUsername.trim().toLowerCase();
  if (clean.endsWith(AUTH_CONFIG.usernameDomainSuffix)) {
    return clean.slice(0, -AUTH_CONFIG.usernameDomainSuffix.length) || clean;
  }
  return clean;
}

function readLocalAuthSession(): AuthSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(AUTH_CONFIG.sessionStorageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (!parsed || typeof parsed.username !== 'string' || !parsed.email) {
      return null;
    }
    return {
      userId: typeof parsed.userId === 'string' ? parsed.userId : undefined,
      username: parsed.username,
      email: parsed.email,
      mode: parsed.mode === 'supabase' ? 'supabase' : 'local',
      loggedInAt: parsed.loggedInAt ?? new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function writeLocalAuthSession(session: AuthSession): void {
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

function clearLocalAuthSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(AUTH_CONFIG.sessionStorageKey);
  } catch {
    // Ignore storage restriction errors
  }
}

export function loadInitialAuthSessionSync(): AuthSession | null {
  return readLocalAuthSession();
}

export async function restoreAuthSession(): Promise<AuthSession | null> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error || !data.session?.user) {
        clearLocalAuthSession();
        return null;
      }
      const email = data.session.user.email ?? '';
      const session: AuthSession = {
        userId: data.session.user.id,
        username: extractDisplayUsername(email),
        email,
        mode: 'supabase',
        loggedInAt: new Date().toISOString(),
      };
      writeLocalAuthSession(session);
      return session;
    } catch {
      return readLocalAuthSession();
    }
  }
  return readLocalAuthSession();
}

export async function loginWithCredentials(
  usernameInput: string,
  passwordInput: string
): Promise<LoginResult> {
  const email = normalizeUsernameToEmail(usernameInput);
  if (!email || !passwordInput) {
    return {
      ok: false,
      error: AUTH_CONFIG.errorMessageTamil,
    };
  }

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: passwordInput,
      });

      if (error || !data.session || !data.user) {
        return {
          ok: false,
          error: AUTH_CONFIG.errorMessageTamil,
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
      writeLocalAuthSession(session);
      return { ok: true, session };
    } catch {
      return {
        ok: false,
        error: AUTH_CONFIG.errorMessageTamil,
      };
    }
  }

  return loginWithLocalFallback(usernameInput, passwordInput);
}

export function loginWithLocalFallback(
  usernameInput: string,
  passwordInput: string
): LoginResult {
  const email = normalizeUsernameToEmail(usernameInput);
  if (!email || !passwordInput) {
    return {
      ok: false,
      error: AUTH_CONFIG.errorMessageTamil,
    };
  }

  // Local fallback authentication when Supabase environment keys are not configured
  const fallbackUsername = AUTH_CONFIG.localFallbackCredentials.username
    .trim()
    .toLowerCase();
  const fallbackEmail = normalizeUsernameToEmail(fallbackUsername);

  const usernameMatches =
    email === fallbackEmail ||
    usernameInput.trim().toLowerCase() === fallbackUsername;
  const passwordMatches =
    passwordInput === AUTH_CONFIG.localFallbackCredentials.password;

  if (!usernameMatches || !passwordMatches) {
    return {
      ok: false,
      error: AUTH_CONFIG.errorMessageTamil,
    };
  }

  const session: AuthSession = {
    username: fallbackUsername,
    email: fallbackEmail,
    mode: 'local',
    loggedInAt: new Date().toISOString(),
  };
  writeLocalAuthSession(session);
  return { ok: true, session };
}

export async function logoutAuthSession(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.auth.signOut();
    } catch {
      // Clear local cache even if offline
    }
  }
  clearLocalAuthSession();
}
