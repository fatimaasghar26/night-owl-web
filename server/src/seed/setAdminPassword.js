// setAdminPassword.js — set a PRIVATE password for an admin account.
//
//   cd server
//   npm run set-admin-password
//
// Uses the database in server/.env (the same Atlas database the live site uses).
// The password is typed into YOUR terminal (hidden), hashed with bcrypt, and never
// stored in code or sent anywhere else. Setting it also logs out every device that is
// logged in to that admin account — including anyone who used the old demo password.
// "Reset demo data" keeps this password.
import readline from 'node:readline'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { connectDatabase } from '../config/db.js'
import { User } from '../models/index.js'
import { validatePassword } from '../../../src/utils/validation.js'

// Ask a question; with hidden: true, what you type is not shown on screen
function ask(rl, question, { hidden = false } = {}) {
  return new Promise((resolve) => {
    rl.stdoutMuted = false
    rl.question(question, (answer) => {
      rl.stdoutMuted = false
      if (hidden) process.stdout.write('\n')
      resolve(answer)
    })
    rl.stdoutMuted = hidden
  })
}

async function main() {
  if (!(await connectDatabase())) process.exit(1)

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true })
  // Hide typed characters while stdoutMuted is true
  rl._writeToOutput = (text) => {
    if (!rl.stdoutMuted) rl.output.write(text)
  }

  try {
    const admins = await User.find({ role: 'admin' }).select('email name')
    if (admins.length === 0) throw new Error('There is no admin account in the database. Run npm run seed first.')

    console.log('\nAdmin accounts:')
    admins.forEach((a) => console.log(`  • ${a.email} (${a.name})`))
    const email = (await ask(rl, `\nWhich admin? [${admins[0].email}] `)).trim().toLowerCase() || admins[0].email
    const admin = await User.findOne({ email, role: 'admin' }).select('+passwordHash')
    if (!admin) throw new Error(`No admin account with the email ${email}.`)

    const password = await ask(rl, 'New password (hidden): ', { hidden: true })
    const problem = validatePassword(password)
    if (problem) throw new Error(problem)
    const confirm = await ask(rl, 'Type it again (hidden): ', { hidden: true })
    if (password !== confirm) throw new Error('The two passwords do not match. Nothing was changed.')

    admin.passwordHash = await bcrypt.hash(password, 10)
    admin.passwordChangedAt = new Date() // logs out every existing session of this admin
    await admin.save()
    console.log(`\n✔  Password set for ${admin.email}. All other sessions of this admin are now logged out.\n`)
  } catch (err) {
    console.error(`\n✖  ${err.message}\n`)
    process.exitCode = 1
  } finally {
    rl.close()
    await mongoose.disconnect()
  }
}

main()
