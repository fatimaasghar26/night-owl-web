// config.routes.js — GET /api/config (public, no login)
// Tells the website which optional features this server has switched on, so the
// Login page can show or hide the Phone tab and the demo accounts box.
//
// In demo mode only the demo account EMAILS are sent. Passwords are never sent to
// the browser: the presenter types them (they are set in server/.env).
import { Router } from 'express'
import { isDemoMode, isOtpDemoMode } from '../utils/demo.js'
import { DEMO_LOGINS } from '../seed/demoAccounts.js'

const router = Router()

router.get('/', (req, res) => {
  const demo = isDemoMode()
  res.json({
    demoMode: demo,
    phoneLogin: isOtpDemoMode(), // no SMS service yet → phone login only in local OTP demo mode
    demoAccounts: demo ? DEMO_LOGINS.map(({ role, email }) => ({ role, email })) : [],
  })
})

export default router
