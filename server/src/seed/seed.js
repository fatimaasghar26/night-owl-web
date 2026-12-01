// seed.js — command-line wrapper:  npm run seed   (from the server folder)
//
// ⚠ It DELETES everything in the Night Owl collections first, then inserts fresh
// demo data — use it in development, or to reset a demo before a presentation.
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
  for (const { collection, count } of await seedDatabase()) {
    console.log(`  ✔ ${collection.padEnd(14)} ${String(count).padStart(3)} documents`)
  }
  console.log('\nDemo logins (website): see DEMO_ACCOUNTS in src/data/mockData.js')
  console.log('✔  Seeding finished.\n')
}

main()
  .catch((err) => {
    console.error('✖  Seeding failed:', err.message)
    process.exitCode = 1
  })
  .finally(() => mongoose.disconnect())
