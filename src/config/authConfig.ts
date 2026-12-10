export const AUTH_CONFIG = {
  sessionStorageKey: 'renukambal_finance_auth_session_v1',
  allowedAdminEmailsRaw: (import.meta.env.VITE_ADMIN_EMAIL ?? '').trim(),
  messages: {
    invalidCredentials: 'தவறான மின்னஞ்சல் அல்லது கடவுச்சொல்',
    invalidEmail: 'சரியான மின்னஞ்சல் முகவரியை உள்ளிடவும்',
    unauthorizedEmail: 'அனுமதிக்கப்படாத மின்னஞ்சல் முகவரி',
    supabaseNotConfigured: 'Supabase அமைப்புகள் (URL & Key) கட்டமைக்கப்படவில்லை',
  },
} as const;
