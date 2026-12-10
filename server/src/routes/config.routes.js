// config.routes.js — GET /api/config (public, no login)
// Tells the website which optional features this server has switched on, so the
// Login page can show or hide the Phone tab and the demo accounts box.
//
// Demo walker + guardian logins are only sent in demo mode. The admin's login is NEVER sent.
import { Router } from 'express'
import { isDemoMode, isOtpDemoMode } from '../utils/demo.js'
import { DEMO_LOGINS } from '../seed/demoAccounts.js'

const router = Router()

router.get('/', (req, res) => {
  const demo = isDemoMode()
  res.json({
    demoMode: demo,
    phoneLogin: isOtpDemoMode(), // no SMS service yet → phone login only in OTP demo mode
    demoAccounts: demo
      ? DEMO_LOGINS.map(({ role, email, phone, password }) => ({ role, email, phone, password }))
      : [],
  })
})

export default router
