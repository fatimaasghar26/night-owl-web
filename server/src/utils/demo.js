// demo.js — which demo features are switched on (development / class presentation).
//
// Both switches are OFF unless you turn them on in server/.env. Nothing is on "by default",
// so a deployment with a missing setting is safe instead of open.

// True on a real deployment: NODE_ENV=production, or running on Vercel.
export function isProduction() {
  return process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL)
}

// "Reset demo data" (admins), simulated walking on the live map, and the
// demo account emails shown on the Login page. Needs DEMO_MODE=true.
export function isDemoMode() {
  return process.env.DEMO_MODE === 'true'
}

// Phone login. There is no SMS service yet, so phone login can only work in
// "OTP demo mode", where the code is shown on screen. A code shown to whoever asks
// would let a stranger into any account whose phone number they know, so this can
// NEVER be on in production — even if OTP_DEMO_MODE=true is set there by mistake.
export function isOtpDemoMode() {
  return process.env.OTP_DEMO_MODE === 'true' && !isProduction()
}
