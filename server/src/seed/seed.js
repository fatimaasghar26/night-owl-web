// seed.js — command-line wrapper:  npm run seed   (from the server folder)
//
// ⚠ It DELETES everything in the Night Owl collections first, then inserts fresh
// demo data — use it in development, or to reset a demo before a presentation.
// A privately set admin password is kept (see seedDatabase.js).
import mongoose from 'mongoose'
import { connectDatabase } from '../config/db.js'
import { seedDatabase } from './seedDatabase.js'

// Safety catch: never wipe a live (production) database by accident
if (process.env.NODE_ENV === 'production' && !process.argv.includes('--force')) {
  console.error('✖  Refusing to seed a production database. Add --force if you really mean it.')
  process.exit(1)
}

async function main() {
  if (!(await connectDatabase())) process.exit(1)
  console.log('\nResetting collections…')
  const { collections, adminHasPassword, demoLoginsSkipped } = await seedDatabase()
  for (const { collection, count } of collections) {
    console.log(`  ✔ ${collection.padEnd(14)} ${String(count).padStart(3)} documents`)
  }
  console.log('\nDemo walker + guardian emails: server/src/seed/demoAccounts.js')
  if (demoLoginsSkipped) {
    console.log('⚠  DEMO_WALKER_PASSWORD / DEMO_GUARDIAN_PASSWORD not set in server/.env — those demo accounts have no login.')
  }
  console.log(
    adminHasPassword
      ? 'Admin: your private admin password was kept.'
      : '⚠  Admin has NO password yet. Set one with:  npm run set-admin-password',
  )
  console.log('✔  Seeding finished.\n')
}

main()
  .catch((err) => {
    console.error('✖  Seeding failed:', err.message)
    process.exitCode = 1
  })
  .finally(() => mongoose.disconnect())
