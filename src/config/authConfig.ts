export const AUTH_CONFIG = {
  sessionStorageKey: 'renukambal_finance_auth_session_v1',
  otpResendCooldownSeconds: 30,
  allowedAdminEmailsRaw: (import.meta.env.VITE_ADMIN_EMAIL ?? '').trim(),
  messages: {
    unauthorizedEmail: 'அனுமதிக்கப்படாத மின்னஞ்சல் முகவரி',
    invalidEmail: 'சரியான மின்னஞ்சல் முகவரியை உள்ளிடவும்',
    otpSendFailed:
      'OTP அனுப்ப முடியவில்லை. Supabase Auth பயனர் சேர்க்கப்பட்டுள்ளதா எனச் சரிபார்க்கவும்.',
    otpRateLimited: 'சிறிது நேரம் கழித்து மீண்டும் OTP அனுப்ப முயற்சிக்கவும்',
    otpSentSuccess: 'உங்கள் மின்னஞ்சலுக்கு 6 இலக்க OTP அனுப்பப்பட்டுள்ளது',
    invalidOtpLength: '6 இலக்க OTP குறியீட்டை முழுமையாக உள்ளிடவும்',
    otpVerifyFailed: 'தவறான அல்லது காலாவதியான OTP குறியீடு',
    supabaseNotConfigured: 'Supabase அமைப்புகள் (URL & Key) கட்டமைக்கப்படவில்லை',
  },
} as const;
