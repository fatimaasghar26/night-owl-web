// demoAccounts.js — website logins for the demo data. SERVER ONLY.
// This file is never imported by the website, so nothing here reaches a visitor's browser.
//
// Walkers + guardians: shared demo passwords. In demo mode the Login page shows these
// (via GET /api/config) so people can try every part of the site.
//
// Admin: NO password in code. The admin password is set privately with
//   npm run set-admin-password      (in the server folder)
// and "Reset demo data" keeps whatever admin password is already in the database.
export const DEMO_LOGINS = [
  // Walkers (in the demo data both are walking right now)
  { uid: 'u01', role: 'user', email: 'ayesha.khan@cuiwah.edu.pk', phone: '0301-5551201', password: 'Walker@123' },
  { uid: 'u07', role: 'user', email: 'amna.rauf@cuiwah.edu.pk', phone: '0307-5551207', password: 'Walker@123' },
  // Guardians (Nasreen follows Ayesha; Tariq follows Maryam and Usman)
  { uid: 'g01', role: 'guardian', email: 'nasreen.khan@cuiwah.edu.pk', phone: '0300-5550101', password: 'Guardian@123' },
  { uid: 'g02', role: 'guardian', email: 'tariq.mehmood@uettaxila.edu.pk', phone: '0333-5550199', password: 'Guardian@123' },
]

export const DEMO_ADMIN_UID = 'a01'
