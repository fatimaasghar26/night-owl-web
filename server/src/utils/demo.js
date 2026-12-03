// demo.js — which demo features are switched on (development / class presentation).
// For a real launch set DEMO_MODE=false and OTP_DEMO_MODE=false.

// "Reset demo data" (admins), simulated walking on the live map, and the
// demo guardian logins shown on the Login page.
export function isDemoMode() {
  if (process.env.DEMO_MODE) return process.env.DEMO_MODE === 'true'
  return process.env.NODE_ENV !== 'production'
}

// Phone login. There is no SMS service yet, so phone login can only work in
// "OTP demo mode", where the code is shown on screen. When it's off, phone login
// is switched off entirely — a code nobody can receive would be useless, and a
// code shown to anyone who asks would let strangers into accounts.
export function isOtpDemoMode() {
  if (process.env.OTP_DEMO_MODE) return process.env.OTP_DEMO_MODE === 'true'
  return process.env.NODE_ENV !== 'production'
}
