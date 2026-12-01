// demo.js — is this server running as a demo (development / class presentation)?
// Demo mode turns on the "Reset demo data" button and the simulated walking on
// the live map. Set DEMO_MODE=false in .env for a real deployment.
export function isDemoMode() {
  if (process.env.DEMO_MODE) return process.env.DEMO_MODE === 'true'
  return process.env.NODE_ENV !== 'production'
}
