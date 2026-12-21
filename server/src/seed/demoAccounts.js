// demoAccounts.js — website logins for the demo data. SERVER ONLY.
//
// No password is written in the code. The demo walker + guardian passwords come from
// server/.env (DEMO_WALKER_PASSWORD, DEMO_GUARDIAN_PASSWORD), and the admin password is
// set privately with  npm run set-admin-password  (kept across "Reset demo data").
export const DEMO_LOGINS = [
  // Walkers (in the demo data both are walking right now)
  { uid: 'u01', role: 'user', email: 'ayesha.khan@cuiwah.edu.pk' },
  { uid: 'u07', role: 'user', email: 'amna.rauf@cuiwah.edu.pk' },
  // Guardians (Nasreen follows Ayesha; Tariq follows Maryam and Usman)
  { uid: 'g01', role: 'guardian', email: 'nasreen.khan@cuiwah.edu.pk' },
  { uid: 'g02', role: 'guardian', email: 'tariq.mehmood@uettaxila.edu.pk' },
]

export const DEMO_ADMIN_UID = 'a01'

// The password for a demo account's role, from server/.env. Returns null when it isn't
// set, so seeding can skip that login instead of inventing a public password.
export function demoPasswordFor(role) {
  const value = role === 'user' ? process.env.DEMO_WALKER_PASSWORD : process.env.DEMO_GUARDIAN_PASSWORD
  return value && value.length >= 8 ? value : null
}
